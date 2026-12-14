# Surge-Modules

感谢 **Gemini4 Carbon & Clauded Opus5.5**，终于把烦人的腾讯视频广告清空了。同时补充一些其他软件的去广告与精简模块，例如：微博/微博轻享版、京东/京东外卖、拼多多、什么值得买（圈X）、彩云天气（圈X）等。更新日志会详细说明～～～

腾讯视频 iPhone / iPad HD 的 Surge 去广告模块（底层协议解析逻辑参考自 @ZenmoFeiShi，并针对双端深度重构适配），iOS 和 iPad 模块不要装混，二者逻辑不一样。

> [!IMPORTANT]
> 首次启用本模块时，请先 **卸载并重新安装腾讯视频 / 腾讯视频 HD、京东、淘宝闪购 App**，以确保清除 App 本地缓存的广告视频。
> 完成后，请安装并信任 Surge MITM 证书，开启 HTTPS 解密，并开启屏蔽 QUIC。

## 一、安装

一键安装页面（支持 Egern <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/egern_color.png" width="22" height="22" align="middle" alt="Egern"> / Surge <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/surge_color.png" width="22" height="22" align="middle" alt="Surge"> / Loon <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/loon_color.png" width="22" height="22" align="middle" alt="Loon"> / QuanX <img src="https://raw.githubusercontent.com/sub-store-org/Sub-Store-Front-End/master/src/assets/icons/quanx_color.png" width="22" height="22" align="middle" alt="QuanX"> 一键导入跳转与复制订阅地址）：

https://hey-sayiwanna.github.io/Surge-Modules/

已适配的 App 版本：腾讯视频 iPhone 9.04.90、腾讯视频 HD 9.04.90、微博轻享版 7.2.7、京东 16.2.0、京东外卖 16.1.83、拼多多 8.34.0、淘宝闪购（饿了么 12.11+）、什么值得买 11.2.5（圈X）、彩云天气 7.63.4（圈X）。其余软件均截至2026年12月7日的最新版，非必要不更新软件版本，以免失效，切记切记！

> [!NOTE]
> 作者有话说：京东软件真是见过最烂的，每一个页面下面的二级标签点进去均是单独网页，单独广告弹窗，单独域名，说一句广告里做了个软件都不为过，真是屎中之屎，必须狠狠吐槽，所以无法单独加二级域名开关，想去什么可以直接搜索，能跳转！淘宝的话地区切换全球版还是挺精简的。拼多多难在下发加密链接的域名，这几个软件没一个省心的～～然后淘宝闪购是有还是有底蕴的，走的全是阿里云私密链接，初步估计是搞了个AB端，每个人手机都不太相同，广告好去，但是找到不同手机再配合抓包很费劲！这几个软件都是加密，所以对代理软件功能要求较高，quanx缺少功能并非刻意不适配～

## 二、Surge 更新方式

本项目脚本与模块文件会持续维护；发现规则更新后，按以下方式同步：

1. 打开 Surge，进入 **模块** 页面。

2. 找到已安装的「Hey腾讯视频！」或「Hey腾讯视频HD！」模块，或者其他在本仓库安装的模块

3. 点击模块上的「更新」按钮，并更新「外部资源」，随后上滑强制退出并重新打开软件即可生效。

## 反馈须知

使用本仓库模块时，且同时安装其他同名模块时产生的报错行为，请不要反馈，因为作者也不知道啥情况！个人精力有限，模块维护很麻烦，并非专业模块开发者，只分享自己日常所用软件，确保模块可用性，所以反馈问题时**请先确认自己一个软件安装了一个模块，且是本仓库的**，这样定位问题更迅速！要是觉得模块好用，点个 star 就是对作者最大的鼓励，会开心很久哦～

## 三、什么值得买（圈X）

原来单独开的仓库 `qx-smzdm-adfree` 已经并进本仓库，旧链接作废，用下面这份：

- 规则：`SMZDM.qx.conf`
- 脚本：`SMZDM/smzdm-feed-ad-clean.js`

圈 X 里「重写 → 引用」添加：

https://raw.githubusercontent.com/lt11422/Surge-Modules/main/SMZDM.qx.conf

去掉的东西：穿山甲 / 欢效 / roiplusad / 广点通等广告 SDK 整域丢弃；首页、好价、搜索按 `adx_template` 清信息流广告位；开屏清空 `/util/loading`；首页焦点图、天天领红包、好价页今日好券与神价四宫格、券和红包 banner、我的页社区新人福利与精选活动等运营位按组件类型删除；搜索页搜索框下方的「天天领红包 / 天猫红包」卡片也清掉（`/sou/filter/tags/hot_tags` 的 `hongbao`）；首页左上角的「AI 小值」头像入口也关掉（`/util/update` 的 `aizhi_switch_home`、`aizhi_switch_home_float` 置 0）；首页兴趣金刚区只留前 5 个（正好把那一行填满）。

保留的东西：底栏、好价页三标签的位置、功能入口，以及「我的 → 更多服务」八宫格——这块是客户端内置兜底，接口清空后 App 会自己补 5 项邀请有礼 / 优惠券，反而更难看，所以脚本里 `removeServices` 默认是关的。

前提：HTTPS 解密要开，MITM 列表里已含 `homepage-api / haojia-api / s-api / s5.zdmimg.com / user-api / interest-api / app-api / article-api.smzdm.com`，证书装好并信任。改完 conf 必须「重载配置」，只点「资源更新」不会重载 MITM 主机表；然后用杀进程 → 点图标冷启动验证开屏。

## 四、彩云天气（圈X）

- 规则：`CaiYun.qx.conf`
- 脚本：`CaiYun/caiyun-ad-clean.js`

圈 X 里「重写 → 引用」添加：

https://raw.githubusercontent.com/lt11422/Surge-Modules/main/CaiYun.qx.conf

去掉的东西：会员引导卡（`guide_svip` / `invite_svip`）、首页大图运营位（`operational` / `operational_show`）、AI 语音推广（`aivoice`）、底栏「小助手」AI 页签（`A03` 活动组整组清空，`aichat` 就在里面）、「我的 → 工具箱」那排功能入口（`/v3/operation/features` 的 data）、图片页 / 地图页卡片序列里的 AD 广告卡位（`AD20/21/22`、`AD30/31/32`）、条件弹窗（会员过期提醒 W08 之类）、消息中心里的广告消息、发现页顶部轮播 /「官方活动」/ 信息流，以及巨量监控 `pc-mon.zijieapi.com`、友盟日志 `cnlogs.umeng.com` 和开屏接口 `ad.cyapi.cn/v2/req`。

保留的东西：`A02` 那排快捷入口（限行 / 空气质量 / 主题）、降雨预报卡 `rainfall_fcst`、`identity_tag` 会员身份小标，以及 `biz.cyapi.cn` 的证书校验（拦了会白屏）。想连身份小标一起删，在脚本 `MEMBER_PROMO` 里加 `'identity_tag'`；想留下发现页的资讯，把 `clearFeeds` 改 false、`feedsKeepArticles` 改 true，只留「文章」分类。

前提：`wrapper.cyapi.cn`、`starplucker.cyapi.cn`、`ad.cyapi.cn` 要开解密。这份抓包里没有任何广告联盟请求（只有一个巨量监控域名），说明当时是付费账号或没触发开屏，所以开屏只用了上游脚本里那个 `ad.cyapi.cn/v2/req` 接口规则；若开屏依旧，按「杀进程 → 立刻抓包 → 点图标」再抓一份补。

## 五、更新日志

- **拼多多广告又出现了**：「目前已知，盲目扩大封锁 IP 可能会导致某些软件的域名出错，因此不再支持添加 IP 名单。若发现拼多多有广告，可以借助 AI 排查没被拦截的加密域名，把仓库 Fork 到自己名下，自己增减 IP」
  
### 2026-12-15

- **彩云天气 v4**：发现页信息流 `/v3/operation/feeds` 也整块清空（`clearFeeds`，`data` 置空，分页字段 `next` 保留）；想留资讯就把 `clearFeeds` 改 false、`feedsKeepArticles` 改 true，只留「文章」；
- **彩云天气 v3**：合并上游 `wf021325/qx` 的 `caiyun.js`。底栏「小助手」改为 `A03` 活动组整组清空（那份脚本就是靠清空 `activities` 去掉它的，`aichat` / `aivoice` / `operational` 本来也全在 A03，清完 `activities` 直接是空数组）；补上开屏接口 `ad.cyapi.cn/v2/req` 的 `reject-dict`；顺带清发现页顶部轮播（`/v3/operation/banners`）与「官方活动」（`/v3/campaigns`）。**只搬去广告那部分**，上游解锁 VIP、注入 token、改 VIP 过期时间的逻辑一律不带（那段用的是别人账号写死的 JWT，属于借用他人会员凭证，不能合并）；上游把 `/v3/config` 整块 `reject-dict`（会连带丢搜索建议和卡片顺序），这里仍然只摘 AD 卡位；
- **彩云天气 v2**：补掉三处 —— 底栏「小助手」AI 页签（`A03` 的 `aichat`，type=tabbar）、「我的 → 工具箱」那排功能入口（`/v3/operation/features` 的 `data` 清空）、图片页 / 地图页卡片序列里夹的 AD 广告卡位（`/v3/config` 的 `pic_page_card_orders` 含 `AD20/21/22`、`map_page_card_orders` 含 `AD30/31/32`，只摘 `AD` 开头的项，其余卡片顺序不变）。实测：`A03` 5 → 0、`/v3/config` 20/21 → 17/18、`features` 16 → 0，`A02` 三个快捷入口与 `rainfall_fcst` 一个没动；
- **彩云天气圈X版**：新增 `CaiYun.qx.conf` 与 `CaiYun/caiyun-ad-clean.js`，按 `activities[].name` 精确删会员引导卡 / 首页运营大图 / AI 语音推广，顺带清条件弹窗（会员过期提醒）和消息中心广告；开屏广告暂未覆盖——抓包里没有广告联盟流量，等一份冷启动即抓的包再补；

### 2026-12-14

- **什么值得买 v14**：把 v13 的 `reject-200` 全部改回 `reject`。圈 X 的 `[filter_local]` 只认 `reject` / `direct` / 节点名，写 `reject-200` 会被当成自定义策略名，QX 会自动建一个同名策略组挂着（`reject-200 / reject-img / reject-dict` 这套只在 `[rewrite_local]` 里成立）；同时把加进 `[mitm]` 的那批广告 SDK 域名撤掉，不再需要，少一层解密；
- **什么值得买 v13**：广告 SDK 域名从 `reject` 改成 `reject-200`，配合 `[mitm]` 里新加的穿山甲 / 欢效 / 优云 / 广点通域名，让 SDK 收到空 200 立刻放弃，不再断连后退避重试拖慢冷启动；埋点统计类仍是 `reject`，`/ssp/auction` 用 `reject-dict`；
- **什么值得买 v12**：顶部「AI 小值 / 问AI」头像连「我的」页一起关（`aizhi_switch_uhome` 也置 0，并删掉 `aizhi_h5_url`）。实测「我的」页立刻消失，首页那个位置置 0 无效，判定为客户端写死，属已知限制；
- **什么值得买 v11**：首页左上角那个「AI 小值」头像入口关掉（`/util/update` 的 `aizhi_switch_home`、`aizhi_switch_home_float` 置 0，脚本新开关 `removeAizhi`，默认开）。右上角的「签到」图标查了整份抓包，`header_operation` 的 `left_operation` / `plus_operation` 都是空数组，任何接口里都没有这个图标的开关，属客户端写死，删不掉；
- **什么值得买 v10**：清掉搜索页搜索框下方的「天天领红包 / 天猫红包」卡片（`/sou/filter/tags/hot_tags` 的 `hongbao` 字段），底下的搜索热榜 / 品牌热榜 / 好价热榜默认保留，想去就在脚本里把 `removeSearchRank` 改 true；
- **什么值得买 v9**：从独立仓库 `qx-smzdm-adfree` 并入本仓库（规则 `SMZDM.qx.conf`，脚本 `SMZDM/smzdm-feed-ad-clean.js`；旧仓库已删除，旧 raw 链接失效）。整域丢弃穿山甲 / 欢效 / roiplusad 等广告 SDK；清首页、好价、搜索的信息流广告位与冷启动开屏；删首页焦点图、天天领红包、好价页今日好券 / 神价四宫格 / 券 banner、我的页社区新人福利与精选活动；兴趣金刚区留前 5，底栏和功能入口不动；
- **拼多多 v16 圈X版**：新增 `PDDPure.qx.conf`（首页与底栏保留版）和可选的 `PDDPure.qx.filter.conf`。首页 hub 改由自建 `PDD/PDDPure.homekeep.js` 接管，只删 `ad_module` / `irregular_banner` 和搜索框推广词，底栏 tab、金刚区、分类栏、模块顺序、皮肤全部保留；其余接口继续跟上游脚本；
- **京东 v20 圈X版**：首页不再精简，`JD/JDPure.homekeep.js` 单独接管 `welcomeHome`，只删带广告特征的楼层，图标排 / 金刚区 / 活动卡 / 分类栏都留着；其余规则仍跟上游。

### 2026-12-13

- **高德地图、腾讯视频**：去广告适配新版，腾讯视频底栏按版本自动改（9.04.66 及以前可以做到三格，之后的版本只能将「好物」换成「好片」）；
- **微博 v26**：去除点赞弹红包广告，抓一星期了，不知道之后还会不会有；

### 2026-12-12

- **京东 v20**：去订单页顶部广告；优化启动速度；Loon 版拒绝规则改用 REJECT-NO-DROP，页面不再转圈。首页底栏左边的「东东」请在京东「**我的 → 设置 → 通用 → APP底部AI入口**」里关；
- **微博 v25**：任务中心整个封掉，「我 → 更多功能」里不再有任务中心，点进去或被弹出来也打不开；点关注后不再弹「开启推送提醒」引导；
- **微博 v24**：补关服务器换了写法的点赞任务奖励红包弹窗；修复个性图标过几天自动掉回默认图标的问题；

### 2026-12-10

- **拼多多 v16**：去广告设置加了顶部横栏开关，去广告设置说明改写，补两个长连接 IP；

### 2026-12-09

- **拼多多 v14**：加了个百亿补贴开关：**个人中心——设置旁边，去广告设置**
- **微博 v23**：去掉点赞、评论后弹出的「完成点赞任务，领取奖励」红包弹窗；

### 2026-12-08

- **微博 v22**：修复轻享版在「极简模式」关闭「首页推荐」后首页空白不加载的问题；

- **淘宝闪购 v20**：订单页去掉地图上的免单浮标、「本单限时福利」红包和页面底部的商品推荐。

- **拼多多 v9-v10**：补上电信、联通网络下的拦截，修复首页广告去不掉、用一会儿又回来的问题。

### 2026-12-07

- **适配四端**：各个软件，已经适配四端主流代理软件～

- **淘宝闪购 v19**：首发，可在「**我的 → 更多功能 / 全部功能 → 去广告设置**」里自己选。底栏中间是「AI 点外卖」的，开着模块把淘宝闪购卸载重装一次，就会变回自带的「爆红包」。

- **仓库整理**：脚本按软件放进各自文件夹，订阅链接不变；安装改为 Egern / Surge / Loon / QuanX 一键安装。

### 2026-12-06

- **京东 v18**：去开屏、首页图标和各页广告，京东与京东外卖 App 都生效，开关在京东「**我的 → 设置 → 去广告设置**」。首次使用需卸载重装京东，否则消息栏抽屉无法清除，其他广告不卸载直接清除。

### 2026-12-05

- **拼多多 v2**：去开屏、弹窗和首页广告，同时接管标准版与长辈版首页，底栏只留「首页 · 聊天 · 个人中心」。

- **京东 v3**：去开屏、弹窗和首页营销图标。

### 2026-12-04

- **微博 v15**：轻享版可用**我的——设置——极简模式**调整相关设置，微博可在**我的——设置——更多功能**选择关闭的卡片（微博自带）

### 2026-12-01

- **腾讯视频 v1.6.0**：**已知 bug，无解**：iPad HD（9.04.90）启动时底部会白屏闪一下。

- **腾讯视频 v1.3.0 ~ v1.5.0**：接管广告 SDK 总控配置，冷热启动闪屏等待清零；修首页翻页与详情页断连，新增灾备通道净化；去「精选二创」广告、会员促销横幅和 iPad 播放页游戏 / 运营轮播卡片。

- **腾讯视频 v1.0.1 ~ v1.2.0**：补齐 iPhone 详情页横幅与双列瀑布流广告，拦截私有旁路调度域名；iPhone 与 iPad HD 拆成两套脚本；请求级本地短路消除白框闪烁，清理 iPad 首页与频道页横滑广告。

### 2026-11-30

- **腾讯视频 v1.0.0**：告别早期粗暴封禁配置域名的方案，参考 @ZenmoFeiShi 协议思路重构，在 Surge 上完整实现双协议拆包改写。统一清理 iPhone 端开屏广告、前贴 / 中插 / 暂停广告、首页焦点图与信息流广告、青少年弹窗及个人中心推广等；确立手机端独立纯净维护路线。

### 2026-08-08

- **腾讯视频 v0.2.0**：收窄早期纯域名规则范围至核心域名，避免误伤正常配置加载，仅可去除开屏广告。

### 2026-06-24

- **腾讯视频 v0.1.0**：项目初始化：基于抓包对比，初步尝试拦截腾讯视频开屏广告。

## 六、注意事项

- 本仓库所有模块与脚本仅供个人学习、研究与交流 Surge 使用，**禁止用于任何商业用途**。

- 禁止将本仓库内容转载、二次打包、售卖或以任何形式进行商业传播。

- 本仓库不保证模块的可用性、准确性与安全性。使用本仓库内容造成的任何直接或间接后果（包括但不限于账号异常、数据丢失、App 功能异常），均由使用者自行承担，**与本人无关**。

- 涉及的 App 名称、商标及内容版权归各自权利人所有；部分思路参考了上游开源作者，相关权利归原作者所有。如有侵权，请通过 Issues 联系，核实后删除。

- 请在下载后 24 小时内删除。一旦使用、复制或修改本仓库内容，即视为已阅读并同意以上事项。

