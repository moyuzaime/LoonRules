# Egern 规则集（由 Loon 规则转换）

`Egern/` 下的规则集由仓库内 Loon 规则（`Custom/` 与 `Rules/`）经
[scripts/loon2egern.py](../scripts/loon2egern.py) 全量转换而来，供 Egern 按需引用。
Loon 侧文件仍是唯一的数据源，`Egern/` 是生成产物（与 `Rules/` 的自动同步约定一致）。

## 文件位置与命名

| Loon 源 | Egern 输出 | 命名 |
| --- | --- | --- |
| `Custom/<名>.list` | `Egern/Custom/<名>.yaml` | 同名，`.list` → `.yaml` |
| `Rules/QuixoticHeart/<名>.list` | `Egern/Rules/QuixoticHeart/<名>.yaml` | 同上 |
| `Rules/blackmatrix7/<分类>/<名>.list` | `Egern/Rules/blackmatrix7/<分类>/<名>.yaml` | 同上，上游目录结构原样保留 |
| `Rules/Unified/<名>.list` | `Egern/Rules/Unified/<名>.yaml` | 同上 |

- 索引与订阅入口：[Egern/Rules/INDEX.md](../Egern/Rules/INDEX.md)（自动生成，含全部 Unified 分类的 Raw URL）
- 转换报告：[Egern/Rules/CONVERSION.md](../Egern/Rules/CONVERSION.md)（类型映射统计、未支持规则、去重与 no-resolve 说明，自动生成）
- `Custom/` 下仅含注释的模板（Direct/Proxy/Reject/ExactDomain）同样输出：生成的文件只有注释、
  无生效规则。请在对应的 Loon 源文件中维护，避免生成时覆盖改动。

## 规则集格式（Egern YAML）

与 QuixoticHeart/rule-set 发布的 `egern/` 规则集同构，顶层集合键：

| 键 | 内容 |
| --- | --- |
| `domain_set` | 精确域名 |
| `domain_suffix_set` | 域名后缀（匹配本身及子域） |
| `domain_keyword_set` | 域名关键字 |
| `domain_wildcard_set` | 域名通配 |
| `domain_regex_set` | 域名正则 |
| `ip_cidr_set` | IPv4 / IPv6 CIDR |
| `no_resolve: true` | 文件级开关：IP 规则匹配时不做 DNS 解析 |

## Loon → Egern 映射

| Loon | egern | 说明 |
| --- | --- | --- |
| `DOMAIN,x` | `domain_set` | 精确域名 |
| `DOMAIN-SUFFIX,x` | `domain_suffix_set` | 后缀匹配 |
| `DOMAIN-KEYWORD,x` | `domain_keyword_set` | 关键字匹配 |
| `DOMAIN-WILDCARD,x` | `domain_wildcard_set` | 通配匹配 |
| `IP-CIDR,x/n` / `IP-CIDR6,x/n` | `ip_cidr_set` | 合入同一集合 |
| 裸域名 `.x`（`_Domain.list`） | `domain_suffix_set` | blackmatrix7 约定：点前缀 = 后缀 |
| 裸域名 `x`（`_Domain.list`） | `domain_set` | 无点前缀 = 精确 |

**no-resolve**：Loon 的 `IP-CIDR,x,no-resolve` 是逐条标记，egern 是文件级开关。
文件内 IP 规则全部带 `no-resolve` 时输出 `no_resolve: true`；混用时省略该开关
（此时这些规则在 egern 中会先做 DNS 解析再匹配，匹配面比 Loon 略宽），
涉及的文件逐个列在 [CONVERSION.md](../Egern/Rules/CONVERSION.md) 中。

## 不支持的类型（保留为注释）

Egern 规则集无法表达以下 Loon 类型，转换时**原样保留**在输出文件末尾的
`# [未转换] ...` 注释中（不参与匹配），并在转换报告里按文件统计：

| 类型 | 说明 |
| --- | --- |
| `IP-ASN` | ASN 匹配，egern 规则集无对应键 |
| `USER-AGENT` | User-Agent 匹配，同上 |
| `PROCESS-NAME` | 进程名匹配，同上 |
| `URL-REGEX` | 完整 URL 正则（`domain_regex_set` 只覆盖域名部分，语义不等价） |

> 如后续 Egern 版本支持这些匹配类型，在 `scripts/loon2egern.py` 的 `TYPE_MAP`
> 中登记对应集合键并重跑即可。

## 其他转换约定

- 文件头注释（`# 统一规则库 | 分类…`、`# 合并来源…`、`# 说明…`、`# 规则数…`）原样保留为 YAML 注释。
- 正文中的逐条目标注释会被跳过，首条目标注释作为文件头保留。
- 同一集合内完全相同的值去重（例如 `IP-CIDR,x,no-resolve` 与 `IP-CIDR,x` 两个变体合并为一条，文件级解析开关按去重前的输入判断）。
- 输出文件为 UTF-8、LF 行尾。

## 在 Egern 中使用

按需要引用 Raw URL（与仓库内其他 `rule_set` 用法一致），例如统一库 Apple 分类：

```text
https://raw.githubusercontent.com/moyuzaime/LoonRules/main/Egern/Rules/Unified/apple.yaml
```

在 egern 配置的规则段中把该 URL 加为 `rule_set` 项，策略/行为在引用处按你的既有配置写法指定。
完整清单与全部 URL 见 [Egern/Rules/INDEX.md](../Egern/Rules/INDEX.md)；
全部规则的 Loon / Egern 双版本对照与「点击直达对应 App」链接见
[RULES_COMPARISON.md](../RULES_COMPARISON.md)（由 `scripts/gen_comparison.py` 生成，随每日同步更新）。

## 维护

`Egern/` 随仓库每日 08:00（北京时间）的 GitHub Actions 自动更新：同步任务抓取上游 Loon 规则后，
自动重跑 `scripts/loon2egern.py`，`Rules/` 与 `Egern/` 一并提交（无变化则跳过）。
手动改动 Loon 规则后，可本地运行同一脚本立即生成：

```bash
python scripts/loon2egern.py
python scripts/gen_comparison.py
```

两个脚本按相对路径稳定排序，只替换内容发生变化的文件。删除或清空源文件后，转换器会清理对应目录下带有一致来源标记的旧 YAML，保留手写文件。
