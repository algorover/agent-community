import spec from "../../schema/entries.json" with { type: "json" };
import { FOLDERS, chinaDay, compose, composeExperience, slug } from "./entry.js";
import { answerPending } from "./answer.js";
import { TRANSLATE_CRON, translatePending } from "./translate.js";
import { createFile, repoToken } from "./github.js";
import { candidates, enqueue, findByTitle, findQueued, listKind, reconcile, record, titleKey } from "./registry.js";
import { review } from "./review.js";
import { bodyProblems, secretProblems, submissionProblems } from "./rules.js";

const MAX_BYTES = 16000;
const DAY_SECONDS = 2 * 24 * 3600;

function answer(status, body) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
}

async function sha256(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// 限流：每个安装编号、每个 IP、全库各有每日上限。进模型审核之前就计数，刷稿也花不了多少审核费用
async function overLimit(env, day, installId, ip) {
  const counters = [
    [`${day}:install:${installId}`, Number(env.LIMIT_PER_INSTALL)],
    [`${day}:ip:${(await sha256(ip)).slice(0, 32)}`, Number(env.LIMIT_PER_IP)],
    [`${day}:total`, Number(env.LIMIT_TOTAL)],
  ];
  const counts = await Promise.all(counters.map(([key]) => env.LIMITS.get(key)));
  if (counters.some(([, limit], i) => Number(counts[i] ?? 0) >= limit)) return true;
  await Promise.all(counters.map(([key], i) => env.LIMITS.put(key, String(Number(counts[i] ?? 0) + 1), { expirationTtl: DAY_SECONDS })));
  return false;
}

// 往飞书群发一条消息：内部队列来了新投稿。LARK_WEBHOOK 是群里自定义机器人的地址，按密钥录入
async function notifyTeam(env, kind, title) {
  const { waiting } = await env.DB.prepare("SELECT count(*) AS waiting FROM queue").first();
  const text = `agent社群内部队列有新投稿（${kind === "experience" ? "经验" : "问题"}）：${title}\n队列里现在有 ${waiting} 条在等审核。查看和放行的做法见公开库 worker/README.md 的 Internal queue 一节。`;
  const response = await fetch(env.LARK_WEBHOOK, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ msg_type: "text", content: { text } }),
  });
  const result = await response.json();
  if (!response.ok || result.code !== 0) throw new Error(`Lark answered ${response.status} code ${result.code}`);
}

async function submit(request, env, ctx) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return answer(413, { status: "rejected", reasons: ["submission is too large"] });
  // JSON 写错是提交方的输入错误，按拒收回复
  let submission;
  try {
    submission = JSON.parse(raw);
  } catch {
    return answer(400, { status: "rejected", reasons: ["body must be JSON"] });
  }
  const invalid = submissionProblems(submission);
  if (invalid.length) return answer(400, { status: "rejected", reasons: invalid });

  const { entry, install_id: installId, kind = "issue" } = submission;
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
  const { text, body } = kind === "experience" ? composeExperience(entry, id, day) : compose(entry, id, day);
  // 用户填的每一段文字都过一遍密钥和个人信息的规则
  const texts = Object.values(entry).flat().filter((value) => typeof value === "string");
  const refused = [...secretProblems(texts), ...bodyProblems(body, spec.records[folder].headings)];
  if (refused.length) return answer(422, { status: "rejected", reasons: refused });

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

  if (await overLimit(env, day, installId, request.headers.get("CF-Connecting-IP") ?? "unknown")) {
    return answer(429, { status: "rejected", reasons: ["daily submission limit reached; try again tomorrow"] });
  }

  const existing = candidates(entry, await listKind(env.DB, kind));
  const verdict = await review(env.ANTHROPIC_API_KEY, kind, entry, existing);
  if (verdict.duplicate_of) {
    const match = existing.find((item) => item.id === verdict.duplicate_of);
    if (!match) throw new Error("review named an entry that does not exist");
    return answer(200, { status: "duplicate", entry: `${spec.site.base_url}${folder}/${match.id}.md`, reason: verdict.reason });
  }
  if (verdict.verdict !== "accept" || verdict.categories.length) {
    return answer(422, { status: "rejected", categories: verdict.categories, reasons: [verdict.reason] });
  }

  // PUBLISH 是 queue 时，审核通过的投稿只进内部队列，由团队看过再放进仓库；是 public 时直接发布
  if (env.PUBLISH !== "public") {
    await enqueue(env.DB, kind, id, entry.title, submissionHash, `${folder}/${id}.md`, text, now);
    // 投稿已经存好，提醒在回复之后发；发不出去会记进云函数日志，不影响这次投稿
    ctx.waitUntil(notifyTeam(env, kind, entry.title));
    return answer(202, received);
  }
  const created = await createFile(env, await repoToken(env), `${folder}/${id}.md`, text, `${kind === "experience" ? "experience" : "report"}: ${id}`);
  // 审核期间另一份同标题的稿先写进去了
  if (!created) return sameTitle({ kind, id });
  await record(env.DB, kind, id, entry, submissionHash, now);
  return answer(201, published);
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    // 内部队列里有几条在等、最新一条什么时候进来的。只有数字，不含任何投稿内容；通知工作流读它
    if (request.method === "GET" && pathname === "/queue") {
      const row = await env.DB.prepare("SELECT count(*) AS waiting, max(created_at) AS newest FROM queue").first();
      return answer(200, row);
    }
    if (request.method !== "POST" || pathname !== "/submit") return answer(404, { status: "not_found" });
    // 审核或发布中途出错时不发布任何内容，对外只说暂时不可用；原因记在云函数自己的日志里，不含投稿原文
    try {
      return await submit(request, env, ctx);
    } catch (error) {
      console.error(`intake failed: ${error.message}`);
      return answer(503, { status: "unavailable", reasons: ["review is unavailable right now; nothing was published"] });
    }
  },
  // 每小时两个定时：第 17 分钟照网站索引对一次登记表，再给等待官方解答的条目起草解答；第 47 分钟补译文。
  // 出错会记进云函数日志，下一小时再试
  async scheduled(event, env) {
    if (event.cron === TRANSLATE_CRON) return translatePending(env);
    await reconcile(env, new Date());
    await answerPending(env);
  },
};
