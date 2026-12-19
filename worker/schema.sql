-- 内部队列：审核通过、等团队看过再决定是否公开的投稿。text 是拼好的条目全文，path 是它在仓库里该放的位置
CREATE TABLE IF NOT EXISTS queue (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title_key TEXT NOT NULL UNIQUE,
  submission_hash TEXT NOT NULL,
  path TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- 安装报到：每个安装编号一行。source 是渠道清单里的代号，只记第一次；kol 是来源为 kol 时推荐人的名字。
-- 时间都是 Unix 秒，checkins 是这个编号一共报到过几次
CREATE TABLE IF NOT EXISTS installs (
  install_id TEXT PRIMARY KEY,
  source TEXT NOT NULL,
  kol TEXT,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  checkins INTEGER NOT NULL
);

-- 条目登记表：云函数查重和识别重发的依据。仓库是发布的地方，这张表每小时照网站索引对一次
CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  -- 标题小写后的值。库的校验不允许两条条目标题相同，这里用唯一约束保证
  title_key TEXT NOT NULL UNIQUE,
  error_codes TEXT NOT NULL,
  keywords TEXT NOT NULL,
  -- 投稿原文的指纹，只有经云函数发布的条目才有，用来认出同一份稿的重发
  submission_hash TEXT,
  created_at INTEGER NOT NULL
);
