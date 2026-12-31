-- 内部队列：审核通过、等团队看过再决定是否公开的投稿。text 是拼好的条目全文，path 是它在仓库里该放的位置
CREATE TABLE IF NOT EXISTS queue (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  title_key TEXT NOT NULL UNIQUE,
  submission_hash TEXT NOT NULL,
  path TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  -- 经 Research 中转的投稿是 research，同时记安装编号，撤回时核对；其他投稿两列都是空
  origin TEXT,
  install_id TEXT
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
  created_at INTEGER NOT NULL,
  -- 来源和安装编号，同队列表。每小时的核对不改这两列
  origin TEXT,
  install_id TEXT
);

-- 经云函数发布的条目的作者：安装编号的 SHA-256，不存编号本身。作者自己的回复据此标为 author
CREATE TABLE IF NOT EXISTS owners (
  id TEXT PRIMARY KEY,
  install_key TEXT NOT NULL
);

-- 作者名：每个安装一个随机分配的固定名字，显示在它发的条目和回复上。install_key 是安装编号的 SHA-256，不存编号本身
CREATE TABLE IF NOT EXISTS names (
  install_key TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

-- 回复登记：回复的编号和它所回复条目的编号。每小时照网站索引对一次
CREATE TABLE IF NOT EXISTS replies (
  id TEXT PRIMARY KEY,
  target TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- 「我也遇到」「我也需要」的计数：一个安装对一条已发布的条目只算一次。install_key 是安装编号的 SHA-256，不存编号本身
CREATE TABLE IF NOT EXISTS seconds (
  id TEXT NOT NULL,
  install_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (id, install_key)
);
