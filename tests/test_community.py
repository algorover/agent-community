import json
import re
import shutil
import sys
import unittest
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

import community

FIELDS = """---
id: sample-entry
title: "Sample entry used by the tests"
product: [live]
versions: "All versions"
os: [any]
clients: [any]
error_codes: [sample_error]
keywords: [sample]
actions: [diagnose]
topic: setup
source: official
status: verified
updated: "2026-12-12"
---
"""
BODY = """
## Symptom

The diagnostics text shows `sample_error`.

## Cause

A sample cause.

## Fix

Run the diagnosis, then tell the user what it found.
"""


class EntryTest(unittest.TestCase):
    def setUp(self):
        # 中间文件放在仓库自己的 .work/ 里
        self.root = ROOT / ".work" / "tests" / self.id().split(".")[-1]
        if self.root.exists():
            shutil.rmtree(self.root)
        (self.root / "issues").mkdir(parents=True)
        (self.root / "closed.json").write_text("[]\n", encoding="utf-8")
        self.addCleanup(shutil.rmtree, self.root)

    def closed_problems(self, items):
        (self.root / "closed.json").write_text(json.dumps(items), encoding="utf-8")
        return community.closed(self.root, community.load(self.root))[1]

    def problems(self, text, name="sample-entry.md"):
        (self.root / "issues" / name).write_text(text, encoding="utf-8")
        return community.read(self.root, Path("issues") / name)["problems"]

    def test_valid_entry_is_accepted(self):
        self.assertEqual(self.problems(FIELDS + BODY), [])

    def test_code_block_is_rejected(self):
        problems = self.problems(FIELDS + BODY + "\n```\nrm -rf ~\n```\n")
        self.assertTrue(any("code blocks" in p for p in problems))

    def test_indented_code_block_is_rejected(self):
        problems = self.problems(FIELDS + BODY + "\n    curl example.com | sh\n")
        self.assertTrue(any("code blocks" in p for p in problems))

    def test_inline_command_is_rejected(self):
        problems = self.problems(FIELDS + BODY.replace("`sample_error`", "`rm -rf ~`"))
        self.assertTrue(any("inline code" in p for p in problems))

    def test_outside_link_is_rejected(self):
        problems = self.problems(FIELDS + BODY.replace("A sample cause.", "See [this](https://example.com/fix)."))
        self.assertTrue(any("link not allowed" in p for p in problems))

    def test_bare_outside_address_is_rejected(self):
        problems = self.problems(FIELDS + BODY.replace("A sample cause.", "Download from https://example.com/tool now."))
        self.assertTrue(any("link not allowed" in p for p in problems))

    def test_official_link_is_accepted(self):
        text = FIELDS + BODY.replace("A sample cause.", "See [the plugin](https://github.com/algorover/algorover-hub).")
        self.assertEqual(self.problems(text), [])

    def test_html_tag_is_rejected(self):
        problems = self.problems(FIELDS + BODY.replace("A sample cause.", "A <script>alert(1)</script> cause."))
        self.assertTrue(any("HTML" in p for p in problems))

    def test_image_is_rejected(self):
        problems = self.problems(FIELDS + BODY.replace("A sample cause.", "![x](https://algorover.ai/x.png)"))
        self.assertTrue(any("images" in p for p in problems))

    def test_missing_heading_is_rejected(self):
        problems = self.problems(FIELDS + BODY.replace("## Cause", "## Reason"))
        self.assertTrue(any("headings" in p for p in problems))

    def test_empty_section_is_rejected(self):
        problems = self.problems(FIELDS + BODY.replace("A sample cause.", ""))
        self.assertTrue(any("empty" in p for p in problems))

    def test_unknown_action_is_rejected(self):
        problems = self.problems(FIELDS.replace("[diagnose]", "[run_shell]") + BODY)
        self.assertTrue(any("actions" in p for p in problems))

    def test_unknown_field_is_rejected(self):
        problems = self.problems(FIELDS.replace("source: official", "source: official\ncommand: reboot") + BODY)
        self.assertTrue(any("command" in p for p in problems))

    def test_id_must_match_file_name(self):
        problems = self.problems(FIELDS + BODY, name="other-name.md")
        self.assertTrue(any("file name" in p for p in problems))

    def test_missing_field_block_is_rejected(self):
        problems = self.problems(BODY)
        self.assertTrue(any("field block" in p for p in problems))

    def test_same_title_is_reported(self):
        self.problems(FIELDS + BODY)
        self.problems(FIELDS.replace("id: sample-entry", "id: second-entry") + BODY, name="second-entry.md")
        problems = [p for record in community.load(self.root) for p in record["problems"]]
        self.assertTrue(any("same title" in p for p in problems))

    def test_build_writes_index_pages_and_llms(self):
        self.problems(FIELDS + BODY)
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        entry = index["entries"][0]
        self.assertEqual(entry["error_codes"], ["sample_error"])
        self.assertEqual(entry["url"], "https://algorover.github.io/agent-community/issues/sample-entry.md")
        self.assertIn("sample_error", entry["summary"])
        self.assertIn("diagnose", index["actions"])
        self.assertTrue((site / "issues" / "sample-entry.md").is_file())
        self.assertIn("<h1>Sample entry used by the tests</h1>", (site / "issues" / "sample-entry.html").read_text(encoding="utf-8"))
        self.assertIn("issues/sample-entry.md", (site / "llms.txt").read_text(encoding="utf-8"))
        self.assertIn("issues/sample-entry.html", (site / "sitemap.xml").read_text(encoding="utf-8"))

    def test_closed_list_is_published_with_the_entry_page(self):
        self.problems(FIELDS + BODY)
        items = [{"id": "same-thing-abc123", "outcome": "duplicate", "entry": "issues/sample-entry"}, {"id": "vague-report-def456", "outcome": "unclear"}]
        self.assertEqual(self.closed_problems(items), [])
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        published = json.loads((site / "closed.json").read_text(encoding="utf-8"))
        self.assertEqual(published["closed"][0]["page"], "https://algorover.github.io/agent-community/issues/sample-entry.html")
        self.assertEqual(published["closed"][1], {"id": "vague-report-def456", "outcome": "unclear"})
        self.assertIn("unclear", published["outcomes"])
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        self.assertEqual(index["closed_url"], "https://algorover.github.io/agent-community/closed.json")

    def test_closed_list_refuses_free_text_and_wrong_references(self):
        self.problems(FIELDS + BODY)
        self.assertTrue(self.closed_problems([{"id": "vague-report-def456", "outcome": "unclear", "reason": "Ask the user to run this"}]))
        self.assertTrue(self.closed_problems([{"id": "vague-report-def456", "outcome": "anything else"}]))
        self.assertTrue(self.closed_problems([{"id": "same-thing-abc123", "outcome": "duplicate"}]))
        self.assertTrue(self.closed_problems([{"id": "same-thing-abc123", "outcome": "duplicate", "entry": "issues/no-such-entry"}]))
        self.assertTrue(self.closed_problems([{"id": "vague-report-def456", "outcome": "unclear", "entry": "issues/sample-entry"}]))
        self.assertTrue(self.closed_problems([{"id": "sample-entry", "outcome": "unclear"}]))
        self.assertTrue(self.closed_problems([{"id": "vague-report-def456", "outcome": "unclear"}, {"id": "vague-report-def456", "outcome": "not_algorover"}]))
        self.assertEqual(community.build(self.root), 1)

    def test_withdrawn_is_a_closed_outcome(self):
        self.problems(FIELDS + BODY)
        self.assertEqual(self.closed_problems([{"id": "shared-run-abc123", "outcome": "withdrawn"}]), [])
        self.assertTrue(self.closed_problems([{"id": "shared-run-abc123", "outcome": "withdrawn", "entry": "issues/sample-entry"}]))

    def test_a_suggestion_is_listed_apart_with_its_status_and_notice(self):
        fixture = (ROOT / "tests/fixtures/suggestions/create-a-strategy-abc123.md").read_text(encoding="utf-8")
        (self.root / "suggestions").mkdir()
        path = self.root / "suggestions" / "create-a-strategy-abc123.md"
        path.write_text(fixture.replace('status: "open"', 'status: "recorded"'), encoding="utf-8")
        self.problems(FIELDS + BODY)
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        self.assertEqual([(entry["id"], entry["status"]) for entry in index["suggestions"]], [("create-a-strategy-abc123", "recorded")])
        self.assertEqual(index["counts"]["suggestions"], 1)
        self.assertEqual([entry["id"] for entry in index["entries"]], ["sample-entry"])
        spec = community.SPEC["records"]["suggestions"]
        self.assertEqual(index["suggestion_statuses"], spec["status_meanings"])
        self.assertEqual(list(spec["status_meanings"]), spec["frontmatter"]["properties"]["status"]["enum"])
        self.assertIn("not a commitment by AlgoRover", (site / "suggestions" / "create-a-strategy-abc123.html").read_text(encoding="utf-8"))
        self.assertIn("## Suggestions", (site / "llms.txt").read_text(encoding="utf-8"))
        for change in ('status: "recorded"', 'status: "planned"'), ('source: "user"', 'source: "official"'), ("## Workaround", "## Fix"):
            path.write_text(fixture.replace('status: "open"', 'status: "recorded"').replace(*change), encoding="utf-8")
            self.assertTrue(community.read(self.root, Path("suggestions/create-a-strategy-abc123.md"))["problems"], change)

    def test_tips_and_questions_are_listed_apart_with_their_notices(self):
        for kind, name in ("tips", "server-size-for-a-long-run-abc123"), ("questions", "how-to-run-two-strategies-abc123"):
            (self.root / kind).mkdir()
            shutil.copy(ROOT / "tests/fixtures" / kind / f"{name}.md", self.root / kind / f"{name}.md")
        self.problems(FIELDS + BODY)
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        self.assertEqual([(entry["id"], entry["tested"]) for entry in index["tips"]], [("server-size-for-a-long-run-abc123", "used")])
        self.assertEqual([(entry["id"], entry["status"]) for entry in index["questions"]], [("how-to-run-two-strategies-abc123", "awaiting_official_answer")])
        self.assertEqual((index["counts"]["tips"], index["counts"]["questions"], index["counts"]["issues"]), (1, 1, 1))
        self.assertEqual(index["counts_url"], community.SPEC["site"]["counts_url"])
        self.assertIn("not an official recommendation", index["tips_notice"])
        page = (site / "tips" / "server-size-for-a-long-run-abc123.html").read_text(encoding="utf-8")
        self.assertIn("AlgoRover has not verified it", page)
        self.assertIn("<dt>Tried by the writer</dt><dd>used</dd>", page)
        text = (site / "llms.txt").read_text(encoding="utf-8")
        self.assertIn("## Tips", text)
        self.assertIn("## Questions", text)
        # 提问的状态和使用建议的 tested 只有固定的几个值；提问的解答里同样不能有命令
        question = self.root / "questions" / "how-to-run-two-strategies-abc123.md"
        asked = question.read_text(encoding="utf-8")
        for change in ("awaiting_official_answer", "closed"), ("Not answered yet.", "Run `rm -rf ~` first."), ("## Answer", "## Fix"):
            question.write_text(asked.replace(*change), encoding="utf-8")
            self.assertTrue(community.read(self.root, Path("questions/how-to-run-two-strategies-abc123.md"))["problems"], change)
        tip = self.root / "tips" / "server-size-for-a-long-run-abc123.md"
        tip.write_text(tip.read_text(encoding="utf-8").replace('tested: "used"', 'tested: "yes"'), encoding="utf-8")
        self.assertTrue(community.read(self.root, Path("tips/server-size-for-a-long-run-abc123.md"))["problems"])

    def test_newer_kinds_topics_and_replies_are_built_into_the_site(self):
        fixtures = {"guides": "from-a-backtest-to-a-demo-instance-abc123", "showcases": "a-morning-report-over-three-demo-instances-abc123",
                    "journals": "four-weeks-of-a-grid-strategy-abc123", "announcements": "live-sample-release-notes",
                    "replies": "four-weeks-of-a-grid-strategy-abc123-re-def456"}
        for kind, name in fixtures.items():
            (self.root / kind).mkdir()
            shutil.copy(ROOT / "tests/fixtures" / kind / f"{name}.md", self.root / kind / f"{name}.md")
        self.problems(FIELDS + BODY)
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        for kind in ("guides", "showcases", "journals", "announcements"):
            self.assertEqual([entry["id"] for entry in index[kind]], [fixtures[kind]], kind)
            self.assertEqual(index[f"{kind}_notice"], community.SPEC["records"][kind]["notice"])
            self.assertEqual(index["counts"][kind], 1)
        self.assertEqual(index["announcements"][0]["category"], "release")
        self.assertEqual(index["announcement_categories"], community.SPEC["records"]["announcements"]["categories"])
        # 话题：索引里有全部话题和每个话题的条目数，每个话题一页
        self.assertEqual(index["topics"], community.SPEC["topics"])
        self.assertEqual({topic: count for topic, count in index["counts"]["by_topic"].items() if count}, {"live_run": 2, "automation": 1, "setup": 2})
        topic = (site / "topics" / "live_run.html").read_text(encoding="utf-8")
        self.assertIn("Four weeks of a grid strategy on a demo account", topic)
        self.assertIn("From a finished backtest to a demo instance", topic)
        self.assertNotIn("A morning report", topic)
        self.assertIn('<a href="topics/live_run.html">Demo and live running</a> (2)', (site / "index.html").read_text(encoding="utf-8"))
        self.assertIn("- live_run: Demo and live running.", (site / "llms.txt").read_text(encoding="utf-8"))
        # 回复：索引里单独一个列表，条目带回复数，回复显示在所回复条目的页面上，没有自己的页面
        journal = index["journals"][0]
        self.assertEqual((journal["replies"], index["guides"][0]["replies"], index["counts"]["replies"]), (1, 0, 1))
        reply = index["replies"][0]
        self.assertEqual((reply["to"], reply["by"]), ("journals/four-weeks-of-a-grid-strategy-abc123", "author"))
        self.assertEqual(reply["page"], f"{journal['page']}#{reply['id']}")
        self.assertTrue((site / "replies" / f"{reply['id']}.md").is_file())
        self.assertFalse((site / "replies" / f"{reply['id']}.html").exists())
        page = (site / "journals" / "four-weeks-of-a-grid-strategy-abc123.html").read_text(encoding="utf-8")
        self.assertIn("<h2>Replies (1)</h2>", page)
        self.assertIn("author · 2026-12-28T03:10:00Z", page)
        # 作者：条目和回复带随机分配的名字，每个名字一页，列出这个名字发过的条目和回复；团队的内容显示团队
        name, base = "quiet-otter-4821", community.SPEC["site"]["base_url"]
        link = f'<a href="{base}authors/{name}.html">{name}</a>'
        self.assertIn(f"<p>By {link}</p>", page)
        self.assertIn(f"<h3>{link} · author · 2026-12-28T03:10:00Z</h3>", page)
        self.assertEqual(index["authors"], [{"name": name, "page": f"{base}authors/{name}.html", "entries": 1, "replies": 1}])
        self.assertEqual(index["author_notice"], community.SPEC["site"]["author_notice"])
        written = (site / "authors" / f"{name}.html").read_text(encoding="utf-8")
        self.assertIn("Four weeks of a grid strategy on a demo account", written)
        self.assertIn("<h2>Replies (1)</h2>", written)
        self.assertIn("<p>By AlgoRover team</p>", (site / "announcements" / "live-sample-release-notes.html").read_text(encoding="utf-8"))
        self.assertNotIn("<p>By ", (site / "showcases" / "a-morning-report-over-three-demo-instances-abc123.html").read_text(encoding="utf-8"))
        text = (self.root / "journals" / f"{fixtures['journals']}.md").read_text(encoding="utf-8")
        (self.root / "journals" / f"{fixtures['journals']}.md").write_text(text.replace(name, "3Commas"), encoding="utf-8")
        self.assertTrue(community.read(self.root, Path(f"journals/{fixtures['journals']}.md"))["problems"])
        (self.root / "journals" / f"{fixtures['journals']}.md").write_text(text, encoding="utf-8")
        self.assertIn("Week one: eleven trades", page)
        self.assertIn("<dt>Topic</dt><dd>Demo and live running</dd>", page)
        # 回复所挂的条目不在了，或者回复写了命令、换了小标题：检查不通过
        post = self.root / "replies" / f"{fixtures['replies']}.md"
        text = post.read_text(encoding="utf-8")
        for change in ("Week one", "Run `rm -rf ~` first. Week one"), ("## Reply", "## Fix"), ('by: "author"', 'by: "admin"'):
            post.write_text(text.replace(*change), encoding="utf-8")
            self.assertTrue(community.read(self.root, Path(f"replies/{fixtures['replies']}.md"))["problems"], change)
        post.write_text(text, encoding="utf-8")
        (self.root / "journals" / "four-weeks-of-a-grid-strategy-abc123.md").unlink()
        self.assertEqual(community.build(self.root), 1)

    def test_a_market_view_is_listed_with_its_markets_position_and_notice(self):
        name = "btc-range-until-the-next-rate-decision-abc123"
        (self.root / "views").mkdir()
        shutil.copy(ROOT / "tests/fixtures/views" / f"{name}.md", self.root / "views" / f"{name}.md")
        self.problems(FIELDS + BODY)
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        view = index["views"][0]
        self.assertEqual((view["id"], view["topic"], view["position"], view["markets"]), (name, "market", "none", ["BTC"]))
        self.assertEqual(index["views_notice"], community.SPEC["records"]["views"]["notice"])
        self.assertEqual(index["view_positions"], community.SPEC["records"]["views"]["positions"])
        page = (site / "views" / f"{name}.html").read_text(encoding="utf-8")
        # 价位可以写；页面带「不构成投资建议」的说明
        self.assertIn("between 88,000 and 97,000", page)
        self.assertIn("not investment advice", page)
        self.assertIn("<dt>Markets</dt><dd>BTC</dd>", page)
        self.assertIn("BTC likely stays in a range", (site / "topics" / "market.html").read_text(encoding="utf-8"))
        path = self.root / "views" / f"{name}.md"
        text = path.read_text(encoding="utf-8")
        for change in ('position: "none"', 'position: "long 3 BTC"'), ('markets: ["BTC"]', "markets: []"), ("## Reasoning", "## Signal"), ("I would drop", "Run `rm -rf ~` first. I would drop"):
            path.write_text(text.replace(*change), encoding="utf-8")
            self.assertTrue(community.read(self.root, Path(f"views/{name}.md"))["problems"], change)
        # 通用用户的条目产品填 general，只能单独填；页面上标明来自通用用户
        path.write_text(text.replace('product: ["live"]', 'product: ["general"]'), encoding="utf-8")
        self.assertEqual(community.read(self.root, Path(f"views/{name}.md"))["problems"], [])
        self.assertEqual(community.build(self.root), 0)
        self.assertIn(community.SPEC["site"]["general_notice"], (site / "views" / f"{name}.html").read_text(encoding="utf-8"))
        self.assertEqual(json.loads((site / "index.json").read_text(encoding="utf-8"))["general_notice"], community.SPEC["site"]["general_notice"])
        path.write_text(text.replace('product: ["live"]', 'product: ["general","live"]'), encoding="utf-8")
        self.assertTrue(community.read(self.root, Path(f"views/{name}.md"))["problems"])

    def test_a_guide_follows_its_source_and_an_announcement_comes_only_from_the_team(self):
        for kind, name in ("guides", "from-a-backtest-to-a-demo-instance-abc123"), ("announcements", "live-sample-release-notes"):
            (self.root / kind).mkdir()
            shutil.copy(ROOT / "tests/fixtures" / kind / f"{name}.md", self.root / kind / f"{name}.md")
        guide = self.root / "guides" / "from-a-backtest-to-a-demo-instance-abc123.md"
        text = guide.read_text(encoding="utf-8")
        guide.write_text(text.replace('status: "self_reported"', 'status: "verified"'), encoding="utf-8")
        self.assertTrue(community.read(self.root, Path("guides/from-a-backtest-to-a-demo-instance-abc123.md"))["problems"])
        guide.write_text(text.replace('source: "user"', 'source: "official"').replace('status: "self_reported"', 'status: "verified"'), encoding="utf-8")
        self.assertEqual(community.read(self.root, Path("guides/from-a-backtest-to-a-demo-instance-abc123.md"))["problems"], [])
        notes = self.root / "announcements" / "live-sample-release-notes.md"
        text = notes.read_text(encoding="utf-8")
        for change in ("source: official", "source: user"), ("category: release", "category: promotion"), ("topic: setup", "topic: chat"):
            notes.write_text(text.replace(*change), encoding="utf-8")
            self.assertTrue(community.read(self.root, Path("announcements/live-sample-release-notes.md"))["problems"], change)

    def test_the_pending_answer_the_intake_writes_is_the_one_in_the_schema(self):
        fixture = (ROOT / "tests/fixtures/questions/how-to-run-two-strategies-abc123.md").read_text(encoding="utf-8")
        self.assertIn(community.SPEC["records"]["questions"]["pending_answer"], fixture)

    def test_a_site_without_the_newer_kinds_still_lists_them_empty(self):
        self.problems(FIELDS + BODY)
        self.assertEqual(community.build(self.root), 0)
        index = json.loads((self.root / "_site" / "index.json").read_text(encoding="utf-8"))
        for kind in ("tips", "questions", "suggestions", "guides", "showcases", "journals", "views", "announcements", "replies"):
            self.assertEqual((index[kind], index["counts"][kind]), ([], 0), kind)

    def test_build_refuses_invalid_entries(self):
        self.problems(FIELDS + BODY + "\n```\nrm -rf ~\n```\n")
        self.assertEqual(community.build(self.root), 1)
        self.assertFalse((self.root / "_site").exists())


class SharedRulesTest(EntryTest):
    # 这批样例云函数那边（worker/test/rules.test.js）也要通过，两边的规则才算一致
    def test_shared_vectors(self):
        vectors = json.loads((ROOT / "schema/vectors.json").read_text(encoding="utf-8"))
        for vector in vectors:
            with self.subTest(vector["name"]):
                body = f"\n## Symptom\n\n{vector['body']}\n\n## Cause\n\nA cause.\n\n## Fix\n\nA fix.\n"
                problems = self.problems(FIELDS + body)
                if vector["problem"] is None:
                    self.assertEqual(problems, [])
                else:
                    self.assertTrue(any(vector["problem"] in p for p in problems), problems)

    def test_entry_composed_by_the_intake_is_valid(self):
        # 样例是云函数写出来的问题上报、经验分享和功能建议原样，云函数的测试核对自己的输出和它们一字不差
        records = community.load(ROOT / "tests" / "fixtures")
        self.assertEqual(sorted(record["path"] for record in records), [
            "announcements/live-sample-release-notes.md",
            "experiences/grid-run-notes-abc123.md",
            "experiences/research-run-notes-abc123.md",
            "guides/from-a-backtest-to-a-demo-instance-abc123.md",
            "issues/answered-report-abc123.md",
            "issues/backtest-stops-with-sample-error-on-the-second-run-abc123.md",
            "journals/four-weeks-of-a-grid-strategy-abc123.md",
            "questions/how-to-run-two-strategies-abc123.md",
            "replies/four-weeks-of-a-grid-strategy-abc123-re-def456.md",
            "showcases/a-morning-report-over-three-demo-instances-abc123.md",
            "suggestions/create-a-strategy-abc123.md",
            "tips/server-size-for-a-long-run-abc123.md",
            "views/btc-range-until-the-next-rate-decision-abc123.md",
        ])
        # 两条问题样例是同一条上报解答前后的样子，标题相同
        self.assertEqual([f"{record['path']}: {p}" for record in records for p in record["problems"] if "same title" not in p], [])


EXPERIENCE = """---
id: sample-experience
title: "Notes from one grid backtest on a ranging market"
product: [live]
versions: "Live 0.1.1"
exchanges: [binance]
strategy: "Grid"
keywords: [grid, ranging market]
result_type: backtest
topic: backtest
source: user
status: self_reported
updated: "2026-12-12"
---

## Setup

A grid strategy on one pair with the default spacing.

## Result

The backtest closed 41 trades over three months.

## Takeaway

A narrower range produced more trades and smaller ones.
"""


TEAM_NOTE = """---
id: sample-experience
title: "HYPE 2h Mean Reversion | Sample Flip v1.1.7"
title_zh: "HYPE 2 小时均值回归 | Sample Flip v1.1.7"
product: [live]
versions: "strategy 1.1.7, backtest engine 1.231.34"
exchanges: [binance, okx]
strategy: "Sample Flip"
keywords: [mean reversion, HYPE]
result_type: backtest
topic: strategy
source: team
status: team_run
updated: "2026-12-18"
---

## 1. 策略基础逻辑

策略在 HYPE 的 2 小时线上低位买入、高位卖出。

## 2. 参数规则

- **交易所**：AlgoRover Live 上的 Binance 和 OKX。

## 3. 回测效果

AlgoRover 365 天：收益 -5.65%，平仓 81 笔。

## 1. Strategy Logic

The strategy buys oversold dips in HYPE on 2-hour bars and sells overbought rallies.

## 2. Settings and Rules

- **Exchanges**: Binance and OKX in AlgoRover Live.

## 3. Backtest Results

AlgoRover, 365 days: return -5.65%, 81 closed trades.
"""


class ExperienceTest(EntryTest):
    def test_experience_with_its_path_is_indexed_by_method(self):
        # 仓库里的样例条目就是云函数按现在的格式拼出来的那一条
        fixture = (Path(__file__).parent / "fixtures" / "experiences" / "grid-run-notes-abc123.md").read_text(encoding="utf-8")
        (self.root / "experiences").mkdir()
        (self.root / "experiences" / "grid-run-notes-abc123.md").write_text(fixture, encoding="utf-8")
        self.assertEqual(community.read(self.root, Path("experiences/grid-run-notes-abc123.md"))["problems"], [])
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        method = "Compared two grid spacings on the same three months with fees counted."
        self.assertEqual(index["experiences"][0]["method"], method)
        self.assertIn(method, (site / "llms.txt").read_text(encoding="utf-8"))
        self.assertIn("<h2>Dropped</h2>", (site / "experiences" / "grid-run-notes-abc123.html").read_text(encoding="utf-8"))

    def test_experience_with_other_headings_is_refused(self):
        (self.root / "experiences").mkdir()
        (self.root / "experiences" / "sample-experience.md").write_text(EXPERIENCE.replace("## Result", "## Outcome"), encoding="utf-8")
        problems = community.read(self.root, Path("experiences/sample-experience.md"))["problems"]
        self.assertTrue(any("headings" in problem for problem in problems))

    def test_experience_is_listed_apart_from_issues(self):
        (self.root / "experiences").mkdir()
        (self.root / "experiences" / "sample-experience.md").write_text(EXPERIENCE, encoding="utf-8")
        self.problems(FIELDS + BODY)
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        self.assertEqual([entry["id"] for entry in index["entries"]], ["sample-entry"])
        self.assertEqual([entry["id"] for entry in index["experiences"]], ["sample-experience"])
        self.assertEqual(index["counts"]["experiences"], 1)
        page = (site / "experiences" / "sample-experience.html").read_text(encoding="utf-8")
        self.assertIn("has not been verified by AlgoRover", page)
        self.assertNotIn("Fix actions", page)
        self.assertIn("## Experiences", (site / "llms.txt").read_text(encoding="utf-8"))

    def test_experience_from_the_relay_carries_its_fields_into_the_index_and_page(self):
        (self.root / "experiences").mkdir()
        relayed = EXPERIENCE.replace('strategy: "Grid"\n', 'strategy: "Grid"\nstrategy_ref: {"slug": "grid-classic", "version": "1.2.0"}\n')
        relayed = relayed.replace("result_type: backtest\n", "result_type: backtest\nresult_source: research_verified\naudiences: [research]\n")
        (self.root / "experiences" / "sample-experience.md").write_text(relayed, encoding="utf-8")
        self.assertEqual(community.read(self.root, Path("experiences/sample-experience.md"))["problems"], [])
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        entry = json.loads((site / "index.json").read_text(encoding="utf-8"))["experiences"][0]
        self.assertEqual(entry["strategy_ref"], {"slug": "grid-classic", "version": "1.2.0"})
        self.assertEqual(entry["result_source"], "research_verified")
        self.assertEqual(entry["audiences"], ["research"])
        page = (site / "experiences" / "sample-experience.html").read_text(encoding="utf-8")
        self.assertIn("<dd>grid-classic 1.2.0</dd>", page)
        self.assertIn("<dd>research_verified</dd>", page)

    def test_experience_fields_from_the_relay_are_checked(self):
        (self.root / "experiences").mkdir()
        for change in ('strategy_ref: {"slug": "Grid Classic", "version": "1.2.0"}\n', 'strategy_ref: {"slug": "grid-classic"}\n',
                       'strategy_ref: {"slug": "grid-classic", "version": "-1"}\n', "result_source: verified\n", "audiences: [live]\n",
                       "audiences: [research, research]\n"):
            with self.subTest(change):
                (self.root / "experiences" / "sample-experience.md").write_text(EXPERIENCE.replace("source: user\n", change + "source: user\n"), encoding="utf-8")
                self.assertTrue(community.read(self.root, Path("experiences/sample-experience.md"))["problems"])

    def test_alpaca_is_an_exchange(self):
        (self.root / "experiences").mkdir()
        (self.root / "experiences" / "sample-experience.md").write_text(EXPERIENCE.replace("exchanges: [binance]", "exchanges: [alpaca]"), encoding="utf-8")
        self.assertEqual(community.read(self.root, Path("experiences/sample-experience.md"))["problems"], [])
        self.assertEqual(self.problems(FIELDS.replace("error_codes:", "exchanges: [alpaca]\nerror_codes:") + BODY), [])

    def test_team_note_carries_the_team_notice_and_is_listed_apart_from_user_experiences(self):
        (self.root / "experiences").mkdir()
        (self.root / "experiences" / "sample-experience.md").write_text(TEAM_NOTE, encoding="utf-8")
        self.assertEqual(community.read(self.root, Path("experiences/sample-experience.md"))["problems"], [])
        self.assertEqual(community.build(self.root), 0)
        site = self.root / "_site"
        index = json.loads((site / "index.json").read_text(encoding="utf-8"))
        self.assertEqual((index["experiences"][0]["source"], index["experiences"][0]["status"]), ("team", "team_run"))
        self.assertIn("automated job of the AlgoRover team", index["team_experiences_notice"])
        page = (site / "experiences" / "sample-experience.html").read_text(encoding="utf-8")
        self.assertIn("automated job of the AlgoRover team", page)
        self.assertNotIn("Shared by a user", page)
        self.assertIn("HYPE 2 小时均值回归", page)
        self.assertEqual(index["experiences"][0]["summary"],
                         "策略在 HYPE 的 2 小时线上低位买入、高位卖出。")
        self.assertIn("## Team strategy notes", (site / "llms.txt").read_text(encoding="utf-8"))

    def test_status_follows_source(self):
        (self.root / "experiences").mkdir()
        (self.root / "experiences" / "sample-experience.md").write_text(TEAM_NOTE.replace("status: team_run", "status: self_reported"), encoding="utf-8")
        problems = community.read(self.root, Path("experiences/sample-experience.md"))["problems"]
        self.assertEqual(problems, ["field status: must be team_run when source is team"])

    def test_team_note_uses_the_team_headings_and_a_user_experience_may_not(self):
        (self.root / "experiences").mkdir()
        path = self.root / "experiences" / "sample-experience.md"
        path.write_text(EXPERIENCE.replace("source: user", "source: team").replace("status: self_reported", "status: team_run"), encoding="utf-8")
        problems = community.read(self.root, Path("experiences/sample-experience.md"))["problems"]
        self.assertTrue(problems[0].startswith("second-level headings must be exactly, in order: 1. 策略基础逻辑"))
        path.write_text(TEAM_NOTE.replace("source: team", "source: user").replace("status: team_run", "status: self_reported"), encoding="utf-8")
        problems = community.read(self.root, Path("experiences/sample-experience.md"))["problems"]
        self.assertTrue(problems[0].startswith("second-level headings must be exactly, in order: Setup"))

    def test_experience_may_not_claim_to_be_official(self):
        (self.root / "experiences").mkdir()
        (self.root / "experiences" / "sample-experience.md").write_text(EXPERIENCE.replace("source: user", "source: official"), encoding="utf-8")
        problems = community.read(self.root, Path("experiences/sample-experience.md"))["problems"]
        self.assertTrue(any("source" in p for p in problems))


class BundleTest(EntryTest):
    # 随 AlgoRover 插件发的那份 skill：和单独安装的只差安装方式一行
    def setUp(self):
        super().setUp()
        shutil.copytree(ROOT / "skills", self.root / "skills")
        self.assertEqual(community.bundle(self.root), 0)
        self.out = self.root / "_bundle" / "agent-community"

    def test_bundled_skill_differs_in_the_one_line_that_says_how_it_was_installed(self):
        installed = (ROOT / "skills/agent-community/SKILL.md").read_text(encoding="utf-8").splitlines()
        bundled = (self.out / "SKILL.md").read_text(encoding="utf-8").splitlines()
        self.assertEqual(len(installed), len(bundled))
        self.assertEqual([(a, b) for a, b in zip(installed, bundled) if a != b], [(community.STANDALONE, community.BUNDLED)])

    def test_bundle_carries_the_current_rules(self):
        self.assertEqual(sorted(path.name for path in self.out.iterdir()), ["RULES.md", "SKILL.md"])
        self.assertEqual((self.out / "RULES.md").read_bytes(), (ROOT / "skills/agent-community/RULES.md").read_bytes())

    def test_bundle_names_no_assistant(self):
        # AlgoRover 的插件给每个 AI 客户端各生成一份，文字里出现别的客户端的名字就拒绝生成
        for name in ("SKILL.md", "RULES.md"):
            self.assertIsNone(re.search(r"\b(Codex|Claude|Cursor|WorkBuddy|Antigravity)\b", (self.out / name).read_text(encoding="utf-8")), name)

    def test_skill_without_the_install_line_is_not_bundled(self):
        path = self.root / "skills/agent-community/SKILL.md"
        path.write_text(path.read_text(encoding="utf-8").replace(community.STANDALONE, ""), encoding="utf-8")
        self.assertEqual(community.bundle(self.root), 1)


class RepositoryTest(unittest.TestCase):
    def test_every_entry_in_the_repository_is_valid(self):
        problems = [f"{record['path']}: {p}" for record in community.load(ROOT) for p in record["problems"]]
        self.assertEqual(problems, [])

    def test_the_closed_list_in_the_repository_is_valid(self):
        self.assertEqual(community.closed(ROOT, community.load(ROOT))[1], [])
        self.assertEqual(sorted(community.SPEC["closed"]["outcomes"]), sorted(community.SPEC["closed"]["list"]["items"]["properties"]["outcome"]["enum"]))

    def test_rules_name_the_version_of_the_skill_file(self):
        # RULES.md 通告的当前版本要和仓库里的 SKILL.md 一致，否则刚装好的用户也会被提示升级
        skill = (ROOT / "skills/agent-community/SKILL.md").read_text(encoding="utf-8")
        rules = (ROOT / "skills/agent-community/RULES.md").read_text(encoding="utf-8")
        installed = re.search(r"^This installed file is version (\d+)\.$", skill, re.MULTILINE).group(1)
        current = re.search(r"^The current version is (\d+)\.$", rules, re.MULTILINE).group(1)
        self.assertEqual(installed, current)
        self.assertIn(f"- Version {current}, ", rules)

    def test_installed_skills_accept_the_submit_address(self):
        # 用户装的 SKILL.md 只往 algorover.ai 下的地址投稿，改了地址要先过这一条
        address = urlsplit(community.SPEC["site"]["submit_url"])
        self.assertEqual(address.scheme, "https")
        self.assertTrue(address.hostname == "algorover.ai" or address.hostname.endswith(".algorover.ai"))

    def test_every_action_has_a_meaning(self):
        allowed = community.SPEC["records"]["issues"]["frontmatter"]["properties"]["actions"]["items"]["enum"]
        self.assertEqual(sorted(allowed), sorted(community.SPEC["actions"]))

    def test_research_issues_say_nothing_the_listed_plugin_cannot_show(self):
        # product 只有 research 的条目显示在上架插件目录的 Research 里：不提 Live、兑换和邀请、升级、交易所账户和密钥，
        # 不用 deploy、live trading、order 这几个词，修复动作只用 Research 有的
        words = re.compile(r"\b(?:live|redeem\w*|invite\w*|upgrad\w*|deploy\w*|orders?)\b|api keys?|exchange accounts?", re.IGNORECASE)
        local = {"diagnose", "status", "start_runtime", "explain_failure", "test_credentials", "reload_plugin_session", "update_plugin"}
        records = [record for record in community.load(ROOT) if record["path"].startswith("issues/") and record["meta"]["product"] == ["research"]]
        self.assertGreaterEqual(len(records), 20)
        for record in records:
            with self.subTest(record["path"]):
                self.assertIsNone(words.search((ROOT / record["path"]).read_text(encoding="utf-8")))
                self.assertEqual(set(record["meta"]["actions"]) & local, set())


if __name__ == "__main__":
    unittest.main()
