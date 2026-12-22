#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""生成 RULES_COMPARISON.md：仓库内全部规则的 Loon / Egern 对照表。

用法: python scripts/gen_comparison.py [仓库根目录]   # 默认脚本上级目录

每行六列：序号 | 说明 | 目录 | Loon 规则 | 目录 | Egern 规则
- 「Loon 规则」列为规则名（.list），链接到 Loon 一键导入通用链接，装有 Loon 的
  iOS 设备点击后直接唤起 Loon 进入导入流程。
- 「Egern 规则」列为规则名（.yaml），链接到 egernapp.com 通用链接
  （egern:/rules/new?type=rule_set），装有 Egern 的 iOS 设备点击后直接唤起 Egern 添加规则集。
- Egern 目录沿用约定：同名、.list → .yaml、目录结构原样保留（Egern/ 前缀）。

输出确定性：不写生成时间，内容只随规则变化而变化。
"""

import re
import sys
from urllib.parse import quote
from io import StringIO
from pathlib import Path

if __package__:
    from .rule_files import GROUPS, lists, write_if_changed
else:
    from rule_files import GROUPS, lists, write_if_changed

RAW_BASE = "https://raw.githubusercontent.com/moyuzaime/LoonRules/main"
GH_TREE = "https://github.com/moyuzaime/LoonRules/tree/main"
LOON_IMPORT = "https://www.nsloon.com/openloon/import?rules={q}"
EGERN_IMPORT = "https://egernapp.com/rules/new/?match={q}&type=rule_set"

# 自用规则说明（Custom/）
CUSTOM_DESC = {
    "18comic.list": "禁漫天堂（网页、API、图片和线路更新）",
    "Picacomic.list": "哔咔（网页、API、图片和下载）",
    "Baozimh.list": "包子漫画（简繁体站点、App 接口、下载和图片）",
    "MangacopyImages.list": "热辣漫画和拷贝漫画（共用图片节点，直连）",
    "Hotmanga.list": "热辣漫画（主站、API 和其他资源，代理）",
    "Mangacopy.list": "拷贝漫画（主站、API 和其他资源，代理）",
    "Manga1234.list": "漫画1234网（主站和阅读器，代理）",
    "Manga1234Images.list": "漫画1234网（图片，直连）",
    "EHentai.list": "E-Hentai / ExHentai（图片、H@H、Wiki、Tracker 和 HentaiVerse）",
    "Direct.list": "模板：指定域名直连（注释示例，未启用）",
    "Proxy.list": "模板：指定域名走代理（注释示例，未启用）",
    "Reject.list": "模板：拦截指定域名（注释示例，未启用）",
    "ExactDomain.list": "模板：精确匹配写法示例（注释示例，未启用）",
}

GROUP_TITLES = {
    "Custom": "Custom（自用规则）",
    "Rules/Unified": "Rules/Unified（统一库）",
    "Rules/blackmatrix7": "Rules/blackmatrix7（来源二镜像）",
    "Rules/QuixoticHeart": "Rules/QuixoticHeart（来源一镜像）",
}


def gh_slug(heading):
    """按 GitHub 规则把标题转成锚点 slug。"""
    h = heading.strip().lower()
    h = re.sub(r"[^\w\u4e00-\u9fff\- ]", "", h)
    return re.sub(r" ", "-", h)


def header_field(path, field):
    """读取 .list 文件头注释中 `# field: value` 的值（只取第一个）。"""
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            for line in f:
                if line.strip() and not line.startswith("#"):
                    break
                m = re.match(r"#\s*%s:\s*(.*)" % re.escape(field), line.strip())
                if m:
                    return m.group(1).strip()
    except OSError:
        pass
    return ""


def describe(group, loon_path):
    if group == "Custom":
        return CUSTOM_DESC.get(loon_path.name) or header_field(loon_path, "用途")
    return header_field(loon_path, "说明") or header_field(loon_path, "目标") or ""


def generate(root: Path):
    sections = []
    total = 0
    errors = []

    for loon_group in GROUPS:
        if not (root / loon_group).is_dir():
            continue
        rows = []
        for path in lists(root, loon_group):
            rel = path.relative_to(root)
            loon_rel = rel.as_posix()
            loon_dir = rel.parent.as_posix() + "/"
            egern_rel = "Egern/" + rel.with_suffix(".yaml").as_posix()
            egern_dir = "Egern/" + loon_dir
            if not (root / egern_rel).is_file():
                if not path.read_text(encoding="utf-8-sig").strip():
                    continue
                errors.append("缺少 Egern 对应文件: %s（请先运行 scripts/loon2egern.py）" % egern_rel)
                continue
            name = path.stem
            loon_url = RAW_BASE + "/" + loon_rel
            egern_url = RAW_BASE + "/" + egern_rel
            loon_link = "[%s.list](%s)" % (name, LOON_IMPORT.format(q=quote(loon_url, safe="")))
            egern_link = "[%s.yaml](%s)" % (name, EGERN_IMPORT.format(q=quote(egern_url, safe="")))
            loon_dir_link = "[%s](%s/%s)" % (loon_dir, GH_TREE, loon_dir)
            egern_dir_link = "[%s](%s/%s)" % (egern_dir, GH_TREE, egern_dir)
            rows.append((describe(loon_group, path), loon_dir_link, loon_link, egern_dir_link, egern_link))
        sections.append((loon_group, rows))
        total += len(rows)

    if not sections:
        raise ValueError(f"{root} 下没有规则源目录")
    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)

    with StringIO() as f:
        f.write("# 全部规则对照表（Loon ↔ Egern）\n\n")
        f.write("仓库内全部规则集（含自用规则）的 Loon / Egern 双版本对照，共 %d 个。\n\n" % total)
        f.write("- **Loon 规则**列：点击后经 Loon 官方通用链接直接唤起 Loon 进入导入流程（规则文件 `.list`）。\n")
        f.write("- **Egern 规则**列：点击后经 egernapp.com 通用链接直接唤起 Egern 添加规则集（`egern:/rules/new`，类型 `rule_set`，规则文件 `.yaml`）。\n")
        f.write("- 两个**目录**列：链接到 GitHub 上对应目录（tree 页面），点击可直接浏览该目录下的文件。\n")
        f.write("- Egern 目录沿用转换约定：同名、`.list` → `.yaml`、目录结构原样保留（`Egern/` 前缀）。\n")
        f.write("- 本表由 [scripts/gen_comparison.py](scripts/gen_comparison.py) 生成并随每日同步更新；")
        f.write("格式/映射见 [docs/EGERN_RULES.md](docs/EGERN_RULES.md)。\n\n")
        f.write("> 点击跳转需要 iOS 设备已安装对应 App；策略/行为在导入后按你的配置指定。\n\n")

        f.write("**目录**\n\n")
        for loon_group, rows in sections:
            title = GROUP_TITLES.get(loon_group, loon_group)
            f.write("- [%s](#%s)（%d 个）\n" % (title, gh_slug(title), len(rows)))
        f.write("\n")

        for loon_group, rows in sections:
            f.write("## %s\n\n" % GROUP_TITLES.get(loon_group, loon_group))
            f.write("| 序号 | 说明 | 目录 | Loon 规则 | 目录 | Egern 规则 |\n")
            f.write("|---|---|---|---|---|---|\n")
            for i, (desc, loon_dir_link, loon_link, egern_dir_link, egern_link) in enumerate(rows, 1):
                f.write("| %d | %s | %s | %s | %s | %s |\n"
                        % (i, desc, loon_dir_link, loon_link, egern_dir_link, egern_link))
            f.write("\n")

        write_if_changed(root / "RULES_COMPARISON.md", f.getvalue().rstrip() + "\n")
    print("done: %d rows -> RULES_COMPARISON.md" % total)


if __name__ == "__main__":
    generate(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1])
