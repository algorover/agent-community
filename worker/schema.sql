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
