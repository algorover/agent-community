import spec from "../../schema/entries.json" with { type: "json" };

export const HEADINGS = spec.records.issues.headings;
const PENDING_CAUSE = "Not known yet. This report is waiting for an official answer.";
const PENDING_FIX = "No verified fix yet. This report is waiting for an official answer.";

export function slug(title, suffix) {
  const words = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${words.slice(0, 60).replace(/-+$/, "") || "report"}-${suffix}`;
}

// 把投稿拼成一条条目。字段值一律用 JSON 写法输出，YAML 能直接读，用户写的内容没法跳出字段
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
  const block = Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n");
  const body = `## ${HEADINGS[0]}\n\n${entry.symptom.trim()}\n\n## ${HEADINGS[1]}\n\n${PENDING_CAUSE}\n\n## ${HEADINGS[2]}\n\n${PENDING_FIX}\n`;
  return { text: `---\n${block}\n---\n\n${body}`, body };
}

// 库里的日期一律用中国时间
export function chinaDay(now) {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
