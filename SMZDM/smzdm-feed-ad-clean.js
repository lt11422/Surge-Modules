/*
 * 什么值得买 去广告 / 去推广 —— Quantumult X 脚本
 * 依据 2026-12-13 抓包（App v11.2.5 / iOS 27.2.1）真实响应写成
 *
 * 一个脚本管四个接口，按请求地址分流：
 *   homepage-api /v3/home           首页：广告位 / 焦点图运营位 / 天天领红包
 *   haojia-api  /home/list          好价：广告位 / 「今日好券」/ 券与红包 banner / 今日神价四宫格 / 三标签文案
 *   s-api       /sou/list_v10       搜索：广告位
 *   s-api       /sou/filter/tags/hot_tags  搜索页：搜索框下方「天天领红包 / 天猫红包」卡片（热榜默认保留）
 *   user-api    /vip                我的：社区新人福利 / 双12 banner / 精选活动 / 更多服务八宫格
 *   interest-api /home_interest_icon_list  首页兴趣金刚区（默认保留前 5 个）
 *   app-api     /util/update        浮窗 / 挂件 / 广告黑名单，以及「AI 小值 / 问AI」入口开关（aizhi_switch_home / _home_float / _uhome）
 *
 * 识别依据（全部来自真实响应）：
 *   信息流广告位 → 元素 adx_template 非空（空壳，promotion_type="33"、cell_type="10001"）
 *   焦点图运营位 → component 的 zz_type === "banner"
 *   首页红包     → component 的 zz_type === "hongbao"
 *   好价促销块   → banner_v2 的 cell_type ∈ {35007 神价四宫格, 23003 券 banner, 23021 红包条}
 *   好价三标签   → banner_v2 cell_type=35006 的 value_proposition 字段
 *   今日好券     → rows 里 promotion_type="36" && cell_type="21005"
 *   搜索页红包卡 → /sou/filter/tags/hot_tags 的 data.hongbao（整块删除，不留空壳）
 *   顶部 AI 头像 → /util/update 的 aizhi_switch_home / aizhi_switch_home_float / aizhi_switch_uhome（"1" 显示，"0" 不显示）
 */

const OPT = {
  removeAds: true,          // ① 信息流广告位
  removeBanner: true,       // ② 首页焦点图运营位（公益 / 优惠券 / AIGC / 科技征稿）
  removeHongbao: true,      // ③ 首页「天天领红包」模块
  removeCoupon: true,       // ④ 好价列表「今日好券」聚合卡
  removeHaojiaPromo: true,  // ⑤ 好价页：神价四宫格 / 券 banner / 红包条 / 三标签文案
  removeProfilePromo: true, // ⑥ 我的页：社区新人福利 / banner / 精选活动
  removeInterestIcons: true, // ⑦ 首页兴趣金刚区（饮品控/装机DIY/影视…，含 20 条兴趣频道）
  keepInterestIcons: 5,     //    保留前 N 个（按服务端顺序）；0 = 全删。5 个正好把那一行填满，不再是空荡荡一排
  removeHaojiaTools: true,  // ⑧ 好价页金刚区 7 个工具入口（比价找券/天天领券/多人团/排行榜/优惠日历/百亿补贴/外卖红包）
  removeLaunchAd: true,     // ⑨ 开屏 / 启动闪屏（/util/loading 的 data 清空）
  removeFloatWidget: true,  // ⑩ 悬浮窗 / 桌面挂件 / 广告黑名单（/util/update）
  removeBubble: true,       // ⑪ 发布页气泡推广（/publish/get_bubble）
  removeServices: false,    // ⑫ 我的页「更多服务」八宫格。清空后 App 会用内置 5 项兜底，反而换成邀请有礼/优惠券，删不干净
  removeSearchHongbao: true, // ⑬ 搜索页搜索框下方「天天领红包 / 天猫红包」卡片（/sou/filter/tags/hot_tags 的 hongbao）
  removeSearchRank: false,  // ⑭ 搜索页「搜索热榜 / 品牌热榜 / 好价热榜」（hot_tab）。默认关：那是热搜内容，不算广告
  removeAizhi: true,        // ⑮ 顶部左侧的「AI 小值 / 问AI」头像入口（/util/update 的 aizhi_switch_home、aizhi_switch_home_float、aizhi_switch_uhome）
  log: false                 // 排查时可改 true：QX「日志」里能看到 [smzdm] url=... 与各删了几条
};

const DROP_HAOJIA_CELL = ['35007', '23003', '23021'];  // 神价四宫格 / 券 banner / 红包条

const count = { ad: 0, banner: 0, hongbao: 0, coupon: 0, promo: 0, tools: 0, profile: 0, icons: 0, launch: 0, float: 0, bubble: 0, services: 0, searchHb: 0, rank: 0, aizhi: 0 };
const url = ($request && $request.url) || '';

function isAdItem(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  if (o.adx_template && String(o.adx_template).length > 0) return true;
  if (String(o.promotion_type) === '33') return true;
  return false;
}

function isCouponBlock(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  return String(o.promotion_type) === '36' && String(o.cell_type) === '21005';
}

function isDropComponent(c) {
  if (!c || typeof c !== 'object') return false;
  const t = String(c.zz_type || '');
  if (OPT.removeBanner && t === 'banner') { count.banner++; return true; }
  if (OPT.removeHongbao && t === 'hongbao') { count.hongbao++; return true; }
  return false;
}

function walk(node) {
  if (Array.isArray(node)) {
    const out = [];
    for (let i = 0; i < node.length; i++) {
      const it = node[i];
      if (OPT.removeAds && isAdItem(it)) { count.ad++; continue; }
      if (OPT.removeCoupon && isCouponBlock(it)) { count.coupon++; continue; }
      if (isDropComponent(it)) continue;
      out.push(walk(it));
    }
    return out;
  }
  if (node && typeof node === 'object') {
    const o = {};
    for (const k in node) o[k] = walk(node[k]);
    return o;
  }
  return node;
}

try {
  let obj = JSON.parse($response.body);

  // 广告位 / 焦点图 / 红包组件：不分接口，整棵响应树扫一遍
  obj = walk(obj);
  const data = obj && obj.data;

  if (OPT.log) console.log('[smzdm] url=' + url);

  // 好价页 banner_v2：删神价四宫格 / 券 banner / 红包条，去掉三标签文案（保留金刚区入口）
  const d2 = obj && obj.data;
  if (OPT.removeHaojiaPromo && d2 && Array.isArray(d2.banner_v2)) {
    const kept = [];
    for (const it of d2.banner_v2) {
      const t = String(it && it.cell_type || '');
      if (DROP_HAOJIA_CELL.indexOf(t) >= 0) { count.promo++; continue; }
      if (t === '35006') {
        if (OPT.removeHaojiaTools) { count.tools++; continue; }   // 整块删掉：三标签 + 7 个工具入口
        if (it.value_proposition) { delete it.value_proposition; count.promo++; }   // 只清文案，留工具入口
      }
      kept.push(it);
    }
    d2.banner_v2 = kept;
  }

  // 我的页：新人福利 / banner / 精选活动
  // 不依赖 URL —— 只按响应体特征判断，覆盖 /vip 与 /vip/creator_user_center（以及将来的同类接口）
  if (OPT.removeProfilePromo && data && typeof data === 'object') {
    if (data.xinren_fuli && typeof data.xinren_fuli === 'object' && Object.keys(data.xinren_fuli).length) {
      data.xinren_fuli = {}; count.profile++;
    }
    if (Array.isArray(data.big_banner) && data.big_banner.length) { data.big_banner = []; count.profile++; }
    if (Array.isArray(data.top_banner) && data.top_banner.length) { data.top_banner = []; count.profile++; }
    if (Array.isArray(data.featured_activitys) && data.featured_activitys.length) { data.featured_activitys = []; count.profile++; }
    if (Array.isArray(data.card) && data.card.length) {
      const kept = [];
      for (const c of data.card) {
        if (String((c && c.type) || '') === 'xinren_fuli') { count.profile++; continue; }
        kept.push(c);
      }
      data.card = kept;
    }
  }

  // 开屏 / 启动闪屏：/util/loading 里 data 就是冷启动要放的东西，直接清空
  // （这条是从社区规则里学来的：开屏请求只在冷启动那一瞬间发一次，抓包很难逮到，干脆整体清空）
  if (OPT.removeLaunchAd && obj && /\/util\/loading/.test(url) && obj.data) {
    if (Array.isArray(obj.data)) { count.launch += obj.data.length; obj.data = []; }
    else if (typeof obj.data === 'object') { count.launch++; obj.data = {}; }
  }

  // 悬浮窗 / 桌面挂件 / 广告黑名单：都在 /util/update 的 data 里
  if (OPT.removeFloatWidget && data && typeof data === 'object') {
    const FLOAT_KEYS = ['operation_float', 'operation_float_screen', 'widget', 'haojia_widget', 'ad_black_list'];
    for (const k of FLOAT_KEYS) {
      if (data[k] !== undefined) { delete data[k]; count.float++; }
    }
  }

  // 顶部左侧的「AI 小值 / 问AI」头像入口：开关都在 /util/update 里（"1" 显示，"0" 不显示）
  //   首页 → aizhi_switch_home   首页悬浮 → aizhi_switch_home_float   我的页 → aizhi_switch_uhome
  // 三个全置 0；入口的 H5 地址 aizhi_h5_url 一起删掉（有的版本先判 url 再判开关）
  if (OPT.removeAizhi && data && typeof data === 'object' && /\/util\/update/.test(url)) {
    const before = [data.aizhi_switch_home, data.aizhi_switch_home_float, data.aizhi_switch_uhome].join(' / ');
    for (const k of ['aizhi_switch_home', 'aizhi_switch_home_float', 'aizhi_switch_uhome']) {
      if (data[k] !== undefined && String(data[k]) !== '0') { data[k] = '0'; count.aizhi++; }
    }
    if (data.aizhi_h5_url !== undefined) { delete data.aizhi_h5_url; count.aizhi++; }
    console.log('[smzdm] /util/update 命中：AI 开关 ' + before + ' → 0/0/0，aizhi_h5_url 已删');
  }

  // 我的页「更多服务」八宫格（兑换礼金 / 我的礼包 / 任务活动 / 预告提醒 / 社区中心 / 在线客服 / 商业合作 / 体验反馈）
  // 默认关：清空后 App 会用内置 5 项兜底（邀请有礼/创作活动/优惠券/预告提醒/在线客服），整块依然在
  if (OPT.removeServices && data && Array.isArray(data.services) && data.services.length) {
    count.services = data.services.length;
    data.services = [];
  }

  // 发布页气泡推广
  if (OPT.removeBubble && obj && /publish\/get_bubble/.test(url) && obj.data) {
    obj.data = {}; count.bubble++;
  }

  // 搜索页（/sou/filter/tags/hot_tags）：清掉搜索框下方的「天天领红包 / 天猫红包」卡片
  // 卡片是 data.hongbao 一个整体（title / 倒计时 end_time / rows / tomorrow_rows / more_data），
  // 只清数组会留个空壳，所以整块 delete；搜索页其它分区（热榜等）不受影响
  if (OPT.removeSearchHongbao && data && typeof data === 'object' && data.hongbao !== undefined) {
    const hb = data.hongbao;
    let n = 1;
    if (hb && typeof hb === 'object') {
      for (const k of ['rows', 'tomorrow_rows', 'waist_hongbao_rows']) {
        if (Array.isArray(hb[k])) n += hb[k].length;
      }
    }
    delete data.hongbao;
    count.searchHb += n;
  }

  // 搜索页热榜（搜索热榜 / 品牌热榜 / 好价热榜）：默认保留，OPT.removeSearchRank 置 true 才清
  if (OPT.removeSearchRank && data && Array.isArray(data.hot_tab) && data.hot_tab.length) {
    for (const tab of data.hot_tab) {
      if (tab && Array.isArray(tab.rows) && tab.rows.length) { count.rank += tab.rows.length; tab.rows = []; }
    }
  }

  // 首页兴趣金刚区：只留前 keepInterestIcons 个，把那一行填满（0 = 全删）
  if (OPT.removeInterestIcons && data && Array.isArray(data.rows) && /home_interest_icon_list/.test(url)) {
    const keep = Math.max(0, parseInt(OPT.keepInterestIcons, 10) || 0);
    if (keep === 0) { count.icons = data.rows.length; data.rows = []; }
    else if (data.rows.length > keep) { count.icons = data.rows.length - keep; data.rows = data.rows.slice(0, keep); }
  }

  if (OPT.log) {
    console.log('[smzdm] 广告=' + count.ad + ' 焦点图=' + count.banner + ' 红包=' + count.hongbao +
                ' 好券=' + count.coupon + ' 好价促销=' + count.promo + ' 好价工具区=' + count.tools +
                ' 我的页=' + count.profile + ' 金刚区=' + count.icons +
                ' 开屏=' + count.launch + ' 悬浮/挂件=' + count.float + ' 气泡=' + count.bubble +
                ' 更多服务=' + count.services + ' 搜索红包=' + count.searchHb + ' 热榜=' + count.rank +
                ' AI入口=' + count.aizhi);
  }
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  $done({});   // 解析失败原样放过，避免页面异常
}
