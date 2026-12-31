import spec from "../../schema/entries.json" with { type: "json" };
import { FOLDERS, REPLIES, REPLY_HEADINGS, chinaDay, compose, composeExperience, composeGuide, composeJournal, composeQuestion, composeReply, composeShowcase, composeSuggestion, composeTeamNote, composeTip, composeView, slug } from "./entry.js";
import { answerPending } from "./answer.js";
import { COMMIT_ATTEMPTS, commitTree, createFile, headSha, readFileIfExists, repoToken } from "./github.js";
import { notifyPublished, notifyTeam } from "./notify.js";
import { allCounts, candidates, dropEntry, dropQueued, enqueue, entryById, findByTitle, findQueued, listKind, nameFor, ownerKey, queuedById, reconcile, record, recordOwner, recordReply, repliesTo, reportedKeys, second, secondCount, titleKey } from "./registry.js";
import { review } from "./review.js";
import { bodyProblems, loggable, secretProblems, submissionProblems } from "./rules.js";

const MAX_BYTES = 16000;
const DAY_SECONDS = 2 * 24 * 3600;
const WEEK_SECONDS = 7 * 24 * 3600;
// 撤回过的队列投稿记多久：同一撤回请求再来时照样回答已撤回
const WITHDRAWN_SECONDS = 90 * 24 * 3600;
// 经 Research 中转的投稿在登记表和队列里记的来源
const RELAY_ORIGIN = "research";
const CLOSED = "closed.json";
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const INSTALL_ID = /^[A-Za-z0-9_-]{8,64}$/;
// 经本域名只读转发的网站文件：索引、已处理清单和单条条目。其他 GET 一律 404
const READABLE = /^\/(?:index\.json|closed\.json|(?:issues|experiences|tips|questions|suggestions|guides|showcases|journals|views|announcements|replies)\/[a-z0-9]+(?:-[a-z0-9]+)*\.md)$/;
// 能被「我也遇到」「我也需要」计数的条目种类
const SECONDED = ["issue", "question", "suggestion"];
const READ_CACHE_SECONDS = 60;
const COUNTS_NOTICE = "For each published problem, question or suggestion: how many other installs said they have the same problem, question or wish. An entry that is not listed has none.";

function answer(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}

// 拒收：原因回给提交方，同时记一行日志。logged 是写进日志的版本，不含投稿原文
function reject(status, reasons, { logged = loggable(reasons), ...extra } = {}) {
  console.warn(`rejected ${status}: ${logged.join("; ")}`);
  return answer(status, { status: "rejected", ...extra, reasons });
}

// 审核没通过：除了原因，还告诉提交方补什么、改什么就能通过。how_to_fix 为空表示这份稿改不成能收的样子。
// 审核写的文字可能引用投稿内容，日志里只记类别
function declined(verdict) {
  const fix = verdict.fix.trim();
  return reject(422, [verdict.reason], {
    categories: verdict.categories,
    fixable: Boolean(fix),
    ...(fix ? { how_to_fix: fix } : {}),
    logged: ["model review", ...verdict.categories],
  });
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// 没配的上限用默认值
function limitOf(value, fallback) {
  return value === undefined || value === "" ? fallback : Number(value);
}

// 限流：每个安装编号、每个 IP、全库各有每日上限。进模型审核之前就计数，刷稿也花不了多少审核费用。
// 经 Research 中转的请求都来自 Research 的服务器：不按 IP 计，全库总量换成中转自己的每日总量；
// 中转的试运行只占它自己按安装编号的每日计数
async function limitCounters(env, day, installId, request, relayed, dryRun) {
  if (relayed && dryRun) return [[`${day}:relay-dry-run:${installId}`, limitOf(env.LIMIT_RELAY_DRY_RUN, 20)]];
  const install = [`${day}:install:${installId}`, Number(env.LIMIT_PER_INSTALL)];
  if (relayed) return [install, [`${day}:relay`, limitOf(env.LIMIT_RELAY_TOTAL, 200)]];
  return [
    install,
    [`${day}:ip:${(await sha256(clientIp(request, env))).slice(0, 32)}`, Number(env.LIMIT_PER_IP)],
    [`${day}:total`, Number(env.LIMIT_TOTAL)],
  ];
}

async function overLimit(env, counters) {
  const counts = await Promise.all(counters.map(([key]) => env.LIMITS.get(key)));
  if (counters.some(([, limit], i) => Number(counts[i] ?? 0) >= limit)) return true;
  await Promise.all(counters.map(([key], i) => env.LIMITS.put(key, String(Number(counts[i] ?? 0) + 1), { expirationTtl: DAY_SECONDS })));
  return false;
}

// 旧地址（workers.dev）只做转发。带着共用密钥来的请求，用户的 IP 在它附的请求头里；
// 其他请求一律用 Cloudflare 给的 IP，别人自己写这个请求头不起作用
function clientIp(request, env) {
  const key = request.headers.get("X-Intake-Forward-Key");
  if (env.FORWARD_KEY && key === env.FORWARD_KEY) return request.headers.get("X-Intake-Client-IP") ?? "unknown";
  return request.headers.get("CF-Connecting-IP") ?? "unknown";
}

// 经 Research 中转的请求：云函数配了密钥 RELAY_KEY，请求头 X-Intake-Relay-Key 是同一个值。
// 没配这个密钥时任何请求都不算中转。比较两边的摘要，所用时间与密钥内容无关
async function isRelayed(request, env) {
  const key = request.headers.get("X-Intake-Relay-Key");
  if (!env.RELAY_KEY || !key) return false;
  return (await sha256(key)) === (await sha256(env.RELAY_KEY));
}

// 仓库 main 上的 closed.json 里这个编号的处理结果；没列出时是 null
async function closedOutcome(env, token, id) {
  const file = await readFileIfExists(env, token, CLOSED);
  const items = file ? JSON.parse(file.text) : [];
  return items.find((item) => item?.id === id)?.outcome ?? null;
}

// closed.json 的写法：一项一行，和团队手写的格式一致，改动一目了然
function closedText(items) {
  return items.length ? `[\n${items.map((item) => `  ${JSON.stringify(item)}`).join(",\n")}\n]\n` : "[]\n";
}

async function submit(request, env, ctx, relayed) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return reject(413, ["submission is too large"]);
  // JSON 写错是提交方的输入错误，按拒收回复
  let submission;
  try {
    submission = JSON.parse(raw);
  } catch {
    return reject(400, ["body must be JSON"]);
  }
  const invalid = submissionProblems(submission, { relayed });
  if (invalid.length) return reject(400, invalid);

  const { entry, install_id: installId, kind = "issue", dry_run: dryRun = false, source = "user" } = submission;
  if (kind === "same") return same(request, env, submission, relayed);
  if (kind === "reply") return reply(request, env, ctx, submission, relayed);
  const team = source === "team";
  // 自称团队的投稿要带团队密钥；没配密钥时一律不收，别人自己写 source 不起作用
  if (team && !(env.TEAM_KEY && request.headers.get("X-Team-Key") === env.TEAM_KEY)) {
    return reject(403, ["source team is accepted only from the AlgoRover team's own job"]);
  }
  const folder = FOLDERS[kind];
  const now = new Date();
  const day = chinaDay(now);
  // 文件名由标题算出：同一个标题永远是同一个文件，第二次写入会被 GitHub 拒绝
  const id = slug(entry.title, (await sha256(titleKey(entry.title))).slice(0, 6));
  const submissionHash = await sha256(JSON.stringify([kind, entry]));
  // 中转来的稿在登记表和队列里记下来源和安装编号，撤回时核对；其他稿不记安装编号
  const origin = relayed ? { origin: RELAY_ORIGIN, installId } : {};
  const published = { status: "published", id, page: `${spec.site.base_url}${folder}/${id}.html`, note: "The page appears about a minute after publishing." };
  const sameTitle = (other) => answer(200, {
    status: "duplicate",
    entry: `${spec.site.base_url}${FOLDERS[other.kind]}/${other.id}.md`,
    reason: "An entry with this title is already published.",
  });
  const composed = {
    issue: compose, experience: composeExperience, tip: composeTip, question: composeQuestion, suggestion: composeSuggestion,
    guide: composeGuide, showcase: composeShowcase, journal: composeJournal, view: composeView,
  };
  const composeIt = team ? composeTeamNote : composed[kind];
  // 先不带话题拼一次，只为检查正文；话题由审核定，审核通过后再拼成最终的条目
  const { body } = composeIt(entry, id, day);
  // 用户填的每一段文字都过一遍密钥和个人信息的规则
  const texts = Object.values(entry).flat().filter((value) => typeof value === "string");
  const headings = team ? spec.records.experiences.team_headings : spec.records[folder].headings;
  const refused = [...secretProblems(texts), ...bodyProblems(body, headings)];
  if (refused.length) return reject(422, refused);

  // 同一份稿的重发直接回上一次的结果，不计数、不审核；标题相同的另一份稿按重复处理
  const known = await findByTitle(env.DB, entry.title);
  if (known) return known.submission_hash === submissionHash ? answer(201, published) : sameTitle(known);
  const received = { status: "received", id, note: "The AlgoRover team reviews this before anything is published. It is not public." };
  const queued = await findQueued(env.DB, entry.title);
  if (queued) {
    return queued.submission_hash === submissionHash
      ? answer(202, received)
      : answer(200, { status: "duplicate", reason: "A submission with this title is already waiting for the AlgoRover team's review." });
  }

  // 同一个安装编号一周内报过同一个报错码的，不再收：知识库记的是问题，不是某个用户每次运行的记录
  const reported = reportedKeys(installId, entry);
  const seen = await Promise.all(reported.map((key) => env.LIMITS.get(key)));
  if (seen.some(Boolean)) {
    return answer(200, { status: "duplicate", reason: "This install already reported this error code within the last week. One report per problem is enough." });
  }
  const remember = () => Promise.all(reported.map((key) => env.LIMITS.put(key, id, { expirationTtl: WEEK_SECONDS })));

  // 已验证的团队投稿不占用户额度。普通投稿和中转投稿分别计算限额。
  if (!team && await overLimit(env, await limitCounters(env, day, installId, request, relayed, dryRun))) {
    return reject(429, ["daily submission limit reached; try again tomorrow"]);
  }

  const existing = candidates(entry, await listKind(env.DB, kind));
  const verdict = await review(env.ANTHROPIC_API_KEY, team ? "team" : kind, entry, existing);
  if (verdict.duplicate_of) {
    const match = existing.find((item) => item.id === verdict.duplicate_of);
    if (!match) throw new Error("review named an entry that does not exist");
    return answer(200, { status: "duplicate", entry: `${spec.site.base_url}${folder}/${match.id}.md`, reason: verdict.reason });
  }
  if (verdict.verdict !== "accept" || verdict.categories.length) {
    return declined(verdict);
  }

  // 试运行到这里为止：各项检查和审核都走过了，不进队列、不发布、不提醒，也不记「这个安装报过这个码」
  if (dryRun) return answer(200, { status: "dry_run", id, topic: verdict.topic, note: "Passed every check. Nothing was stored or published." });

  // 只有用户经验能由审核补充 Research 展示范围，团队文章保留双语格式和来源。
  const addAudience = !team && kind === "experience" && verdict.research_suitable && entry.product.includes("live") && !entry.product.includes("research");
  const installKey = await sha256(installId);
  // 作者名按安装分配，团队的稿不带：页面上按来源显示为团队
  const author = team ? undefined : await nameFor(env.DB, installKey);
  const final = composeIt(entry, id, day, { topic: verdict.topic, author, ...(addAudience ? { audiences: ["research"] } : {}) }).text;

  // 每类投稿各有一个开关。是 queue 时，审核通过的投稿只进内部队列，由团队看过再放进仓库；是 public 时直接发布
  const publish = {
    issue: env.PUBLISH,
    experience: env.PUBLISH_EXPERIENCES,
    tip: env.PUBLISH_TIPS,
    question: env.PUBLISH_QUESTIONS,
    suggestion: env.PUBLISH_SUGGESTIONS,
    guide: env.PUBLISH_GUIDES,
    showcase: env.PUBLISH_SHOWCASES,
    view: env.PUBLISH_VIEWS,
    journal: env.PUBLISH_JOURNALS,
  }[kind];
  if (publish !== "public") {
    await enqueue(env.DB, kind, id, entry.title, submissionHash, `${folder}/${id}.md`, final, now, origin);
    if (!team) await recordOwner(env.DB, id, installKey);
    await remember();
    // 投稿已经存好，提醒在回复之后发；发不出去会记进云函数日志，不影响这次投稿
    ctx.waitUntil(notifyTeam(env, { kind, source, id, path: `${folder}/${id}.md`, text: final, entry, summary: verdict.summary_zh, author }));
    return answer(202, { ...received, ...(author ? { author } : {}) });
  }
  const token = await repoToken(env);
  // closed.json 里的编号不能再成为已发布的条目，否则网站的检查不通过：撤回或团队处理过的标题要换一个
  if (await closedOutcome(env, token, id)) {
    return reject(422, ["a submission with this title was withdrawn or closed before; give it a different title"]);
  }
  const created = await createFile(env, token, `${folder}/${id}.md`, final, `${kind === "issue" ? "report" : kind}: ${id}`);
  // 审核期间另一份同标题的稿先写进去了
  if (!created) return sameTitle({ kind, id });
  await record(env.DB, kind, id, entry, submissionHash, now, origin);
  if (!team) await recordOwner(env.DB, id, installKey);
  await remember();
  // 经验和功能建议已经公开，群里的消息在回复之后发；发不出去会记进云函数日志，不影响这次投稿
  if (kind !== "issue") ctx.waitUntil(notifyPublished(env, { kind, id, entry, summary: verdict.summary_zh, page: published.page, source, author }));
  return answer(201, { ...published, ...(author ? { author } : {}) });
}

// 「我也遇到」「我也需要」：给一条已发布的问题、提问或功能建议加一个数。没有文字，不过模型审核；
// 同一个安装重复发只算一次。试运行只核对条目，不计数
async function same(request, env, { id, install_id: installId, dry_run: dryRun = false }, relayed) {
  const entry = await entryById(env.DB, id);
  if (!entry || !SECONDED.includes(entry.kind)) {
    return reject(404, ["no published problem, question or suggestion has this id"]);
  }
  if (await overLimit(env, await limitCounters(env, chinaDay(new Date()), installId, request, relayed, dryRun))) {
    return reject(429, ["daily submission limit reached; try again tomorrow"]);
  }
  if (dryRun) return answer(200, { status: "dry_run", id, count: await secondCount(env.DB, id), note: "Passed every check. Nothing was counted." });
  return answer(200, { status: "counted", id, count: await second(env.DB, id, await sha256(installId), new Date()) });
}

// 回复：给一条已发布的条目加一段文字，存成 replies/ 下的一个文件。条目作者自己的回复标为 author，
// 运行记录的每次更新就是这样追加的。回复过规则和模型审核后直接公开；开关不是 public 时不收
async function reply(request, env, ctx, { id: target, text, install_id: installId, dry_run: dryRun = false }, relayed) {
  if (env.PUBLISH_REPLIES !== "public") return reject(403, ["replies are closed right now"]);
  const entry = await entryById(env.DB, target);
  if (!entry) return reject(404, ["no published entry has this id"]);
  const to = `${FOLDERS[entry.kind]}/${target}`;
  const now = new Date();
  const by = (await ownerKey(env.DB, target)) === (await sha256(installId)) ? "author" : "user";
  const id = `${target}-re-${(await sha256(JSON.stringify([target, text]))).slice(0, 6)}`;
  const composed = composeReply(text, id, to, by, now);
  const refused = [...secretProblems([text]), ...bodyProblems(composed.body, REPLY_HEADINGS)];
  if (refused.length) return reject(422, refused);
  const published = { status: "published", id, by, page: `${spec.site.base_url}${to}.html#${id}`, note: "The reply appears on the entry's page about a minute after publishing." };
  // 同一段回复的重发直接回上一次的结果
  if ((await repliesTo(env.DB, target)).includes(id)) return answer(201, published);
  if (await overLimit(env, await limitCounters(env, chinaDay(now), installId, request, relayed, dryRun))) {
    return reject(429, ["daily submission limit reached; try again tomorrow"]);
  }
  const token = await repoToken(env);
  const file = await readFileIfExists(env, token, `${to}.md`);
  // 登记表比仓库晚：条目刚被删掉时这里读不到
  if (!file) return reject(404, ["no published entry has this id"]);
  const verdict = await review(env.ANTHROPIC_API_KEY, "reply", { to: { kind: entry.kind, text: file.text }, by, text }, []);
  if (verdict.verdict !== "accept" || verdict.categories.length) return declined(verdict);
  if (dryRun) return answer(200, { status: "dry_run", id, by, note: "Passed every check. Nothing was stored or published." });
  const author = await nameFor(env.DB, await sha256(installId));
  if (await createFile(env, token, `${REPLIES}/${id}.md`, composeReply(text, id, to, by, now, author).text, `reply: ${id}`)) {
    await recordReply(env.DB, id, target, now);
    ctx.waitUntil(notifyPublished(env, { kind: "reply", id, entry: { title: entry.title, kind: entry.kind }, by, author, summary: verdict.summary_zh, page: published.page }));
  }
  return answer(201, { ...published, author });
}

// 撤回：只认中转密钥，只撤经中转来、安装编号一致的稿。还在队列里的删队列行；已发布的在一次提交里
// 删掉条目文件并在 closed.json 里记上 withdrawn，再删登记。官方条目和 skill 投来的稿撤不了
async function withdraw(request, env) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return reject(413, ["request is too large"]);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reject(400, ["body must be JSON"]);
  }
  const { id, install_id: installId } = body ?? {};
  const shaped = body && typeof body === "object" && !Array.isArray(body) && Object.keys(body).every((key) => key === "id" || key === "install_id");
  if (!shaped || typeof id !== "string" || id.length > 128 || !ID.test(id) || typeof installId !== "string" || !INSTALL_ID.test(installId)) {
    return reject(400, ["body must be {id, install_id}: id in lowercase letters, digits and hyphens, install_id as in a submission"]);
  }
  const withdrawn = answer(200, { status: "withdrawn", id });
  const refused = (reason) => answer(403, { status: "refused", reasons: [reason] });
  const notYours = (row) =>
    row.origin !== RELAY_ORIGIN
      ? "only a submission shared through AlgoRover Research can be withdrawn this way"
      : row.install_id !== installId
        ? "this submission was shared by someone else"
        : null;

  const queued = await queuedById(env.DB, id);
  if (queued) {
    const reason = notYours(queued);
    if (reason) return refused(reason);
    await dropQueued(env.DB, id, installId);
    await env.LIMITS.put(`withdrawn:${id}`, installId, { expirationTtl: WITHDRAWN_SECONDS });
    return withdrawn;
  }
  const published = await entryById(env.DB, id);
  if (published && !notYours(published)) {
    await removePublished(env, published);
    await dropEntry(env.DB, id);
    return withdrawn;
  }
  // 不在队列也不是本人登记的条目：同一撤回请求再来时，看仓库的 closed.json 和撤回过的队列投稿
  const outcome = await closedOutcome(env, await repoToken(env), id);
  if (outcome === "withdrawn") return withdrawn;
  if (outcome) return refused(`the AlgoRover team already handled this submission without publishing it (${outcome})`);
  const queuedBy = await env.LIMITS.get(`withdrawn:${id}`);
  if (queuedBy === installId) return withdrawn;
  if (published) return refused(notYours(published));
  if (queuedBy) return refused("this submission was shared by someone else");
  return answer(404, { status: "not_found" });
}

// 一次提交里删掉条目文件、在 closed.json 里记上 withdrawn。main 在提交期间被推进时重读再试；
// 文件已经不在、closed.json 已经列着时什么都不提交
async function removePublished(env, entry) {
  const token = await repoToken(env);
  const path = `${FOLDERS[entry.kind]}/${entry.id}.md`;
  for (let attempt = 0; attempt < COMMIT_ATTEMPTS; attempt += 1) {
    const head = await headSha(env, token);
    const [file, closed] = await Promise.all([readFileIfExists(env, token, path, head), readFileIfExists(env, token, CLOSED, head)]);
    const items = closed ? JSON.parse(closed.text) : [];
    if (!Array.isArray(items)) throw new Error(`${CLOSED} is not a list`);
    const changes = [];
    if (file) changes.push({ path, text: null });
    // 条目下面的回复跟着一起删，否则网站的检查不通过
    const posts = (await repliesTo(env.DB, entry.id)).map((id) => `${REPLIES}/${id}.md`);
    const present = await Promise.all(posts.map((post) => readFileIfExists(env, token, post, head)));
    changes.push(...posts.filter((_, i) => present[i]).map((post) => ({ path: post, text: null })));
    if (!items.some((item) => item?.id === entry.id)) changes.push({ path: CLOSED, text: closedText([...items, { id: entry.id, outcome: "withdrawn" }]) });
    if (!changes.length) return;
    if (await commitTree(env, token, head, changes, `withdraw: ${entry.id}`)) return;
  }
  throw new Error("main kept moving; nothing was withdrawn");
}

// 只读转发：网站上的同一路径，正文、状态码和内容类型原样给出，在边缘缓存约一分钟。
// 让客户端从 algorover.ai 域名读知识库
async function mirror(pathname) {
  const response = await fetch(`${spec.site.base_url}${pathname.slice(1)}`, {
    cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": READ_CACHE_SECONDS, 404: READ_CACHE_SECONDS, "500-599": 0 } },
  });
  return new Response(response.body, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Cache-Control": `public, max-age=${READ_CACHE_SECONDS}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (request.method === "GET" && READABLE.test(pathname)) {
      try {
        return await mirror(pathname);
      } catch (error) {
        console.error(`read failed: ${error.message}`);
        return answer(503, { status: "unavailable", reasons: ["the knowledge base could not be read right now"] });
      }
    }
    // 计数存在云函数自己的库里，不在网站上
    if (request.method === "GET" && pathname === "/counts.json") {
      try {
        return new Response(JSON.stringify({ notice: COUNTS_NOTICE, counts: await allCounts(env.DB) }), {
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${READ_CACHE_SECONDS}`, "X-Content-Type-Options": "nosniff" },
        });
      } catch (error) {
        console.error(`counts failed: ${error.message}`);
        return answer(503, { status: "unavailable", reasons: ["the counts could not be read right now"] });
      }
    }
    if (request.method !== "POST" || (pathname !== "/submit" && pathname !== "/withdraw")) return answer(404, { status: "not_found" });
    const relayed = await isRelayed(request, env);
    // 撤回只认中转密钥；没有时和不存在的地址一样回 404
    if (pathname === "/withdraw") {
      if (!relayed) return answer(404, { status: "not_found" });
      // 出错时对外只说暂时不可用；已发布条目的删除和 closed.json 的改动在同一次提交里，不会只做一半
      try {
        return await withdraw(request, env);
      } catch (error) {
        console.error(`withdraw failed: ${error.message}`);
        return answer(503, { status: "unavailable", reasons: ["the withdrawal could not be completed right now; send the same request again later"] });
      }
    }
    // 审核或发布中途出错时不发布任何内容，对外只说暂时不可用；原因记在云函数自己的日志里，不含投稿原文
    try {
      return await submit(request, env, ctx, relayed);
    } catch (error) {
      console.error(`intake failed: ${error.message}`);
      return answer(503, { status: "unavailable", reasons: ["review is unavailable right now; nothing was published"] });
    }
  },
  // 每小时一次：照网站索引对一次登记表，再给等待官方解答的条目起草解答。
  // 出错会记进云函数日志，下一小时再试
  async scheduled(event, env) {
    await reconcile(env, new Date());
    await answerPending(env);
  },
};
