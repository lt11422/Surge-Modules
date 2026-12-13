// PDDPure.homekeep.js — 拼多多「首页与底栏保留」补丁（配合 PDDPure.v13.js 使用）
//
// 原脚本对 /api/alexa/homepage/hub 的响应做的是「精简」：
//   · 底栏 bottom_tabs 只留 index / personal / chat_list（多多视频、领券、买菜、分类全删）
//   · 删 icon_set / slide_icon_set / icon_fold_zone（十宫格 + 横滑金刚区）
//   · 删 all_top_opts 里的图片、大促横幅、新人专区、买菜横栏、百亿补贴横栏、拼小圈
//   · 清 module_order、强制回到默认皮肤
//
// 本脚本接管这个接口后：底栏、金刚区、分类栏、模块顺序、皮肤全部原样保留，
// 只删「明确的广告楼层」和搜索框里的推广词。商品瀑布流广告仍由 PDDPure.v13.js 处理。
//
// 用法：conf 里把 /api/alexa/homepage/hub 从 PDDPure.v13.js 那条 rewrite 里去掉，
//      单独加一条 /api/alexa/homepage/hub 指向本脚本。
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const body = (typeof $response !== "undefined" && $response && typeof $response.body === "string") ? $response.body : "";
  if (!/\/api\/alexa\/homepage\/hub/.test(url) || body.length < 2) return $done({});

  // 64 位长整数（商品 id、sku id）必须无损往返，不能用裸 JSON.parse
  const BIGINT_RE = /"(?:\\.|[^"\\])*"|(-?\d{16,})(?!\s*[.eE\d])/g;
  const UNQUOTE_RE = /"__PDD_BI_(-?\d{16,})__"/g;
  const parseSafe = (s) => JSON.parse(s.replace(BIGINT_RE, (m, n) => (n ? `"__PDD_BI_${n}__"` : m)));
  const stringifySafe = (o) => JSON.stringify(o).replace(UNQUOTE_RE, "$1");

  let obj;
  try { obj = parseSafe(body); } catch (e) { return $done({}); }
  if (!obj || typeof obj !== "object") return $done({});

  const res = obj.result && typeof obj.result === "object" ? obj.result : obj;
  let changed = false;

  // 1. 明确广告楼层：推广模块、营销横幅（其余模块一律不动）
  const AD_MODULES = ["ad_module", "irregular_banner", "irregular_banner_dy"];
  for (const k of AD_MODULES) {
    if (k in res) { delete res[k]; changed = true; }
  }
  if (Array.isArray(res.module_order)) {
    const before = res.module_order.length;
    res.module_order = res.module_order.filter((m) => m && m.module_name && !AD_MODULES.includes(String(m.module_name)));
    if (res.module_order.length !== before) changed = true;
  }

  // 2. 搜索框里轮播的推广热词
  const hq = res.search_bar_hot_query;
  if (hq && typeof hq === "object") {
    if (Array.isArray(hq.hotqs) && hq.hotqs.length) { hq.hotqs = []; changed = true; }
    if (Array.isArray(hq.items) && hq.items.length) { hq.items = []; changed = true; }
    if ("shade" in hq) { delete hq.shade; changed = true; }
  }

  // 3. 底栏 / 金刚区 / 分类栏 / 皮肤 / 模块顺序：一律不碰

  return $done(changed ? { body: stringifySafe(obj) } : {});
})();
