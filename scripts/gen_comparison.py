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

import os
import re
import sys
from urllib.parse import quote

RAW_BASE = "https://raw.githubusercontent.com/moyuzaime/LoonRules/main"
GH_TREE = "https://github.com/moyuzaime/LoonRules/tree/main"
LOON_IMPORT = "https://www.nsloon.com/openloon/import?rules={q}"
EGERN_IMPORT = "https://egernapp.com/rules/new/?match={q}&type=rule_set"

# 自用规则说明（Custom/）
CUSTOM_DESC = {
    "18comic.list": "禁漫天堂：按域名关键字匹配",
    "Picacomic.list": "哔咔：按域名关键字匹配",
    "Baozimh.list": "包子漫画：精确域名匹配",
    "Hotmanga.list": "热辣漫画：精确域名匹配",
    "Mangacopy.list": "拷贝漫画：精确域名匹配",
    "Manga1234.list": "漫画1234网：后缀+精确混合匹配",
    "EHentai.list": "E-Hentai / ExHentai：主站、图片资源、H@H、Wiki、Tracker",
    "Direct.list": "模板：指定域名直连（注释示例，未启用）",
    "Proxy.list": "模板：指定域名走代理（注释示例，未启用）",
    "Reject.list": "模板：拦截指定域名（注释示例，未启用）",
    "ExactDomain.list": "模板：精确匹配写法示例（注释示例，未启用）",
}

# (Loon 组目录, Egern 组目录, 展示顺序)
GROUPS = [
    ("Custom", "Egern/Custom"),
    ("Rules/Unified", "Egern/Rules/Unified"),
    ("Rules/blackmatrix7", "Egern/Rules/blackmatrix7"),
    ("Rules/QuixoticHeart", "Egern/Rules/QuixoticHeart"),
]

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
                m = re.match(r"#\s*%s:\s*(.*)" % re.escape(field), line.strip())
                if m:
                    return m.group(1).strip()
    except OSError:
        pass
    return ""


def describe(group, loon_path):
    if group == "Custom":
        return CUSTOM_DESC.get(os.path.basename(loon_path), "")
    return header_field(loon_path, "说明") or header_field(loon_path, "目标") or ""


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    root = os.path.abspath(root)

    sections = []
    total = 0
    errors = []

    for loon_group, egern_group in GROUPS:
        base = os.path.join(root, loon_group)
        if not os.path.isdir(base):
            continue
        rows = []
        for dirpath, _dirnames, filenames in os.walk(base):
            for fn in sorted(filenames):
                if not fn.endswith(".list"):
                    continue
                loon_rel = os.path.relpath(os.path.join(dirpath, fn), root).replace("\\", "/")
                loon_dir = os.path.relpath(dirpath, root).replace("\\", "/") + "/"
                egern_rel = os.path.relpath(
                    os.path.join(root, egern_group, loon_rel[len(loon_group) + 1:-5] + ".yaml"),
                    root,
                ).replace("\\", "/")
                egern_dir = os.path.dirname(egern_rel) + "/"
                if not os.path.isfile(os.path.join(root, egern_rel)):
                    errors.append("缺少 Egern 对应文件: %s（请先运行 scripts/loon2egern.py）" % egern_rel)
                    continue
                name = fn[:-5]
                loon_url = RAW_BASE + "/" + loon_rel
                egern_url = RAW_BASE + "/" + egern_rel
                loon_link = "[%s.list](%s)" % (name, LOON_IMPORT.format(q=quote(loon_url, safe="")))
                egern_link = "[%s.yaml](%s)" % (name, EGERN_IMPORT.format(q=quote(egern_url, safe="")))
                loon_dir_link = "[%s](%s/%s)" % (loon_dir, GH_TREE, loon_dir)
                egern_dir_link = "[%s](%s/%s)" % (egern_dir, GH_TREE, egern_dir)
                rows.append((describe(loon_group, os.path.join(dirpath, fn)), loon_dir_link, loon_link, egern_dir_link, egern_link))
        sections.append((loon_group, egern_group, rows))
        total += len(rows)

    if errors:
        for e in errors:
            print("ERROR:", e)
        sys.exit(1)

    out = os.path.join(root, "RULES_COMPARISON.md")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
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
        for loon_group, _egern_group, rows in sections:
            title = GROUP_TITLES.get(loon_group, loon_group)
            f.write("- [%s](#%s)（%d 个）\n" % (title, gh_slug(title), len(rows)))
        f.write("\n")

        for loon_group, egern_group, rows in sections:
            f.write("## %s\n\n" % GROUP_TITLES.get(loon_group, loon_group))
            f.write("| 序号 | 说明 | 目录 | Loon 规则 | 目录 | Egern 规则 |\n")
            f.write("|---|---|---|---|---|---|\n")
            for i, (desc, loon_dir_link, loon_link, egern_dir_link, egern_link) in enumerate(rows, 1):
                f.write("| %d | %s | %s | %s | %s | %s |\n"
                        % (i, desc, loon_dir_link, loon_link, egern_dir_link, egern_link))
            f.write("\n")

    print("done: %d rows -> RULES_COMPARISON.md" % total)


if __name__ == "__main__":
    main()
