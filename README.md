# ProxyRules

为 **Loon** 和 **Egern** 提供可订阅的分流规则、去广告插件和运营商小组件。第三方规则计划每天北京时间 08:00 同步，两种格式使用相同的分类名称。

**[双平台一键导入](RULES_COMPARISON.md)**　·　[安装运营商组件](#egern-模块)　·　[自定义规则和插件](#loon-规则)　·　[维护与测试](#维护约定)

## 内容一览

| 使用场景 | 入口 |
| --- | --- |
| 按应用查找规则 | [Loon 索引](Rules/INDEX.md) · [Egern 索引](Egern/Rules/INDEX.md) |
| 查看自用规则的匹配范围 | [规则与插件说明](RULES_SUMMARY.md) · [Loon 源文件](Custom/) · [Egern 版本](Egern/Custom/) |
| 查看合并结果和转换差异 | [冲突与去重](Rules/CONFLICTS.md) · [转换报告](Egern/Rules/CONVERSION.md) |
| 排查订阅或组件问题 | [同步说明](docs/THIRD_PARTY_RULES.md) · [格式映射](docs/EGERN_RULES.md) · [组件常见问题](docs/EGERN_MODULES.md) |

### 首次订阅

1. 打开[双平台对照表](RULES_COMPARISON.md)，在统一库中搜索应用名。点击对应平台的 `.list` 或 `.yaml` 文件名导入。
2. 在 App 中为规则选择直连、代理或拦截等策略。统一库已经合并同名分类，通常只需订阅一份。
3. 如需手动添加，可以复制索引中的 Raw 地址。例如 Apple 分类的 [Loon 订阅](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/Rules/Unified/apple.list) 和 [Egern 订阅](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/Egern/Rules/Unified/apple.yaml)。

### ChatGPT 和 Codex

[导入 Loon](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FChatGPT.list) · [导入 Egern](https://egernapp.com/rules/new/?match=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FEgern%2FCustom%2FChatGPT.yaml&type=rule_set)

选对应客户端导入一次，指定 `AI` 或常用代理策略，放在通用 AI、OpenAI 和 IP 规则前。包含 ChatGPT 网页和 App、登录、文件、语音、Codex 及 OpenAI API。部分共享服务也会命中，详见[匹配范围](RULES_SUMMARY.md#chatgpt-和-codex)。

## Egern 模块

| 模块 | 说明 | 一键安装 | Raw YAML |
|---|---|---|---|
| 中国联通小组件 | 话费余额、通用/定向流量、语音、今日流量 | [安装](https://egernapp.com/modules/new/?name=%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E5%B0%8F%E7%BB%84%E4%BB%B6&url=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FChinaUnicom%2FChinaUnicom.yaml) | [ChinaUnicom.yaml](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/ChinaUnicom/ChinaUnicom.yaml) |
| 中国广电小组件 | 话费余额、剩余流量、语音、今日流量 | [安装](https://egernapp.com/modules/new/?name=%E4%B8%AD%E5%9B%BD%E5%B9%BF%E7%94%B5%E5%B0%8F%E7%BB%84%E4%BB%B6&url=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FChinaBroadnet%2FChinaBroadnet.yaml) | [ChinaBroadnet.yaml](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/ChinaBroadnet/ChinaBroadnet.yaml) |

联通支持 App 和微信小程序，广电还支持支付宝小程序。导入后在对应 App 或小程序里查询一次余量，再把组件添加到主屏或锁屏。默认经典版突出剩余流量，也可以切换到仪表盘或 iOS 圆环版。

[安装步骤、抓取开关和数据说明](docs/EGERN_MODULES.md) · [联通模块](ChinaUnicom/) · [广电模块](ChinaBroadnet/)

## Loon 规则

### 目录

| 文件 | 用途 | Loon 一键导入 |
| --- | --- | --- |
| [Custom/ChatGPT.list](Custom/ChatGPT.list) | ChatGPT 和 Codex（网页、App、登录、文件、实时语音和 OpenAI API） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FChatGPT.list) |
| [Custom/EHentai.list](Custom/EHentai.list) | E-Hentai / ExHentai（图片、H@H、Wiki、Tracker 和 HentaiVerse） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FEHentai.list) |
| [Custom/18comic.list](Custom/18comic.list) | 禁漫天堂（网页、API、图片和线路更新） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2F18comic.list) |
| [Custom/Picacomic.list](Custom/Picacomic.list) | 哔咔（网页、API、图片和下载） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FPicacomic.list) |
| [Custom/Baozimh.list](Custom/Baozimh.list) | 包子漫画（简繁体站点、App 接口、下载和图片） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FBaozimh.list) |
| [Custom/MangacopyImages.list](Custom/MangacopyImages.list) | 热辣漫画和拷贝漫画（共用图片节点，直连） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FMangacopyImages.list) |
| [Custom/Hotmanga.list](Custom/Hotmanga.list) | 热辣漫画（主站、API 和其他资源，代理） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FHotmanga.list) |
| [Custom/Mangacopy.list](Custom/Mangacopy.list) | 拷贝漫画（主站、API 和其他资源，代理） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FMangacopy.list) |
| [Custom/Manga1234.list](Custom/Manga1234.list) | 漫画1234网（主站和阅读器，代理） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FManga1234.list) |
| [Custom/Manga1234Images.list](Custom/Manga1234Images.list) | 漫画1234网（图片，直连） | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FManga1234Images.list) |
| [Plugins/AdBlock/huangguo-ad.plugin](Plugins/AdBlock/huangguo-ad.plugin) | 黄果与2048AI去广告插件 | [一键导入](https://www.nsloon.com/openloon/import?plugin=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FPlugins%2FAdBlock%2Fhuangguo-ad.plugin) |

<details>
<summary>自定义模板 · 默认只有注释，导入后不会匹配流量</summary>

| 文件 | 用途 | Loon 一键导入 |
| --- | --- | --- |
| [Custom/Direct.list](Custom/Direct.list) | 自定义直连域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FDirect.list) |
| [Custom/Proxy.list](Custom/Proxy.list) | 自定义代理域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FProxy.list) |
| [Custom/Reject.list](Custom/Reject.list) | 自定义拦截域名 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FReject.list) |
| [Custom/ExactDomain.list](Custom/ExactDomain.list) | 精确域名匹配示例与模板 | [一键导入](https://www.nsloon.com/openloon/import?rules=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FCustom%2FExactDomain.list) |

</details>

### 第三方 Loon 规则（自动同步）

| 选择 | Loon | Egern |
| --- | --- | --- |
| 合并同名分类并去重 | [统一库](Rules/Unified/) | [统一库](Egern/Rules/Unified/) |
| 使用 QuixoticHeart 的分类 | [来源一](Rules/QuixoticHeart/) | [来源一](Egern/Rules/QuixoticHeart/) |
| 使用 blackmatrix7 的原始分组 | [来源二](Rules/blackmatrix7/) | [来源二](Egern/Rules/blackmatrix7/) |

`_Domain.list` 是域名列表。选择来源二时，请按需搭配同名主文件。Egern 转换版会保留无法转换的规则作为注释，具体类型见[转换说明](docs/EGERN_RULES.md)。

### 规则写法示例

```text
DOMAIN,api.example.com
DOMAIN-SUFFIX,example.com
DOMAIN-KEYWORD,example
```

三条示例分别匹配完整域名、域名及其子域名、包含关键字的域名。请按需选择最小匹配范围，策略在客户端设置。

## 维护约定

`Custom/` 是自用规则的源目录。第三方镜像和统一库由 [sync.py](scripts/sync.py) 生成。请勿把订阅令牌、密码、证书或个人配置提交到仓库。

| 改动范围 | 操作 |
| --- | --- |
| 自用规则 | 编辑 `Custom/*.list`，运行下方两条生成命令，一并提交源文件和生成结果 |
| 第三方规则 | 在 Actions 中运行 [Sync Loon rules](.github/workflows/sync-loon-rules.yml)，或按[同步文档](docs/THIRD_PARTY_RULES.md)本地操作 |
| Egern 组件 | 在模块 YAML 中更新北京时间，运行两项 Node 测试，同步[测试记录](docs/EGERN_MODULES.md#测试)。按仓库约定直接提交到 `main` |

在仓库根目录运行，生成和离线检查可使用 Python 3.10+ 与 Node.js 24 或 26，无需安装项目依赖。

```bash
# 从本地规则生成 Egern 版本和双平台对照表
python scripts/loon2egern.py
python scripts/gen_comparison.py

# 检查规则、文件指纹、订阅链接和小组件
python -m unittest discover -s test -v
node test/unicom-mini-replay.smoke.mjs
node test/widget-layout.smoke.mjs
```

[自动检查](.github/workflows/check.yml)还会复查生成结果，避免源文件和订阅版本不一致。

## 许可

仓库合并了 [LoonRules](https://github.com/moyuzaime/LoonRules) 与 [egern](https://github.com/moyuzaime/egern) 的历史，订阅路径继续使用 `moyuzaime/LoonRules`。第三方规则请保留来源、许可与版权说明，详见[来源与许可](docs/THIRD_PARTY_RULES.md#7-许可与合规)。
