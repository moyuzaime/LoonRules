# Egern 模块（中国联通 / 中国广电小组件）

> 本文件是原 [moyuzaime/egern](https://github.com/moyuzaime/egern) 仓库 README 的保留版本，随仓库合并迁移到 `docs/EGERN_MODULES.md`；模块文件位于仓库根目录的 `ChinaUnicom/` 与 `ChinaBroadnet/`，以下链接已更新为合并后仓库（moyuzaime/LoonRules，项目名 ProxyRules）的实际路径。

个人使用的 Egern 模块集合：**中国联通小组件** 与 **中国广电小组件**。

联通支持 App 和微信小程序，广电还支持支付宝小程序。两者均提供三种显示样式、今日流量估算、锁屏组件与自动重试。查询数据缓存在本机。

## 模块一览

| 模块 | 说明 | 一键安装 | Raw YAML |
|---|---|---|---|
| 中国联通小组件 | 话费余额、通用/定向流量、语音、今日流量 | [安装](https://egernapp.com/modules/new/?name=%E4%B8%AD%E5%9B%BD%E8%81%94%E9%80%9A%E5%B0%8F%E7%BB%84%E4%BB%B6&url=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FChinaUnicom%2FChinaUnicom.yaml) | [ChinaUnicom.yaml](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/ChinaUnicom/ChinaUnicom.yaml) |
| 中国广电小组件 | 话费余额、剩余流量、语音、今日流量 | [安装](https://egernapp.com/modules/new/?name=%E4%B8%AD%E5%9B%BD%E5%B9%BF%E7%94%B5%E5%B0%8F%E7%BB%84%E4%BB%B6&url=https%3A%2F%2Fraw.githubusercontent.com%2Fmoyuzaime%2FLoonRules%2Fmain%2FChinaBroadnet%2FChinaBroadnet.yaml) | [ChinaBroadnet.yaml](https://raw.githubusercontent.com/moyuzaime/LoonRules/main/ChinaBroadnet/ChinaBroadnet.yaml) |

## 功能

**数据抓取**
- 抓取即用：打开对应 App 或小程序查询一次，组件自动读取，无需填 Cookie 或密码
- 联通支持小程序余量页（通用 / 定向分项）与 App 明细接口，两者互为兜底
- 只开微信小程序也能自更新：会保存小程序请求凭据，组件在没有 App 凭据时原样重放这些请求取数（凭据 12 小时内有效），不必每次手动打开小程序
- 抓取类开关关闭后不再发请求，仅展示最后一次缓存

**显示**
- 联通用珊瑚红，广电用蓝色。两者保留透明背景，文字随系统深浅色切换。
- 通过模块参数切换三种样式
  - `classic`（默认）用大字显示剩余流量，下方显示余量条、话费与语音。
  - `dash` 用四张卡片显示流量、话费、今日用量与语音。联通中号及以上如有定向余量，会用第三张卡片展示，今日用量移到趋势区。
  - `ios` 用同心圆环对应流量、定向流量与语音明细。
- 进度条、圆环与百分比都表示剩余比例。比例未知时隐藏对应图形，今日样本不足时显示采集提示。
- 支持小号、中号、大号、特大号和三种锁屏尺寸。中号及以上显示今日趋势，特大号将明细与趋势左右分栏。
- 主屏页头显示更新时间或缓存状态，中号及以上可显示凭据保持时长。缓存超过 24 小时会标注过期，凭据失效时优先提示更新凭据。

**其他**
- 今日流量：以昨日最后一个采样点为 00:00 基线，跨天第一次刷新即可出数
- 自动刷新：数据新鲜 15 分钟一次，过期后 2 分钟重试；错误页 5 分钟自动重试
- 组件不支持「下拉刷新」（iOS 组件没有该手势），刷新由系统按 `refreshAfter` 调度
- 需要立刻取数时：Egern「工具 → 脚本」运行「中国联通小组件」/「中国广电小组件」（不带组件尺寸运行时即手动刷新），会强制查询一次并通知结果
- 联通可选：通用 / 定向流量是否计入统计

## 使用

1. 用上面的「安装」链接导入模块（或复制 Raw YAML 到 Egern「模块」手动添加）
2. 按提示安装并信任 Egern 的 CA 证书（抓取依赖 MITM）
3. 首次使用打开 App 或小程序，进入能查询余额 / 流量的页面并查询一次
4. 抓到数据后即可在主屏或锁屏添加组件；不需要继续抓取时关闭「数据抓取」

> 联通用小程序「余量查询」页可拿到通用 / 定向分项；广电用 App 查询即可。

## 参数

**中国联通**

| 参数 | 默认 | 说明 |
|---|---|---|
| `cuCapture` | `true` | App 抓取开关 |
| `cuMiniCapture` | `true` | 小程序解析与重放开关（关闭后不解析响应、也不重放） |
| `cuCaptureNotice` | `true` | 捕获成功通知 |
| `cuPlanNotice` | `true` | 套餐查询成功通知 |
| `cuGeneralFlow` | `true` | 流量统计包含通用流量 |
| `cuDirectionalFlow` | `true` | 流量统计包含定向流量，并显示定向余量 |
| `cuUiStyle` | `classic` | 显示样式：`classic` / `dash` / `ios` |
| `cuDebug` | `false` | 打印接口响应结构与关键字段（不含手机号 / 票据） |

**中国广电**

| 参数 | 默认 | 说明 |
|---|---|---|
| `cbCapture` | `true` | 抓取开关（App / 微信 / 支付宝） |
| `cbCaptureNotice` | `true` | 捕获成功通知 |
| `cbPlanNotice` | `true` | 套餐查询成功通知 |
| `cbKeepaliveInterval` | `15` | 保活间隔（分钟，15–1440） |
| `cbDebug` | `false` | 打印接口结构诊断日志 |
| `cbUiStyle` | `classic` | 显示样式：`classic` / `dash` / `ios` |

## 目录结构（合并后仓库中的 Egern 部分）

```
.
├── ChinaUnicom/
│   ├── ChinaUnicom.yaml          # 联通模块
│   ├── ChinaUnicom_Widget.js     # 联通脚本
│   └── README.md                 # 联通模块说明
├── ChinaBroadnet/
│   ├── ChinaBroadnet.yaml        # 广电模块
│   └── ChinaBroadnet_Widget.js   # 广电脚本
├── test/
│   ├── unicom-mini-replay.smoke.mjs  # 联通小程序抓取/重放冒烟测试
│   └── widget-layout.smoke.mjs       # 联通与广电的组件渲染检查
├── Egern/                         # 由 Loon 规则转换的 Egern 规则集（loon2egern.py 生成）
├── RULES_COMPARISON.md            # 全部规则 Loon/Egern 对照表
├── Custom/  Rules/  Plugins/  docs/  scripts/  # Loon 规则与仓库公共目录
└── README.md                     # ProxyRules 总览（Loon + Egern）
```

## 测试

冒烟测试不依赖 Egern、也不访问真实接口：用 mock 的 Egern 运行时（storage / http / notify / widgetFamily）驱动脚本。

```bash
node test/unicom-mini-replay.smoke.mjs
node test/widget-layout.smoke.mjs
```

**2026-12-17** 使用 Node v26.13.0 运行，联通冒烟测试 **8/8 通过**，两家运营商的渲染检查 **120/120 通过**。

| 用例 | 结果 |
|---|---|
| 抓取小程序请求 → 保存可重放凭据（URL / method / body / cookie） | PASS |
| 小程序响应被动解析 → 写入 datasource | PASS |
| 无 App 凭据 → 重放小程序请求取数（原样带回 body 与 cookie） | PASS |
| 重放失败 → 回落缓存仍可渲染，且不改写缓存 | PASS |
| 有 App 凭据 → 走 App 接口，不重放小程序 | PASS |
| 小程序凭据超过 12 小时 → 不重放 | PASS |
| `cuMiniCapture=false` → 不抓取、不重放 | PASS |
| 渲染矩阵：3 样式 × 4 尺寸 | PASS |

渲染检查覆盖两家运营商的 4 种数据状态（完整、缺少明细、过期、低余量与长套餐名），每种状态检查 3 种样式 × 4 种主屏尺寸和 3 种锁屏尺寸。测试检查组件输出结构与文案，实际排版仍需在 Egern 真机上确认。

> 这些验证覆盖代码路径与数据流，**不证明**联通接口一定接受重放；接口侧是否放行只能在真机上看（失败时组件回落缓存并显示「缓存 x 前」）。

## 维护约定

- 改动直接提交到 `main`，不开分支
- 每次改动都会在模块 YAML 的 `description` 里写入「更新时间」（北京时间），安装 / 更新模块时在模块页即可看到本次改动的日期与时间
- 改动后跑一次上面的冒烟测试，并把结果更新到「测试」小节

## 数据与隐私

- 所有数据仅保存在 Egern 本机存储（联通 `unicom_*` / 广电 `ChinaBroadnet.*`）
- 抓取时只保留数值字段，不保存订单号等业务票据
- 为能自动取数，登录凭据会明文保存在本机存储：联通为 `unicom_cookie` 与小程序请求凭据 `unicom_mini_req_*`（含小程序 Cookie、请求体），广电为 `access` 与密文 `data`。它们不会外发到任何第三方
- 抓取需要 MITM 以下域名：
  - 联通：`m.client.10010.com`、`mina.10010.com`、`mxx.client.10010.com`
  - 广电：`app.10099.com.cn`、`wx.10099.com.cn`、`zfb.10099.com.cn`

## 常见问题

**组件显示「请打开 App 查询一次」**
还没抓到凭据。按使用步骤 3 打开 App / 小程序查询一次即可。

**联通没有总量 / 使用率**
只有首页大球数据时拿不到总量，打开一次小程序「余量查询」页即可补全。

**只打开微信小程序、不打开 App 能用吗**
可以。捕获到小程序请求后，组件会在没有 App 凭据时原样重放这些请求自行取数（15 分钟一次，凭据 12 小时内有效）。超过 12 小时或重放被服务端拒绝时，再打开一次小程序即可；页头会显示缓存时间，不会假装是实时数据。

**今日流量一直是「采集中」**
跨天后需要至少一次刷新；若长时间无变化，检查「数据抓取」开关是否被关闭、凭据是否过期。

**切换样式没生效**
模块参数保存后请刷新组件（或等下一次自动刷新），组件有渲染缓存。

**下拉刷新组件没反应**
iOS 主屏幕组件没有下拉刷新手势，刷新时机由系统按脚本返回的 `refreshAfter` 决定（Egern 不会在你下拉时重跑脚本）。需要立即更新时，用「工具 → 脚本」运行手动刷新脚本，或删除组件重新添加触发一次渲染。

**数据不更新**
先检查抓取开关和缓存时间，再从 Egern 工具页手动运行脚本。仍不更新时，确认网络和登录状态，重新查询套餐余量。

## 致谢

- 联通小程序抓取协议参考 [Testplayers/unicom-mini-ha](https://github.com/Testplayers/unicom-mini-ha) 与 [IBL3ND/module](https://github.com/IBL3ND/module)
- 仪表盘版与 iOS 版布局参考 [zhaohantao1360-hash/Hark](https://github.com/zhaohantao1360-hash/Hark) 的中国移动小组件
- 广电抓取协议基于上游 `wuhuhuuuu` 的脚本整理
