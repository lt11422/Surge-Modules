/*
 * 淘宝「我的」页 / 推荐流 结构探针（只读，不改响应）
 *
 * 用途：确认「我的」页里营销卡（领券中心）、底部瀑布流（猜你喜欢 / 社区广场）
 *      分别由哪个接口下发、在哪一层、用什么字段区分——
 *      有了这些字段名，才能写“精确删字段”的规则，而不是整包 reject。
 *
 * 行为：原样放过响应（$done({})），只在 QX 日志里打印：
 *         [taobao-probe] 命中哪个接口 / body 大小
 *         ── 模块清单：数组里每一项的 type / bizCode / template / title 等身份字段
 *         ── 结构抽样：前若干条叶子路径，方便看层级
 *      另发一条通知，确认脚本确实跑到了。
 *
 * 用完把 conf 里那两条 rewrite 删掉即可，本文件留着不影响任何东西。
 */

const MAX_LEAVES = 220;      // 结构抽样最多打印多少条叶子
const MAX_MODULES = 30;      // 模块清单最多打印多少个模块
const NOTIFY = true;         // 不想被通知打扰就改 false

const url = ($request && $request.url) || '';
const body = ($response && $response.body) || '';

function apiName(u) {
  const m = u.match(/\/gw\/(mtop\.[^\/]+)/);
  return m ? m[1] : u.split('/').slice(3).join('/').slice(0, 60);
}

// 这些字段最能标识一个模块的身份
const ID_KEYS = ['type', 'bizCode', 'biz_code', 'template', 'templateName', 'name',
                 'title', 'id', 'sectionId', 'componentType', 'cardType', 'utLogMap', 'trackName'];

function pickId(obj) {
  const out = [];
  for (const k of ID_KEYS) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim() && v.length <= 40) out.push(k + '=' + v);
    else if (typeof v === 'number') out.push(k + '=' + v);
  }
  return out.join(' ');
}

try {
  const obj = JSON.parse(body);
  const api = apiName(url);
  const lines = [];

  // ① 模块清单：找“数组里装对象，且对象带身份字段”的地方
  let modules = 0;
  (function walk(node, path, depth) {
    if (modules >= MAX_MODULES || depth > 8 || node === null) return;
    if (Array.isArray(node)) {
      if (node.length && typeof node[0] === 'object' && node[0] !== null) {
        const sample = node[0];
        const id = pickId(sample);
        if (id) {
          modules++;
          lines.push('  [' + path + ' ×' + node.length + '] ' + id);
        }
      }
      walk(node[0], path + '[]', depth + 1);
      return;
    }
    if (typeof node === 'object') {
      for (const k of Object.keys(node)) walk(node[k], path + '.' + k, depth + 1);
    }
  })(obj, 'root', 0);

  // ② 结构抽样：叶子路径
  const leaves = [];
  (function walk2(node, path, depth) {
    if (leaves.length >= MAX_LEAVES || depth > 8 || node === null) return;
    if (Array.isArray(node)) { walk2(node[0], path + '[]', depth + 1); return; }
    if (typeof node === 'object') {
      for (const k of Object.keys(node)) walk2(node[k], path + '.' + k, depth + 1);
      return;
    }
    let v = String(node);
    if (v.length > 36) v = v.slice(0, 36) + '…';
    leaves.push('  ' + path + ' = ' + v);
  })(obj, 'root', 0);

  console.log('[taobao-probe] ' + api + ' | body ' + body.length + ' 字节');
  console.log('── 模块清单 ──');
  console.log(lines.length ? lines.join('\n') : '  （没找到带身份字段的数组）');
  console.log('── 结构抽样 ──');
  console.log(leaves.join('\n'));

  if (NOTIFY) $notify('淘宝探针命中', api, 'body ' + body.length + ' 字节，共 ' + lines.length + ' 个模块；详情见 QX 日志');
} catch (e) {
  console.log('[taobao-probe] 解析失败：' + e + ' | ' + api + ' | 前 200 字：' + body.slice(0, 200));
  if (NOTIFY) $notify('淘宝探针命中（解析失败）', api, String(e));
}

$done({});   // 关键：不改响应，原样放过
