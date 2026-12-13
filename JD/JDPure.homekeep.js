/*
 * JDPure 首页「不精简」补丁（配合 Hey京东！ JDPure.v20.js 使用）
 *
 * 只改一处行为：原脚本 welcomeHome 里用 DROP 白名单把
 * 图标整排(dynamicIcon)、金刚区(kingkong)、活动卡片(hybrid)、分类栏(categoryTab)、浮层等
 * 按「楼层类型」整类删掉，首页只剩搜索框 + 商品流。
 * 本脚本接管 welcomeHome 后改成「只删带广告特征的楼层」，
 * 其余逻辑与原脚本保持一致：顶栏裁剪、轮播活动/日历/皮肤/浮层清理、webView 楼层清空。
 *
 * 用法：conf 里把 welcomeHome 从 JDPure.v20.js 那条重写里去掉，
 *      单独加一条 functionId=welcomeHome 指向本脚本。
 */
(function () {
  const DEBUG = false;
  let finished = false;
  const finish = (o) => { if (finished) return; finished = true; try { $done(o || {}); } catch (e) {} };

  // ── 读取「去广告设置」里的顶栏开关（QX 用 $prefs，Surge/Loon 用 $persistentStore）
  const store = typeof $persistentStore !== "undefined" ? { read: (k) => $persistentStore.read(k) }
    : typeof $prefs !== "undefined" ? { read: (k) => $prefs.valueForKey(k) } : null;
  const readStore = (k) => { try { return store ? store.read(k) : null; } catch (e) { return null; } };

  // 默认值与 JDPure.v20.js 一致：特价默认保留、新品默认不保留
  const args = { top_keep_tejia: 1, top_keep_new: 0 };
  try {
    const raw = readStore("JDPure_settings");
    const saved = raw ? JSON.parse(raw) : null;
    if (saved && typeof saved === "object") for (const k of Object.keys(args)) if (k in saved) args[k] = Number(saved[k]) ? 1 : 0;
  } catch (e) {}

  // ── 广告楼层判据：与原脚本 isAd 一致
  function isAd(it) {
    if (!it || typeof it !== "object") return false;
    if (it.isAd === 1 || it.isAd === true || it.isAd === "1" || it.adFlag === 1 || it.adFlag === true || it.adFlag === "1") return true;
    if (it.ad_info || it.advertInfo || it.adInfo || it.adSource) return true;
    if (typeof it.clickUrl === "string" && /(?:jzt|img-x|c-nfa|cm|bdsp(?:-x)?|dsp-x)\.jd\.com|ad\.3\.cn/i.test(it.clickUrl)) return true;
    return /^(?:recommend_surveyPositive|recommend_surveyProfile|recommend_JDUR_interactive|recommend_ad_\w+)$/i.test(String(it.templateId || it.mId || it.refId || it.floorType || it.moduleId || ""));
  }

  const body = (typeof $response !== "undefined" && $response && typeof $response.body === "string") ? $response.body : "";
  if (body.length < 10) return finish({});

  let obj;
  try { obj = JSON.parse(body); } catch (e) { return finish({}); }
  if (!obj || typeof obj !== "object") return finish({});

  let ch = false;

  // 顶栏：首页、秒送一直在；特价、新品看设置页开关
  const mt = obj.multipleTabs && obj.multipleTabs.content;
  if (mt && Array.isArray(mt.data)) {
    const keep = new Set(["首页", "秒送"]);
    if (args.top_keep_tejia) keep.add("特价");
    if (args.top_keep_new) keep.add("新品");
    const kept = mt.data.filter((tb) => tb && (keep.has(String(tb.tabName || "").trim()) || String(tb.tabType) === "0"));
    if (kept.length && kept.length !== mt.data.length) { mt.data = kept; ch = true; }
    // 「特价」「新品」的链接去掉 mTabId，直接打开商品页，不再套顶部那排分栏
    for (const tb of mt.data) {
      if (tb && /^(?:特价|新品)$/.test(String(tb.tabName || "").trim()) && typeof tb.url === "string" && /[?&]mTabId=/.test(tb.url)) {
        tb.url = tb.url.replace(/([?&])mTabId=[^&#]*&?/, "$1").replace(/[?&]$/, "");
        ch = true;
      }
    }
  }

  // 右上角轮播活动、活动日历引导、皮肤 / 浮层
  for (const k of ["promotionTabs", "calender", "floatLayer", "topBgImgBig", "pullDownFloor", "skinConfig", "searchIcon"]) {
    if (k in obj) { delete obj[k]; ch = true; }
  }
  if (Array.isArray(obj.webViewFloorList) && obj.webViewFloorList.length) { obj.webViewFloorList = []; ch = true; }

  // 楼层：只删广告楼层，图标整排 / 金刚区 / 活动卡片 / 分类栏等布局楼层全部保留
  if (Array.isArray(obj.floorList)) {
    const kept = obj.floorList.filter((fl) => fl && typeof fl === "object" && !isAd(fl));
    if (kept.length !== obj.floorList.length) { obj.floorList = kept; ch = true; }
  }

  if (DEBUG) { try { console.log("JDPure homekeep: changed=" + ch); } catch (e) {} }
  return finish(ch ? { body: JSON.stringify(obj) } : {});
})();
