import frontMatter from "front-matter";
import spec from "../../schema/entries.json" with { type: "json" };

export const HEADINGS = spec.records.issues.headings;
const PENDING_CAUSE = "Not known yet. This report is waiting for an official answer.";
const PENDING_FIX = "No verified fix yet. This report is waiting for an official answer.";

export function slug(title, suffix) {
  const words = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${words.slice(0, 60).replace(/-+$/, "") || "report"}-${suffix}`;
}

// 把字段和三段正文拼成一条条目。字段值一律用 JSON 写法输出，YAML 能直接读，用户写的内容没法跳出字段
export function render(meta, symptom, cause, fix) {
  const block = Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n");
  const body = `## ${HEADINGS[0]}\n\n${symptom.trim()}\n\n## ${HEADINGS[1]}\n\n${cause.trim()}\n\n## ${HEADINGS[2]}\n\n${fix.trim()}\n`;
  return { text: `---\n${block}\n---\n\n${body}`, body };
}

// 用户投稿：原因和修复办法固定写「等待官方解答」
export function compose(entry, id, day) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    os: entry.os,
    clients: entry.clients,
    exchanges: entry.exchanges ?? [],
    error_codes: entry.error_codes,
    keywords: entry.keywords,
    actions: ["contact_support"],
    source: "user",
    status: "awaiting_official_answer",
    updated: day,
  };
  return render(meta, entry.symptom, PENDING_CAUSE, PENDING_FIX);
}

// 读回一条由 render 写出的条目，取出字段和现象一段
export function parseEntry(text) {
  const { attributes, body } = frontMatter(text);
  const symptom = body.split(`\n## ${HEADINGS[1]}\n`)[0].replace(`## ${HEADINGS[0]}\n`, "").trim();
  return { meta: attributes, symptom };
}

// 库里的日期一律用中国时间
export function chinaDay(now) {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
