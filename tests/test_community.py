import json
import shutil
import sys
import unittest
from pathlib import Path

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
        self.addCleanup(shutil.rmtree, self.root)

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
        fixtures = ROOT / "tests" / "fixtures"
        for path in sorted((fixtures / "issues").glob("*.md")):
            with self.subTest(path.name):
                self.assertEqual(community.read(fixtures, path.relative_to(fixtures))["problems"], [])


class RepositoryTest(unittest.TestCase):
    def test_every_entry_in_the_repository_is_valid(self):
        problems = [f"{record['path']}: {p}" for record in community.load(ROOT) for p in record["problems"]]
        self.assertEqual(problems, [])

    def test_every_action_has_a_meaning(self):
        allowed = community.SPEC["records"]["issues"]["frontmatter"]["properties"]["actions"]["items"]["enum"]
        self.assertEqual(sorted(allowed), sorted(community.SPEC["actions"]))


if __name__ == "__main__":
    unittest.main()
