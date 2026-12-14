/*
 * 彩云天气 去广告 / 去推广 —— Quantumult X 脚本
 * 依据 2026-12-15 抓包（App 7.63.4 / iOS，user_type=paid）真实响应写成
 *
 * 抓包里真正带推广内容的只有三处，一个脚本按 url 分流：
 *   wrapper.cyapi.cn/v1/activity?type_id=…        活动位配置：会员引导卡 / 首页大图运营位 / AI 语音推广
 *   starplucker.cyapi.cn/v3/config/cypage/…       条件弹窗：会员过期提醒（W08）等
 *   starplucker.cyapi.cn/v3/notification/message_center   消息中心里的广告消息
 *
 * 识别依据（全部来自真实响应）：
 *   会员引导卡 → activities[].name ∈ {guide_svip, invite_svip}（type=card，点进去是会员页）
 *   首页运营位 → activities[].name ∈ {operational, operational_show}（type=homepic，运营大图）
 *   AI 语音推广 → activities[].name = aivoice（type=homepic / cardbtn，推广 AI 语音）
 *   功能入口不能删 → aichat（tabbar）、limit / aqi / theme（A02 快捷入口）、rainfall_fcst（降雨预报卡）
 *   条件弹窗   → cypage 的 popups / actions / results（例如「W08 会员过期提醒弹窗」）
 */

const OPT = {
  removeMemberPromo: true,   // ① 会员引导卡（guide_svip / invite_svip）
  removeHomeOperation: true, // ② 首页大图运营位（operational / operational_show）与 AI 语音推广（aivoice）
  removePopups: true,        // ③ 条件弹窗（会员过期提醒等）
  removeMessageAds: true,    // ④ 消息中心里的广告消息
  log: false                 // 排查时改 true：QX「日志」里能看到 [caiyun] 处理了哪个 url、删了几条
};

const MEMBER_PROMO = ['guide_svip', 'invite_svip'];
const HOME_PROMO = ['operational', 'operational_show', 'aivoice'];

const count = { member: 0, home: 0, popup: 0, msg: 0 };
const url = ($request && $request.url) || '';

try {
  const obj = JSON.parse($response.body);

  if (OPT.log) console.log('[caiyun] url=' + url);

  // ① ② 活动位（/v1/activity）：按 activities[].name 精确删，功能入口一个不动
  const data = obj && obj.data !== undefined ? obj.data : obj;
  const acts = data && Array.isArray(data.activities) ? data.activities : null;
  if (acts) {
    const kept = [];
    for (const it of acts) {
      const n = String((it && it.name) || '');
      if (OPT.removeMemberPromo && MEMBER_PROMO.indexOf(n) >= 0) { count.member++; continue; }
      if (OPT.removeHomeOperation && HOME_PROMO.indexOf(n) >= 0) { count.home++; continue; }
      kept.push(it);
    }
    data.activities = kept;
  }

  // ③ 条件弹窗（/v3/config/cypage/…）：popups 是弹窗本体，actions / results 是它的调度与结果，一起清
  if (OPT.removePopups && /\/v3\/config\/cypage\//.test(url) && data && typeof data === 'object') {
    if (Array.isArray(data.popups) && data.popups.length) { count.popup += data.popups.length; data.popups = []; }
    if (Array.isArray(data.actions) && data.actions.length) { data.actions = []; }
    if (Array.isArray(data.results) && data.results.length) { data.results = []; }
  }

  // ④ 消息中心：带 ad_ 字段或 type 是广告/推广的消息删掉，系统通知保留
  if (OPT.removeMessageAds && /\/v3\/notification\/message_center/.test(url) && data && Array.isArray(data.messages)) {
    const kept = [];
    for (const m of data.messages) {
      const s = JSON.stringify(m || {});
      const t = String((m && (m.type || m.msg_type)) || '').toLowerCase();
      if (s.indexOf('"ad_') >= 0 || t === 'ad' || t === 'advert' || t === 'promotion') { count.msg++; continue; }
      kept.push(m);
    }
    const removed = data.messages.length - kept.length;
    data.messages = kept;
    if (removed > 0 && typeof data.unread_count === 'number') {
      data.unread_count = Math.max(0, data.unread_count - removed);
    }
  }

  if (OPT.log) {
    console.log('[caiyun] 会员卡=' + count.member + ' 运营位=' + count.home +
                ' 弹窗=' + count.popup + ' 消息广告=' + count.msg);
  }
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  $done({});   // 解析失败原样放过，避免页面异常
}
