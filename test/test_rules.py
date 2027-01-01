"""Offline regression checks. Run from the repository root with unittest discover."""
import hashlib
import json
import posixpath
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.parse import unquote

from scripts import gen_comparison, loon2egern, sync, update_chatgpt_voice as voice
from scripts.rule_files import GROUPS, lists

ROOT = Path(__file__).resolve().parents[1]


class PipelineTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def put(self, rel, text):
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")
        return path

    def test_convert_and_regenerate(self):
        self.put("Custom/template.list", "# template\n")
        self.put("Custom/empty.list", "")
        self.put("Rules/Unified/b.list", "# 说明: B\nIP-CIDR,10.0.0.0/8\n")
        self.put("Rules/Unified/a.list", "\ufeff# header\n; skip\n// skip\n"
                 ".example.com\n+.example.com\nDOMAIN-SUFFIX,no\nDOMAIN-KEYWORD,1e100\n"
                 "IP-CIDR6,::1/128,no-resolve\nUSER-AGENT,example\n")
        self.put("Rules/Unified/mix.list", "IP-CIDR,10.0.0.0/8,no-resolve\nIP-CIDR,10.0.0.0/8\n")
        for run in range(2):
            loon2egern.generate(self.root)
            gen_comparison.generate(self.root)
            paths = [*self.root.rglob("*.yaml"), *self.root.rglob("*.md")]
            current = {p: p.stat().st_mtime_ns for p in paths}
            if run:
                self.assertEqual(first, current)
            first = current
        base = self.root / "Egern/Rules"
        result = (base / "Unified/a.yaml").read_text(encoding="utf-8")
        self.assertEqual(result.count("- example.com"), 1)
        for text in ("no_resolve: true", "- 'no'", "- '1e100'", "# [未转换] USER-AGENT,example"):
            self.assertIn(text, result)
        report = (base / "CONVERSION.md").read_text(encoding="utf-8")
        self.assertIn("混用的文件（1 个）", report)
        self.assertIn("Rules/Unified/mix.list", report)
        self.assertNotIn("\\", report)
        table = (self.root / "RULES_COMPARISON.md").read_text(encoding="utf-8")
        self.assertNotIn("empty.list", table)
        self.assertLess(table.index("[a.list]"), table.index("[b.list]"))

    def test_voice_refresh_preserves_rules_and_rejects_invalid_feeds(self):
        head = "DOMAIN-SUFFIX,chatgpt.com\n" + voice.BEGIN
        tail = voice.END + "DOMAIN-SUFFIX,openai.com\n"
        path = self.put("Custom/ChatGPT.list", head + tail)
        v4 = {"ipv4Prefix": "1.1.1.1/32"}
        v6 = {"ipv6Prefix": "2606:4700:4700::1111/128"}
        voice.update(path, {"prefixes": [v6, v4, v4]})
        expected = (head + "IP-CIDR,1.1.1.1/32,no-resolve\n"
                    "IP-CIDR6,2606:4700:4700::1111/128,no-resolve\n" + tail)
        for bad in [[], [{"ipv4Prefix": "0.0.0.0/0"}], [v4, {"ipv4Prefix": "127.0.0.1/32"}]]:
            with self.assertRaises(ValueError):
                voice.update(path, {"prefixes": bad})
        self.assertEqual(path.read_text(encoding="utf-8"), expected)

    def test_remove_only_generated_orphans(self):
        src = self.put("Rules/Unified/Old.list", "DOMAIN,old.example")
        manual = self.put("Egern/Rules/Unified/Notes.yaml", "# handwritten")
        loon2egern.generate(self.root)
        src.unlink()
        loon2egern.generate(self.root)
        self.assertTrue(manual.exists())
        self.assertFalse((manual.parent / "Old.yaml").exists())
        self.assertNotIn("Old.yaml", (manual.parent.parent / "INDEX.md").read_text(encoding="utf-8"))

    def test_pruning_preserves_unmanaged_files(self):
        old = self.put("Cloud/Old.list", "# 来源: blackmatrix7/ios_rule_script rule/Loon/Cloud/Old.list")
        manual = self.put("Cloud/Local.list", "DOMAIN,example.com")
        live = self.put("Cloud/New.list", "# 来源: blackmatrix7/ios_rule_script rule/Loon/Cloud/New.list")
        self.assertEqual(sync.prune_tree(self.root, {"Cloud/New.list"}), [old])
        self.assertFalse(old.exists())
        self.assertTrue(manual.exists())
        self.assertTrue(live.exists())

    def test_interrupted_write_keeps_previous_file(self):
        path = self.put("rules.list", "before")
        with patch.object(Path, "replace", side_effect=OSError("interrupted")):
            with self.assertRaises(OSError):
                sync.write_if_changed(path, "after")
        self.assertEqual(path.read_text(), "before")
        self.assertEqual(list(self.root.iterdir()), [path])

    def test_distinct_types_survive_merge(self):
        rule = "DOMAIN,example.com"
        a = {"name": "App-Test", "lines": [rule]}
        b = {"name": "AppTest", "lines": [rule, "DOMAIN-SUFFIX,example.com"]}
        sources = {"quixoticheart": [a], "blackmatrix7": [b]}
        merged, stats = sync.build_unified(sources, list(sources))
        self.assertEqual(merged["App-Test.list"]["rules"], 2)
        self.assertEqual(stats["duplicates_across_sources"], 1)
        self.assertEqual(len(stats["conflicts"]), 1)

    def test_fallback_keeps_nested_files(self):
        old = {"Cloud/Example/Example.list"}
        with patch.object(sync, "fetch_text", side_effect=[sync.FetchError("offline"), "[]"]):
            self.assertEqual(sync.list_blackmatrix7_files(old), sorted(old))

    def test_sync_guards(self):
        old = self.put("Rules/QuixoticHeart/Old.list", "original")
        files = {"New.list": {"name": "New", "rules": 1, "lines": ["DOMAIN,new.example"]}}
        counts = dict(categories=1, rules=1, domain_entries=0)
        for failed, missing in [(["Old.list"], []), ([], ["A/A"]), ([], [])]:
            with patch.object(sync, "fetch_source_quixoticheart", return_value=(files, failed)), \
                 patch.object(sync, "fetch_source_blackmatrix7", return_value=(files, [], missing, counts)):
                if failed or missing:
                    with self.assertRaises(sync.FetchError):
                        sync.sync(self.root)
                else:
                    self.assertTrue(sync.sync(self.root, dry_run=True)["dry_run"])
                    self.assertTrue(sync.sync(self.root, limit=1)["dry_run"])
                self.assertEqual(old.read_text(), "original")
                self.assertEqual([p for p in self.root.rglob("*") if p.is_file()], [old])


class RepositoryTests(unittest.TestCase):
    def test_chatgpt_and_codex_scope(self):
        path = ROOT / "Custom/ChatGPT.list"
        lines = path.read_text(encoding="utf-8").splitlines()
        rules = [line.split(",") for line in lines if line and not line.startswith("#")]
        exact = {r[1] for r in rules if r[0] == "DOMAIN"}
        suffixes = {r[1] for r in rules if r[0] == "DOMAIN-SUFFIX"}
        ips = [r for r in rules if r[0] in ("IP-CIDR", "IP-CIDR6")]
        self.assertEqual(len(rules), len(exact) + len(suffixes) + len(ips))
        self.assertTrue(ips)
        for kind, value, flag in ips:
            self.assertTrue(value.endswith("/32" if kind == "IP-CIDR" else "/128"))
            self.assertEqual(flag, "no-resolve")

        def matches(host):
            return host in exact or any(host == s or host.endswith("." + s) for s in suffixes)

        for host in ("chatgpt.com", "ws.chatgpt.com", "auth.openai.com", "api.openai.com",
                     "files.oaiusercontent.com", "cdn.oaistatic.com", "challenges.cloudflare.com"):
            self.assertTrue(matches(host), host)
        for host in ("github.com", "registry.npmjs.org", "pypi.org", "openai.example.com",
                     "unrelatedchatgpt.com", "api.stripe.com", "www.cloudflare.com", "other.livekit.cloud"):
            self.assertFalse(matches(host), host)

    def test_manifest(self):
        data = json.loads((ROOT / "Rules/.sync-manifest.json").read_text(encoding="utf-8"))
        entries = data["files"] + data["unified"]
        self.assertCountEqual([e["path"] for e in entries],
                              [p.relative_to(ROOT).as_posix() for p in (ROOT / "Rules").rglob("*.list")])
        for entry in entries:
            path = ROOT / entry["path"]
            raw = path.read_bytes().replace(b"\r\n", b"\n")
            self.assertEqual(hashlib.sha256(raw).hexdigest(), entry["sha256"], str(path))

    def test_import_pairs(self):
        def not_empty(path):
            with path.open(encoding="utf-8-sig") as f:
                return any(line.strip() for line in f)

        paths = {p.relative_to(ROOT).as_posix() for g in GROUPS for p in lists(ROOT, g) if not_empty(p)}
        outputs = {"Egern/" + p[:-5] + ".yaml" for p in paths}
        actual = {p.relative_to(ROOT).as_posix() for p in (ROOT / "Egern").rglob("*.yaml")}
        self.assertEqual(outputs, actual)
        table = unquote((ROOT / "RULES_COMPARISON.md").read_text(encoding="utf-8"))
        targets = re.findall(re.escape(gen_comparison.RAW_BASE) + r"/([^&)]+)", table)
        self.assertCountEqual(targets, paths | outputs)

    def test_local_links_and_raw_urls(self):
        # Compare case-sensitive names even on Windows.
        paths = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*")
                 if ".git" not in p.parts and "__pycache__" not in p.parts}
        raw = re.compile(re.escape(gen_comparison.RAW_BASE) + r"""/([\w./-]+\.(?:list|yaml|plugin|js))\b""")
        for rel in paths:
            if not rel.endswith((".md", ".plugin", "_Widget.js", "ChinaBroadnet.yaml", "ChinaUnicom.yaml")):
                continue
            text = unquote((ROOT / rel).read_text(encoding="utf-8"))
            for target in raw.findall(text):
                self.assertTrue(target in paths, f"{rel} -> {target}")
            if not rel.endswith(".md"):
                continue
            for target in re.findall(r"\]\(([^)]+)\)", text):
                if ":" in target or target.startswith(("#", "//")):
                    continue
                local = posixpath.normpath(posixpath.join(posixpath.dirname(rel), target.split("#")[0]))
                self.assertTrue(local in paths, f"{rel} -> {target}")
