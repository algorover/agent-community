import spec from "../../schema/entries.json" with { type: "json" };
import { FOLDERS, chinaDay, compose, composeExperience, composeTeamNote, slug } from "./entry.js";
import { answerPending } from "./answer.js";
import { createFile, repoToken } from "./github.js";
import { notifyPublished, notifyTeam } from "./notify.js";
import { candidates, enqueue, findByTitle, findQueued, listKind, reconcile, record, reportedKeys, titleKey } from "./registry.js";
import { review } from "./review.js";
import { bodyProblems, checkinProblems, checkinRecord, loggable, secretProblems, submissionProblems } from "./rules.js";

const MAX_BYTES = 16000;
const MAX_CHECKIN_BYTES = 1000;
const DAY_SECONDS = 2 * 24 * 3600;
const WEEK_SECONDS = 7 * 24 * 3600;

function answer(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}

// 拒收：原因回给提交方，同时记一行日志。logged 是写进日志的版本，不含投稿原文
function reject(status, reasons, { logged = loggable(reasons), ...extra } = {}) {
  console.warn(`rejected ${status}: ${logged.join("; ")}`);
  return answer(status, { status: "rejected", ...extra, reasons });
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

const ipKey = async (ip) => (await sha256(ip)).slice(0, 32);

// 限流：counters 是若干 [计数键, 每日上限]，任何一个到了上限就不收，没到就各加一。
// 投稿在进模型审核之前就计数，刷稿也花不了多少审核费用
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

async function submit(request, env, ctx) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return reject(413, ["submission is too large"]);
  // JSON 写错是提交方的输入错误，按拒收回复
  let submission;
  try {
    submission = JSON.parse(raw);
  } catch {
    return reject(400, ["body must be JSON"]);
  }
  const invalid = submissionProblems(submission);
  if (invalid.length) return reject(400, invalid);

  const { entry, install_id: installId, kind = "issue", dry_run: dryRun = false, source = "user" } = submission;
  // 自称团队的投稿要带团队密钥；没配密钥时一律不收，别人自己写 source 不起作用
  if (source === "team" && !(env.TEAM_KEY && request.headers.get("X-Team-Key") === env.TEAM_KEY)) {
    return reject(403, ["source team is accepted only from the AlgoRover team's own job"]);
  }
  const folder = FOLDERS[kind];
  const now = new Date();
  const day = chinaDay(now);
  // 文件名由标题算出：同一个标题永远是同一个文件，第二次写入会被 GitHub 拒绝
  const id = slug(entry.title, (await sha256(titleKey(entry.title))).slice(0, 6));
  const submissionHash = await sha256(JSON.stringify([kind, entry]));
  const published = { status: "published", id, page: `${spec.site.base_url}${folder}/${id}.html`, note: "The page appears about a minute after publishing." };
  const sameTitle = (other) => answer(200, {
    status: "duplicate",
    entry: `${spec.site.base_url}${FOLDERS[other.kind]}/${other.id}.md`,
    reason: "An entry with this title is already published.",
  });
  const team = source === "team";
  const { text, body } = team ? composeTeamNote(entry, id, day)
    : kind === "experience" ? composeExperience(entry, id, day) : compose(entry, id, day);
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

  // 团队投稿已经核对过团队密钥，只有团队自己的定时任务发得出，不占用户的每日上限
  if (!team && await overLimit(env, [
    [`${day}:install:${installId}`, Number(env.LIMIT_PER_INSTALL)],
    [`${day}:ip:${await ipKey(clientIp(request, env))}`, Number(env.LIMIT_PER_IP)],
    [`${day}:total`, Number(env.LIMIT_TOTAL)],
  ])) {
    return reject(429, ["daily submission limit reached; try again tomorrow"]);
  }

  const existing = candidates(entry, await listKind(env.DB, kind));
  const verdict = await review(env.ANTHROPIC_API_KEY, source === "team" ? "team" : kind, entry, existing);
  if (verdict.duplicate_of) {
    const match = existing.find((item) => item.id === verdict.duplicate_of);
    if (!match) throw new Error("review named an entry that does not exist");
    return answer(200, { status: "duplicate", entry: `${spec.site.base_url}${folder}/${match.id}.md`, reason: verdict.reason });
  }
  if (verdict.verdict !== "accept" || verdict.categories.length) {
    // 审核写的理由可能引用投稿内容，日志里只记类别
    return reject(422, [verdict.reason], { categories: verdict.categories, logged: ["model review", ...verdict.categories] });
  }

  // 试运行到这里为止：各项检查和审核都走过了，不进队列、不发布、不提醒，也不记「这个安装报过这个码」
  if (dryRun) return answer(200, { status: "dry_run", id, note: "Passed every check. Nothing was stored or published." });

  // 问题上报看 PUBLISH，经验分享看 PUBLISH_EXPERIENCES。是 queue 时，审核通过的投稿只进内部队列，
  // 由团队看过再放进仓库；是 public 时直接发布
  if ((kind === "experience" ? env.PUBLISH_EXPERIENCES : env.PUBLISH) !== "public") {
    await enqueue(env.DB, kind, id, entry.title, submissionHash, `${folder}/${id}.md`, text, now);
    await remember();
    // 投稿已经存好，提醒在回复之后发；发不出去会记进云函数日志，不影响这次投稿
    ctx.waitUntil(notifyTeam(env, { kind, id, path: `${folder}/${id}.md`, text, entry, summary: verdict.summary_zh }));
    return answer(202, received);
  }
  const created = await createFile(env, await repoToken(env), `${folder}/${id}.md`, text, `${kind === "experience" ? "experience" : "report"}: ${id}`);
  // 审核期间另一份同标题的稿先写进去了
  if (!created) return sameTitle({ kind, id });
  await record(env.DB, kind, id, entry, submissionHash, now);
  await remember();
  // 经验已经公开，群里的短消息在回复之后发；发不出去会记进云函数日志，不影响这次投稿
  if (kind === "experience") ctx.waitUntil(notifyPublished(env, { entry, summary: verdict.summary_zh, page: published.page, source }));
  return answer(201, published);
}

// 安装报到：每个安装编号一行，来源只记第一次，之后再报只更新最后报到时间和次数
async function checkin(request, env) {
  const raw = await request.text();
  if (raw.length > MAX_CHECKIN_BYTES) return reject(413, ["check-in is too large"]);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reject(400, ["body must be JSON"]);
  }
  const invalid = checkinProblems(body);
  if (invalid.length) return reject(400, invalid);
  const day = chinaDay(new Date());
  if (await overLimit(env, [
    [`${day}:checkin-ip:${await ipKey(clientIp(request, env))}`, Number(env.CHECKIN_PER_IP)],
    [`${day}:checkin-total`, Number(env.CHECKIN_TOTAL)],
  ])) {
    return reject(429, ["daily check-in limit reached; try again in a later conversation"]);
  }
  const { installId, source, kol } = checkinRecord(body);
  if (body.dry_run) return answer(200, { status: "dry_run", install_id: installId, source });
  const now = Math.floor(Date.now() / 1000);
  const { checkins } = await env.DB.prepare(
    `INSERT INTO installs (install_id, source, kol, first_seen, last_seen, checkins) VALUES (?1, ?2, ?3, ?4, ?4, 1)
     ON CONFLICT(install_id) DO UPDATE SET last_seen = excluded.last_seen, checkins = installs.checkins + 1
     RETURNING checkins`,
  ).bind(installId, source, kol, now).first();
  return answer(200, { status: checkins === 1 ? "recorded" : "already_recorded", install_id: installId });
}

const ROUTES = { "/submit": submit, "/checkin": checkin };

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const route = ROUTES[pathname];
    if (request.method !== "POST" || !route) return answer(404, { status: "not_found" });
    // 审核或发布中途出错时不发布任何内容，对外只说暂时不可用；原因记在云函数自己的日志里，不含投稿原文
    try {
      return await route(request, env, ctx);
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
