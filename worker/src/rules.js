import MarkdownIt from "markdown-it";
import { Validator } from "@cfworker/json-schema";
import spec from "../../schema/entries.json" with { type: "json" };

// 这里的正文规则和 tools/community.py 的 body_problems 是同一套，schema/vectors.json 的样例两边都要通过
const markdown = new MarkdownIt("commonmark", { html: false });
const IDENTIFIER = /^[A-Za-z0-9_.=:\-]+$/;
const URL_PATTERN = /https?:\/\/[^\s<>)\]"']+/g;
const TAG = /<[A-Za-z/!]/;
// 解析器不把这类地址当链接，会原样留在文字里，这里单独拒收
const SCHEME = /\b(?:javascript|data|vbscript|file):/gi;

// 规则层：命中任何一条就拒收。投稿里不该出现密钥、联系方式、钱包地址和本机用户名
const SECRETS = [
  ["a key or token", /\b(?:sk|pk|rk)-[A-Za-z0-9_\-]{16,}/],
  ["a key or token", /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/],
  ["a key or token", /\bAKIA[0-9A-Z]{16}\b/],
  ["a key or token", /\bxox[abprs]-[A-Za-z0-9\-]{10,}/],
  ["a key or token", /\beyJ[A-Za-z0-9_\-]{8,}\.eyJ[A-Za-z0-9_\-]{8,}\./],
  ["a private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["a key or token", /(?<![A-Za-z0-9_])[A-Za-z0-9]{32,}(?![A-Za-z0-9_])/],
  // 带前缀的密钥上一条认不出：下划线算在标识里（Bitget 的 key 是 bg_ 加 32 位十六进制）
  ["a key or token", /\bbg_[a-fA-F0-9]{32}\b/],
  // 带连字符的一串：有的交易所的 key 是这个样子（OKX），订单号、账户号也常是
  ["a key or an account or order identifier", /\b[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}\b/],
  ["an email address", /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/],
  ["a phone number", /\+\d{8,15}\b|\b1[3-9]\d{9}\b/],
  ["an IP address", /\b(?:\d{1,3}\.){3}\d{1,3}\b/],
  ["a wallet address", /\b0x[a-fA-F0-9]{40}\b/],
  ["a path with a user name", /\/(?:Users|home)\/[^\s/]+|[A-Za-z]:\\Users\\[^\s\\]+/],
];

function* walk(tokens) {
  for (const token of tokens) {
    yield token;
    if (token.children) yield* walk(token.children);
  }
}

function linkProblem(url) {
  return spec.link_prefixes.some((prefix) => url.startsWith(prefix))
    ? null
    : `link not allowed: ${url}. Only AlgoRover's own pages can be linked`;
}

export function bodyProblems(body, headings) {
  const tokens = markdown.parse(body, {});
  const problems = [];
  for (const token of walk(tokens)) {
    if (token.type === "fence" || token.type === "code_block") {
      problems.push("code blocks are not allowed: an entry never contains commands or scripts");
    } else if (token.type === "image") {
      problems.push("images are not allowed");
    } else if (token.type === "code_inline" && !IDENTIFIER.test(token.content)) {
      problems.push(`inline code may only hold an identifier such as an error code or a tool name: ${token.content}`);
    } else if (token.type === "link_open") {
      problems.push(linkProblem(token.attrGet("href")));
    } else if (token.type === "text") {
      for (const url of [...(token.content.match(URL_PATTERN) ?? []), ...(token.content.match(SCHEME) ?? [])]) problems.push(linkProblem(url));
      if (TAG.test(token.content)) problems.push("HTML tags are not allowed");
    }
  }
  const found = tokens.flatMap((token, i) => (token.type === "heading_open" ? [`${token.tag}:${tokens[i + 1].content}`] : []));
  if (found.join("|") !== headings.map((title) => `h2:${title}`).join("|")) {
    problems.push(`second-level headings must be exactly, in order: ${headings.join(", ")}`);
  }
  return problems.filter(Boolean);
}

export function secretProblems(texts) {
  const problems = new Set();
  for (const text of texts) {
    for (const [label, pattern] of SECRETS) {
      if (pattern.test(text)) problems.add(`contains what looks like ${label}; remove it and submit again`);
    }
  }
  return [...problems];
}

// 投稿的字段沿用条目字段的定义，只取用户能填的那几项
const fields = spec.records.issues.frontmatter.properties;
// 问题上报、功能建议、教程和团队的策略介绍只收讲 AlgoRover 的，产品不能填 general
const ALGOROVER_PRODUCT = { type: "array", minItems: 1, uniqueItems: true, items: { enum: ["live", "research"] } };
const GENERAL_HINT = "entry.product [\"general\"] is accepted for an experience, a tip, a question, a showcase, a journal and a market view, and stands alone. A problem report, a feature suggestion and a guide are about AlgoRover";
const SUBMISSION = {
  type: "object",
  additionalProperties: false,
  required: ["install_id", "consent", "entry"],
  properties: {
    install_id: { type: "string", pattern: "^[A-Za-z0-9_-]{8,64}$" },
    consent: {
      type: "object",
      additionalProperties: false,
      required: ["agreed"],
      properties: { agreed: { const: true } },
    },
    // 试运行：照常审核，但不进队列、不发布。给团队测试用，用户的 agent 不发这个字段
    dry_run: { const: true },
    entry: {
      type: "object",
      additionalProperties: false,
      required: ["title", "product", "versions", "os", "clients", "error_codes", "keywords", "symptom"],
      properties: {
        title: fields.title,
        product: ALGOROVER_PRODUCT,
        versions: fields.versions,
        os: fields.os,
        clients: fields.clients,
        exchanges: fields.exchanges,
        error_codes: { ...fields.error_codes, maxItems: 10 },
        keywords: { ...fields.keywords, maxItems: 10 },
        symptom: { type: "string", minLength: 40, maxLength: 2000 },
      },
    },
  },
};
// 经验分享的投稿：没有系统、客户端和报错码，多了策略名、结果类型、一句方法摘要和五段正文
const shared = spec.records.experiences.frontmatter.properties;
const section = { type: "string", minLength: 40, maxLength: 1500 };
// 过程要按顺序写清试了什么，给的篇幅比其他段大
const EXPERIENCE_PROCESS = ["method", "path", "dropped"];
const PROCESS_HINT = "an experience needs entry.method (one sentence naming how changes were judged), entry.path (what was tried, in order) and entry.dropped (what was given up and why); read the current RULES.md";
const EXPERIENCE = {
  ...SUBMISSION,
  required: ["kind", "install_id", "consent", "entry"],
  properties: {
    kind: { const: "experience" },
    install_id: SUBMISSION.properties.install_id,
    consent: SUBMISSION.properties.consent,
    dry_run: SUBMISSION.properties.dry_run,
    entry: {
      type: "object",
      additionalProperties: false,
      required: ["title", "product", "versions", "method", "keywords", "result_type", "setup", "path", "dropped", "result", "takeaway"],
      properties: {
        title: shared.title,
        product: shared.product,
        versions: shared.versions,
        exchanges: shared.exchanges,
        strategy: shared.strategy,
        method: shared.method,
        keywords: { ...shared.keywords, maxItems: 10 },
        result_type: shared.result_type,
        setup: section,
        path: { type: "string", minLength: 40, maxLength: 3000 },
        dropped: { type: "string", minLength: 10, maxLength: 2000 },
        result: section,
        takeaway: { type: "string", minLength: 40, maxLength: 2000 },
      },
    },
  },
};
// 使用建议的投稿：怎么配置和使用 AlgoRover。不要求写过程，但要说明依据，以及作者自己有没有用过
const TIP = {
  ...SUBMISSION,
  required: ["kind", "install_id", "consent", "entry"],
  properties: {
    kind: { const: "tip" },
    install_id: SUBMISSION.properties.install_id,
    consent: SUBMISSION.properties.consent,
    dry_run: SUBMISSION.properties.dry_run,
    entry: {
      type: "object",
      additionalProperties: false,
      required: ["title", "product", "versions", "os", "clients", "keywords", "tested", "advice", "basis"],
      properties: {
        title: fields.title,
        product: fields.product,
        versions: fields.versions,
        os: fields.os,
        clients: fields.clients,
        keywords: { ...fields.keywords, maxItems: 10 },
        tested: spec.records.tips.frontmatter.properties.tested,
        advice: { type: "string", minLength: 40, maxLength: 2000 },
        basis: { type: "string", minLength: 20, maxLength: 1500 },
        limits: { type: "string", minLength: 10, maxLength: 1500 },
      },
    },
  },
};
// 提问的投稿：怎么用 AlgoRover 做某件事，没有出故障
const QUESTION = {
  ...SUBMISSION,
  required: ["kind", "install_id", "consent", "entry"],
  properties: {
    kind: { const: "question" },
    install_id: SUBMISSION.properties.install_id,
    consent: SUBMISSION.properties.consent,
    dry_run: SUBMISSION.properties.dry_run,
    entry: {
      type: "object",
      additionalProperties: false,
      required: ["title", "product", "versions", "clients", "keywords", "question"],
      properties: {
        title: fields.title,
        product: fields.product,
        versions: fields.versions,
        clients: fields.clients,
        keywords: { ...fields.keywords, maxItems: 10 },
        question: { type: "string", minLength: 40, maxLength: 2000 },
      },
    },
  },
};
// 「我也遇到」「我也需要」：不带任何文字，只有安装编号和已发布条目的编号
const SAME = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "install_id", "consent", "id"],
  properties: {
    kind: { const: "same" },
    install_id: SUBMISSION.properties.install_id,
    consent: SUBMISSION.properties.consent,
    dry_run: SUBMISSION.properties.dry_run,
    id: { type: "string", maxLength: 128, pattern: "^[a-z0-9]+(-[a-z0-9]+)*$" },
  },
};
// 功能建议的投稿：用户想做而现在做不到的事，没有系统、报错码这些查问题用的字段
const SUGGESTION = {
  ...SUBMISSION,
  required: ["kind", "install_id", "consent", "entry"],
  properties: {
    kind: { const: "suggestion" },
    install_id: SUBMISSION.properties.install_id,
    consent: SUBMISSION.properties.consent,
    dry_run: SUBMISSION.properties.dry_run,
    entry: {
      type: "object",
      additionalProperties: false,
      required: ["title", "product", "versions", "clients", "keywords", "need"],
      properties: {
        title: fields.title,
        product: ALGOROVER_PRODUCT,
        versions: fields.versions,
        clients: fields.clients,
        keywords: { ...fields.keywords, maxItems: 10 },
        need: { type: "string", minLength: 40, maxLength: 2000 },
        workaround: { type: "string", minLength: 10, maxLength: 1500 },
      },
    },
  },
};
// 其余几类投稿的外层都一样，只有 kind 和 entry 不同
const submissionOf = (kind, required, properties) => ({
  ...SUBMISSION,
  required: ["kind", "install_id", "consent", "entry"],
  properties: {
    kind: { const: kind },
    install_id: SUBMISSION.properties.install_id,
    consent: SUBMISSION.properties.consent,
    dry_run: SUBMISSION.properties.dry_run,
    entry: { type: "object", additionalProperties: false, required, properties },
  },
});
// 教程：做成一件事的步骤，以及怎么确认做成了
const GUIDE = submissionOf("guide", ["title", "product", "versions", "os", "clients", "keywords", "goal", "steps", "check"], {
  title: fields.title,
  product: ALGOROVER_PRODUCT,
  versions: fields.versions,
  os: fields.os,
  clients: fields.clients,
  exchanges: fields.exchanges,
  keywords: { ...fields.keywords, maxItems: 10 },
  goal: { type: "string", minLength: 40, maxLength: 1000 },
  steps: { type: "string", minLength: 80, maxLength: 4000 },
  check: { type: "string", minLength: 20, maxLength: 1500 },
});
// 展示：搭了什么、怎么搭的、学到什么
const SHOWCASE = submissionOf("showcase", ["title", "product", "versions", "clients", "keywords", "what", "how", "lessons"], {
  title: fields.title,
  product: fields.product,
  versions: fields.versions,
  clients: fields.clients,
  exchanges: fields.exchanges,
  keywords: { ...fields.keywords, maxItems: 10 },
  what: { type: "string", minLength: 40, maxLength: 1500 },
  how: { type: "string", minLength: 80, maxLength: 3000 },
  lessons: { type: "string", minLength: 20, maxLength: 1500 },
});
// 运行记录的开头：跑什么、打算怎么判断。之后的更新用回复追加
const JOURNAL = submissionOf("journal", ["title", "product", "versions", "keywords", "result_type", "setup", "plan"], {
  title: fields.title,
  product: fields.product,
  versions: fields.versions,
  exchanges: fields.exchanges,
  strategy: shared.strategy,
  keywords: { ...fields.keywords, maxItems: 10 },
  result_type: spec.records.journals.frontmatter.properties.result_type,
  setup: { type: "string", minLength: 40, maxLength: 1500 },
  plan: { type: "string", minLength: 40, maxLength: 1500 },
});
// 市场观点：看法、依据、看的是哪些市场、自己有没有持仓
const viewFields = spec.records.views.frontmatter.properties;
const VIEW = submissionOf("view", ["title", "product", "versions", "markets", "keywords", "position", "view", "reasoning"], {
  title: fields.title,
  product: fields.product,
  versions: fields.versions,
  markets: viewFields.markets,
  keywords: { ...fields.keywords, maxItems: 10 },
  position: viewFields.position,
  view: { type: "string", minLength: 40, maxLength: 1500 },
  reasoning: { type: "string", minLength: 120, maxLength: 4000 },
});
// 回复：已发布条目的编号和一段文字。条目作者自己的回复就是它的后续更新
const REPLY = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "install_id", "consent", "id", "text"],
  properties: {
    kind: { const: "reply" },
    install_id: SUBMISSION.properties.install_id,
    consent: SUBMISSION.properties.consent,
    dry_run: SUBMISSION.properties.dry_run,
    id: SAME.properties.id,
    text: { type: "string", minLength: 40, maxLength: 2000 },
  },
};
// 只有经 Research 中转（带中转密钥）的经验稿才能带的两项：策略在目录里的编号和版本，结果由谁填写。
// audiences 由审核决定，谁的投稿都不能带
const RELAY_FIELDS = ["strategy_ref", "result_source"];
const RELAY_HINT = "entry.strategy_ref and entry.result_source are accepted only from AlgoRover Research";
const AUDIENCES_HINT = "entry.audiences is decided by the review and cannot be submitted";
const RELAYED_EXPERIENCE = {
  ...EXPERIENCE,
  properties: {
    ...EXPERIENCE.properties,
    entry: {
      ...EXPERIENCE.properties.entry,
      properties: { ...EXPERIENCE.properties.entry.properties, strategy_ref: shared.strategy_ref, result_source: shared.result_source },
    },
  },
};

// 团队自动任务的策略介绍：带 source team，入口另外核对团队密钥。中英各三节：策略基础逻辑、参数规则、回测效果
const note = (max) => ({ type: "string", minLength: 20, maxLength: max });
const TEAM_NOTE = {
  ...EXPERIENCE,
  required: ["kind", "source", "install_id", "consent", "entry"],
  properties: {
    ...EXPERIENCE.properties,
    source: { const: "team" },
    entry: {
      type: "object",
      additionalProperties: false,
      required: ["title", "title_zh", "product", "versions", "strategy", "keywords", "result_type",
        "logic", "rules", "results", "logic_zh", "rules_zh", "results_zh"],
      properties: {
        title: shared.title,
        title_zh: shared.title_zh,
        product: ALGOROVER_PRODUCT,
        versions: shared.versions,
        exchanges: shared.exchanges,
        strategy: shared.strategy,
        keywords: { ...shared.keywords, maxItems: 10 },
        result_type: shared.result_type,
        logic: note(2000),
        rules: note(3000),
        results: note(2000),
        logic_zh: note(2000),
        rules_zh: note(3000),
        results_zh: note(2000),
      },
    },
  },
};
const validators = {
  issue: new Validator({ ...SUBMISSION, properties: { ...SUBMISSION.properties, kind: { const: "issue" } } }, "2020-12"),
  experience: new Validator(EXPERIENCE, "2020-12"),
  tip: new Validator(TIP, "2020-12"),
  question: new Validator(QUESTION, "2020-12"),
  suggestion: new Validator(SUGGESTION, "2020-12"),
  same: new Validator(SAME, "2020-12"),
  guide: new Validator(GUIDE, "2020-12"),
  showcase: new Validator(SHOWCASE, "2020-12"),
  view: new Validator(VIEW, "2020-12"),
  journal: new Validator(JOURNAL, "2020-12"),
  reply: new Validator(REPLY, "2020-12"),
  relayedExperience: new Validator(RELAYED_EXPERIENCE, "2020-12"),
  team: new Validator(TEAM_NOTE, "2020-12"),
};

const KINDS = ["issue", "experience", "tip", "question", "suggestion", "guide", "showcase", "journal", "view", "reply", "same"];

// 没写 kind 的投稿按问题上报处理。relayed 表示请求带着正确的中转密钥
export function submissionProblems(submission, { relayed = false } = {}) {
  const kind = submission?.kind ?? "issue";
  if (!KINDS.includes(kind)) return [`kind must be one of: ${KINDS.join(", ")}`];
  const team = kind === "experience" && submission.source === "team";
  if (team && relayed) return ["team notes cannot be submitted through the Research relay"];
  const userExperience = kind === "experience" && !team;
  const validator = team ? validators.team : relayed && userExperience ? validators.relayedExperience : validators[kind];
  const result = validator.validate(submission);
  if (result.valid) {
    if (submission.entry && !relayed && submission.entry.product.includes("research")) return ["Research submissions require the Research relay"];
    return [];
  }
  const problems = result.errors.map((error) => `${error.instanceLocation}: ${error.error}`);
  // 校验器的原话看不出该补什么或为什么不收，前面加一句说明：按旧规则写的经验稿没有过程这几项；
  // 只有中转能带的字段；审核才能定的字段
  const entry = submission?.entry;
  if (!entry || typeof entry !== "object") return problems;
  const hints = [];
  if (userExperience && EXPERIENCE_PROCESS.some((field) => !Object.hasOwn(entry, field))) hints.push(PROCESS_HINT);
  if (kind === "experience" && !relayed && RELAY_FIELDS.some((field) => Object.hasOwn(entry, field))) hints.push(RELAY_HINT);
  if (Object.hasOwn(entry, "audiences")) hints.push(AUDIENCES_HINT);
  const closed = team || ["issue", "suggestion", "guide"].includes(kind);
  if (Array.isArray(entry.product) && entry.product.includes("general") && (closed || entry.product.length > 1)) hints.push(GENERAL_HINT);
  return [...hints, ...problems];
}

// 拒收原因写进日志前，去掉里面引用的投稿原文：行内代码、链接地址、对方自己起的字段名
export function loggable(reasons) {
  return reasons.flatMap((reason) => {
    if (reason.startsWith("link not allowed: ")) return ["link not allowed"];
    if (reason.startsWith("inline code may only hold ")) return ["inline code that is not an identifier"];
    if (reason.endsWith(" does not match additional properties schema.")) return [`${reason.split(": ", 1)[0]}: a field outside the schema`];
    // 同一个多余字段的第二条报错，位置里带着字段名
    if (reason.endsWith(": False boolean schema.")) return [];
    return [reason];
  });
}
