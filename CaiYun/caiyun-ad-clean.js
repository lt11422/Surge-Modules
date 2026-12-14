/*
 * 彩云天气 去广告 / 去推广 —— Quantumult X 脚本
 * 依据 2026-12-15 抓包（App 7.63.4 / iOS，user_type=paid）真实响应写成
 *
 * 抓包里带推广内容的位置，一个脚本按 url 分流：
 *   wrapper.cyapi.cn/v1/activity?type_id=…        活动位配置：会员引导卡 / 首页大图运营位 / AI 语音推广 / AI 助手页签
 *   starplucker.cyapi.cn/v3/config                页面卡片顺序里夹着的 AD 卡位（AD20/21/22、AD30/31/32）
 *   starplucker.cyapi.cn/v3/config/cypage/…       条件弹窗：会员过期提醒（W08）等
 *   starplucker.cyapi.cn/v3/notification/message_center   消息中心里的广告消息
 *   starplucker.cyapi.cn/v3/operation/features    「工具箱」那排功能入口（13~16 个）
 *
 * 识别依据（全部来自真实响应）：
 *   会员引导卡 → activities[].name ∈ {guide_svip, invite_svip}（type=card，点进去是会员页）
 *   首页运营位 → activities[].name ∈ {operational, operational_show}（type=homepic，运营大图）
 *   AI 语音推广 → activities[].name = aivoice（type=homepic / cardbtn）
 *   AI 助手页签 → activities[].name = aichat（type=tabbar，就是底栏那个「小助手」入口）
 *   功能入口不能删 → limit / aqi / theme（A02 快捷入口）、rainfall_fcst（降雨预报卡）
 *   广告卡位   → /v3/config 的 pic_page_card_orders / map_page_card_orders 里 name 以 AD 开头的项
 *   条件弹窗   → cypage 的 popups / actions / results（例如「W08 会员过期提醒弹窗」）
 */

const OPT = {
  removeMemberPromo: true,   // ① 会员引导卡（guide_svip / invite_svip）
  removeHomeOperation: true, // ② 首页大图运营位（operational / operational_show）与 AI 语音推广（aivoice）
  removeAiTab: true,         // ③ 底栏「小助手」AI 页签（aichat，type=tabbar）；底栏异常就改 false
  removeToolbox: true,       // ④ 「我的 → 工具箱」那排功能入口（/v3/operation/features 的 data）
  removeAdSlots: true,       // ⑤ 图片页 / 地图页卡片序列里的 AD 广告卡位（AD20/21/22、AD30/31/32）
  removePopups: true,        // ⑥ 条件弹窗（会员过期提醒等）
  removeMessageAds: true,    // ⑦ 消息中心里的广告消息
  log: false                 // 排查时改 true：QX「日志」里能看到 [caiyun] 处理了哪个 url、删了几条
};

const MEMBER_PROMO = ['guide_svip', 'invite_svip'];
const HOME_PROMO = ['operational', 'operational_show', 'aivoice'];
const AI_TAB = ['aichat'];
const AD_PREFIX = 'AD';

const count = { member: 0, home: 0, aichat: 0, tool: 0, adslot: 0, popup: 0, msg: 0 };
const url = ($request && $request.url) || '';

try {
  const obj = JSON.parse($response.body);

  if (OPT.log) console.log('[caiyun] url=' + url);

  const root = obj && obj.data !== undefined ? obj.data : obj;

  // ① ② ③ 活动位（/v1/activity）：按 activities[].name 精确删，功能入口一个不动
  if (root && Array.isArray(root.activities)) {
    const kept = [];
    for (const it of root.activities) {
      const n = String((it && it.name) || '');
      if (OPT.removeMemberPromo && MEMBER_PROMO.indexOf(n) >= 0) { count.member++; continue; }
      if (OPT.removeHomeOperation && HOME_PROMO.indexOf(n) >= 0) { count.home++; continue; }
      if (OPT.removeAiTab && AI_TAB.indexOf(n) >= 0) { count.aichat++; continue; }
      kept.push(it);
    }
    root.activities = kept;
  }

  // ⑤ 页面卡片顺序（/v3/config）：把 name 以 AD 开头的广告卡位从序列里摘掉，其余卡片顺序不变
  if (OPT.removeAdSlots && /\/v3\/config(\?|$)/.test(url) && root && typeof root === 'object') {
    for (const key of ['pic_page_card_orders', 'map_page_card_orders']) {
      if (Array.isArray(root[key])) {
        const kept = [];
        for (const it of root[key]) {
          const n = String((it && it.name) || '');
          if (n.indexOf(AD_PREFIX) === 0) { count.adslot++; continue; }
          kept.push(it);
        }
        root[key] = kept;
      }
    }
  }

  // ④ 工具箱（/v3/operation/features）：data 里就是一排功能入口，清空即整块消失
  if (OPT.removeToolbox && /\/v3\/operation\/features/.test(url) && obj && Array.isArray(obj.data)) {
    count.tool = obj.data.length;
    obj.data = [];
  }

  // ⑥ 条件弹窗（/v3/config/cypage/…）：popups 是弹窗本体，actions / results 是它的调度与结果，一起清
  if (OPT.removePopups && /\/v3\/config\/cypage\//.test(url) && root && typeof root === 'object') {
    if (Array.isArray(root.popups) && root.popups.length) { count.popup += root.popups.length; root.popups = []; }
    if (Array.isArray(root.actions) && root.actions.length) { root.actions = []; }
    if (Array.isArray(root.results) && root.results.length) { root.results = []; }
  }

  // ⑦ 消息中心：带 ad_ 字段或 type 是广告/推广的消息删掉，系统通知保留
  if (OPT.removeMessageAds && /\/v3\/notification\/message_center/.test(url) && root && Array.isArray(root.messages)) {
    const kept = [];
    for (const m of root.messages) {
      const s = JSON.stringify(m || {});
      const t = String((m && (m.type || m.msg_type)) || '').toLowerCase();
      if (s.indexOf('"ad_') >= 0 || t === 'ad' || t === 'advert' || t === 'promotion') { count.msg++; continue; }
      kept.push(m);
    }
    const removed = root.messages.length - kept.length;
    root.messages = kept;
    if (removed > 0 && typeof root.unread_count === 'number') {
      root.unread_count = Math.max(0, root.unread_count - removed);
    }
  }

  if (OPT.log) {
    console.log('[caiyun] 会员卡=' + count.member + ' 运营位=' + count.home + ' AI页签=' + count.aichat +
                ' 工具箱=' + count.tool + ' 广告卡位=' + count.adslot +
                ' 弹窗=' + count.popup + ' 消息广告=' + count.msg);
  }
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  $done({});   // 解析失败原样放过，避免页面异常
}
