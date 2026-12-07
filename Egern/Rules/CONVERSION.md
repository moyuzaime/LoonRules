# Loon → Egern 转换报告（自动生成）

> 输出确定性：内容只随 Loon 规则变化而变化，不写生成时间/耗时，避免定时任务空提交。

- 转换文件数：1590
- 仅注释模板（无生效规则，仍输出）：4
- 跳过（完全空文件）：0

## 类型映射统计（源规则条数）

| Loon 类型 | 条数 | egern 集合键 |
|---|---|---|
| DOMAIN | 150801 | `domain_set` |
| DOMAIN-SUFFIX | 3340297 | `domain_suffix_set` |
| DOMAIN-KEYWORD | 3483 | `domain_keyword_set` |
| DOMAIN-WILDCARD | 896 | `domain_wildcard_set` |
| DOMAIN-REGEX | 0 | `domain_regex_set` |
| IP-CIDR | 585739 | `ip_cidr_set` |
| IP-ASN | 4088 | 不支持，保留为注释 |
| PROCESS-NAME | 306 | 不支持，保留为注释 |
| URL-REGEX | 119 | 不支持，保留为注释 |
| USER-AGENT | 1838 | 不支持，保留为注释 |

## 说明

- 同一集合内完全相同的值会去重（如 `IP-CIDR,x,no-resolve` 与 `IP-CIDR,x` 两个变体合并为一条，语义不变）：本次共去除 123713 条重复。
- IP 规则全部带 `no-resolve` 的文件输出 `no_resolve: true`（共 143 个）；
- `no-resolve` 与非 `no-resolve` IP 规则混用的文件（216 个）省略该开关，即 egern 中这些规则会执行 DNS 解析后匹配（匹配面比 Loon 略宽）：

  - Rules/QuixoticHeart/cncidr-resolve.list
  - Rules/blackmatrix7/Twitch/Twitch_Resolve.list
  - Rules/blackmatrix7/Hearthstone/Hearthstone_Resolve.list
  - Rules/blackmatrix7/AdvertisingTest/AdvertisingTest_Resolve.list
  - Rules/blackmatrix7/GoogleFCM/GoogleFCM_Resolve.list
  - Rules/blackmatrix7/ZhihuAds/ZhihuAds_Resolve.list
  - Rules/blackmatrix7/Opera/Opera_Resolve.list
  - Rules/blackmatrix7/Cloudflare/Cloudflare_Resolve.list
  - Rules/blackmatrix7/Hijacking/Hijacking_Resolve.list
  - Rules/blackmatrix7/Zhihu/Zhihu_Resolve.list
  - Rules/blackmatrix7/LG/LG_Resolve.list
  - Rules/blackmatrix7/Spotify/Spotify_Resolve.list
  - Rules/blackmatrix7/MEGA/MEGA_Resolve.list
  - Rules/blackmatrix7/IPTVMainland/IPTVMainland_Resolve.list
  - Rules/blackmatrix7/Qobuz/Qobuz_Resolve.list
  - Rules/blackmatrix7/ChinaDNS/ChinaDNS_Resolve.list
  - Rules/blackmatrix7/Nintendo/Nintendo_Resolve.list
  - Rules/blackmatrix7/Line/Line_Resolve.list
  - Rules/blackmatrix7/AdobeActivation/AdobeActivation_Resolve.list
  - Rules/blackmatrix7/Youku/Youku_Resolve.list
  - Rules/blackmatrix7/WorldofWarcraft/WorldofWarcraft_Resolve.list
  - Rules/blackmatrix7/Netflix/Netflix_Resolve.list
  - Rules/blackmatrix7/ChinaTest/ChinaTest_Resolve.list
  - Rules/blackmatrix7/AdvertisingLite/AdvertisingLite_Resolve.list
  - Rules/blackmatrix7/ChinaMobile/ChinaMobile_Resolve.list
  - Rules/blackmatrix7/YouTube/YouTube_Resolve.list
  - Rules/blackmatrix7/NetEase/NetEase_Resolve.list
  - Rules/blackmatrix7/TelegramSG/TelegramSG_Resolve.list
  - Rules/blackmatrix7/Game/Game_Resolve.list
  - Rules/blackmatrix7/Game/Nikke/Nikke_Resolve.list
  - Rules/blackmatrix7/Copilot/Copilot_Resolve.list
  - Rules/blackmatrix7/BiliBili/BiliBili_Resolve.list
  - Rules/blackmatrix7/Facebook/Facebook_Resolve.list
  - Rules/blackmatrix7/PotatoChat/PotatoChat_Resolve.list
  - Rules/blackmatrix7/ChinaNoMedia/ChinaNoMedia_Resolve.list
  - Rules/blackmatrix7/Google/Google_Resolve.list
  - Rules/blackmatrix7/China/China_Resolve.list
  - Rules/blackmatrix7/STUN/STUN_Resolve.list
  - Rules/blackmatrix7/AsianMedia/AsianMedia_Resolve.list
  - Rules/blackmatrix7/Whatsapp/Whatsapp_Resolve.list
  - Rules/blackmatrix7/AmazonIP/AmazonIP_Resolve.list
  - Rules/blackmatrix7/XiaoMi/XiaoMi_Resolve.list
  - Rules/blackmatrix7/Apple/Apple_Resolve.list
  - Rules/blackmatrix7/Proxy/Proxy_Resolve.list
  - Rules/blackmatrix7/Twitter/Twitter_Resolve.list
  - Rules/blackmatrix7/DNS/DNS_Resolve.list
  - Rules/blackmatrix7/ProxyLite/ProxyLite_Resolve.list
  - Rules/blackmatrix7/Amazon/Amazon_Resolve.list
  - Rules/blackmatrix7/DMM/DMM_Resolve.list
  - Rules/blackmatrix7/TelegramUS/TelegramUS_Resolve.list
  - Rules/blackmatrix7/ChinaIPsBGP/ChinaIPsBGP_Resolve.list
  - Rules/blackmatrix7/ChinaUnicom/ChinaUnicom_Resolve.list
  - Rules/blackmatrix7/KugouKuwo/KugouKuwo_Resolve.list
  - Rules/blackmatrix7/ChinaMedia/ChinaMedia_Resolve.list
  - Rules/blackmatrix7/Cloud/AmazonCloud/AmazonCloud_Resolve.list
  - Rules/blackmatrix7/Cloud/NeteaseCloud/NeteaseCloud_Resolve.list
  - Rules/blackmatrix7/Cloud/HuaweiCloud/HuaweiCloud_Resolve.list
  - Rules/blackmatrix7/Cloud/AkamaiCloud/AkamaiCloud_Resolve.list
  - Rules/blackmatrix7/Cloud/360Cloud/360Cloud_Resolve.list
  - Rules/blackmatrix7/Cloud/TencentCloud/TencentCloud_Resolve.list
  - Rules/blackmatrix7/Cloud/KingsoftCloud/KingsoftCloud_Resolve.list
  - Rules/blackmatrix7/Cloud/JingDongCloud/JingDongCloud_Resolve.list
  - Rules/blackmatrix7/Cloud/HiNet/HiNet_Resolve.list
  - Rules/blackmatrix7/Cloud/CloudCN/CloudCN_Resolve.list
  - Rules/blackmatrix7/Cloud/CloudGlobal/CloudGlobal_Resolve.list
  - Rules/blackmatrix7/Cloud/BaiduCloud/BaiduCloud_Resolve.list
  - Rules/blackmatrix7/DiabloIII/DiabloIII_Resolve.list
  - Rules/blackmatrix7/KuangShi/KuangShi_Resolve.list
  - Rules/blackmatrix7/TelegramNL/TelegramNL_Resolve.list
  - Rules/blackmatrix7/Steam/Steam_Resolve.list
  - Rules/blackmatrix7/ChinaMax/ChinaMax_No_IPv6_Resolve.list
  - Rules/blackmatrix7/ChinaMax/ChinaMax_Resolve.list
  - Rules/blackmatrix7/StarCraftII/StarCraftII_Resolve.list
  - Rules/blackmatrix7/NaSDDNS/NaSDDNS_Resolve.list
  - Rules/blackmatrix7/WeTV/WeTV_Resolve.list
  - Rules/blackmatrix7/Alibaba/Alibaba_Resolve.list
  - Rules/blackmatrix7/Supercell/Supercell_Resolve.list
  - Rules/blackmatrix7/NetEaseMusic/NetEaseMusic_Resolve.list
  - Rules/blackmatrix7/Tencent/Tencent_Resolve.list
  - Rules/blackmatrix7/Privacy/Privacy_Resolve.list
  - Rules/blackmatrix7/KakaoTalk/KakaoTalk_Resolve.list
  - Rules/blackmatrix7/JOOX/JOOX_Resolve.list
  - Rules/blackmatrix7/TeamViewer/TeamViewer_Resolve.list
  - Rules/blackmatrix7/Telegram/Telegram_Resolve.list
  - Rules/blackmatrix7/Yandex/Yandex_Resolve.list
  - Rules/blackmatrix7/ClubhouseIP/ClubhouseIP_Resolve.list
  - Rules/blackmatrix7/HeroesoftheStorm/HeroesoftheStorm_Resolve.list
  - Rules/blackmatrix7/ByteDance/ByteDance_Resolve.list
  - Rules/blackmatrix7/iQIYIIntl/iQIYIIntl_Resolve.list
  - Rules/blackmatrix7/Global/Global_Resolve.list
  - Rules/blackmatrix7/GlobalMedia/GlobalMedia_Resolve.list
  - Rules/blackmatrix7/Advertising/Advertising_Resolve.list
  - Rules/blackmatrix7/ChinaMaxNoMedia/ChinaMaxNoMedia_Resolve.list
  - Rules/blackmatrix7/PrivateTracker/PrivateTracker_Resolve.list
  - Rules/blackmatrix7/Naver/Naver_Resolve.list
  - Rules/blackmatrix7/EHGallery/EHGallery_Resolve.list
  - Rules/blackmatrix7/BlockHttpDNS/BlockHttpDNS_Resolve.list
  - Rules/blackmatrix7/Blizzard/Blizzard_Resolve.list
  - Rules/blackmatrix7/ChinaIPs/ChinaIPs_No_IPv6_Resolve.list
  - Rules/blackmatrix7/ChinaIPs/ChinaIPs_Resolve.list
  - Rules/blackmatrix7/ChinaIPs/ChinaIPsTest/ChinaIPsTest_No_IPv6_Resolve.list
  - Rules/blackmatrix7/ChinaIPs/ChinaIPsTest/ChinaIPsTest_Resolve.list
  - Rules/blackmatrix7/IPTVOther/IPTVOther_Resolve.list
  - Rules/blackmatrix7/Lan/Lan_Resolve.list
  - Rules/blackmatrix7/TencentVideo/TencentVideo_Resolve.list
  - Rules/blackmatrix7/iQIYI/iQIYI_Resolve.list
  - Rules/blackmatrix7/OpenAI/OpenAI_Resolve.list
  - Rules/blackmatrix7/Overwatch/Overwatch_Resolve.list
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
  - Rules/Unified/cncidr-resolve.list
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
  - PROCESS-NAME：306 条，涉及 38 个文件（如 Rules/QuixoticHeart/apple-proxy.list）
  - URL-REGEX：119 条，涉及 20 个文件（如 Rules/Unified/Advertising.list）
  - USER-AGENT：1838 条，涉及 200 个文件（如 Rules/Unified/AbemaTV.list）

- 仅注释模板文件（保留注释示例，无生效规则，可直接在其上填写 egern 规则）：

  - Custom/Direct.list
  - Custom/ExactDomain.list
  - Custom/Proxy.list
  - Custom/Reject.list

- 跳过的完全空文件：

