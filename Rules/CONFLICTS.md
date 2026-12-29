# 冲突与去重报告

> 本文件由 `scripts/sync.py` 自动生成，请勿手工编辑。

## 统计

| 项目 | 数量 |
| --- | ---: |
| 来源一文件内去重 | 0 |
| 来源二文件内去重 | 0 |
| 来源一无法解析的行 | 0 |
| 来源二无法解析的行 | 0 |
| 统一库跨来源重复（保留来源一） | 7853 |
| 统一库跨来源类型冲突 | 50 |
| 来源一下载失败文件 | 0 |
| 来源二缺失分类 | 0 |

## 类型冲突

同一域名在两个来源中使用不同规则类型。统一库保留不同类型的规则，按来源优先级排列；规则类型、值和参数均相同时只保留第一条。

| 分类 | 域名 | 类型 | 明细 |
| --- | --- | --- | --- |
| apple | `apple-support.akadns.net` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| apple | `apple.com.akadns.net` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| apple | `apple.com.edgekey.net` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| apple | `icloud.com.akadns.net` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| bahamut | `bahamut.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN(blackmatrix7) |
| bilibili | `upos-hz-mirrorakam.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| disney | `disney.my.sentry.io` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| disney | `disneyplus.com.ssl.sc.omtrdc.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| disney | `espn.hb.omtrdc.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| disney | `espndotcom.tt.omtrdc.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| dmm | `api-p.videomarket.jp` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `apps5.oingo.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `avail.googleflights.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `clickserve.cc-dt.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `dartsearch-cn.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `gongyichuangyi.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `googleapis-cn.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `googleapps-cn.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `googleflights-cn.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `gstatic-cn.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `qiao-cn.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `qpx.googleflights.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `recaptcha-cn.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `recaptcha.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `www.destinationurl.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `www.pxcc.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| google | `gmail` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| google | `google` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| hulu | `hulu.playback.edge.bamgrid.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `img-prod-cms-rt-microsoft-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `img-s-msn-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `mwf-service.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `officecdn-microsoft-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `statics-marketingsites-eas-ms-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `statics-marketingsites-eus-ms-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `statics-marketingsites-wcus-ms-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| microsoft | `microsoft` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| netflix | `netflix.com.edgesuite.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN(blackmatrix7) |
| paypal | `venmo.s3.amazonaws.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| spotify | `audio-ak-spotify-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| spotify | `heads4-ak-spotify-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| spotify | `spotify.com.edgesuite.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN(blackmatrix7) |
| tiktok | `musical.ly` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
| tiktok | `p16-tiktokcdn-com.akamaized.net` | DOMAIN / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN(blackmatrix7) |
| youtube | `wide-youtube.l.google.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| youtube | `youtube-ui.l.google.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| youtube | `youtube.googleapis.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| youtube | `youtubeembeddedplayer.googleapis.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| youtube | `youtubei.googleapis.com` | DOMAIN / DOMAIN-SUFFIX | DOMAIN(quixoticheart); DOMAIN-SUFFIX(blackmatrix7) |
| youtube | `youtube` | DOMAIN-KEYWORD / DOMAIN-SUFFIX | DOMAIN-SUFFIX(quixoticheart); DOMAIN-KEYWORD(blackmatrix7) |
