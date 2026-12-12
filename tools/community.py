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


def read(root, path, spec=None):
    # 单个条目自身的检查：位置、文件名、字段、小标题、正文里不许出现的内容。译文带着自己的字段定义进来
    record = {"path": path.as_posix(), "meta": {}, "sections": {}, "problems": []}
    problems = record["problems"]
    if (spec is None and len(path.parts) != 2) or not (root / path).is_file() or not NAME.fullmatch(path.name):
        problems.append("file must sit directly in its folder and be named with lowercase letters, digits and hyphens")
        return record
    spec = spec or SPEC["records"][path.parts[0]]
    text = (root / path).read_text(encoding="utf-8")
    record["hash"] = hashlib.sha256(text.encode("utf-8")).hexdigest()[:16]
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
    if [title for title, _ in found] != spec["headings"]:
        problems.append(f"second-level headings must be exactly, in order: {', '.join(spec['headings'])}")
    if any(token.type == "heading_open" and token.tag != "h2" for token in tokens):
        problems.append("only second-level headings are allowed")
    problems += [f"section {title} is empty" for title, content in found if not content]
    problems += body_problems(tokens)
    if problems:
        return record
    if meta["id"] != path.stem:
        problems.append(f"id must equal the file name: {path.stem}")
    record["meta"], record["sections"], record["body"] = meta, dict(found), body.strip()
    record["codes"] = sorted({token.content for token in walk(tokens) if token.type == "code_inline"})
    return record


def load(root):
    # 先读条目，再读译文。译文的记录带 lang 和 source（它翻译的那条条目的路径）
    records = [read(root, path.relative_to(root)) for kind in SPEC["records"] for path in sorted((root / kind).glob("*"))]
    seen = {}
    for record in records:
        title = record["meta"].get("title", "").casefold()
        if title and title in seen:
            record["problems"].append(f"same title as {seen[title]}")
        seen.setdefault(title, record["path"])
    sources = {record["path"]: record for record in records}
    for lang in SPEC["languages"]:
        for kind, spec in SPEC["records"].items():
            for path in sorted((root / "translations" / lang / kind).glob("*")):
                rules = {"frontmatter": SPEC["translation"]["frontmatter"], "headings": spec["headings"]}
                record = read(root, path.relative_to(root), rules)
                record["lang"], record["source"] = lang, f"{kind}/{path.name}"
                source = sources.get(record["source"])
                if source is None:
                    record["problems"].append("translates an entry that does not exist; delete it")
                elif record["meta"] and not source["problems"]:
                    if record["meta"]["lang"] != lang:
                        record["problems"].append(f"lang must equal its folder: {lang}")
                    # 译文不能多出或少掉报错码、工具名这类标识。原文改过之后的旧译文不查，也不会发布
                    if fresh(record, source) and record["codes"] != source["codes"]:
                        record["problems"].append("inline code must be exactly the identifiers of the original entry")
                records.append(record)
    return records


def fresh(translation, source):
    return translation["meta"]["source_hash"] == source["hash"]


def report(records):
    problems = [f"- {record['path']}: {problem}" for record in records for problem in record["problems"]]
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
    summary = plain(record["sections"][SPEC["records"][record["path"].split("/")[0]]["headings"][0]])
    # hash 是原文的指纹；translated 记着每种语言的译文是照哪一版原文翻的，两者不同就要重翻
    return {**meta, "summary": summary[:SUMMARY_LENGTH], "url": f"{base}{stem}.md", "page": f"{base}{stem}.html",
            "hash": record["hash"], "translated": {}, "translations": {}, "titles": {}}


def page(title, description, address, content, lang="en", notice=None):
    site = SPEC["site"]
    notice = notice or site["notice"]
    return (
        f"<!doctype html>\n<html lang=\"{html.escape(lang)}\">\n<head>\n<meta charset=\"utf-8\">\n"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
        f"<title>{html.escape(title)}</title>\n"
        f"<meta name=\"description\" content=\"{html.escape(description)}\">\n"
        f"<link rel=\"canonical\" href=\"{html.escape(address)}\">\n"
        "<style>body{max-width:46rem;margin:2rem auto;padding:0 1rem;font:16px/1.6 system-ui,sans-serif;color:#1a1a1a}"
        "code{background:#f2f2f2;padding:0 .25rem}dt{font-weight:600}dd{margin:0 0 .5rem 0}footer{margin-top:3rem;color:#666;font-size:14px}</style>\n"
        f"</head>\n<body>\n{content}\n<footer><p>{html.escape(notice)}</p>"
        f"<p><a href=\"{html.escape(site['base_url'])}\">{html.escape(site['name'])}</a></p></footer>\n</body>\n</html>\n"
    )


def localized(entry, lang):
    # 一条条目某种语言页面的地址；lang 为 None 是英文原文
    return entry["page"] if lang is None else entry["translations"][lang]


def entry_page(entry, record, translation=None):
    # translation 为 None 时出英文原文页，否则出这份译文的页面：字段名和小标题换成该语言，字段值不翻
    kind = record["path"].split("/")[0]
    lang = translation["lang"] if translation else None
    words = SPEC["languages"][lang] if lang else None
    label = (lambda text: words["labels"][text]) if words else (lambda text: text)
    facts = [("Product", ", ".join(entry["product"])), ("Versions", entry["versions"]), ("Fixed in", entry.get("fixed_in", "")),
             ("Operating system", ", ".join(entry.get("os", []))), ("AI client", ", ".join(entry.get("clients", []))),
             ("Exchange", ", ".join(entry.get("exchanges", []))), ("Strategy", entry.get("strategy", "")),
             ("Result type", entry.get("result_type", "")), ("Error codes", ", ".join(entry.get("error_codes", []))),
             ("Status", f"{entry['status']} ({entry['source']})"), ("Updated", entry["updated"])]
    shown = translation or record
    title = shown["meta"]["title"]
    body = MARKDOWN.render(shown["body"])
    if words:
        for heading in SPEC["records"][kind]["headings"]:
            body = body.replace(f"<h2>{heading}</h2>", f"<h2>{html.escape(words['headings'][heading])}</h2>")
    kind_notice = words["notices"].get(kind) if words else SPEC["records"][kind].get("notice")
    names = [(None, "English")] + [(code, SPEC["languages"][code]["name"]) for code in entry["translations"]]
    switch = " · ".join(f"<a href=\"{html.escape(localized(entry, code))}\">{html.escape(name)}</a>" for code, name in names if code != lang)
    content = f"<h1>{html.escape(title)}</h1>\n"
    if switch:
        content += f"<p>{switch}</p>\n"
    if kind_notice:
        content += f"<p><strong>{html.escape(kind_notice)}</strong></p>\n"
    content += "<dl>" + "".join(f"<dt>{html.escape(label(name))}</dt><dd>{html.escape(value)}</dd>" for name, value in facts if value) + f"</dl>\n{body}"
    if entry.get("actions"):
        actions = "".join(f"<li><code>{html.escape(name)}</code>: {html.escape(SPEC['actions'][name]['meaning'])}</li>" for name in entry["actions"])
        content += f"<h2>{html.escape(label('Fix actions'))}</h2>\n<ul>{actions}</ul>"
    first = SPEC["records"][kind]["headings"][0]
    summary = plain(translation["sections"][first])[:SUMMARY_LENGTH] if translation else entry["summary"]
    return page(f"{title} · {SPEC['site']['name']}", summary, localized(entry, lang), content, lang or "en", words["notice"] if words else None)


def llms_text(issues, experiences):
    site = SPEC["site"]
    lines = [f"# {site['name']}", "", f"> {site['summary']} {site['notice']}", "", "## Index", "",
             f"- [index.json]({site['base_url']}index.json): every entry with its error codes, product, versions, operating system, AI client, exchange and fix actions. Match on error_codes first, then on keywords.",
             "", "## Issues", ""]
    lines += [f"- [{entry['title']}]({entry['url']}): {', '.join(entry['error_codes']) or ', '.join(entry['keywords'])}" for entry in issues]
    lines += ["", "## Experiences", "", SPEC["records"]["experiences"]["notice"], ""]
    lines += [f"- [{entry['title']}]({entry['url']}): {', '.join(entry['keywords'])}" for entry in experiences]
    return "\n".join(lines) + "\n"


def home_page(issues, experiences, lang=None):
    # 首页：条目数和两类条目的列表。语言首页只列已有当前译文的条目
    site = SPEC["site"]
    words = SPEC["languages"][lang] if lang else None
    label = (lambda text: words["labels"][text]) if words else (lambda text: text)
    address = site["base_url"] + (f"{lang}/" if lang else "")

    def listing(entries, titles):
        return "".join(f"<li><a href=\"{html.escape(localized(entry, lang))}\">{html.escape(titles[entry['id']])}</a></li>" for entry in entries if entry["id"] in titles)

    titles = {entry["id"]: entry["title"] for entry in issues + experiences} if lang is None else {
        entry["id"]: entry["titles"][lang] for entry in issues + experiences if lang in entry["translations"]}
    others = [(None, "English")] + [(code, SPEC["languages"][code]["name"]) for code in SPEC["languages"]]
    switch = " · ".join(f"<a href=\"{html.escape(site['base_url'] + (f'{code}/' if code else ''))}\">{html.escape(name)}</a>" for code, name in others if code != lang)
    content = f"<h1>{html.escape(site['name'])}</h1>\n<p>{switch}</p>\n"
    if lang is None:
        content += f"<p>{html.escape(site['summary'])}</p>\n<p>Agents: read <a href=\"index.json\">index.json</a> or <a href=\"llms.txt\">llms.txt</a>.</p>\n"
    content += f"<h2>{html.escape(label('Issues'))} ({len(issues)})</h2>\n<ul>{listing(issues, titles)}</ul>\n"
    content += f"<h2>{html.escape(label('Experiences'))} ({len(experiences)})</h2>\n<ul>{listing(experiences, titles)}</ul>"
    return page(site["name"], site["summary"], address, content, lang or "en", words["notice"] if words else None)


def build(root):
    records = load(root)
    if report(records):
        return 1
    site, out = SPEC["site"], root / SITE
    if out.exists():
        shutil.rmtree(out)
    originals = [record for record in records if "lang" not in record]
    entries = {record["path"]: index_entry(record) for record in originals}
    sources = {record["path"]: record for record in originals}
    current = []
    for record in records:
        if "lang" in record:
            entry, lang = entries[record["source"]], record["lang"]
            entry["translated"][lang] = record["meta"]["source_hash"]
            if fresh(record, sources[record["source"]]):
                stem = record["source"][:-len(".md")]
                entry["translations"][lang] = f"{site['base_url']}{lang}/{stem}.html"
                entry["titles"][lang] = record["meta"]["title"]
                current.append(record)

    def write(relative, text):
        target = out / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")

    for record in originals:
        write(record["path"], (root / record["path"]).read_text(encoding="utf-8"))
        write(record["path"][:-len(".md")] + ".html", entry_page(entries[record["path"]], record))
    for record in current:
        stem = record["source"][:-len(".md")]
        write(f"{record['lang']}/{stem}.html", entry_page(entries[record["source"]], sources[record["source"]], record))
    issues = [entry for path, entry in entries.items() if path.startswith("issues/")]
    experiences = [entry for path, entry in entries.items() if path.startswith("experiences/")]
    counts = {
        "issues": len(issues),
        "issues_by_status": {status: sum(entry["status"] == status for entry in issues) for status in SPEC["records"]["issues"]["frontmatter"]["properties"]["status"]["enum"]},
        "issues_from_users": sum(entry["source"] == "user" for entry in issues),
        "experiences": len(experiences),
        "translations": {lang: sum(lang in entry["translations"] for entry in entries.values()) for lang in SPEC["languages"]},
    }
    # submit_url 为空表示还没开放投稿；云函数部署后把地址填进 schema/entries.json
    index = {"name": site["name"], "notice": site["notice"], "submit_url": site["submit_url"], "counts": counts, "actions": SPEC["actions"],
             "entries": issues, "experiences_notice": SPEC["records"]["experiences"]["notice"], "experiences": experiences}
    write("index.json", json.dumps(index, ensure_ascii=False, indent=2) + "\n")
    write("llms.txt", llms_text(issues, experiences))
    write("index.html", home_page(issues, experiences))
    for lang in SPEC["languages"]:
        write(f"{lang}/index.html", home_page(issues, experiences, lang))
    addresses = [site["base_url"]] + [f"{site['base_url']}{lang}/" for lang in SPEC["languages"]]
    addresses += [address for entry in entries.values() for address in [entry["page"], *entry["translations"].values()]]
    sitemap = "".join(f"<url><loc>{html.escape(address)}</loc></url>" for address in addresses)
    (out / "sitemap.xml").write_text(f"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">{sitemap}</urlset>\n", encoding="utf-8")
    (out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {site['base_url']}sitemap.xml\n", encoding="utf-8")
    (out / ".nojekyll").write_text("", encoding="utf-8")
    print(f"Built {len(entries)} entries into {out}")
    return 0


def main():
    parser = argparse.ArgumentParser(description="AlgoRover agent community tools")
    parser.add_argument("command", choices=["check", "build", "waiting"])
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
        if report(records):
            return 1
        print(f"All {sum('lang' not in record for record in records)} entries and {sum('lang' in record for record in records)} translations are valid.")
        return 0
    return build(ROOT)


if __name__ == "__main__":
    sys.exit(main())
