#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""将仓库内 Loon 规则（.list）转换为 Egern 规则集（YAML）。

用法: python scripts/loon2egern.py [仓库根目录]   # 默认脚本上级目录

输出位置与命名:
  Custom/<名>.list            ->  Egern/Custom/<名>.yaml
  Rules/QuixoticHeart/<名>.list   ->  Egern/Rules/QuixoticHeart/<名>.yaml
  Rules/blackmatrix7/<分类>/<名>.list -> Egern/Rules/blackmatrix7/<分类>/<名>.yaml
  Rules/Unified/<名>.list     ->  Egern/Rules/Unified/<名>.yaml
另生成 Egern/Rules/INDEX.md（索引）与 Egern/Rules/CONVERSION.md（转换报告）。

映射（Loon -> Egern）:
  DOMAIN,x          -> domain_set
  DOMAIN-SUFFIX,x   -> domain_suffix_set
  DOMAIN-KEYWORD,x  -> domain_keyword_set
  DOMAIN-WILDCARD,x -> domain_wildcard_set
  IP-CIDR,x/n       -> ip_cidr_set
  IP-CIDR6,x/n      -> ip_cidr_set
  裸域名 .x         -> domain_suffix_set（blackmatrix7 _Domain.list 约定：.x=后缀）
  裸域名 x          -> domain_set
IP 规则带 ",no-resolve" 且全文件一致时输出 no_resolve: true（文件级开关）；
混合时省略并记入报告。
不支持的类型（IP-ASN / USER-AGENT / PROCESS-NAME / URL-REGEX）原样保留为 YAML
注释（# [未转换] ...）并计入报告。
逐条 "# 目标:" 注释为生成元数据，不写入输出；文件头注释保留。
仅含注释的模板文件也输出（保留注释示例，无生效规则）；完全空文件跳过。
"""

import os
import re
import sys
import time

# --------------------------------------------------------------------------
# 配置

# 需要转换的源目录 -> 输出目录
SOURCES = [
    ("Custom", "Egern/Custom"),
    ("Rules/QuixoticHeart", "Egern/Rules/QuixoticHeart"),
    ("Rules/blackmatrix7", "Egern/Rules/blackmatrix7"),
    ("Rules/Unified", "Egern/Rules/Unified"),
]

# Loon 规则类型 -> egern 集合键
TYPE_MAP = {
    "DOMAIN": "domain_set",
    "DOMAIN-SUFFIX": "domain_suffix_set",
    "DOMAIN-KEYWORD": "domain_keyword_set",
    "DOMAIN-WILDCARD": "domain_wildcard_set",
    "DOMAIN-REGEX": "domain_regex_set",
    "IP-CIDR": "ip_cidr_set",
    "IP-CIDR6": "ip_cidr_set",
}

# egern 无法表达、保留为注释的 Loon 类型
UNSUPPORTED = {
    "IP-ASN": "IP-ASN",
    "USER-AGENT": "USER-AGENT",
    "PROCESS-NAME": "PROCESS-NAME",
    "URL-REGEX": "URL-REGEX",
}

# 集合键的输出顺序（对齐 QuixoticHeart/rule-set 的 egern 文件风格）
KEY_ORDER = [
    "domain_set",
    "domain_suffix_set",
    "domain_keyword_set",
    "domain_wildcard_set",
    "domain_regex_set",
    "ip_cidr_set",
]

YAML_QUOTE_RE = re.compile(r"^[-?:,\[\]{}#&*!|>'\"%@`]")

# --------------------------------------------------------------------------
# 工具


def yaml_str(v):
    """把值安全地写成 YAML 标量；必要时加单引号。"""
    if YAML_QUOTE_RE.match(v) or re.search(r"[\s:]", v):
        return "'" + v.replace("'", "''") + "'"
    return v


def read_header_and_body(path):
    """返回 (头部注释行列表, 正文行列表)。"""
    header, body = [], []
    in_header = True
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            s = line.rstrip("\n").rstrip("\r")
            if in_header:
                if s.startswith("#"):
                    header.append(s)
                elif s.strip() == "":
                    continue  # 头部与正文之间的空行不保留
                else:
                    in_header = False
                    body.append(s)
            else:
                body.append(s)
    return header, body


def parse_rule(line):
    """解析一条 Loon 规则行。

    返回 (kind, value, no_resolve, raw)：
      kind: 'domain_set' 等输出键 / 'UNSUPPORTED:<类型>' / None（跳过）
    """
    s = line.strip()
    if not s or s.startswith("#"):
        return None, None, None, None
    if "," not in s:
        # 裸域名：.x = 后缀，x = 精确（blackmatrix7 _Domain.list 约定）
        if s.startswith("."):
            return "domain_suffix_set", s[1:], False, s
        return "domain_set", s, False, s
    parts = s.split(",")
    typ = parts[0].strip().upper()
    value = parts[1].strip()
    flags = [p.strip() for p in parts[2:]]
    no_resolve = any(f.lower() == "no-resolve" for f in flags)
    if typ in TYPE_MAP:
        return TYPE_MAP[typ], value, no_resolve, s
    if typ in UNSUPPORTED:
        return "UNSUPPORTED:" + typ, s, False, s
    return "UNSUPPORTED:UNKNOWN", s, False, s


def dedupe(seq):
    seen = set()
    out = []
    for v in seq:
        if v not in seen:
            seen.add(v)
            out.append(v)
    return out


def convert_file(src, dst, stats):
    """转换单个文件；返回 True 表示有产出。"""
    header, body = read_header_and_body(src)
    sets = {k: [] for k in KEY_ORDER}
    unsupported_lines = []
    ip_lines = 0
    ip_no_resolve = 0

    for line in body:
        kind, value, no_resolve, raw = parse_rule(line)
        if kind is None:
            continue
        if kind.startswith("UNSUPPORTED:"):
            unsupported_lines.append(raw)
            typ = kind.split(":", 1)[1]
            stats["unsupported"][typ] = stats["unsupported"].get(typ, 0) + 1
            if typ not in stats["unsupported_files"]:
                stats["unsupported_files"][typ] = []
            stats["unsupported_files"][typ].append(os.path.relpath(src, stats["root"]))
            continue
        sets[kind].append(value)
        stats["mapped"][kind] = stats["mapped"].get(kind, 0) + 1
        if kind == "ip_cidr_set":
            ip_lines += 1
            if no_resolve:
                ip_no_resolve += 1

    for k in KEY_ORDER:
        before = len(sets[k])
        sets[k] = dedupe(sets[k])
        removed = before - len(sets[k])
        if removed:
            stats["dedup"][k] = stats["dedup"].get(k, 0) + removed
        stats["out"][k] = stats["out"].get(k, 0) + len(sets[k])

    total_rules = sum(len(sets[k]) for k in KEY_ORDER)
    if total_rules == 0 and not unsupported_lines and not header:
        stats["skipped_empty"].append(os.path.relpath(src, stats["root"]))
        return False
    if total_rules == 0 and not unsupported_lines:
        # 仅注释的模板文件：也输出（保留注释示例，无生效规则）
        stats["templates"].append(os.path.relpath(src, stats["root"]))

    # no_resolve：仅当文件含 IP 规则且全部带 no-resolve 时输出文件级开关
    emit_no_resolve = ip_lines > 0 and ip_no_resolve == ip_lines
    if ip_lines > 0 and ip_no_resolve != ip_lines:
        stats["mixed_no_resolve"].append(os.path.relpath(src, stats["root"]))
    if emit_no_resolve:
        stats["no_resolve_files"] += 1

    rel = os.path.relpath(src, stats["root"]).replace("\\", "/")
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, "w", encoding="utf-8", newline="\n") as f:
        for h in header:
            f.write(h + "\n")
        f.write("# 由 ProxyRules scripts/loon2egern.py 转换自 %s\n" % rel)
        if emit_no_resolve:
            f.write("no_resolve: true\n")
        for k in KEY_ORDER:
            if sets[k]:
                f.write(k + ":\n")
                for v in sets[k]:
                    f.write("- " + yaml_str(v) + "\n")
        if unsupported_lines:
            f.write("# ---- 以下为 Egern 不支持的规则类型，原样保留 ----\n")
            for raw in unsupported_lines:
                f.write("# [未转换] " + raw + "\n")
    stats["converted"] += 1
    return True


# --------------------------------------------------------------------------
# 主流程


def main():
    root = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    root = os.path.abspath(root)
    stats = {
        "root": root,
        "converted": 0,
        "mapped": {},
        "out": {},
        "unsupported": {},
        "unsupported_files": {},
        "skipped_empty": [],
        "templates": [],
        "mixed_no_resolve": [],
        "no_resolve_files": 0,
        "dedup": {},
    }

    start = time.time()
    for src_dir, dst_dir in SOURCES:
        base = os.path.join(root, src_dir)
        if not os.path.isdir(base):
            continue
        for dirpath, _dirnames, filenames in os.walk(base):
            for fn in sorted(filenames):
                if not fn.endswith(".list"):
                    continue
                src = os.path.join(dirpath, fn)
                rel = os.path.relpath(src, base)
                dst = os.path.join(root, dst_dir, rel[:-5] + ".yaml")
                convert_file(src, dst, stats)

    write_index(root, stats)
    write_report(root, stats, time.time() - start)
    print("done: converted=%d files, skipped_empty=%d" % (stats["converted"], len(stats["skipped_empty"])))


def write_index(root, stats):
    """生成 Egern/Rules/INDEX.md：Unified 统一库索引 + 使用说明。"""
    unified_dir = os.path.join(root, "Egern", "Rules", "Unified")
    rows = []
    if os.path.isdir(unified_dir):
        for fn in sorted(os.listdir(unified_dir)):
            if not fn.endswith(".yaml"):
                continue
            p = os.path.join(unified_dir, fn)
            header, _body = read_header_and_body(p)
            origins = ""
            count = 0
            for h in header:
                m = re.match(r"# 合并来源:\s*(.*)", h)
                if m:
                    origins = m.group(1).strip()
            # 规则数以转换后的实际条目为准（已去重、未支持规则不在其中）
            with open(p, encoding="utf-8", errors="replace") as f:
                count = sum(1 for line in f if line.startswith("- "))
            name = fn[:-5]
            url = ("https://raw.githubusercontent.com/moyuzaime/LoonRules/main/"
                   "Egern/Rules/Unified/" + fn)
            rows.append((name, count, origins, url))

    out = os.path.join(root, "Egern", "Rules", "INDEX.md")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write("# Egern 规则集索引（自动生成）\n\n")
        f.write("本目录由 `scripts/loon2egern.py` 从 Loon 规则转换而来，与 `Rules/` 一一对应：\n\n")
        f.write("- `Egern/Rules/QuixoticHeart/`  <- `Rules/QuixoticHeart/`（来源一镜像）\n")
        f.write("- `Egern/Rules/blackmatrix7/`  <- `Rules/blackmatrix7/`（来源二镜像，保留上游目录）\n")
        f.write("- `Egern/Rules/Unified/`      <- `Rules/Unified/`（同名分类合并去重后的统一库）\n")
        f.write("- `Egern/Custom/`             <- `Custom/`（自维护域名规则）\n\n")
        f.write("在 Egern 配置的规则段中按需引用下面的 Raw URL（rule_set），策略由引用处指定。\n")
        f.write("格式与映射说明见 [docs/EGERN_RULES.md](../../docs/EGERN_RULES.md)，"
                "转换报告见 [CONVERSION.md](CONVERSION.md)。\n\n")
        f.write("## Unified 统一库（%d 个）\n\n" % len(rows))
        f.write("| # | 分类 | 规则数 | 来源 | Raw URL |\n|---|---|---|---|---|\n")
        for i, (name, count, origins, url) in enumerate(rows, 1):
            f.write("| %d | `%s` | %d | %s | [%s.yaml](%s) |\n" % (i, name, count, origins, name, url))
    stats["index_rows"] = len(rows)


def write_report(root, stats, elapsed):
    out = os.path.join(root, "Egern", "Rules", "CONVERSION.md")
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write("# Loon → Egern 转换报告（自动生成）\n\n")
        f.write("生成时间：%s（本地）\n\n" % time.strftime("%Y-%m-%d %H:%M"))
        f.write("- 转换文件数：%d\n" % stats["converted"])
        f.write("- 仅注释模板（无生效规则，仍输出）：%d\n" % len(stats["templates"]))
        f.write("- 跳过（完全空文件）：%d\n\n" % len(stats["skipped_empty"]))
        f.write("## 类型映射统计（源规则条数）\n\n")
        f.write("| Loon 类型 | 条数 | egern 集合键 |\n|---|---|---|\n")
        order = list(TYPE_MAP.values()) + ["UNSUPPORTED"]
        for k in KEY_ORDER:
            v = stats["mapped"].get(k, 0)
            loon = next((t for t, m in TYPE_MAP.items() if m == k), k)
            f.write("| %s | %d | `%s` |\n" % (loon, v, k))
        for t, v in sorted(stats["unsupported"].items()):
            f.write("| %s | %d | 不支持，保留为注释 |\n" % (t, v))
        f.write("\n## 说明\n\n")
        f.write("- 同一集合内完全相同的值会去重（如 `IP-CIDR,x,no-resolve` 与 `IP-CIDR,x` 两个变体合并为一条，"
                "语义不变）：本次共去除 %d 条重复。\n" % sum(stats["dedup"].values()))
        f.write("- IP 规则全部带 `no-resolve` 的文件输出 `no_resolve: true`（共 %d 个）；\n"
                % stats["no_resolve_files"])
        f.write("- `no-resolve` 与非 `no-resolve` IP 规则混用的文件（%d 个）省略该开关，"
                "即 egern 中这些规则会执行 DNS 解析后匹配（匹配面比 Loon 略宽）：\n\n"
                % len(stats["mixed_no_resolve"]))
        for p in stats["mixed_no_resolve"]:
            f.write("  - %s\n" % p)
        f.write("\n- 不支持类型保留为输出文件末尾的 `# [未转换]` 注释，源规则可查：\n\n")
        for t, files in sorted(stats["unsupported_files"].items()):
            f.write("  - %s：%d 条，涉及 %d 个文件（如 %s）\n"
                    % (t, stats["unsupported"].get(t, 0), len(set(files)),
                       sorted(set(files))[0] if files else "-"))
        f.write("\n- 仅注释模板文件（保留注释示例，无生效规则，可直接在其上填写 egern 规则）：\n\n")
        for p in stats["templates"]:
            f.write("  - %s\n" % p)
        f.write("\n- 跳过的完全空文件：\n\n")
        for p in stats["skipped_empty"]:
            f.write("  - %s\n" % p)
        f.write("\n耗时 %.1f 秒。\n" % elapsed)


if __name__ == "__main__":
    main()
