# ProxyRules · Loon 规则梳理说明

> 项目名 ProxyRules；仓库：`moyuzaime/LoonRules` — 面向 Loon 与 Egern 的规则与模块仓库
> （本文件梳理 Loon 侧；Egern 侧见 [docs/EGERN_RULES.md](docs/EGERN_RULES.md) 与
> [docs/EGERN_MODULES.md](docs/EGERN_MODULES.md)，双平台对照见 [RULES_COMPARISON.md](RULES_COMPARISON.md)）。
> 2026-12-01 起已并入原 moyuzaime/egern 的 Egern 模块（`ChinaUnicom/`、`ChinaBroadnet/`、`test/`），
> 双仓库完整提交历史保留。
> `Custom/` 存放自用域名规则及 ChatGPT 语音地址。第三方 Loon 规则以独立目录 `Rules/` 自动镜像，
> 不混入 `Custom/`，也不包含任何订阅 Token / 私有配置 / 证书 / 密码。

## 1. 目录结构

```
ProxyRules/
├── README.md                      # 使用说明与维护约定（Loon + Egern）
├── RULES_COMPARISON.md            # 全部规则 Loon/Egern 对照表（点击直达导入）
├── ChinaUnicom/                   # Egern 中国联通小组件模块（YAML + 脚本）
├── ChinaBroadnet/                 # Egern 中国广电小组件模块（YAML + 脚本）
├── test/                          # 规则、订阅链接及 Egern 模块测试
├── Custom/                        # 远程规则集（.list）
│   ├── ChatGPT.list               # ChatGPT、Codex 和 OpenAI API（代理）
│   ├── 18comic.list               # 禁漫天堂（已启用）
│   ├── Picacomic.list             # 哔咔（已启用）
│   ├── Baozimh.list               # 包子漫画（已启用）
│   ├── MangacopyImages.list       # 热辣漫画和拷贝漫画（共用图片节点，直连）
│   ├── Hotmanga.list              # 热辣漫画（主站、API 和其他资源，代理）
│   ├── Mangacopy.list             # 拷贝漫画（主站、API 和其他资源，代理）
│   ├── Manga1234.list             # 漫画1234网（主站和阅读器，代理）
│   ├── Manga1234Images.list       # 漫画1234网（图片，直连）
│   ├── EHentai.list               # E-Hentai / ExHentai（已启用）
│   ├── Direct.list                # 直连模板（注释状态）
│   ├── Proxy.list                 # 代理模板（注释状态）
│   ├── Reject.list                # 拦截模板（注释状态）
│   └── ExactDomain.list           # 精确匹配模板（注释状态）
├── Rules/                         # 第三方 Loon 规则（每日自动同步）
│   ├── QuixoticHeart/             # 来源一镜像（55 个）
│   ├── blackmatrix7/              # 来源二镜像（689 分类 / 815 个 .list）
│   ├── Unified/                   # 统一库（713 类）
│   └── INDEX.md                   # 索引 + 一键导入
├── Egern/                         # Egern 规则集（loon2egern.py 从 Loon 转换）
│   ├── Custom/  Rules/            # 与 Loon 侧一一对应（同名 .list → .yaml）
│   └── Rules/INDEX.md             # Egern 索引 + 转换报告
├── Plugins/AdBlock/               # 去广告插件
├── docs/                          # EGERN_RULES / EGERN_MODULES / THIRD_PARTY_RULES
└── scripts/                       # 规则同步、转换、对照表生成与文件写入工具
```

## 2. 已启用的规则（共 10 个文件、1,048 条规则）

| 文件 | 用途 | 实际生效规则 | Loon 一键导入 |
| --- | --- | --- | --- |
| `Custom/ChatGPT.list` | ChatGPT、Codex 和 OpenAI API | 17 条精确域名、9 条域名后缀和 859 个语音 IP | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FChatGPT.list) |
| `Custom/18comic.list` | 禁漫天堂（网页、API、图片和线路更新） | 共 60 条，含 1 条关键字、56 条域名后缀和 3 条精确域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2F18comic.list) |
| `Custom/Picacomic.list` | 哔咔（网页、API、图片和下载） | 共 15 条，含 2 条关键字和 13 条域名后缀 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FPicacomic.list) |
| `Custom/Baozimh.list` | 包子漫画（简繁体站点、App 接口、下载和图片） | 共 10 条域名后缀 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FBaozimh.list) |
| `Custom/MangacopyImages.list` | 热辣漫画和拷贝漫画（共用图片节点，直连） | 共 27 条精确域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FMangacopyImages.list) |
| `Custom/Hotmanga.list` | 热辣漫画（主站、API 和其他资源，代理） | 共 18 条，含 16 条域名后缀和 2 条精确域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FHotmanga.list) |
| `Custom/Mangacopy.list` | 拷贝漫画（主站、API 和其他资源，代理） | 共 18 条，含 14 条域名后缀和 4 条精确域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FMangacopy.list) |
| `Custom/Manga1234.list` | 漫画1234网（主站和阅读器，代理） | 共 5 条，含 1 条域名后缀和 4 条精确域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FManga1234.list) |
| `Custom/Manga1234Images.list` | 漫画1234网（图片，直连） | 共 2 条精确域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FManga1234Images.list) |
| `Custom/EHentai.list` | E-Hentai / ExHentai（图片、H@H、Wiki、Tracker 和 HentaiVerse） | 共 8 条域名后缀 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FEHentai.list) |

> Egern 版本：上表每个文件的同名 `.yaml` 在 `Egern/Custom/`（由 `scripts/loon2egern.py` 转换），
> 点击直达 Egern 添加规则集的链接见 [RULES_COMPARISON.md](RULES_COMPARISON.md)。

### ChatGPT 和 Codex

选用 [Loon 版](Custom/ChatGPT.list) 或 [Egern 版](Egern/Custom/ChatGPT.yaml)，指定同一个 `AI` 或代理策略，放在通用 AI、OpenAI 和 IP 规则之前。无需再叠加统一库的 OpenAI 规则。

- 按 [OpenAI 网络建议](https://help.openai.com/en/articles/9247338) 整理网页、App、登录、文件、WebSocket、支付和客服域名。补充 `chat.com`、`searchgpt.com` 跳转入口和[统一库 OpenAI 分类](Rules/Unified/OpenAI.list)中的专用验证、CDN 和语音域名。
- [Codex 两种登录方式](https://openai.com/index/unrolling-the-codex-agent-loop/)均已覆盖。使用 ChatGPT 登录时匹配 `chatgpt.com`，使用 OpenAI API 密钥时匹配 `api.openai.com`。GitHub、包管理器和自定义模型服务沿用原有分流。
- 共享域名可能被其他应用使用。包括 `intercom.io`、`intercomcdn.com`、`ct.sendgrid.net` 及子域，以及 `challenges.cloudflare.com`、`js.stripe.com` 等指定主机。
- 语音地址取自 [OpenAI 官方清单](https://openai.com/chatgpt-voice.json)。使用语音时建议选支持 UDP 3478 的节点，流式响应需支持 TCP 443 上的 WebSocket。地址变更时，在仓库根目录运行 `python scripts/update_chatgpt_voice.py`，再按 [README](README.md#维护约定) 重新生成双平台文件。

### 其他自用规则

- 哔咔保留 `picacomic` 和 `picaapi` 关键字，参考 [V2Fly Picacg](https://github.com/v2fly/domain-list-community/blob/master/data/picacg) 补充图片域名 `diwodiwo.xyz` 及备用入口。若同时启用去广告规则，建议将广告拦截放在哔咔分流之前。
- 禁漫天堂保留 `18comic` 关键字，结合 [V2Fly 18comic](https://github.com/v2fly/domain-list-community/blob/master/data/18comic)、[JMComic 客户端配置](https://github.com/hect0x7/JMComic-Crawler-Python/blob/master/src/jmcomic/jm_config.py) 和 [Venera 漫画源](https://github.com/venera-app/venera-configs/blob/main/jm.js) 补充网页、接口和图片域名。线路更新只匹配 3 个指定的云存储主机，避免影响其他用户的存储桶。
- 包子漫画按[包子漫画扩展](https://github.com/LittleSurvival/copymanga-copy20/blob/main/src/zh/baozimanhuaplus/src/eu/kanade/tachiyomi/extension/zh/baozimanhuaplus/Constants.kt)和 [Venera 配置](https://github.com/venera-app/venera-configs/blob/main/baozi.js)整理。用 `baozimh.com` 覆盖接口、封面和下载子域，用 `baozicdn.com`、`bzcdn.net` 覆盖各地区图片节点。
- [拷贝漫画](https://github.com/v2fly/domain-list-community/blob/master/data/copymanga)和[热辣漫画](https://github.com/keiyoushi/extensions-source/blob/main/src/zh/relamanhua/src/eu/kanade/tachiyomi/extension/zh/relamanhua/Relamanhua.kt)共用部分图片和静态资源。在 Loon 和 Egern 中，将 `MangacopyImages`（DIRECT）放在 `Mangacopy` 和 `Hotmanga` 之前。两站共用一份直连订阅，精确匹配 `s0.mangafunb.fun` 和 `sa.mangafunb.fun` 至 `sz.mangafunb.fun`，共 27 个主机。两份代理规则保留 `mangafunb.fun` 后缀，主站、API 和其他节点（包括 `s3.mangafunb.fun`）继续走代理。
- 拷贝漫画包含[新版接口](https://github.com/roxycon-dev/Ciallo-Reader/blob/main/docs/release-1.6.17-2026-12-07.md) `api.copy202601.com` 和 [Venera](https://github.com/venera-app/venera-configs/blob/main/copy_manga.js) 取请求 ID 的 `marketing.aiacgn.com`。域名分流不代表接口一定可用。
- 漫画1234网原订阅 `Manga1234` 现仅含主站、移动站、阅读器和对应的 DNS 别名，请将策略改为代理。新增 `Manga1234Images` 订阅，指定 `DIRECT`，只匹配 `wmh1234.wszwhg.net` 和 `gmh1234.wszwhg.net`。图片规则放在原订阅之前，避免旧缓存把图片送往代理。两组均放在通用分流规则之前。
- E-Hentai / ExHentai 参考 [V2Fly EHentai](https://github.com/v2fly/domain-list-community/blob/master/data/ehentai)，包含 Hentai@Home 及 HentaiVerse 的独立域名。

## 3. 模板文件（4 个，均为注释状态、不执行）

这些文件只有以 `#` 开头的示例行，作用是提供复制粘贴自定义域名的骨架：

| 文件 | 用途 | 建议写法 | Loon 一键导入 |
| --- | --- | --- | --- |
| `Custom/Direct.list` | 指定域名走直连 | `DOMAIN,api.example.com` / `DOMAIN-SUFFIX,example.com` | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FDirect.list) |
| `Custom/Proxy.list` | 指定域名走代理策略 | 同上 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FProxy.list) |
| `Custom/Reject.list` | 拦截指定域名 | `DOMAIN,ads.example.com` 等（谨慎，避免误拦登录/支付/更新） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FReject.list) |
| `Custom/ExactDomain.list` | 精确匹配（不匹配子域） | 只写 `DOMAIN,...`，不用 `DOMAIN-SUFFIX` | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FExactDomain.list) |

## 4. 规则语法（README 约定）

- `DOMAIN` — 只匹配完整域名，**不**匹配其子域。
- `DOMAIN-SUFFIX` — 匹配域名本身及所有子域。
- `DOMAIN-KEYWORD` — 匹配域名中包含该关键字的请求，范围最广。
- 每行一条规则，字段用**英文逗号**分隔；`#` 开头的行不执行。
- 域名规则不设置 DNS 服务器，使用客户端默认解析。ChatGPT 语音 IP 单独标记 `no-resolve`，避免为匹配 IP 额外解析域名。

## 5. 去广告插件（`Plugins/AdBlock/`）

插件名：**黄果与2048AI去广告**，作者 moyuzaime，要求 Loon ≥ 3.5.1(983)。

[一键导入插件](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FPlugins%2FAdBlock%2Fhuangguo-ad.plugin)

### huangguo-ad.plugin

| 脚本规则 | 触发条件 | 作用 |
| --- | --- | --- |
| `huangguo-response.js`（response） | URL 匹配 `huangguo.video` 且响应为 HTML | 注入 CSS 隐藏广告位 |
| `huangguo-response.js`（response） | URL 匹配 `huangguoai.com` 且响应为 HTML | 注入 CSS 隐藏广告位 |
| `2048ai-request.js`（request） | URL 匹配 `2048ai.vip/api/v1/ads` 或 `ai-selection/config?productId=1&device=h5` | 直接返回空 JSON，拦截广告接口 |

MITM 需要的域名：`huangguo.video`、`huangguoai.com`、`2048ai.vip`。

### huangguo-response.js

按请求域名注入不同的 CSS 选择器：

- 黄果视频：隐藏 `div.hg-exo-slot`、`div.hg-exo-slot-list`、`.hg-tile-slot-list`
- 黄果AI：隐藏 `.hg-hero`、`.hg-ssp-slot`、`.hg-ssp-pause`

### 2048ai-request.js

对命中接口返回 `HTTP 200` + `Content-Type: application/json` + `Cache-Control: no-store` + 空 body `{}`。

## 6. 在 Loon 中的使用方式

1. 在 Loon「远程规则订阅」里添加 Raw 链接，例如：

   ```text
   https://raw.githubusercontent.com/moyuzaime/LoonRules/main/Custom/Direct.list
   ```

2. 每个规则集只负责「匹配」，**策略在选择订阅项时指定**（直连 / 代理 / 拦截等）。
3. 插件在 Loon「插件」中添加 `huangguo-ad.plugin` 的 Raw 链接。

> 一键导入链接说明：上表中的「一键导入」使用 Loon 官方通用链接（Universal Link）
> `https://www.nsloon.com/openloon/import?rules=<URL编码后的规则文件地址>`（插件为 `.../import?plugin=...`），
> 在网页上可直接点击，并在装有 Loon 的 iOS 设备上唤起 Loon 导入对应的**规则订阅文件**。
> 自定义 Scheme `loon://` 会被 GitHub 安全过滤而无法点击，故统一改用通用链接。Loon 只能按「文件 / 订阅」导入，
> 无法直接导入单条规则行；如需新增单条规则，请先写入对应的 `.list` 文件，再用上表链接导入。

## 7. 维护约定要点（README）

1. 每行一条规则，英文逗号分隔字段。
2. 优先 `DOMAIN` / `DOMAIN-SUFFIX`，避免过宽的关键词匹配。
3. 新增规则前先确认域名归属与匹配范围。
4. 修改后先在 Loon 更新订阅并核对请求记录再发布。
5. 引入第三方规则需保留来源、许可与版权说明。

## 8. 第三方 Loon 规则（自动同步）

| 目录 | 来源 | 说明 |
| --- | --- | --- |
| `Rules/QuixoticHeart/` | QuixoticHeart/rule-set（`ruleset` 分支 `loon/`） | 55 个规则集镜像 |
| `Rules/blackmatrix7/` | blackmatrix7/ios_rule_script（`master` 分支 `rule/Loon/`） | 689 个分类 / 815 个文件，保留上游目录与文件名（`.list` / `_Domain.list` / `_Resolve.list`） |
| `Rules/Unified/` | 上述两个来源 | 同类型重复项优先采用来源一，类型不同则保留两种；详见 `Rules/CONFLICTS.md` |
| `Rules/INDEX.md` | — | 自动生成的索引与一键导入链接 |

- 定时：GitHub Actions `.github/workflows/sync-loon-rules.yml`，每天 08:00（北京时间）。
- 脚本：`scripts/sync.py`（仅标准库），内容无变化时不产生提交。
- 同一任务还会运行 `scripts/loon2egern.py`（生成 `Egern/` 转换版）与
  `scripts/gen_comparison.py`（更新 `RULES_COMPARISON.md`），三部分一并提交；见 [docs/EGERN_RULES.md](docs/EGERN_RULES.md)。
- 注释：每条规则上方有 `# 目标: <分类>`，文件头有 `# 说明: <中文描述>`；可在 `CONFIG["annotation"]` 中关闭或改为 section 模式。
- 细节：见 [docs/THIRD_PARTY_RULES.md](docs/THIRD_PARTY_RULES.md)。
- 注意：来源一为 GPL-3.0 且声明「禁止转载/发布至中国大陆地区」，对外分发前请自行评估合规性。
