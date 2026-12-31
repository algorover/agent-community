import spec from "../../schema/entries.json" with { type: "json" };
import names from "../../schema/names.json" with { type: "json" };

// 交给模型查重的候选最多这么多条
const MAX_CANDIDATES = 30;
// 登记表里比网站索引多出来的条目，过了这么久还不在索引里就删掉
const STALE_SECONDS = 3600;
const KINDS = {
  issue: "entries", experience: "experiences", tip: "tips", question: "questions", suggestion: "suggestions",
  guide: "guides", showcase: "showcases", journal: "journals", view: "views", announcement: "announcements",
};

// 和 tools/community.py 里「标题不能相同」的比较方式一致
export function titleKey(title) {
  return title.toLowerCase();
}

function words(text) {
  return new Set(text.toLowerCase().split(/[^a-z0-9_]+/).filter((word) => word.length >= 4));
}

function shared(left, right) {
  let count = 0;
  for (const item of left) if (right.has(item)) count += 1;
  return count;
}

// 「这个安装编号报过这个报错码」的记录名。经验分享没有报错码，不受这一条限制
export function reportedKeys(installId, entry) {
  return (entry.error_codes ?? []).filter((code) => code !== "any").map((code) => `reported:${installId}:${code}`);
}

// 从登记表里挑出可能和这份投稿重复的条目：报错码相同、关键词相同，或标题里有两个以上相同的词。
// 模型只在这些候选里判断是否重复，审核费用不随条目总数增长
export function candidates(entry, rows) {
  const codes = new Set((entry.error_codes ?? []).filter((code) => code !== "any"));
  const keywords = new Set(entry.keywords.map((keyword) => keyword.toLowerCase()));
  const title = words(entry.title);
  const scored = [];
  for (const row of rows) {
    const sameCodes = shared(row.error_codes.filter((code) => code !== "any"), codes);
    const sameKeywords = shared(row.keywords.map((keyword) => keyword.toLowerCase()), keywords);
    const sameWords = shared(words(row.title), title);
    if (sameCodes || sameKeywords || sameWords >= 2) {
      scored.push({ score: 100 * sameCodes + 10 * sameKeywords + sameWords, row });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, MAX_CANDIDATES).map(({ row }) => ({ id: row.id, title: row.title, error_codes: row.error_codes }));
}

export async function findByTitle(db, title) {
  return db.prepare("SELECT id, kind, submission_hash FROM entries WHERE title_key = ?1").bind(titleKey(title)).first();
}

export async function listKind(db, kind) {
  const { results } = await db.prepare("SELECT id, title, error_codes, keywords FROM entries WHERE kind = ?1").bind(kind).all();
  return results.map((row) => ({ ...row, error_codes: JSON.parse(row.error_codes), keywords: JSON.parse(row.keywords) }));
}

export async function findQueued(db, title) {
  return db.prepare("SELECT id, submission_hash FROM queue WHERE title_key = ?1").bind(titleKey(title)).first();
}

// 审核通过的投稿放进内部队列，等团队看。同标题的另一份稿已经在队列里时不覆盖。
// 经 Research 中转的稿记下来源 research 和安装编号，撤回时据此核对；其他稿这两列为空
export async function enqueue(db, kind, id, title, submissionHash, path, text, now, { origin = null, installId = null } = {}) {
  await db
    .prepare("INSERT OR IGNORE INTO queue (id, kind, title_key, submission_hash, path, text, created_at, origin, install_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)")
    .bind(id, kind, titleKey(title), submissionHash, path, text, Math.floor(now.getTime() / 1000), origin, installId)
    .run();
}

// 发布成功后登记。同标题的另一份稿已经登记时不覆盖。来源和安装编号同上
export async function record(db, kind, id, entry, submissionHash, now, { origin = null, installId = null } = {}) {
  await db
    .prepare("INSERT OR IGNORE INTO entries (id, kind, title, title_key, error_codes, keywords, submission_hash, created_at, origin, install_id) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)")
    .bind(id, kind, entry.title, titleKey(entry.title), JSON.stringify(entry.error_codes ?? []), JSON.stringify(entry.keywords), submissionHash, Math.floor(now.getTime() / 1000), origin, installId)
    .run();
}

// 撤回用：按编号查队列和登记表，带上来源和安装编号
export async function queuedById(db, id) {
  return db.prepare("SELECT id, kind, origin, install_id FROM queue WHERE id = ?1").bind(id).first();
}

export async function entryById(db, id) {
  return db.prepare("SELECT id, kind, title, origin, install_id FROM entries WHERE id = ?1").bind(id).first();
}

// 只删经中转来、安装编号一致的那一行
export async function dropQueued(db, id, installId) {
  await db.prepare("DELETE FROM queue WHERE id = ?1 AND origin = 'research' AND install_id = ?2").bind(id, installId).run();
}

export async function dropEntry(db, id) {
  await db.prepare("DELETE FROM entries WHERE id = ?1").bind(id).run();
}

// 「我也遇到」「我也需要」：一个安装对一条条目只算一次。installKey 是安装编号的摘要，表里不存编号本身。
// 返回这条条目现在的计数
export async function second(db, id, installKey, now) {
  await db.prepare("INSERT OR IGNORE INTO seconds (id, install_key, created_at) VALUES (?1, ?2, ?3)").bind(id, installKey, Math.floor(now.getTime() / 1000)).run();
  return secondCount(db, id);
}

export async function secondCount(db, id) {
  return (await db.prepare("SELECT count(*) AS count FROM seconds WHERE id = ?1").bind(id).first()).count;
}

// 经云函数发布的条目记下作者安装编号的摘要：作者自己的回复据此标为 author。表里不存编号本身
export async function recordOwner(db, id, installKey) {
  await db.prepare("INSERT OR IGNORE INTO owners (id, install_key) VALUES (?1, ?2)").bind(id, installKey).run();
}

export async function ownerKey(db, id) {
  return (await db.prepare("SELECT install_key FROM owners WHERE id = ?1").bind(id).first())?.install_key ?? null;
}

// 作者名：每个安装第一次发布时随机分配一个，之后一直用它。名字从固定词表里抽，用户不能自己起；
// 表里按安装编号的摘要存，不存编号本身。名字重了或同一个安装同时来两次时，插入被忽略，下一轮再读
const random = (count) => crypto.getRandomValues(new Uint32Array(1))[0] % count;
export async function nameFor(db, installKey) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const row = await db.prepare("SELECT name FROM names WHERE install_key = ?1").bind(installKey).first();
    if (row) return row.name;
    const name = `${names.adjectives[random(names.adjectives.length)]}-${names.animals[random(names.animals.length)]}-${1000 + random(9000)}`;
    await db.prepare("INSERT OR IGNORE INTO names (install_key, name) VALUES (?1, ?2)").bind(installKey, name).run();
  }
  throw new Error("could not assign an author name");
}

// 回复登记：哪条回复挂在哪条条目下。条目被撤回时一起删掉它的回复
export async function recordReply(db, id, target, now) {
  await db.prepare("INSERT OR IGNORE INTO replies (id, target, created_at) VALUES (?1, ?2, ?3)").bind(id, target, Math.floor(now.getTime() / 1000)).run();
}

export async function repliesTo(db, target) {
  const { results } = await db.prepare("SELECT id FROM replies WHERE target = ?1 ORDER BY id").bind(target).all();
  return results.map((row) => row.id);
}

// 每条条目的计数，多的在前
export async function allCounts(db) {
  const { results } = await db.prepare("SELECT id, count(*) AS count FROM seconds GROUP BY id ORDER BY count DESC, id").all();
  return Object.fromEntries(results.map((row) => [row.id, row.count]));
}

// 定时任务：照网站索引对一次登记表。补上直接在仓库里加的条目，更新改过的，删掉已经不在库里的。
// 网站比仓库晚一两分钟，刚登记的条目留着不删。来源和安装编号只在登记时写，这里不碰：撤回要靠它们
export async function reconcile(env, now) {
  const response = await fetch(`${spec.site.base_url}index.json`);
  if (!response.ok) throw new Error(`index.json answered ${response.status}`);
  const index = await response.json();
  const rows = Object.entries(KINDS).flatMap(([kind, list]) =>
    index[list].map((entry) => ({
      id: entry.id,
      kind,
      title: entry.title,
      title_key: titleKey(entry.title),
      error_codes: JSON.stringify(entry.error_codes ?? []),
      keywords: JSON.stringify(entry.keywords),
    })),
  );
  const seconds = Math.floor(now.getTime() / 1000);
  const published = JSON.stringify(rows);
  // 回复的 to 是「文件夹/编号」，登记表里只记编号
  const replies = JSON.stringify(index.replies.map((reply) => ({ id: reply.id, target: reply.to.split("/")[1] })));
  await env.DB.batch([
    env.DB
      .prepare(
        `DELETE FROM entries WHERE created_at < ?2
         AND id NOT IN (SELECT json_extract(value, '$.id') FROM json_each(?1))`,
      )
      .bind(published, seconds - STALE_SECONDS),
    env.DB
      .prepare(
        `INSERT INTO entries (id, kind, title, title_key, error_codes, keywords, created_at)
         SELECT json_extract(value, '$.id'), json_extract(value, '$.kind'), json_extract(value, '$.title'),
                json_extract(value, '$.title_key'), json_extract(value, '$.error_codes'), json_extract(value, '$.keywords'), ?2
         FROM json_each(?1) WHERE true
         ON CONFLICT(id) DO UPDATE SET title = excluded.title, title_key = excluded.title_key,
                error_codes = excluded.error_codes, keywords = excluded.keywords`,
      )
      .bind(published, seconds),
    // 条目不在库里了，它的计数也不留
    env.DB.prepare("DELETE FROM seconds WHERE id NOT IN (SELECT id FROM entries)"),
    // 还在内部队列里等团队的投稿，作者记录留着
    env.DB.prepare("DELETE FROM owners WHERE id NOT IN (SELECT id FROM entries) AND id NOT IN (SELECT id FROM queue)"),
    // 回复同样照索引对一次：补上直接在仓库里加的，删掉已经不在库里的
    env.DB
      .prepare("DELETE FROM replies WHERE created_at < ?2 AND id NOT IN (SELECT json_extract(value, '$.id') FROM json_each(?1))")
      .bind(replies, seconds - STALE_SECONDS),
    env.DB
      .prepare("INSERT OR IGNORE INTO replies (id, target, created_at) SELECT json_extract(value, '$.id'), json_extract(value, '$.target'), ?2 FROM json_each(?1)")
      .bind(replies, seconds),
  ]);
}
