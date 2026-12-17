# Loon → Egern 转换报告（自动生成）

> 输出确定性：内容只随 Loon 规则变化而变化，不写生成时间/耗时，避免定时任务空提交。

- 转换文件数：1590
- 仅注释模板（无生效规则，仍输出）：4
- 跳过（完全空文件）：0

## 类型映射统计（源规则条数）

| Loon 类型 | 条数 | egern 集合键 |
|---|---|---|
| DOMAIN | 150880 | `domain_set` |
| DOMAIN-SUFFIX | 3341367 | `domain_suffix_set` |
| DOMAIN-KEYWORD | 3340 | `domain_keyword_set` |
| DOMAIN-WILDCARD | 898 | `domain_wildcard_set` |
| DOMAIN-REGEX | 0 | `domain_regex_set` |
| IP-CIDR / IP-CIDR6 | 583902 | `ip_cidr_set` |
| IP-ASN | 4088 | 不支持，保留为注释 |
| PROCESS-NAME | 218 | 不支持，保留为注释 |
| URL-REGEX | 119 | 不支持，保留为注释 |
| USER-AGENT | 1838 | 不支持，保留为注释 |

## 说明

- 同一集合内按值去重，共去除 123713 条重复。IP 解析行为见下方说明。
- IP 规则全部带 `no-resolve` 的文件输出 `no_resolve: true`（共 128 个）；
- `no-resolve` 与非 `no-resolve` IP 规则混用的文件（107 个）省略该开关，即 egern 中这些规则会执行 DNS 解析后匹配（匹配面比 Loon 略宽）：

  - Rules/Unified/360Cloud.list
  - Rules/Unified/AdobeActivation.list
  - Rules/Unified/Advertising.list
  - Rules/Unified/AdvertisingLite.list
  - Rules/Unified/AdvertisingTest.list
  - Rules/Unified/AkamaiCloud.list
  - Rules/Unified/Alibaba.list
  - Rules/Unified/Amazon.list
  - Rules/Unified/AmazonCloud.list
  - Rules/Unified/AmazonIP.list
  - Rules/Unified/AsianMedia.list
  - Rules/Unified/BaiduCloud.list
  - Rules/Unified/Blizzard.list
  - Rules/Unified/BlockHttpDNS.list
  - Rules/Unified/ByteDance.list
  - Rules/Unified/China.list
  - Rules/Unified/ChinaDNS.list
  - Rules/Unified/ChinaIPs.list
  - Rules/Unified/ChinaIPsBGP.list
  - Rules/Unified/ChinaIPsTest.list
  - Rules/Unified/ChinaIPsTest_No_IPv6.list
  - Rules/Unified/ChinaIPs_No_IPv6.list
  - Rules/Unified/ChinaMax.list
  - Rules/Unified/ChinaMaxNoMedia.list
  - Rules/Unified/ChinaMax_No_IPv6.list
  - Rules/Unified/ChinaMedia.list
  - Rules/Unified/ChinaMobile.list
  - Rules/Unified/ChinaNoMedia.list
  - Rules/Unified/ChinaTest.list
  - Rules/Unified/ChinaUnicom.list
  - Rules/Unified/CloudCN.list
  - Rules/Unified/CloudGlobal.list
  - Rules/Unified/Cloudflare.list
  - Rules/Unified/ClubhouseIP.list
  - Rules/Unified/Copilot.list
  - Rules/Unified/DNS.list
  - Rules/Unified/DiabloIII.list
  - Rules/Unified/EHGallery.list
  - Rules/Unified/Facebook.list
  - Rules/Unified/Game.list
  - Rules/Unified/Global.list
  - Rules/Unified/GlobalMedia.list
  - Rules/Unified/Hearthstone.list
  - Rules/Unified/HeroesoftheStorm.list
  - Rules/Unified/HiNet.list
  - Rules/Unified/Hijacking.list
  - Rules/Unified/HuaweiCloud.list
  - Rules/Unified/IPTVMainland.list
  - Rules/Unified/IPTVOther.list
  - Rules/Unified/JOOX.list
  - Rules/Unified/JingDongCloud.list
  - Rules/Unified/KakaoTalk.list
  - Rules/Unified/KingsoftCloud.list
  - Rules/Unified/KuangShi.list
  - Rules/Unified/KugouKuwo.list
  - Rules/Unified/LG.list
  - Rules/Unified/Lan.list
  - Rules/Unified/Line.list
  - Rules/Unified/MEGA.list
  - Rules/Unified/NaSDDNS.list
  - Rules/Unified/Naver.list
  - Rules/Unified/NetEase.list
  - Rules/Unified/NetEaseMusic.list
  - Rules/Unified/NeteaseCloud.list
  - Rules/Unified/Nikke.list
  - Rules/Unified/Nintendo.list
  - Rules/Unified/OpenAI.list
  - Rules/Unified/Opera.list
  - Rules/Unified/Overwatch.list
  - Rules/Unified/PotatoChat.list
  - Rules/Unified/Privacy.list
  - Rules/Unified/PrivateTracker.list
  - Rules/Unified/ProxyLite.list
  - Rules/Unified/Qobuz.list
  - Rules/Unified/STUN.list
  - Rules/Unified/StarCraftII.list
  - Rules/Unified/Steam.list
  - Rules/Unified/Supercell.list
  - Rules/Unified/TeamViewer.list
  - Rules/Unified/Telegram.list
  - Rules/Unified/TelegramNL.list
  - Rules/Unified/TelegramSG.list
  - Rules/Unified/TelegramUS.list
  - Rules/Unified/Tencent.list
  - Rules/Unified/TencentCloud.list
  - Rules/Unified/TencentVideo.list
  - Rules/Unified/Twitter.list
  - Rules/Unified/WeTV.list
  - Rules/Unified/Whatsapp.list
  - Rules/Unified/WorldofWarcraft.list
  - Rules/Unified/XiaoMi.list
  - Rules/Unified/Yandex.list
  - Rules/Unified/Youku.list
  - Rules/Unified/Zhihu.list
  - Rules/Unified/ZhihuAds.list
  - Rules/Unified/apple.list
  - Rules/Unified/bilibili.list
  - Rules/Unified/dmm.list
  - Rules/Unified/google.list
  - Rules/Unified/googlefcm.list
  - Rules/Unified/iQIYI.list
  - Rules/Unified/iQIYIIntl.list
  - Rules/Unified/netflix.list
  - Rules/Unified/proxy.list
  - Rules/Unified/spotify.list
  - Rules/Unified/twitch.list
  - Rules/Unified/youtube.list

- 不支持类型保留为输出文件末尾的 `# [未转换]` 注释，源规则可查：

  - IP-ASN：4088 条，涉及 27 个文件（如 Rules/Unified/ChinaASN.list）
  - PROCESS-NAME：218 条，涉及 8 个文件（如 Rules/QuixoticHeart/crypto.list）
  - URL-REGEX：119 条，涉及 20 个文件（如 Rules/Unified/Advertising.list）
  - USER-AGENT：1838 条，涉及 200 个文件（如 Rules/Unified/AbemaTV.list）

- 仅注释模板文件（保留注释示例，无生效规则，请在 Custom/ 源文件中维护）：

  - Custom/Direct.list
  - Custom/ExactDomain.list
  - Custom/Proxy.list
  - Custom/Reject.list
