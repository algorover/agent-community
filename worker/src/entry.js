import frontMatter from "front-matter";
import spec from "../../schema/entries.json" with { type: "json" };

export const HEADINGS = spec.records.issues.headings;
// 投稿的 kind 对应仓库里的文件夹
export const FOLDERS = { issue: "issues", experience: "experiences" };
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

// 经验没有修复动作，标成用户自述
export function composeExperience(entry, id, day) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    exchanges: entry.exchanges ?? [],
    strategy: entry.strategy ?? "",
    method: entry.method,
    keywords: entry.keywords,
    result_type: entry.result_type,
    source: "user",
    status: spec.records.experiences.statuses.user,
    updated: day,
  };
  return render(meta, spec.records.experiences.headings, [entry.setup, entry.path, entry.dropped, entry.result, entry.takeaway]);
}

// 团队自动任务（带团队密钥）写的策略介绍：放在经验里，标成团队运行，正文是英文三节加中文三节
export const TEAM_SECTIONS = ["logic", "rules", "results", "logic_zh", "rules_zh", "results_zh"];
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
