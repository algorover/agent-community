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
        product: fields.product,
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
        product: shared.product,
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
  team: new Validator(TEAM_NOTE, "2020-12"),
};

// 没写 kind 的投稿按问题上报处理；带 source team 的经验按团队策略介绍校验
export function submissionProblems(submission) {
  const kind = submission?.kind ?? "issue";
  if (!Object.hasOwn(validators, kind) || kind === "team") return ["kind must be issue or experience"];
  const team = kind === "experience" && Object.hasOwn(submission, "source");
  const result = validators[team ? "team" : kind].validate(submission);
  if (result.valid) return [];
  const problems = result.errors.map((error) => `${error.instanceLocation}: ${error.error}`);
  // 按旧规则写的经验稿没有过程这几项，校验器的原话看不出该补什么，前面加一句说明
  const entry = submission?.entry;
  const lacksProcess = kind === "experience" && !team && entry && typeof entry === "object" && EXPERIENCE_PROCESS.some((field) => !Object.hasOwn(entry, field));
  return lacksProcess ? [PROCESS_HINT, ...problems] : problems;
}

// 安装报到：只有安装编号、来源代号，来源是 kol 时另带推荐人的名字。代号不在清单里的记成 other，
// 清单改了不用等用户的技能更新。本机还没有安装编号时不带，由服务端生成：AI 自己编的编号不够随机，
// 2026-12-19 实测 7 次里有几次开头相同，不同用户撞号就会少算
const CHECKIN = {
  type: "object",
  additionalProperties: false,
  required: ["source"],
  properties: {
    install_id: SUBMISSION.properties.install_id,
    source: { type: "string", pattern: "^[a-z0-9]+(-[a-z0-9]+)*$", maxLength: 40 },
    kol: { type: "string", pattern: "^[\\p{L}\\p{N}][\\p{L}\\p{N} ._\\-]{0,59}$" },
    dry_run: { const: true },
  },
};
const checkinValidator = new Validator(CHECKIN, "2020-12");

export function checkinProblems(checkin) {
  const result = checkinValidator.validate(checkin);
  const problems = result.errors.map((error) => `${error.instanceLocation}: ${error.error}`);
  if (result.valid && Object.hasOwn(checkin, "kol") && checkin.source !== "kol") problems.push("kol is sent only with source kol");
  return problems;
}

// 来源代号归到清单里；清单外的一律记 other，kol 名字只在来源是 kol 时留下
export function checkinRecord(checkin) {
  const source = Object.hasOwn(spec.checkin.sources, checkin.source) ? checkin.source : "other";
  return { installId: checkin.install_id ?? `ar-${crypto.randomUUID()}`, source, kol: source === "kol" ? (checkin.kol ?? null) : null };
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
