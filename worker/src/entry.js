import frontMatter from "front-matter";
import spec from "../../schema/entries.json" with { type: "json" };

export const HEADINGS = spec.records.issues.headings;
// 投稿的 kind 对应仓库里的文件夹
export const FOLDERS = { issue: "issues", experience: "experiences", suggestion: "suggestions" };
// 功能建议只进内部队列，仓库里没有 suggestions 文件夹，小标题不放进 schema/entries.json
export const SUGGESTION_HEADINGS = ["Need", "Workaround"];
const NO_WORKAROUND = "None given.";
const PENDING_CAUSE = "Not known yet. This report is waiting for an official answer.";
const PENDING_FIX = "No verified fix yet. This report is waiting for an official answer.";

export function slug(title, suffix) {
  const words = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `${words.slice(0, 60).replace(/-+$/, "") || "report"}-${suffix}`;
}

// 把字段和各段正文拼成一条条目。字段值一律用 JSON 写法输出，YAML 能直接读，用户写的内容没法跳出字段
export function render(meta, headings, sections) {
  const block = Object.entries(meta).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join("\n");
  const body = headings.map((heading, i) => `## ${heading}\n\n${sections[i].trim()}\n`).join("\n");
  return { text: `---\n${block}\n---\n\n${body}`, body };
}

// 用户上报的问题：原因和修复办法固定写「等待官方解答」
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
  return render(meta, HEADINGS, [entry.symptom, PENDING_CAUSE, PENDING_FIX]);
}

// 功能建议：给团队看的一条记录，写用户想做什么、现在怎么凑合
export function composeSuggestion(entry, id, day) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    clients: entry.clients,
    keywords: entry.keywords,
    source: "user",
    status: "suggested",
    updated: day,
  };
  return render(meta, SUGGESTION_HEADINGS, [entry.need, entry.workaround ?? NO_WORKAROUND]);
}

// 用户经验标为用户自述。只有 Research 中转的稿件可带 strategy_ref 和 result_source。
// 审核决定是否添加 audiences。没有的字段不写进条目。
export function composeExperience(entry, id, day, { audiences = [] } = {}) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    exchanges: entry.exchanges ?? [],
    strategy: entry.strategy ?? "",
    ...(entry.strategy_ref ? { strategy_ref: { slug: entry.strategy_ref.slug, version: entry.strategy_ref.version } } : {}),
    method: entry.method,
    keywords: entry.keywords,
    result_type: entry.result_type,
    ...(entry.result_source ? { result_source: entry.result_source } : {}),
    ...(audiences.length ? { audiences } : {}),
    source: "user",
    status: spec.records.experiences.statuses.user,
    updated: day,
  };
  return render(meta, spec.records.experiences.headings, [entry.setup, entry.path, entry.dropped, entry.result, entry.takeaway]);
}

// 团队自动任务的策略介绍标为团队运行，正文先写中文三节，再写英文三节。
export const TEAM_SECTIONS = ["logic_zh", "rules_zh", "results_zh", "logic", "rules", "results"];
export function composeTeamNote(entry, id, day) {
  const meta = {
    id,
    title: entry.title,
    title_zh: entry.title_zh,
    product: entry.product,
    versions: entry.versions,
    exchanges: entry.exchanges ?? [],
    strategy: entry.strategy,
    keywords: entry.keywords,
    result_type: entry.result_type,
    source: "team",
    status: spec.records.experiences.statuses.team,
    updated: day,
  };
  return render(meta, spec.records.experiences.team_headings, TEAM_SECTIONS.map((key) => entry[key]));
}

// 读回一条由 render 写出的条目：字段，以及按小标题切开的各段正文
export function parseEntry(text, headings = HEADINGS) {
  const { attributes, body } = frontMatter(text);
  const sections = headings.map((heading, i) => {
    const rest = body.split(`## ${heading}\n`)[1];
    return (i + 1 < headings.length ? rest.split(`\n## ${headings[i + 1]}\n`)[0] : rest).trim();
  });
  return { meta: attributes, sections, symptom: sections[0] };
}

// 库里的日期一律用中国时间
export function chinaDay(now) {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}
