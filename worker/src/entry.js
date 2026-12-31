import frontMatter from "front-matter";
import spec from "../../schema/entries.json" with { type: "json" };

export const HEADINGS = spec.records.issues.headings;
// 投稿的 kind 对应仓库里的文件夹
export const FOLDERS = {
  issue: "issues", experience: "experiences", tip: "tips", question: "questions", suggestion: "suggestions",
  guide: "guides", showcase: "showcases", journal: "journals", view: "views", announcement: "announcements",
};
export const REPLIES = "replies";
export const VIEW_HEADINGS = spec.records.views.headings;
export const GUIDE_HEADINGS = spec.records.guides.headings;
export const SHOWCASE_HEADINGS = spec.records.showcases.headings;
export const JOURNAL_HEADINGS = spec.records.journals.headings;
export const REPLY_HEADINGS = spec.records.replies.headings;
export const TIP_HEADINGS = spec.records.tips.headings;
export const QUESTION_HEADINGS = spec.records.questions.headings;
const NO_LIMITS = "None given.";
export const SUGGESTION_HEADINGS = spec.records.suggestions.headings;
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
export function compose(entry, id, day, { topic, author } = {}) {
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
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: "awaiting_official_answer",
    updated: day,
  };
  return render(meta, HEADINGS, [entry.symptom, PENDING_CAUSE, PENDING_FIX]);
}

// 使用建议：用户自己对配置和使用的建议，标为自述。tested 写明作者自己有没有用过
export function composeTip(entry, id, day, { topic, author } = {}) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    os: entry.os,
    clients: entry.clients,
    keywords: entry.keywords,
    tested: entry.tested,
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: "self_reported",
    updated: day,
  };
  return render(meta, TIP_HEADINGS, [entry.advice, entry.basis, entry.limits ?? NO_LIMITS]);
}

// 提问：怎么用 AlgoRover 做某件事。解答一节先写「等待解答」，解答后换掉。
// 通用用户（产品填 general）的提问团队不答，状态是 open，由其他用户在回复里答
export function composeQuestion(entry, id, day, { topic, author } = {}) {
  const general = entry.product.includes("general");
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    clients: entry.clients,
    keywords: entry.keywords,
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: general ? "open" : "awaiting_official_answer",
    updated: day,
  };
  const answer = general ? spec.records.questions.open_answer : spec.records.questions.pending_answer;
  return render(meta, QUESTION_HEADINGS, [entry.question, answer]);
}

// 功能建议：用户想做什么、现在怎么凑合。status 从 open 开始，团队答复时改
export function composeSuggestion(entry, id, day, { topic, author } = {}) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    clients: entry.clients,
    keywords: entry.keywords,
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: "open",
    updated: day,
  };
  return render(meta, SUGGESTION_HEADINGS, [entry.need, entry.workaround ?? NO_WORKAROUND]);
}

// 教程：做成一件事的步骤。用户写的标为自述
export function composeGuide(entry, id, day, { topic, author } = {}) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    os: entry.os,
    clients: entry.clients,
    exchanges: entry.exchanges ?? [],
    keywords: entry.keywords,
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: spec.records.guides.statuses.user,
    updated: day,
  };
  return render(meta, GUIDE_HEADINGS, [entry.goal, entry.steps, entry.check]);
}

// 展示：用户搭了什么、怎么搭的、学到什么。只有文字，没有策略代码
export function composeShowcase(entry, id, day, { topic, author } = {}) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    clients: entry.clients,
    exchanges: entry.exchanges ?? [],
    keywords: entry.keywords,
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: "self_reported",
    updated: day,
  };
  return render(meta, SHOWCASE_HEADINGS, [entry.what, entry.how, entry.lessons]);
}

// 运行记录：开头写跑什么、打算怎么判断。之后的每次更新是作者自己的回复
export function composeJournal(entry, id, day, { topic, author } = {}) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    exchanges: entry.exchanges ?? [],
    strategy: entry.strategy ?? "",
    keywords: entry.keywords,
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    result_type: entry.result_type,
    source: "user",
    status: "self_reported",
    updated: day,
  };
  return render(meta, JOURNAL_HEADINGS, [entry.setup, entry.plan]);
}

// 市场观点：对某个市场的看法和依据。position 只写有没有持仓，不写多少
export function composeView(entry, id, day, { topic, author } = {}) {
  const meta = {
    id,
    title: entry.title,
    product: entry.product,
    versions: entry.versions,
    markets: entry.markets,
    keywords: entry.keywords,
    position: entry.position,
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: "self_reported",
    updated: day,
  };
  return render(meta, VIEW_HEADINGS, [entry.view, entry.reasoning]);
}

// 回复：挂在一条已发布的条目下面。to 是那条条目的路径（不带 .md），by 写明是条目作者还是其他用户
export function composeReply(text, id, to, by, now, author) {
  const meta = { id, to, by, ...(author ? { author } : {}), posted: `${now.toISOString().slice(0, 19)}Z` };
  return render(meta, REPLY_HEADINGS, [text]);
}

// 用户经验标为用户自述。只有 Research 中转的稿件可带 strategy_ref 和 result_source。
// 审核决定是否添加 audiences。没有的字段不写进条目。
export function composeExperience(entry, id, day, { audiences = [], topic, author } = {}) {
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
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
    source: "user",
    status: spec.records.experiences.statuses.user,
    updated: day,
  };
  return render(meta, spec.records.experiences.headings, [entry.setup, entry.path, entry.dropped, entry.result, entry.takeaway]);
}

// 团队自动任务的策略介绍标为团队运行，正文先写中文三节，再写英文三节。
export const TEAM_SECTIONS = ["logic_zh", "rules_zh", "results_zh", "logic", "rules", "results"];
export function composeTeamNote(entry, id, day, { topic, author } = {}) {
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
    ...(topic ? { topic } : {}),
    ...(author ? { author } : {}),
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
