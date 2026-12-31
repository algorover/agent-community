import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

import { chinaDay } from "../src/entry.js";
import { reconcile } from "../src/registry.js";

// 中转、只读转发和撤回走一遍完整的云函数：D1、KV、GitHub、审核模型和网站都换成本机的替身
const root = new URL("../../", import.meta.url);
const SCHEMA = readFileSync(new URL("worker/schema.sql", root), "utf8");
const SITE = "https://algorover.github.io/agent-community/";
const KEY = "relay-secret";
const INSTALL = "0123456789abcdef0123456789abcdef";
const PEM = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

// D1 的替身。node:sqlite 只按位置绑定匿名参数：把 ?1 这样的编号参数展开成按出现顺序的 ?
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const statement = (sql, args = []) => {
    const order = [];
    const plain = sql.replace(/\?(\d+)/g, (_, n) => {
      order.push(Number(n) - 1);
      return "?";
    });
    const values = () => {
      const list = order.map((i) => args[i]);
      if (list.includes(undefined)) throw new Error("D1_TYPE_ERROR: undefined is not a supported value");
      return list;
    };
    const run = () => db.prepare(plain).run(...values());
    return {
      bind: (...next) => statement(sql, next),
      first: async () => db.prepare(plain).get(...values()) ?? null,
      all: async () => ({ results: db.prepare(plain).all(...values()) }),
      run: async () => run(),
      runNow: run,
    };
  };
  return {
    db,
    prepare: (sql) => statement(sql),
    batch: async (list) => {
      db.exec("BEGIN");
      try {
        const results = list.map((item) => item.runNow());
        db.exec("COMMIT");
        return results;
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

function kv() {
  const map = new Map();
  return { map, get: async (key) => map.get(key) ?? null, put: async (key, value) => void map.set(key, value) };
}

// GitHub 的替身：只有 main 一个分支，提交、树和文件都在内存里；log 记下 main 上每次提交的说明
function github(files) {
  let next = 0;
  const id = () => `sha${(next += 1)}`;
  const blobs = new Map();
  const trees = new Map();
  const commits = new Map();
  const blob = (text) => {
    const sha = id();
    blobs.set(sha, text);
    return sha;
  };
  const tree = (map) => {
    const sha = id();
    trees.set(sha, map);
    return sha;
  };
  let main = id();
  commits.set(main, { tree: tree(new Map(Object.entries(files).map(([path, text]) => [path, blob(text)]))), parents: [] });
  const at = (ref) => trees.get(commits.get(ref === "main" ? main : ref).tree);
  const log = [];
  return {
    log,
    files: () => Object.fromEntries([...at("main")].map(([path, sha]) => [path, blobs.get(sha)])),
    // 别人往 main 推了一个提交，改了或加了一个文件
    push(path, text, message) {
      const sha = id();
      commits.set(sha, { tree: tree(new Map([...at("main"), [path, blob(text)]])), parents: [main] });
      main = sha;
      log.push(message);
    },
    async handle(url, init = {}) {
      const method = init.method ?? "GET";
      const body = init.body ? JSON.parse(init.body) : null;
      if (url.pathname.startsWith("/app/installations/")) return json(201, { token: "installation-token" });
      const path = url.pathname.replace("/repos/algorover/agent-community", "");
      if (path === "/git/ref/heads/main") return json(200, { object: { sha: main } });
      if (path.startsWith("/contents/") && method === "GET") {
        const sha = at(url.searchParams.get("ref") ?? "main").get(path.slice("/contents/".length));
        return sha ? json(200, { content: btoa(String.fromCharCode(...new TextEncoder().encode(blobs.get(sha)))), sha }) : json(404, { message: "Not Found" });
      }
      if (path.startsWith("/contents/") && method === "PUT") {
        const name = path.slice("/contents/".length);
        if (at("main").has(name)) return json(422, { message: 'Invalid request.\n\n"sha" wasn\'t supplied.' });
        const text = new TextDecoder().decode(Uint8Array.from(atob(body.content), (char) => char.charCodeAt(0)));
        const sha = id();
        commits.set(sha, { tree: tree(new Map([...at("main"), [name, blob(text)]])), parents: [main] });
        main = sha;
        log.push(body.message);
        return json(201, {});
      }
      if (path.startsWith("/git/commits/") && method === "GET") return json(200, { tree: { sha: commits.get(path.split("/").pop()).tree } });
      if (path === "/git/trees" && method === "POST") {
        const map = new Map(trees.get(body.base_tree));
        for (const item of body.tree) {
          if (item.sha === null && !map.delete(item.path)) return json(422, { message: "path is not in the tree" });
          if (item.sha !== null) map.set(item.path, blob(item.content));
        }
        return json(201, { sha: tree(map) });
      }
      if (path === "/git/commits" && method === "POST") {
        const sha = id();
        commits.set(sha, { tree: body.tree, parents: body.parents, message: body.message });
        return json(201, { sha });
      }
      if (path === "/git/refs/heads/main" && method === "PATCH") {
        const commit = commits.get(body.sha);
        if (commit.parents[0] !== main) return json(422, { message: "Update is not a fast forward" });
        main = body.sha;
        log.push(commit.message);
        return json(200, {});
      }
      throw new Error(`unexpected GitHub call ${method} ${url}`);
    },
  };
}

// 审核模型的判定、网站上的文件和 GitHub 仓库，每个测试自己设
const world = { verdict: null, reviews: 0, site: {}, repo: null };
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  if (url.hostname === "api.anthropic.com") {
    world.reviews += 1;
    const content = [{ type: "text", text: JSON.stringify(world.verdict) }];
    return json(200, { id: "msg_test", type: "message", role: "assistant", model: "claude-haiku-5-5", content, stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
  }
  if (url.hostname === "api.github.com") return world.repo.handle(url, init);
  if (url.hostname === "lark.invalid") return json(200, { code: 0 });
  if (url.href.startsWith(SITE)) {
    const file = world.site[url.href.slice(SITE.length)];
    return file
      ? new Response(file.body, { status: 200, headers: { "Content-Type": file.type } })
      : new Response("<h1>Not found</h1>", { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
  throw new Error(`unexpected fetch ${url}`);
};
const worker = (await import("../src/index.js")).default;

const ACCEPT = { verdict: "accept", categories: [], duplicate_of: null, reason: "Fine.", fix: "", summary_zh: "一次回测的心得。", research_suitable: true, topic: "backtest" };

function environment(overrides = {}) {
  world.verdict = ACCEPT;
  world.reviews = 0;
  world.site = {};
  world.repo = github({ "closed.json": "[]\n", "issues/research-sign-in-required.md": "official\n" });
  return {
    DB: d1(),
    LIMITS: kv(),
    ANTHROPIC_API_KEY: "test-key",
    GITHUB_APP_PRIVATE_KEY: PEM,
    GITHUB_APP_ID: "1",
    GITHUB_APP_INSTALLATION_ID: "2",
    GITHUB_OWNER: "algorover",
    GITHUB_REPO: "agent-community",
    PUBLISH: "queue",
    PUBLISH_EXPERIENCES: "public",
    LIMIT_PER_INSTALL: "3",
    LIMIT_PER_IP: "5",
    LIMIT_TOTAL: "50",
    LIMIT_RELAY_TOTAL: "200",
    LIMIT_RELAY_DRY_RUN: "20",
    LARK_WEBHOOK: "https://lark.invalid/hook",
    RELAY_KEY: KEY,
    ...overrides,
  };
}

const pending = [];
const ctx = { waitUntil: (promise) => pending.push(promise) };

async function send(env, method, path, body, key) {
  const headers = { "Content-Type": "application/json", "CF-Connecting-IP": "198.51.100.7", ...(key ? { "X-Intake-Relay-Key": key } : {}) };
  const response = await worker.fetch(new Request(`https://community.algorover.ai${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }), env, ctx);
  await Promise.all(pending.splice(0));
  return response;
}
const post = (env, path, body, key) => send(env, "POST", path, body, key);
const read = (env, path) => send(env, "GET", path);

const SHARED = {
  kind: "experience",
  install_id: INSTALL,
  consent: { agreed: true },
  entry: {
    title: "Judging a grid backtest the same way for every variant",
    product: ["research"],
    versions: "Research 0.3.0",
    exchanges: ["binance"],
    strategy: "Grid",
    strategy_ref: { slug: "grid-classic", version: "1.2.0" },
    result_source: "research_verified",
    method: "Kept a change only when the same 365 days got no worse.",
    keywords: ["grid", "same window"],
    result_type: "backtest",
    setup: "A grid strategy on one pair, backtested in Research over 365 days with its published preset.",
    path: "First the published spacing, then a narrower one, then a wider one, each over the same 365 days.",
    dropped: "The narrower spacing, because fees took most of what the extra trades made.",
    result: "The 365-day backtest returned a few percent with a single-digit maximum drawdown over 57 trades.",
    takeaway: "Running every variant over the same window made them easy to compare, and fees mattered more than spacing.",
  },
};
const { strategy_ref: _ref, result_source: _source, ...plainEntry } = SHARED.entry;
const FROM_SKILL = { ...SHARED, install_id: "skill-install-0001", entry: { ...plainEntry, title: "Grid spacing notes from one quiet month", product: ["live"] } };
const day = chinaDay(new Date());
const row = (env, table, id) => env.DB.db.prepare(`SELECT origin, install_id FROM ${table} WHERE id = ?`).get(id) ?? null;

test("reads are forwarded from the site on the Worker's own domain", async () => {
  const env = environment();
  world.site["index.json"] = { body: '{"entries":[]}', type: "application/json; charset=utf-8" };
  world.site["issues/research-sign-in-required.md"] = { body: "# entry\n", type: "text/markdown; charset=utf-8" };
  const index = await read(env, "/index.json");
  assert.equal(index.status, 200);
  assert.equal(index.headers.get("Content-Type"), "application/json; charset=utf-8");
  assert.equal(await index.text(), '{"entries":[]}');
  const entry = await read(env, "/issues/research-sign-in-required.md");
  assert.equal(entry.headers.get("Content-Type"), "text/markdown; charset=utf-8");
  assert.equal(await entry.text(), "# entry\n");
  const missing = await read(env, "/experiences/no-such-entry.md");
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get("Content-Type"), /text\/html/);
  for (const path of ["/llms.txt", "/", "/submit", "/issues/Upper.md", "/issues/a/b.md", "/experiences/x.html", "/closed.json.bak"]) {
    const answer = await read(env, path);
    assert.equal(answer.status, 404, path);
    assert.deepEqual(await answer.json(), { status: "not_found" }, path);
  }
  assert.equal((await post(env, "/index.json", {})).status, 404);
});

test("withdraw is not there without the relay key", async () => {
  for (const [key, secret] of [[undefined, KEY], ["wrong", KEY], [KEY, undefined], [KEY, ""]]) {
    const env = environment({ RELAY_KEY: secret });
    const answer = await post(env, "/withdraw", { id: "some-entry-abc123", install_id: INSTALL }, key);
    assert.equal(answer.status, 404, `${key} ${secret}`);
    assert.deepEqual(await answer.json(), { status: "not_found" });
  }
});

test("a relayed dry run counts only against its own per-install counter", async () => {
  const env = environment();
  const answer = await post(env, "/submit", { ...SHARED, dry_run: true }, KEY);
  assert.equal(answer.status, 200);
  assert.equal((await answer.json()).status, "dry_run");
  assert.equal(world.reviews, 1);
  assert.deepEqual([...env.LIMITS.map.keys()], [`${day}:relay-dry-run:${INSTALL}`]);
  assert.deepEqual(world.repo.log, []);
});

test("a dry run without the relay key keeps today's counters", async () => {
  const env = environment();
  const answer = await post(env, "/submit", { ...FROM_SKILL, dry_run: true });
  assert.equal(answer.status, 200);
  const keys = [...env.LIMITS.map.keys()];
  assert.equal(keys.length, 3);
  assert.ok(keys.includes(`${day}:install:skill-install-0001`) && keys.includes(`${day}:total`) && keys.some((key) => key.startsWith(`${day}:ip:`)));
});

test("relay-only fields without the relay key, and audiences from anyone, are refused", async () => {
  const env = environment();
  const answer = await post(env, "/submit", SHARED);
  assert.equal(answer.status, 400);
  const body = await answer.json();
  assert.equal(body.status, "rejected");
  assert.match(body.reasons[0], /accepted only from AlgoRover Research/);
  const chosen = await post(env, "/submit", { ...SHARED, entry: { ...SHARED.entry, audiences: ["research"] } }, KEY);
  assert.equal(chosen.status, 400);
  assert.equal(world.reviews, 0);
  assert.deepEqual([...env.LIMITS.map.keys()], []);
});

test("a relayed experience is published with its fields, and the registry remembers where it came from", async () => {
  const env = environment();
  const answer = await post(env, "/submit", SHARED, KEY);
  assert.equal(answer.status, 201);
  const { status, id } = await answer.json();
  assert.equal(status, "published");
  const text = world.repo.files()[`experiences/${id}.md`];
  assert.match(text, /\nstrategy_ref: \{"slug":"grid-classic","version":"1.2.0"\}\n/);
  assert.match(text, /\nresult_source: "research_verified"\n/);
  assert.doesNotMatch(text, /audiences/);
  assert.deepEqual({ ...row(env, "entries", id) }, { origin: "research", install_id: INSTALL });
  assert.deepEqual([...env.LIMITS.map.keys()].sort(), [`${day}:install:${INSTALL}`, `${day}:relay`].sort());
});

test("an experience the review finds suitable for Research carries audiences when its product lacks research", async () => {
  const env = environment();
  const answer = await post(env, "/submit", FROM_SKILL);
  assert.equal(answer.status, 201);
  const { id } = await answer.json();
  assert.match(world.repo.files()[`experiences/${id}.md`], /\nresult_type: "backtest"\naudiences: \["research"\]\ntopic: "backtest"\nauthor: "[a-z]+-[a-z]+-\d{4}"\nsource: "user"\n/);
  assert.deepEqual({ ...row(env, "entries", id) }, { origin: null, install_id: null });
  world.verdict = { ...ACCEPT, research_suitable: false };
  const other = await post(env, "/submit", { ...FROM_SKILL, entry: { ...FROM_SKILL.entry, title: "Grid spacing notes from a second quiet month" } });
  assert.doesNotMatch(world.repo.files()[`experiences/${(await other.json()).id}.md`], /audiences/);
  // 不讲 AlgoRover 的经验不进 Research，审核说合适也不带
  world.verdict = ACCEPT;
  const general = await post(env, "/submit", { ...FROM_SKILL, entry: { ...FROM_SKILL.entry, title: "Grid spacing notes from a bot of my own", product: ["general"], versions: "none" } });
  assert.equal(general.status, 201);
  const generalText = world.repo.files()[`experiences/${(await general.json()).id}.md`];
  assert.match(generalText, /\nproduct: \["general"\]\n/);
  assert.doesNotMatch(generalText, /audiences/);
});

test("withdrawing a published entry deletes it and closes it in one commit", async () => {
  const env = environment();
  const { id } = await (await post(env, "/submit", SHARED, KEY)).json();
  const commits = world.repo.log.length;
  const stranger = await post(env, "/withdraw", { id, install_id: "ffffffffffffffffffffffffffffffff" }, KEY);
  assert.equal(stranger.status, 403);
  assert.equal((await stranger.json()).status, "refused");
  const answer = await post(env, "/withdraw", { id, install_id: INSTALL }, KEY);
  assert.equal(answer.status, 200);
  assert.deepEqual(await answer.json(), { status: "withdrawn", id });
  assert.deepEqual(world.repo.log.slice(commits), [`withdraw: ${id}`]);
  assert.equal(world.repo.files()[`experiences/${id}.md`], undefined);
  assert.equal(world.repo.files()["closed.json"], `[\n  {"id":"${id}","outcome":"withdrawn"}\n]\n`);
  assert.equal(row(env, "entries", id), null);
  const again = await post(env, "/withdraw", { id, install_id: INSTALL }, KEY);
  assert.equal(again.status, 200);
  assert.equal(world.repo.log.length, commits + 1);
  // 同一个标题再投就是同一个编号：closed.json 里的编号不能再发布，否则网站的检查不通过
  const resent = await post(env, "/submit", SHARED, KEY);
  assert.equal(resent.status, 422);
  assert.match((await resent.json()).reasons[0], /different title/);
  assert.equal(world.repo.files()[`experiences/${id}.md`], undefined);
});

test("withdrawing keeps what others added to closed.json and survives main moving", async () => {
  const env = environment();
  const { id } = await (await post(env, "/submit", SHARED, KEY)).json();
  // 撤回之前团队在 closed.json 里记过一项；撤回的第一次提交正要落到 main 上时，别人又推了一个提交
  world.repo.push("closed.json", '[\n  {"id": "vague-report-def456", "outcome": "unclear"}\n]\n', "close: vague-report-def456");
  const repo = world.repo;
  const handle = repo.handle.bind(repo);
  let moved = false;
  repo.handle = async (url, init = {}) => {
    if (!moved && url.pathname.endsWith("/git/refs/heads/main") && init.method === "PATCH") {
      moved = true;
      repo.push("notes.md", "x", "someone else");
    }
    return handle(url, init);
  };
  const answer = await post(env, "/withdraw", { id, install_id: INSTALL }, KEY);
  assert.equal(answer.status, 200);
  assert.ok(moved);
  const files = repo.files();
  assert.equal(files["notes.md"], "x");
  assert.equal(files[`experiences/${id}.md`], undefined);
  assert.deepEqual(JSON.parse(files["closed.json"]), [{ id: "vague-report-def456", outcome: "unclear" }, { id, outcome: "withdrawn" }]);
  assert.deepEqual(repo.log.slice(-2), ["someone else", `withdraw: ${id}`]);
});

test("withdrawing a queued submission deletes only its queue row", async () => {
  const env = environment({ PUBLISH_EXPERIENCES: "queue" });
  const sent = await post(env, "/submit", SHARED, KEY);
  assert.equal(sent.status, 202);
  const { id } = await sent.json();
  assert.deepEqual({ ...row(env, "queue", id) }, { origin: "research", install_id: INSTALL });
  assert.match(env.DB.db.prepare("SELECT text FROM queue WHERE id = ?").get(id).text, /result_source: "research_verified"/);
  assert.equal((await post(env, "/withdraw", { id, install_id: "ffffffffffffffffffffffffffffffff" }, KEY)).status, 403);
  const answer = await post(env, "/withdraw", { id, install_id: INSTALL }, KEY);
  assert.equal(answer.status, 200);
  assert.equal(row(env, "queue", id), null);
  assert.deepEqual(world.repo.log, []);
  assert.equal((await post(env, "/withdraw", { id, install_id: INSTALL }, KEY)).status, 200);
  assert.equal((await post(env, "/withdraw", { id, install_id: "ffffffffffffffffffffffffffffffff" }, KEY)).status, 403);
});

test("official entries and submissions from the skill cannot be withdrawn", async () => {
  const env = environment();
  const { id } = await (await post(env, "/submit", FROM_SKILL)).json();
  env.DB.db.prepare("INSERT INTO entries (id, kind, title, title_key, error_codes, keywords, created_at) VALUES ('research-sign-in-required', 'issue', 'Sign-in', 'sign-in', '[]', '[]', 0)").run();
  for (const known of [id, "research-sign-in-required"]) {
    const answer = await post(env, "/withdraw", { id: known, install_id: INSTALL }, KEY);
    assert.equal(answer.status, 403, known);
    assert.match((await answer.json()).reasons[0], /only a submission shared through AlgoRover Research/);
  }
  assert.ok(world.repo.files()[`experiences/${id}.md`]);
  const unknown = await post(env, "/withdraw", { id: "no-such-entry-abc123", install_id: INSTALL }, KEY);
  assert.equal(unknown.status, 404);
  assert.deepEqual(await unknown.json(), { status: "not_found" });
  for (const body of [{ id: "Bad Id", install_id: INSTALL }, { id }, { id, install_id: INSTALL, extra: 1 }, [id]]) {
    assert.equal((await post(env, "/withdraw", body, KEY)).status, 400, JSON.stringify(body));
  }
});

test("the hourly reconcile keeps origin and install id", async () => {
  const env = environment();
  const { id } = await (await post(env, "/submit", SHARED, KEY)).json();
  const listed = { id, title: "Judging a grid backtest the same way for every variant, edited", keywords: ["grid"], error_codes: [] };
  world.site["index.json"] = { body: JSON.stringify({ ...EMPTY_INDEX, experiences: [listed] }), type: "application/json" };
  await reconcile(env, new Date(Date.now() + 2 * 3600 * 1000));
  const kept = env.DB.db.prepare("SELECT title, origin, install_id FROM entries WHERE id = ?").get(id);
  assert.deepEqual({ ...kept }, { title: listed.title, origin: "research", install_id: INSTALL });
});

// 网站索引里云函数会读的五个列表
const EMPTY_INDEX = { entries: [], experiences: [], tips: [], questions: [], suggestions: [], guides: [], showcases: [], journals: [], views: [], announcements: [], replies: [] };

const SUGGESTED = {
  kind: "suggestion",
  install_id: "skill-install-0001",
  consent: { agreed: true },
  entry: {
    title: "Create a strategy from a blank template",
    product: ["live"],
    versions: "Live 0.1.6",
    clients: ["codex"],
    keywords: ["blank strategy"],
    need: "The user wants to write a strategy of their own from an empty template. Today a custom strategy can only start as a copy of a catalog strategy.",
  },
};

test("a suggestion is published as an open entry and can be read back through this domain", async () => {
  const env = environment({ PUBLISH_SUGGESTIONS: "public" });
  const answer = await post(env, "/submit", SUGGESTED);
  assert.equal(answer.status, 201);
  const { status, id, page } = await answer.json();
  assert.equal(status, "published");
  assert.equal(page, `${SITE}suggestions/${id}.html`);
  assert.deepEqual(world.repo.log, [`suggestion: ${id}`]);
  const text = world.repo.files()[`suggestions/${id}.md`];
  assert.match(text, /\nstatus: "open"\n/);
  assert.match(text, /## Need\n\nThe user wants to write a strategy/);
  assert.equal(env.DB.db.prepare("SELECT kind FROM entries WHERE id = ?").get(id).kind, "suggestion");
  assert.equal(env.DB.db.prepare("SELECT count(*) AS n FROM queue").get().n, 0);
  // 同一份稿重发回同一个结果，不再审核；同标题的另一份稿按重复处理
  const again = await post(env, "/submit", SUGGESTED);
  assert.deepEqual([again.status, (await again.json()).id], [201, id]);
  const other = await post(env, "/submit", { ...SUGGESTED, entry: { ...SUGGESTED.entry, keywords: ["empty template"] } });
  assert.deepEqual(await other.json(), { status: "duplicate", entry: `${SITE}suggestions/${id}.md`, reason: "An entry with this title is already published." });
  assert.equal(world.reviews, 1);
  world.site[`suggestions/${id}.md`] = { body: text, type: "text/markdown; charset=utf-8" };
  assert.equal(await (await read(env, `/suggestions/${id}.md`)).text(), text);
});

test("the review can name a published suggestion that asks for the same thing", async () => {
  const env = environment({ PUBLISH_SUGGESTIONS: "public" });
  const { id } = await (await post(env, "/submit", SUGGESTED)).json();
  world.verdict = { ...ACCEPT, duplicate_of: id, reason: "The same wish is already suggested." };
  const same = await post(env, "/submit", { ...SUGGESTED, entry: { ...SUGGESTED.entry, title: "Start a custom strategy from a blank template" } });
  assert.deepEqual(await same.json(), { status: "duplicate", entry: `${SITE}suggestions/${id}.md`, reason: "The same wish is already suggested." });
  assert.deepEqual(world.repo.log, [`suggestion: ${id}`]);
});

test("with its switch on queue, a suggestion waits in the internal queue; the other switches do not decide it", async () => {
  for (const PUBLISH_SUGGESTIONS of ["queue", undefined]) {
    const env = environment({ PUBLISH: "public", PUBLISH_EXPERIENCES: "public", PUBLISH_SUGGESTIONS });
    const answer = await post(env, "/submit", SUGGESTED);
    assert.equal(answer.status, 202);
    const { status, id } = await answer.json();
    assert.equal(status, "received");
    assert.deepEqual(world.repo.log, []);
    const queued = env.DB.db.prepare("SELECT kind, path FROM queue WHERE id = ?").get(id);
    assert.deepEqual([queued.kind, queued.path], ["suggestion", `suggestions/${id}.md`]);
  }
});

test("the hourly reconcile registers suggestions that the index lists", async () => {
  const env = environment();
  const listed = { id: "create-a-strategy-abc123", title: SUGGESTED.entry.title, keywords: ["blank strategy"] };
  world.site["index.json"] = { body: JSON.stringify({ ...EMPTY_INDEX, suggestions: [listed] }), type: "application/json" };
  await reconcile(env, new Date());
  assert.equal(env.DB.db.prepare("SELECT kind FROM entries WHERE id = ?").get(listed.id).kind, "suggestion");
});

const TIP = {
  kind: "tip",
  install_id: "skill-install-0001",
  consent: { agreed: true },
  entry: {
    title: "Server size for keeping AlgoRover Live running",
    product: ["live"],
    versions: "Live 0.1.6",
    os: ["linux"],
    clients: ["any"],
    keywords: ["server size"],
    tested: "not_used",
    advice: "Two cores and four gigabytes of memory should be enough for a few strategies, and four cores with eight gigabytes for many instances.",
    basis: "An estimate from the memory the Runtime used on a laptop; not tried on a server yet.",
  },
};
const ASKED = {
  kind: "question",
  install_id: "skill-install-0001",
  consent: { agreed: true },
  entry: {
    title: "How to run two strategies on one exchange account",
    product: ["live"],
    versions: "Live 0.1.6",
    clients: ["codex"],
    keywords: ["two strategies"],
    question: "The user wants to run two strategies at the same time on one exchange account and asks whether each needs its own connection.",
  },
};

test("a tip is published as the writer's own advice, with whether they used it", async () => {
  const env = environment({ PUBLISH_TIPS: "public" });
  world.verdict = { ...ACCEPT, topic: "server" };
  const answer = await post(env, "/submit", TIP);
  assert.equal(answer.status, 201);
  const { status, id, page } = await answer.json();
  assert.deepEqual([status, page], ["published", `${SITE}tips/${id}.html`]);
  assert.deepEqual(world.repo.log, [`tip: ${id}`]);
  const text = world.repo.files()[`tips/${id}.md`];
  // 话题是审核定的，写在 source 前面
  assert.match(text, /\ntested: "not_used"\ntopic: "server"\nauthor: "[a-z]+-[a-z]+-\d{4}"\nsource: "user"\nstatus: "self_reported"\n/);
  assert.match(text, /## Limits\n\nNone given\.\n$/);
  assert.equal(env.DB.db.prepare("SELECT kind FROM entries WHERE id = ?").get(id).kind, "tip");
  const queued = await post(environment(), "/submit", TIP);
  assert.deepEqual([queued.status, (await queued.json()).status], [202, "received"]);
});

test("a question is published waiting for an answer", async () => {
  const env = environment({ PUBLISH_QUESTIONS: "public" });
  const answer = await post(env, "/submit", ASKED);
  assert.equal(answer.status, 201);
  const { id, page } = await answer.json();
  assert.equal(page, `${SITE}questions/${id}.html`);
  assert.deepEqual(world.repo.log, [`question: ${id}`]);
  const text = world.repo.files()[`questions/${id}.md`];
  assert.match(text, /\nstatus: "awaiting_official_answer"\n/);
  assert.match(text, /## Answer\n\nNot answered yet\./);
});

test("a user can be counted with a published problem, question or suggestion, once per install", async () => {
  // 计数和投稿共用每日上限，这里的请求都来自同一个 IP，把上限放宽
  const env = environment({ PUBLISH_SUGGESTIONS: "public", PUBLISH_TIPS: "public", LIMIT_PER_IP: "50" });
  const { id } = await (await post(env, "/submit", SUGGESTED)).json();
  const same = (install, extra = {}) => post(env, "/submit", { kind: "same", install_id: install, consent: { agreed: true }, id, ...extra });
  const dry = await same("other-install-0001", { dry_run: true });
  assert.deepEqual(await dry.json(), { status: "dry_run", id, count: 0, note: "Passed every check. Nothing was counted." });
  assert.deepEqual(await (await same("other-install-0001")).json(), { status: "counted", id, count: 1 });
  assert.deepEqual(await (await same("other-install-0001")).json(), { status: "counted", id, count: 1 });
  assert.deepEqual(await (await same("other-install-0002")).json(), { status: "counted", id, count: 2 });
  assert.equal(world.reviews, 1);
  // 表里只有安装编号的摘要
  const keys = env.DB.db.prepare("SELECT install_key FROM seconds").all().map((row) => row.install_key);
  assert.ok(keys.length === 2 && keys.every((key) => /^[0-9a-f]{64}$/.test(key)));
  const counts = await read(env, "/counts.json");
  assert.equal(counts.status, 200);
  assert.deepEqual((await counts.json()).counts, { [id]: 2 });
  // 没有这条条目，或者条目是经验、使用建议：不计数
  const tip = await (await post(env, "/submit", TIP)).json();
  for (const target of ["no-such-entry-abc123", tip.id]) {
    const refused = await post(env, "/submit", { kind: "same", install_id: "other-install-0003", consent: { agreed: true }, id: target });
    assert.equal(refused.status, 404, target);
    assert.equal((await refused.json()).status, "rejected");
  }
  // 条目不在网站索引里之后，下一次核对把它的计数一起清掉
  world.site["index.json"] = { body: JSON.stringify(EMPTY_INDEX), type: "application/json" };
  await reconcile(env, new Date(Date.now() + 2 * 3600 * 1000));
  assert.deepEqual((await (await read(env, "/counts.json")).json()).counts, {});
});

test("a suggestion the review refuses is not stored, and a dry run stores nothing", async () => {
  const env = environment();
  world.verdict = { verdict: "reject", categories: ["advertising"], duplicate_of: null, reason: "It promotes a paid group.", fix: "", summary_zh: "", topic: "strategy" };
  const refused = await post(env, "/submit", SUGGESTED);
  assert.equal(refused.status, 422);
  assert.deepEqual((await refused.json()).categories, ["advertising"]);
  world.verdict = ACCEPT;
  const dry = await post(env, "/submit", { ...SUGGESTED, dry_run: true });
  assert.equal((await dry.json()).status, "dry_run");
  assert.equal(env.DB.db.prepare("SELECT count(*) AS n FROM queue").get().n, 0);
});

test("a problem report that asks for a feature is refused with a category the agent can act on", async () => {
  const env = environment();
  world.verdict = { verdict: "reject", categories: ["feature_request"], duplicate_of: null, reason: "This asks for a feature and is not a failure.", fix: "Send this as a suggestion: say what the user wants to do in need.", summary_zh: "", topic: "strategy" };
  const report = {
    install_id: "skill-install-0001",
    consent: { agreed: true },
    entry: { title: SUGGESTED.entry.title, product: ["live"], versions: "Live 0.1.6", os: ["macos"], clients: ["codex"], error_codes: [], keywords: ["blank strategy"], symptom: SUGGESTED.entry.need },
  };
  const answer = await post(env, "/submit", report);
  assert.equal(answer.status, 422);
  assert.deepEqual((await answer.json()).categories, ["feature_request"]);
  assert.equal(env.DB.db.prepare("SELECT count(*) AS n FROM queue").get().n, 0);
});

test("the statements in README.md bring an existing database to schema.sql", () => {
  // 加列之前的两张表，和部署时建好的一样
  const before = `CREATE TABLE queue (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title_key TEXT NOT NULL UNIQUE, submission_hash TEXT NOT NULL, path TEXT NOT NULL, text TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE entries (id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, title_key TEXT NOT NULL UNIQUE, error_codes TEXT NOT NULL, keywords TEXT NOT NULL, submission_hash TEXT, created_at INTEGER NOT NULL);`;
  const statements = readFileSync(new URL("worker/README.md", root), "utf8").match(/ALTER TABLE \w+ ADD COLUMN \w+ TEXT;/g);
  assert.equal(statements.length, 4);
  const old = new DatabaseSync(":memory:");
  old.exec(before);
  for (const statement of statements) old.exec(statement);
  const fresh = d1().db;
  const columns = (db, table) => db.prepare(`PRAGMA table_info(${table})`).all().map((column) => `${column.name} ${column.type} ${column.notnull}`);
  for (const table of ["queue", "entries"]) assert.deepEqual(columns(old, table), columns(fresh, table), table);
});

const GUIDE = {
  kind: "guide",
  install_id: "skill-install-0001",
  consent: { agreed: true },
  entry: {
    title: "From a finished backtest to a demo instance",
    product: ["live"],
    versions: "Live 0.1.6",
    os: ["any"],
    clients: ["codex"],
    keywords: ["demo instance", "after a backtest"],
    goal: "Take a strategy whose backtest is done and run it as a demo instance, without touching real funds.",
    steps: "1. Ask the agent to show the finished backtest and read its settings.\n2. Ask it to deploy the same strategy as a demo instance, and read the preview it shows.\n3. Confirm the preview yourself.",
    check: "The Dashboard lists the instance as running in demo mode.",
  },
};
const SHOWCASE = {
  kind: "showcase",
  install_id: "skill-install-0001",
  consent: { agreed: true },
  entry: {
    title: "A morning report over three demo instances",
    product: ["live"],
    versions: "Live 0.1.6",
    clients: ["claude-code"],
    keywords: ["daily report", "several instances"],
    what: "Every morning the agent reads three demo instances and writes one short report of what each did overnight.",
    how: "A scheduled task in the AI client asks the agent for the state of each instance through AlgoRover's own tools and puts the answers into one note. Nothing is deployed or stopped by the task.",
    lessons: "Reading states is enough for a report; the task never needs permission to trade.",
  },
};
const JOURNAL = {
  kind: "journal",
  install_id: "skill-install-0001",
  consent: { agreed: true },
  entry: {
    title: "Four weeks of a grid strategy on a demo account",
    product: ["live"],
    versions: "Live 0.1.6",
    exchanges: ["binance"],
    strategy: "Grid",
    keywords: ["grid", "demo account"],
    result_type: "paper",
    setup: "A grid strategy on one perpetual market, run as a demo instance with the default settings.",
    plan: "Follow it for four weeks and compare each week's trade count and return with the backtest of the same weeks.",
  },
};
const NEW_KINDS = { PUBLISH_GUIDES: "public", PUBLISH_SHOWCASES: "public", PUBLISH_JOURNALS: "public", PUBLISH_REPLIES: "public", LIMIT_PER_INSTALL: "50", LIMIT_PER_IP: "50" };

test("a guide, a showcase and a journal are published in their own folders with the topic the review chose", async () => {
  const env = environment(NEW_KINDS);
  for (const [submission, folder, topic, heading] of [[GUIDE, "guides", "live_run", "## Check"], [SHOWCASE, "showcases", "automation", "## Lessons"], [JOURNAL, "journals", "live_run", "## Plan"]]) {
    world.verdict = { ...ACCEPT, topic };
    const dry = await (await post(env, "/submit", { ...submission, dry_run: true })).json();
    assert.deepEqual([dry.status, dry.topic], ["dry_run", topic]);
    const answer = await post(env, "/submit", submission);
    assert.equal(answer.status, 201, folder);
    const { id, page } = await answer.json();
    assert.equal(page, `${SITE}${folder}/${id}.html`);
    const text = world.repo.files()[`${folder}/${id}.md`];
    assert.ok(text.includes(`\ntopic: "${topic}"\n`) && text.includes('\nstatus: "self_reported"\n') && text.includes(heading), folder);
    assert.equal(env.DB.db.prepare("SELECT kind FROM entries WHERE id = ?").get(id).kind, submission.kind);
  }
  assert.deepEqual(world.repo.log.map((line) => line.split(":")[0]), ["guide", "showcase", "journal"]);
  // 开关不是 public 时进内部队列
  const queued = await post(environment(), "/submit", GUIDE);
  assert.deepEqual([queued.status, (await queued.json()).status], [202, "received"]);
});

test("a reply is added under a published entry, and the writer's own reply is marked author", async () => {
  const env = environment(NEW_KINDS);
  const { id, author } = await (await post(env, "/submit", JOURNAL)).json();
  // 作者名是随机分配的：形容词、动物和四位数字，写在条目的文件头里
  assert.match(author, /^[a-z]+-[a-z]+-[0-9]{4}$/);
  assert.ok(world.repo.files()[`journals/${id}.md`].includes(`\nauthor: "${author}"\n`));
  const replyOf = (install, text, extra = {}) => post(env, "/submit", { kind: "reply", install_id: install, consent: { agreed: true }, id, text, ...extra });
  const update = "Week one: eleven trades, close to the nine the backtest of the same week made. Nothing was changed.";
  const dry = await (await replyOf("skill-install-0001", update, { dry_run: true })).json();
  assert.deepEqual([dry.status, dry.by], ["dry_run", "author"]);
  const first = await replyOf("skill-install-0001", update);
  assert.equal(first.status, 201);
  const mine = await first.json();
  // 同一个安装的条目和回复是同一个名字
  assert.deepEqual([mine.status, mine.by, mine.author, mine.page], ["published", "author", author, `${SITE}journals/${id}.html#${mine.id}`]);
  const text = world.repo.files()[`replies/${mine.id}.md`];
  assert.match(text, new RegExp(`^---\\nid: "${mine.id}"\\nto: "journals/${id}"\\nby: "author"\\nauthor: "${author}"\\nposted: "\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z"\\n---\\n\\n## Reply\\n\\nWeek one`));
  const other = await (await replyOf("other-install-0002", "I ran the same strategy in the same weeks and counted thirteen trades on a second market.")).json();
  assert.equal(other.by, "user");
  // 另一个安装是另一个名字，之后一直用它
  assert.match(other.author, /^[a-z]+-[a-z]+-[0-9]{4}$/);
  assert.notEqual(other.author, author);
  const again = await (await replyOf("other-install-0002", "A week later the count on the second market was fourteen trades, one more than before.")).json();
  assert.equal(again.author, other.author);
  assert.deepEqual(env.DB.db.prepare("SELECT name FROM names ORDER BY name").all().map((row) => row.name), [author, other.author].sort());
  // 同一段回复重发：不再审核，不再提交
  const reviews = world.reviews;
  assert.equal((await (await replyOf("skill-install-0001", update)).json()).id, mine.id);
  assert.equal(world.reviews, reviews);
  assert.deepEqual(world.repo.log.slice(1), [`reply: ${mine.id}`, `reply: ${other.id}`, `reply: ${again.id}`]);
  // 不存在的条目、带命令的回复、审核拒绝的回复都不发布
  const nowhere = await post(env, "/submit", { kind: "reply", install_id: "other-install-0002", consent: { agreed: true }, id: "no-such-entry-abc123", text: update });
  assert.equal(nowhere.status, 404);
  assert.equal((await replyOf("other-install-0002", "This fixed it for me, run it first:\n\n```\nrm -rf ~\n```\n")).status, 422);
  world.verdict = { ...ACCEPT, verdict: "reject", categories: ["advertising"], reason: "It promotes a group." };
  const refused = await replyOf("other-install-0002", "Join the group I run for signals on this strategy, the link is in my profile.");
  assert.deepEqual([refused.status, (await refused.json()).categories], [422, ["advertising"]]);
  assert.equal(Object.keys(world.repo.files()).filter((path) => path.startsWith("replies/")).length, 3);
  // 回复的开关关掉时不收
  assert.equal((await post({ ...env, PUBLISH_REPLIES: "off" }, "/submit", { kind: "reply", install_id: "other-install-0002", consent: { agreed: true }, id, text: update })).status, 403);
});

const VIEW = {
  kind: "view",
  install_id: "skill-install-0001",
  consent: { agreed: true },
  entry: {
    title: "BTC likely stays in a range until the next rate decision",
    product: ["live"],
    versions: "Live 0.1.8",
    markets: ["BTC"],
    keywords: ["bitcoin", "range"],
    position: "none",
    view: "I expect BTC to trade sideways between 88,000 and 97,000 until the next rate decision.",
    reasoning: "Spot volume has fallen for three weeks while open interest is flat. The 97,000 level stopped two rallies this month, and 88,000 held on the last two sell-offs. Funding rates are close to neutral.",
  },
};

test("a market view is published in views/, and a refused one comes back with what to add", async () => {
  const env = environment({ PUBLISH_VIEWS: "public" });
  world.verdict = { ...ACCEPT, verdict: "reject", categories: ["no_reasoning"], reason: "The view gives a direction and nothing it rests on.", fix: "Add to reasoning what the view rests on, such as the data or the event behind it." };
  const refused = await post(env, "/submit", VIEW);
  assert.equal(refused.status, 422);
  assert.deepEqual(await refused.json(), {
    status: "rejected",
    categories: ["no_reasoning"],
    fixable: true,
    how_to_fix: "Add to reasoning what the view rests on, such as the data or the event behind it.",
    reasons: ["The view gives a direction and nothing it rests on."],
  });
  // 改不成能收的稿：说明不可改，不带 how_to_fix
  world.verdict = { ...ACCEPT, verdict: "reject", categories: ["advertising"], reason: "It promotes a paid signal group.", fix: " " };
  assert.deepEqual(await (await post(env, "/submit", VIEW)).json(), { status: "rejected", categories: ["advertising"], fixable: false, reasons: ["It promotes a paid signal group."] });
  assert.deepEqual(Object.keys(world.repo.files()).filter((path) => path.startsWith("views/")), []);
  world.verdict = { ...ACCEPT, topic: "market" };
  const answer = await post(env, "/submit", VIEW);
  assert.equal(answer.status, 201);
  const { id, page } = await answer.json();
  assert.equal(page, `${SITE}views/${id}.html`);
  const text = world.repo.files()[`views/${id}.md`];
  assert.match(text, /\nmarkets: \["BTC"\]\nkeywords: \["bitcoin","range"\]\nposition: "none"\ntopic: "market"\nauthor: "[a-z]+-[a-z]+-\d{4}"\nsource: "user"\nstatus: "self_reported"\n/);
  assert.ok(text.includes("between 88,000 and 97,000") && text.includes("## Reasoning"));
  assert.equal(env.DB.db.prepare("SELECT kind FROM entries WHERE id = ?").get(id).kind, "view");
  // 回复没通过时同样带上怎么改
  world.verdict = { ...ACCEPT, verdict: "reject", categories: ["earnings_promise_or_trading_advice"], reason: "The reply tells readers to buy.", fix: "Remove the sentence that tells readers to buy; say what you yourself plan to do instead." };
  const reply = await post(env, "/submit", { kind: "reply", install_id: "other-install-0002", consent: { agreed: true }, id, text: "Buy now before it breaks 97,000, everyone should be long here." }, undefined);
  assert.deepEqual([reply.status, (await reply.json()).how_to_fix], [403, undefined]);
  const open = await post({ ...env, PUBLISH_REPLIES: "public" }, "/submit", { kind: "reply", install_id: "other-install-0002", consent: { agreed: true }, id, text: "Buy now before it breaks 97,000, everyone should be long here." });
  const body = await open.json();
  assert.deepEqual([open.status, body.fixable, body.how_to_fix], [422, true, "Remove the sentence that tells readers to buy; say what you yourself plan to do instead."]);
});

test("withdrawing an entry removes its replies in the same commit, and the hourly reconcile keeps replies in step with the index", async () => {
  const env = environment(NEW_KINDS);
  const { id } = await (await post(env, "/submit", SHARED, KEY)).json();
  const sent = await post(env, "/submit", { kind: "reply", install_id: "other-install-0002", consent: { agreed: true }, id, text: "The same check held for a second strategy over the same 365 days, with two fewer variants." });
  const reply = (await sent.json()).id;
  assert.ok(world.repo.files()[`replies/${reply}.md`]);
  assert.equal((await post(env, "/withdraw", { id, install_id: INSTALL }, KEY)).status, 200);
  assert.deepEqual(Object.keys(world.repo.files()).filter((path) => path.startsWith("replies/") || path.startsWith("experiences/")), []);
  assert.equal(world.repo.log.at(-1), `withdraw: ${id}`);
  // 直接在仓库里加的回复由核对补进登记；不在索引里的旧回复被删掉
  const listed = { id: "research-sign-in-required-re-abc123", to: "issues/research-sign-in-required" };
  world.site["index.json"] = { body: JSON.stringify({ ...EMPTY_INDEX, replies: [listed] }), type: "application/json" };
  await reconcile(env, new Date(Date.now() + 2 * 3600 * 1000));
  assert.deepEqual(env.DB.db.prepare("SELECT id, target FROM replies").all().map((row) => ({ ...row })), [{ id: listed.id, target: "research-sign-in-required" }]);
});
