import spec from "../../schema/entries.json" with { type: "json" };
import { HEADINGS, chinaDay, compose, slug } from "./entry.js";
import { answerPending } from "./answer.js";
import { repoToken, writeFile } from "./github.js";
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

async function submit(request, env) {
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

  const { entry, install_id: installId } = submission;
  const now = new Date();
  const day = chinaDay(now);
  const id = slug(entry.title, (await sha256(`${installId}${now.getTime()}${Math.random()}`)).slice(0, 6));
  const { text, body } = compose(entry, id, day);
  const texts = [entry.title, entry.versions, entry.symptom, ...entry.keywords, ...entry.error_codes];
  const refused = [...secretProblems(texts), ...bodyProblems(body, HEADINGS)];
  if (refused.length) return answer(422, { status: "rejected", reasons: refused });

  if (await overLimit(env, day, installId, request.headers.get("CF-Connecting-IP") ?? "unknown")) {
    return answer(429, { status: "rejected", reasons: ["daily submission limit reached; try again tomorrow"] });
  }

  const index = await fetch(`${spec.site.base_url}index.json`);
  if (!index.ok) throw new Error(`index.json answered ${index.status}`);
  const existing = (await index.json()).entries.map((item) => ({ id: item.id, title: item.title, error_codes: item.error_codes }));
  const verdict = await review(env.ANTHROPIC_API_KEY, entry, existing);
  if (verdict.duplicate_of) {
    const match = existing.find((item) => item.id === verdict.duplicate_of);
    if (!match) throw new Error("review named an entry that does not exist");
    return answer(200, { status: "duplicate", entry: `${spec.site.base_url}issues/${match.id}.md`, reason: verdict.reason });
  }
  if (verdict.verdict !== "accept" || verdict.categories.length) {
    return answer(422, { status: "rejected", categories: verdict.categories, reasons: [verdict.reason] });
  }

  await writeFile(env, await repoToken(env), `issues/${id}.md`, text, `report: ${id}`);
  return answer(201, { status: "published", id, page: `${spec.site.base_url}issues/${id}.html`, note: "The page appears about a minute after publishing." });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (request.method !== "POST" || pathname !== "/submit") return answer(404, { status: "not_found" });
    // 审核或发布中途出错时不发布任何内容，对外只说暂时不可用；原因记在云函数自己的日志里，不含投稿原文
    try {
      return await submit(request, env);
    } catch (error) {
      console.error(`intake failed: ${error.message}`);
      return answer(503, { status: "unavailable", reasons: ["review is unavailable right now; nothing was published"] });
    }
  },
  // 每小时一次，给等待官方解答的条目起草解答。出错会记进云函数日志，下一小时再试
  async scheduled(event, env) {
    await answerPending(env);
  },
};
