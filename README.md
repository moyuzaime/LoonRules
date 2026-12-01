# ProxyRules

面向 iOS 代理工具 **Loon** 与 **Egern** 的规则与模块集合，由
[moyuzaime/LoonRules](https://github.com/moyuzaime/LoonRules)（Loon 自定义域名规则 + 第三方规则镜像）
与 [moyuzaime/egern](https://github.com/moyuzaime/egern)（中国联通 / 中国广电小组件模块）合并而来，
两个仓库的完整提交历史均已保留。

> **仓库更名说明**：项目名已定为 **ProxyRules**；GitHub 仓库当前仍位于 `moyuzaime/LoonRules`，
> 本 README 中所有链接都指向该地址，保证立即可用。之后在 GitHub 把仓库重命名为 `ProxyRules` 时，
> 旧链接（`moyuzaime/LoonRules/...` 与 `moyuzaime/egern/...`）会被 GitHub 自动 301 重定向，订阅与一键导入无需变更。

## 内容一览

| 平台 | 目录 | 说明 |
| --- | --- | --- |
| Loon | [Custom/](Custom/) | 自维护域名规则（直连 / 代理 / 拦截 / 精确匹配） |
| Loon | [Rules/](Rules/) | 第三方 Loon 规则镜像与统一库（每天自动同步，见 [Rules/INDEX.md](Rules/INDEX.md)） |
| Loon | [Plugins/](Plugins/) | Loon 插件（去广告等） |
| Egern | [ChinaUnicom/](ChinaUnicom/) | 中国联通小组件模块（YAML + Widget 脚本） |
| Egern | [ChinaBroadnet/](ChinaBroadnet/) | 中国广电小组件模块（YAML + Widget 脚本） |
| Egern | [Egern/Rules/](Egern/Rules/)、[Egern/Custom/](Egern/Custom/) | 由 Loon 规则转换的 Egern 规则集（脚本生成，见 [Egern/Rules/INDEX.md](Egern/Rules/INDEX.md)） |
| 公共 | [RULES_COMPARISON.md](RULES_COMPARISON.md) | 全部规则的 Loon / Egern 对照表（六列，规则名点击直达对应 App 导入） |
| 公共 | [docs/](docs/)、[scripts/](scripts/)、[test/](test/)、.github/ | 文档、同步脚本、冒烟测试、CI 工作流 |

## Egern 模块

| 模块 | 说明 | 一键安装 | Raw YAML |
|---|---|---|---|
| 中国联通小组件 | 话费余额、通用/定向流量、语音、今日流量 | [安装](https://egernapp.com/modules/new/?name=%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E5%B0%8F%E7%BB%84%E4%BB%B6&url=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FChinaUnicom%2FChinaUnicom.yaml) | [ChinaUnicom.yaml](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/ChinaUnicom/ChinaUnicom.yaml) |
| 中国广电小组件 | 话费余额、剩余流量、语音、今日流量 | [安装](https://egernapp.com/modules/new/?name=%E4%B8%AD%E5%9B%BD%E5%B9%BF%E7%94%B5%E5%B0%8F%E7%BB%84%E4%BB%B6&url=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FChinaBroadnet%2FChinaBroadnet.yaml) | [ChinaBroadnet.yaml](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/ChinaBroadnet/ChinaBroadnet.yaml) |

两个模块均支持 App / 微信与支付宝小程序自动抓取、三种显示样式（`classic` / `dash` / `ios`）、
今日流量估算、锁屏组件与自动重试，数据只保存在本机。功能、参数、测试与常见问题的完整说明见
[docs/EGERN_MODULES.md](docs/EGERN_MODULES.md)，联通模块细节见 [ChinaUnicom/README.md](ChinaUnicom/README.md)。

### Egern 规则集（由 Loon 规则转换）

仓库内全部 Loon 规则已同步提供 Egern 可用的版本：[Egern/Rules/](Egern/Rules/)（镜像 `Rules/` 的
QuixoticHeart / blackmatrix7 / Unified 三套目录）与 [Egern/Custom/](Egern/Custom/)，由
[scripts/loon2egern.py](scripts/loon2egern.py) 生成，同名换 `.yaml` 扩展名。
索引与全部 Raw URL 见 [Egern/Rules/INDEX.md](Egern/Rules/INDEX.md)，格式、映射与不支持类型的处理
见 [docs/EGERN_RULES.md](docs/EGERN_RULES.md)，转换报告见 [Egern/Rules/CONVERSION.md](Egern/Rules/CONVERSION.md)。

---

## Loon 规则

面向 Loon 的自定义域名远程规则集（原 LoonRules 内容，路径与订阅链接均保持不变）。

### 设计原则

- `Custom/` 只维护自定义域名规则；第三方 Loon 规则以独立目录镜像（`Rules/`），按需订阅，不混入 `Custom/`。
- 规则文件使用 Loon 支持的规则语法。
- DNS 处理遵循 Loon 默认行为；不主动添加 DNS 服务器设置或 `no-resolve` 标记。
- 不把订阅 Token、私有配置、证书或密码提交到仓库。
- 每个规则集只负责匹配规则；在 Loon 的远程规则订阅项中选择对应策略。

### 目录

| 文件 | 用途 | 一键导入 |
| --- | --- | --- |
| [Custom/Direct.list](Custom/Direct.list) | 自定义直连域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FDirect.list) |
| [Custom/Proxy.list](Custom/Proxy.list) | 自定义代理域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FProxy.list) |
| [Custom/Reject.list](Custom/Reject.list) | 自定义拦截域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FReject.list) |
| [Custom/ExactDomain.list](Custom/ExactDomain.list) | 精确域名匹配示例与模板 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FExactDomain.list) |
| [Custom/EHentai.list](Custom/EHentai.list) | E-Hentai / ExHentai：主站、图片资源、H@H、Wiki、Tracker | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FEHentai.list) |
| [Custom/18comic.list](Custom/18comic.list) | 禁漫天堂：按域名关键字匹配 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2F18comic.list) |
| [Custom/Picacomic.list](Custom/Picacomic.list) | 哔咔：按域名关键字匹配 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FPicacomic.list) |
| [Custom/Baozimh.list](Custom/Baozimh.list) | 包子漫画：精确域名匹配 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FBaozimh.list) |
| [Custom/Hotmanga.list](Custom/Hotmanga.list) | 热辣漫画：精确域名匹配 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FHotmanga.list) |
| [Custom/Mangacopy.list](Custom/Mangacopy.list) | 拷贝漫画：精确域名匹配 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FMangacopy.list) |
| [Custom/Manga1234.list](Custom/Manga1234.list) | 漫画1234网：后缀+精确混合匹配 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FManga1234.list) |
| [Plugins/AdBlock/huangguo-ad.plugin](Plugins/AdBlock/huangguo-ad.plugin) | 黄果与2048AI去广告插件 | [一键导入](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FPlugins%2FAdBlock%2Fhuangguo-ad.plugin) |
| [Rules/INDEX.md](Rules/INDEX.md) | 第三方 Loon 规则索引（自动生成，含一键导入） | — |

已添加 `Custom/18comic.list`，使用 `DOMAIN-KEYWORD,18comic` 匹配包含 `18comic` 的域名；`Custom/Picacomic.list` 使用 `DOMAIN-KEYWORD,picacomic` 和 `DOMAIN-KEYWORD,picaapi` 匹配哔咔相关域名关键字；`Custom/Baozimh.list` 使用 `DOMAIN` 精确匹配包子漫画相关域名（baozimh / webmota / kukuc / twmanga / dinnerku 等，共 20 条）；`Custom/Hotmanga.list` 使用 `DOMAIN-SUFFIX` 与 `DOMAIN` 匹配热辣漫画相关域名（hotmanga / elfgjfghkk / fgjfghkk 系列用后缀匹配覆盖裸域与 mapi 子域，manga2025 等用精确匹配，共 12 条）；`Custom/Mangacopy.list` 使用 `DOMAIN` 精确匹配拷贝漫画相关域名（mangacopy / copy20 / copy3000 / 2026copy 等，共 13 条）；`Custom/Manga1234.list` 使用 `DOMAIN-SUFFIX,wmh1234.com` 覆盖漫画1234网主站（apex / www / m / cdn 子域），并用 `DOMAIN` 精确匹配其共享 CDN 平台上的站点子域 `wmh1234.wszwhg.net` 与在线阅读器 `reader.hqread.cc`，共 3 条；`Custom/EHentai.list` 使用 `DOMAIN-SUFFIX` 匹配 E-Hentai / ExHentai 相关域名（主站、图片资源、H@H、Wiki、Tracker，共 6 条）。其余模板中的示例仍处于注释状态。

### 第三方 Loon 规则（自动同步）

`Rules/` 下是每天自动整合的第三方 Loon 规则：只收录 Loon 格式，其他工具格式一律忽略。
同一次同步任务会把结果转换为 Egern 规则集（`Egern/Rules/`，见 [docs/EGERN_RULES.md](docs/EGERN_RULES.md)）。
来源、抓取回退、去重与冲突策略见 [docs/THIRD_PARTY_RULES.md](docs/THIRD_PARTY_RULES.md)，
完整清单与一键导入见 [Rules/INDEX.md](Rules/INDEX.md)。

| 目录 | 内容 | 生成方式 |
| --- | --- | --- |
| `Rules/QuixoticHeart/` | [QuixoticHeart/rule-set](https://github.com/QuixoticHeart/rule-set/tree/ruleset) 的 `loon/` 规则镜像（约 52 个） | GitHub Actions 每天 08:00（北京时间） |
| `Rules/blackmatrix7/` | [blackmatrix7/ios_rule_script](https://github.com/blackmatrix7/ios_rule_script/tree/master/rule/Loon) 的 `rule/Loon/` 分类镜像（689 个分类 / 815 个 .list，保留上游目录与文件名） | 同上 |
| `Rules/Unified/` | 两个来源按分类合并去重后的统一规则库 | 同上 |

- 只提取 Loon 规则，不处理 Surge / Clash / Shadowrocket / Quantumult X / Egern / sing-box。
- 每条规则上方有 `# 目标: <分类>` 注释，文件头有 `# 说明: <中文描述>`（均来自上游规则集/分类信息），不影响匹配语义。
- 同一分类在两个来源都有时合并为一份：重复规则保留来源一，同域名类型冲突记入 `Rules/CONFLICTS.md`。
- 想要上游原始粒度，订阅 `Rules/QuixoticHeart/*.list` 或 `Rules/blackmatrix7/<分类>/<分类>.list`（按上游建议与 `_Domain.list` 配合使用）；想要合并结果，订阅 `Rules/Unified/`。
- `Rules/` 由 `scripts/sync.py` 生成，手工修改会在下次同步时被覆盖；`Custom/` 仍用于你自己的规则。

### 规则写法示例

```text
DOMAIN,api.example.com
DOMAIN-SUFFIX,example.com
```

- `DOMAIN`：只匹配指定的完整域名。
- `DOMAIN-SUFFIX`：匹配域名本身及其子域名。
- `DOMAIN-KEYWORD`：匹配域名中包含指定关键字的请求，匹配范围比精确域名更广。
- 上述域名仅为格式示例，不是已启用的规则。
- 不需要在规则文件中写入 DNS 服务器；在 Loon 远程规则订阅中按需要指定策略。

### 在 Loon 中订阅

在 Loon 的远程规则订阅中添加对应的 Raw 文件链接，并选择策略。例如：

```text
https://raw.githubusercontent.com/moyuzaime/LoonRules/main/Custom/Direct.list
```

其他文件路径依此类推。请使用 Loon 的远程规则订阅功能，并按当前 Loon 版本支持的格式配置策略。

### 一键导入 Loon

目录表中的「一键导入」链接使用 Loon 官方通用链接（Universal Link），在网页上可直接点击，并在装有 Loon 的 iOS 设备上唤起 Loon 进入导入流程：

- 规则订阅：`https://www.nsloon.com/openloon/import?rules=<urlencode(规则文件URL)>`（URL 需百分号编码，如 `:` → `%3A`、`/` → `%2F`）
- 插件：`https://www.nsloon.com/openloon/import?plugin=<urlencode(插件URL)>`

> 通用链接等价于自定义 Scheme `loon://import?…`（`loon://` 会被 GitHub 安全过滤而无法在网页上点击，故统一改用通用链接）。Loon 只能按「文件 / 订阅」导入，无法直接导入单条规则行；导入后策略仍在远程规则订阅项中单独指定。

## 维护约定

**Loon 规则**

1. 每行一条规则，使用英文逗号分隔字段。
2. 域名规则优先使用 `DOMAIN` 或 `DOMAIN-SUFFIX`，避免不必要的关键词匹配。
3. 新增规则前确认域名归属及匹配范围，避免使用过宽的后缀。
4. 修改后先在 Loon 中更新订阅并检查请求记录，再作为稳定规则发布。
5. 本仓库中的规则应仅包含明确需要自定义的域名，不复制私人配置。
6. 新增或修改 `Custom/` 自用规则后运行 `python scripts/loon2egern.py`，Loon（`.list`）与
   Egern（`.yaml`）两个版本一并生成、一并提交（每日 Actions 也会自动重新生成 `Egern/`）。

**Egern 模块**

1. 改动直接提交到 `main`，不开分支。
2. 每次改动都在模块 YAML 的 `description` 里写入「更新时间」（北京时间）。
3. 改动后运行 `node test/unicom-mini-replay.smoke.mjs`，并把结果更新到 [docs/EGERN_MODULES.md](docs/EGERN_MODULES.md)「测试」小节。

**Egern 规则集**

Loon 规则变更（含每天 08:00 的自动同步）后运行 `python scripts/loon2egern.py` 重新生成
`Egern/Rules/` 与 `Egern/Custom/` 并一起提交（约定见 [docs/EGERN_RULES.md](docs/EGERN_RULES.md)）。

## 许可

规则内容由仓库维护者自行添加。引入第三方规则时，请保留来源、许可和版权说明。
