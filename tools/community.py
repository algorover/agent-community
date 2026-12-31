import argparse
import datetime
import hashlib
import html
import json
import re
import shutil
import sys
from pathlib import Path

import frontmatter
import yaml
from jsonschema import Draft202012Validator
from markdown_it import MarkdownIt
from yamllint import linter
from yamllint.config import YamlLintConfig

ROOT = Path(__file__).resolve().parents[1]
SPEC = json.loads((ROOT / "schema/entries.json").read_text(encoding="utf-8"))
YAML_RULES = YamlLintConfig("rules: {key-duplicates: enable}")
# 不解析 HTML：正文里的标签一律当普通文字，再由下面的规则拒收
MARKDOWN = MarkdownIt("commonmark", {"html": False})
NAME = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*\.md")
# 行内代码只能是报错码、字段名、工具名这类标识，不能带空格，也就写不成命令
IDENTIFIER = re.compile(r"[A-Za-z0-9_.=:\-]+")
URL = re.compile(r"https?://[^\s<>)\]\"']+")
TAG = re.compile(r"<[A-Za-z/!]")
# 解析器不把这类地址当链接，会原样留在文字里，这里单独拒收
SCHEME = re.compile(r"\b(?:javascript|data|vbscript|file):", re.IGNORECASE)
SITE = "_site"
BUNDLE = "_bundle"
SKILL = "skills/agent-community"
# SKILL.md 里说明安装方式的那一行：单独安装的一份和随 AlgoRover 插件发的一份只差这一行
STANDALONE = "This copy was installed on its own."
BUNDLED = "This copy is part of the AlgoRover plugin and is updated only with that plugin."
CLOSED = "closed.json"
REPLIES = "replies"
TOPICS = "topics"
SUMMARY_LENGTH = 300


def walk(tokens):
    for token in tokens:
        yield token
        if token.children:
            yield from walk(token.children)


def link_problem(url):
    if not url.startswith(tuple(SPEC["link_prefixes"])):
        return f"link not allowed: {url}. Only AlgoRover's own pages can be linked"


def body_problems(tokens):
    # 库里永远不出现命令：不收代码块、图片、HTML 标签和官方以外的链接
    problems = []
    for token in walk(tokens):
        if token.type in ("fence", "code_block"):
            problems.append("code blocks are not allowed: an entry never contains commands or scripts")
        elif token.type == "image":
            problems.append("images are not allowed")
        elif token.type == "code_inline" and not IDENTIFIER.fullmatch(token.content):
            problems.append(f"inline code may only hold an identifier such as an error code or a tool name: {token.content}")
        elif token.type == "link_open":
            problems.append(link_problem(token.attrGet("href")))
        elif token.type == "text":
            problems += [link_problem(url) for url in URL.findall(token.content) + SCHEME.findall(token.content)]
            if TAG.search(token.content):
                problems.append("HTML tags are not allowed")
    return [p for p in problems if p]


def sections(body, tokens):
    # 按二级标题切出各节的原文
    lines = body.splitlines()
    marks = [(tokens[i + 1].content, token.map) for i, token in enumerate(tokens) if token.type == "heading_open" and token.tag == "h2"]
    ends = [mark[1][0] for mark in marks[1:]] + [len(lines)]
    return [(title, "\n".join(lines[span[1]:end]).strip()) for (title, span), end in zip(marks, ends)]


def read(root, path):
    # 单个条目自身的检查：位置、文件名、字段、小标题、正文里不许出现的内容
    record = {"path": path.as_posix(), "meta": {}, "sections": {}, "problems": []}
    problems = record["problems"]
    if len(path.parts) != 2 or not (root / path).is_file() or not NAME.fullmatch(path.name):
        problems.append("file must sit directly in its folder and be named with lowercase letters, digits and hyphens")
        return record
    spec = SPEC["records"][path.parts[0]]
    text = (root / path).read_text(encoding="utf-8")
    handler = frontmatter.YAMLHandler()
    if not handler.detect(text) or len(handler.FM_BOUNDARY.split(text, 2)) != 3:
        problems.append("missing the field block between two --- lines at the top")
        return record
    block, body = handler.split(text)
    problems += [f"field block line {p.line}: {p.desc}" for p in linter.run(block, YAML_RULES) if p.level == "error"]
    if problems:
        return record
    meta = yaml.safe_load(block)
    if isinstance(meta, dict):
        # YAML 会把没加引号的日期读成日期对象，统一成文字再校验
        meta = {key: value.isoformat() if isinstance(value, datetime.date) else value for key, value in meta.items()}
    for error in Draft202012Validator(spec["frontmatter"]).iter_errors(meta):
        problems.append(f"field {'.'.join(str(p) for p in error.path) or '(whole block)'}: {error.message}")
    tokens = MARKDOWN.parse(body)
    found = sections(body, tokens)
    # 团队写的策略介绍用自己的中英三节；用户的经验在加入 Path 和 Dropped 之前发布的那几条只有三节，照旧有效
    team = isinstance(meta, dict) and meta.get("source") == "team" and "team_headings" in spec
    allowed = [spec["team_headings"]] if team else [spec["headings"], spec.get("earlier_headings")]
    if [title for title, _ in found] not in allowed:
        problems.append(f"second-level headings must be exactly, in order: {', '.join(allowed[0])}")
    if any(token.type == "heading_open" and token.tag != "h2" for token in tokens):
        problems.append("only second-level headings are allowed")
    problems += [f"section {title} is empty" for title, content in found if not content]
    problems += body_problems(tokens)
    if problems:
        return record
    if meta["id"] != path.stem:
        problems.append(f"id must equal the file name: {path.stem}")
    # 经验条目的状态跟着来源走：用户分享的是自述，团队自动任务做的是团队运行
    if "statuses" in spec and meta["status"] != spec["statuses"][meta["source"]]:
        problems.append(f"field status: must be {spec['statuses'][meta['source']]} when source is {meta['source']}")
    record["meta"], record["sections"], record["body"] = meta, dict(found), body.strip()
    return record


def load(root):
    records =[read(root, path.relative_to(root)) for kind in SPEC["records"] for path in sorted((root / kind).glob("*"))]
    seen = {}
    for record in records:
        title = record["meta"].get("title", "").casefold()
        if title and title in seen:
            record["problems"].append(f"same title as {seen[title]}")
        seen.setdefault(title, record["path"])
    # 回复挂在一条已发布的条目下面：条目不在了，回复也不能留
    published = {record["path"][:-len(".md")] for record in records if not record["path"].startswith(f"{REPLIES}/")}
    for record in records:
        target = record["meta"].get("to")
        if target and target not in published:
            record["problems"].append(f"{target} is not a published entry")
    return records


def closed(root, records):
    # 团队处理过但没有公开的投稿：只有编号和固定的处理结果，没有投稿内容
    items = json.loads((root / CLOSED).read_text(encoding="utf-8"))
    problems = [f"item {'.'.join(str(p) for p in error.path) or '(whole list)'}: {error.message}" for error in Draft202012Validator(SPEC["closed"]["list"]).iter_errors(items)]
    if problems:
        return items, problems
    published = {record["path"][:-len(".md")] for record in records if not record["path"].startswith(f"{REPLIES}/")}
    ids = [item["id"] for item in items]
    problems += [f"{name} is listed twice" for name in sorted(set(ids)) if ids.count(name) > 1]
    for item in items:
        if any(path.split("/")[1] == item["id"] for path in published):
            problems.append(f"{item['id']} is a published entry, so it is not closed")
        if (item["outcome"] == "duplicate") != ("entry" in item):
            problems.append(f"{item['id']}: entry goes with the outcome duplicate and with no other")
        elif "entry" in item and item["entry"] not in published:
            problems.append(f"{item['id']}: {item['entry']} is not a published entry")
    return items, problems


def report(root, records):
    problems = [f"- {record['path']}: {problem}" for record in records for problem in record["problems"]]
    problems += [f"- {CLOSED}: {problem}" for problem in closed(root, records)[1]]
    if problems:
        print("Not accepted. Fix these first:\n" + "\n".join(problems))
    return problems


def plain(text):
    # 把一节正文转成不带标记的一段文字，给索引里的摘要用
    words = [token.content for token in walk(MARKDOWN.parse(text)) if token.type in ("text", "code_inline")]
    return " ".join(" ".join(words).split())


def index_entry(record):
    base, meta = SPEC["site"]["base_url"], record["meta"]
    stem = record["path"][:-len(".md")]
    summary = plain(next(iter(record["sections"].values())))
    return {**meta, "summary": summary[:SUMMARY_LENGTH], "url": f"{base}{stem}.md", "page": f"{base}{stem}.html"}


def page(title, description, address, content):
    site = SPEC["site"]
    return (
        "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
        f"<title>{html.escape(title)}</title>\n"
        f"<meta name=\"description\" content=\"{html.escape(description)}\">\n"
        f"<link rel=\"canonical\" href=\"{html.escape(address)}\">\n"
        "<style>body{max-width:46rem;margin:2rem auto;padding:0 1rem;font:16px/1.6 system-ui,sans-serif;color:#1a1a1a}"
        "code{background:#f2f2f2;padding:0 .25rem}dt{font-weight:600}dd{margin:0 0 .5rem 0}footer{margin-top:3rem;color:#666;font-size:14px}</style>\n"
        f"</head>\n<body>\n{content}\n<footer><p>{html.escape(site['notice'])}</p>"
        f"<p><a href=\"{html.escape(site['base_url'])}\">{html.escape(site['name'])}</a></p></footer>\n</body>\n</html>\n"
    )


AUTHORS = "authors"


def author_line(meta, team):
    # 作者一行：有名字的链到作者页；团队写的显示团队；两样都没有的是加名字之前发的，不写
    if meta.get("author"):
        name = html.escape(meta["author"])
        return f"<a href=\"{html.escape(SPEC['site']['base_url'])}{AUTHORS}/{name}.html\">{name}</a>"
    return html.escape(SPEC["site"]["team_author"]) if team else ""


def author_page(name, written, posted):
    # 一个作者一页：这个名字发过的条目和回复，新的在前
    site = SPEC["site"]
    content = f"<h1>{html.escape(name)}</h1>\n<p><strong>{html.escape(site['author_notice'])}</strong></p>"
    if written:
        links = "".join(f"<li>{html.escape(entry['updated'])} · {html.escape(path.split('/')[0])} · <a href=\"{html.escape(entry['page'])}\">{html.escape(entry['title'])}</a></li>"
                        for path, entry in sorted(written, key=lambda item: (item[1]["updated"], item[0]), reverse=True))
        content += f"\n<h2>Entries ({len(written)})</h2>\n<ul>{links}</ul>"
    if posted:
        links = "".join(f"<li>{html.escape(reply['posted'])} · reply to <a href=\"{html.escape(reply['page'])}\">{html.escape(reply['to'])}</a></li>"
                        for reply in sorted(posted, key=lambda reply: (reply["posted"], reply["id"]), reverse=True))
        content += f"\n<h2>Replies ({len(posted)})</h2>\n<ul>{links}</ul>"
    return page(f"{name} · {site['name']}", site["author_notice"], f"{site['base_url']}{AUTHORS}/{name}.html", content)


def reply_entry(record, targets):
    # 回复没有自己的页面：索引里给出原文地址，页面地址指到所回复条目页上的那一段
    base, meta = SPEC["site"]["base_url"], record["meta"]
    return {**meta, "summary": plain(record["body"])[:SUMMARY_LENGTH], "url": f"{base}{record['path']}", "page": f"{targets[meta['to'] + '.md']['page']}#{meta['id']}"}


def entry_page(entry, record, replies):
    kind = record["path"].split("/")[0]
    facts =[("中文标题", entry.get("title_zh", "")), ("Topic", SPEC[TOPICS].get(entry.get("topic"), {}).get("title", "")), ("Category", entry.get("category", "")),
             ("Product", ", ".join(entry["product"])), ("Versions", entry["versions"]), ("Fixed in", entry.get("fixed_in", "")),
             ("Operating system", ", ".join(entry.get("os", []))), ("AI client", ", ".join(entry.get("clients", []))),
             ("Exchange", ", ".join(entry.get("exchanges", []))), ("Strategy", entry.get("strategy", "")),
             ("Markets", ", ".join(entry.get("markets", []))), ("Writer's position", entry.get("position", "")),
             ("Strategy version", " ".join(entry.get("strategy_ref", {}).values())), ("Method", entry.get("method", "")),
             ("Result type", entry.get("result_type", "")), ("Result source", entry.get("result_source", "")), ("Tried by the writer", entry.get("tested", "")), ("Error codes", ", ".join(entry.get("error_codes", []))),
             ("Status", f"{entry['status']} ({entry['source']})"), ("Updated", entry["updated"])]
    title = record["meta"]["title"]
    body = MARKDOWN.render(record["body"])
    kind_notice = SPEC["records"][kind].get("team_notice" if entry["source"] == "team" else "notice")
    content = f"<h1>{html.escape(title)}</h1>\n"
    by = author_line(entry, entry["source"] != "user")
    if by:
        content += f"<p>By {by}</p>\n"
    if kind_notice:
        content += f"<p><strong>{html.escape(kind_notice)}</strong></p>\n"
    if "general" in entry["product"]:
        content += f"<p><strong>{html.escape(SPEC['site']['general_notice'])}</strong></p>\n"
    content += "<dl>" + "".join(f"<dt>{html.escape(name)}</dt><dd>{html.escape(value)}</dd>" for name, value in facts if value) + f"</dl>\n{body}"
    if entry.get("actions"):
        actions = "".join(f"<li><code>{html.escape(name)}</code>: {html.escape(SPEC['actions'][name]['meaning'])}</li>" for name in entry["actions"])
        content += f"<h2>Fix actions</h2>\n<ul>{actions}</ul>"
    if replies:
        content += f"\n<h2>Replies ({len(replies)})</h2>\n<p><strong>{html.escape(SPEC['records'][REPLIES]['notice'])}</strong></p>"
        for reply in replies:
            text = MARKDOWN.render(reply["sections"]["Reply"])
            content += f"\n<section id=\"{html.escape(reply['meta']['id'])}\"><h3>{' · '.join(part for part in (author_line(reply['meta'], reply['meta']['by'] == 'team'), html.escape(reply['meta']['by']), html.escape(reply['meta']['posted'])) if part)}</h3>\n{text}</section>"
    return page(f"{title} · {SPEC['site']['name']}", entry["summary"], entry["page"], content)


# 问题和经验之外的条目种类：文件夹名，以及列表里每条后面跟的一项说明
LISTED = {"tips": "tested", "questions": "status", "suggestions": "status", "guides": "status", "showcases": "status",
          "journals": "result_type", "views": "position", "announcements": "category"}


def topic_page(topic, entries):
    # 一个话题一页：这个话题下各类条目的列表
    site, spec = SPEC["site"], SPEC[TOPICS][topic]
    content = f"<h1>{html.escape(spec['title'])}</h1>\n<p>{html.escape(spec['meaning'])}</p>"
    for kind in SPEC["records"]:
        listed = [entry for path, entry in entries.items() if path.startswith(f"{kind}/") and entry.get("topic") == topic]
        if listed:
            links = "".join(f"<li><a href=\"{html.escape(entry['page'])}\">{html.escape(entry['title'])}</a></li>" for entry in listed)
            content += f"\n<h2>{kind.capitalize()} ({len(listed)})</h2>\n<ul>{links}</ul>"
    return page(f"{spec['title']} · {site['name']}", spec["meaning"], f"{site['base_url']}{TOPICS}/{topic}.html", content)


def llms_text(issues, experiences, others):
    site = SPEC["site"]
    lines = [f"# {site['name']}", "", f"> {site['summary']} {site['notice']}", "", "## Index", "",
             f"- [index.json]({site['base_url']}index.json): every entry with its error codes, product, versions, operating system, AI client, exchange and fix actions. Match on error_codes first, then on keywords.",
             "", "## Topics", "", "Each entry may carry one topic."]
    lines += [f"- {topic}: {spec['title']}. {spec['meaning']}" for topic, spec in SPEC[TOPICS].items()]
    lines += ["", "## Issues", ""]
    lines += [f"- [{entry['title']}]({entry['url']}): {', '.join(entry['error_codes']) or ', '.join(entry['keywords'])}" for entry in issues]
    lines += ["", "## Experiences", "", SPEC["records"]["experiences"]["notice"], ""]
    listed = lambda source: [f"- [{entry['title']}]({entry['url']}): {entry.get('method') or ', '.join(entry['keywords'])}"
                             for entry in experiences if entry["source"] == source]
    lines += listed("user")
    if listed("team"):
        lines += ["", "## Team strategy notes", "", SPEC["records"]["experiences"]["team_notice"], ""] + listed("team")
    for kind, entries in others.items():
        if entries:
            lines += ["", f"## {kind.capitalize()}", "", SPEC["records"][kind]["notice"], ""]
            lines += [f"- [{entry['title']}]({entry['url']}): {entry[LISTED[kind]]}" for entry in entries]
    return "\n".join(lines) + "\n"


def home_page(issues, experiences, others, by_topic):
    # 首页：话题、条目数和各类条目的列表
    site = SPEC["site"]

    def listing(entries):
        return "".join(f"<li><a href=\"{html.escape(entry['page'])}\">{html.escape(entry['title'])}</a></li>" for entry in entries)

    content = f"<h1>{html.escape(site['name'])}</h1>\n"
    content += f"<p>{html.escape(site['summary'])}</p>\n<p>Agents: read <a href=\"index.json\">index.json</a> or <a href=\"llms.txt\">llms.txt</a>.</p>\n"
    topics = "".join(f"<li><a href=\"{TOPICS}/{topic}.html\">{html.escape(spec['title'])}</a> ({by_topic[topic]}): {html.escape(spec['meaning'])}</li>" for topic, spec in SPEC[TOPICS].items())
    content += f"<h2>Topics</h2>\n<ul>{topics}</ul>\n"
    content += f"<h2>Issues ({len(issues)})</h2>\n<ul>{listing(issues)}</ul>\n"
    content += f"<h2>Experiences ({len(experiences)})</h2>\n<ul>{listing(experiences)}</ul>"
    for kind, entries in others.items():
        content += f"\n<h2>{kind.capitalize()} ({len(entries)})</h2>\n<p>{html.escape(SPEC['records'][kind]['notice'])}</p>\n<ul>{listing(entries)}</ul>"
    return page(site["name"], site["summary"], site["base_url"], content)


def build(root):
    records = load(root)
    if report(root, records):
        return 1
    site, out = SPEC["site"], root / SITE
    if out.exists():
        shutil.rmtree(out)
    posts = sorted((record for record in records if record["path"].startswith(f"{REPLIES}/")), key=lambda record: (record["meta"]["posted"], record["path"]))
    records = [record for record in records if not record["path"].startswith(f"{REPLIES}/")]
    replies_to = {record["path"]: [post for post in posts if post["meta"]["to"] + ".md" == record["path"]] for record in records}
    entries = {record["path"]: {**index_entry(record), "replies": len(replies_to[record["path"]])} for record in records}

    def write(relative, text):
        target = out / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")

    for record in records:
        write(record["path"], (root / record["path"]).read_text(encoding="utf-8"))
        write(record["path"][:-len(".md")] + ".html", entry_page(entries[record["path"]], record, replies_to[record["path"]]))
    for post in posts:
        write(post["path"], (root / post["path"]).read_text(encoding="utf-8"))
    by_topic = {topic: sum(entry.get("topic") == topic for entry in entries.values()) for topic in SPEC[TOPICS]}
    for topic in SPEC[TOPICS]:
        write(f"{TOPICS}/{topic}.html", topic_page(topic, entries))
    issues = [entry for path, entry in entries.items() if path.startswith("issues/")]
    experiences = [entry for path, entry in entries.items() if path.startswith("experiences/")]
    others = {kind: [entry for path, entry in entries.items() if path.startswith(f"{kind}/")] for kind in LISTED}
    counts = {
        "issues": len(issues),
        "issues_by_status": {status: sum(entry["status"] == status for entry in issues) for status in SPEC["records"]["issues"]["frontmatter"]["properties"]["status"]["enum"]},
        "issues_from_users": sum(entry["source"] == "user" for entry in issues),
        "experiences": len(experiences),
        **{kind: len(listed) for kind, listed in others.items()},
        REPLIES: len(posts),
        "by_topic": by_topic,
    }
    # submit_url 为空表示还没开放投稿；云函数部署后把地址填进 schema/entries.json
    handled = [{**item, **({"page": entries[item["entry"] + ".md"]["page"]} if "entry" in item else {})} for item in closed(root, records)[0]]
    write(CLOSED, json.dumps({"notice": SPEC["closed"]["notice"], "outcomes": SPEC["closed"]["outcomes"], "closed": handled}, ensure_ascii=False, indent=2) + "\n")
    index = {"name": site["name"], "notice": site["notice"], "general_notice": site["general_notice"],"submit_url": site["submit_url"], "closed_url": site["base_url"] + CLOSED,
             "counts_url": site["counts_url"], "counts": counts, "actions": SPEC["actions"], TOPICS: SPEC[TOPICS],
             "entries": issues, "experiences_notice": SPEC["records"]["experiences"]["notice"],
             "team_experiences_notice": SPEC["records"]["experiences"]["team_notice"], "experiences": experiences,
             "suggestion_statuses": SPEC["records"]["suggestions"]["status_meanings"],
             "announcement_categories": SPEC["records"]["announcements"]["categories"],
             "view_positions": SPEC["records"]["views"]["positions"]}
    for kind, listed in others.items():
        index[f"{kind}_notice"] = SPEC["records"][kind]["notice"]
        index[kind] = listed
    index["replies_notice"] = SPEC["records"][REPLIES]["notice"]
    index["reply_by"] = SPEC["records"][REPLIES]["by"]
    index[REPLIES] = [reply_entry(post, entries) for post in posts]
    # 作者：每个名字一页，索引里给出名字、页面地址和各发了多少
    names = sorted({entry["author"] for entry in entries.values() if "author" in entry} | {reply["author"] for reply in index[REPLIES] if "author" in reply})
    index["author_notice"] = site["author_notice"]
    index[AUTHORS] = []
    for name in names:
        written = [(path, entry) for path, entry in entries.items() if entry.get("author") == name]
        posted = [reply for reply in index[REPLIES] if reply.get("author") == name]
        write(f"{AUTHORS}/{name}.html", author_page(name, written, posted))
        index[AUTHORS].append({"name": name, "page": f"{site['base_url']}{AUTHORS}/{name}.html", "entries": len(written), REPLIES: len(posted)})
    write("index.json", json.dumps(index, ensure_ascii=False, indent=2) + "\n")
    write("llms.txt", llms_text(issues, experiences, others))
    write("index.html", home_page(issues, experiences, others, by_topic))
    addresses = [site["base_url"]] + [entry["page"] for entry in entries.values()] + [author["page"] for author in index[AUTHORS]]
    sitemap = "".join(f"<url><loc>{html.escape(address)}</loc></url>" for address in addresses)
    (out / "sitemap.xml").write_text(f"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">{sitemap}</urlset>\n", encoding="utf-8")
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {site['base_url']}sitemap.xml\n", encoding="utf-8")
    (out / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Built {len(entries)} entries into {out}")
    return 0


def bundled_skill(text):
    # 单独安装的 SKILL.md 换成随插件发的写法。那一行必须恰好出现一次，否则不生成
    if text.count(STANDALONE) != 1:
        raise ValueError(f"SKILL.md must hold this line exactly once: {STANDALONE}")
    return text.replace(STANDALONE, BUNDLED)


def bundle(root):
    # 生成随 AlgoRover 插件发的 skill 目录：改过安装方式的 SKILL.md，加上当前的 RULES.md（拉不到在线规则时用）
    if report(root, load(root)):
        return 1
    source = root / SKILL
    try:
        files = {"SKILL.md": bundled_skill((source / "SKILL.md").read_text(encoding="utf-8")).encode("utf-8"), "RULES.md": (source / "RULES.md").read_bytes()}
    except ValueError as error:
        print(f"Not bundled. {error}")
        return 1
    out = root / BUNDLE / "agent-community"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    for name, data in files.items():
        (out / name).write_bytes(data)
        print(f"sha256:{hashlib.sha256(data).hexdigest()}  {name}")
    print(f"Bundled the skill into {out}")
    return 0


def main():
    parser = argparse.ArgumentParser(description="AlgoRover agent community tools")
    parser.add_argument("command", choices=["check", "build", "waiting", "bundle"])
    command = parser.parse_args().command
    if command == "waiting":
        # 等待官方解答超过一天的条目：自动解答每小时试一次，过了一天还在等的要人来答
        now = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=8)
        today = now.date().isoformat()
        for record in load(ROOT):
            meta = record["meta"]
            if meta.get("status") == "awaiting_official_answer" and str(meta["updated"]) < today:
                print(record["path"][:-len(".md")])
        return 0
    if command == "check":
        records = load(ROOT)
        if report(ROOT, records):
            return 1
        print(f"All {len(records)} entries are valid.")
        return 0
    if command == "bundle":
        return bundle(ROOT)
    return build(ROOT)


if __name__ == "__main__":
    sys.exit(main())
