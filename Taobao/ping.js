/*
 * 淘宝拦截通道心跳（只读，不改任何东西）
 *
 * 作用：在 acs / guide-acs / trade-acs 三个网关域名上挂一条“全路径”的请求级脚本，
 *      只要淘宝有任何请求经过圈 X 并命中重写，就会在日志里留下 [tb-ping] 行，
 *      并且每 60 秒最多弹一条通知「淘宝拦截通道正常」。
 *
 * 用来把问题切成两半：
 *   ① 连通知都不弹 → 引用没加载 / 重写没开 / 证书没信任，跟淘宝无关，先修这三个；
 *   ② 通知弹了，但 [taobao-probe] 一条都没有 → 说明 mtop 页面接口根本不走明文 HTTPS，
 *      圈 X 看不见（TNet / XQUIC 私有协议），只能换 Surge。
 */

const url = ($request && $request.url) || '';
const method = ($request && $request.method) || 'GET';
const now = Date.now();

function read(k) { try { return $prefs.valueForKey(k); } catch (e) { return null; } }
function write(v, k) { try { $prefs.setValueForKey(String(v), k); } catch (e) {} }

console.log('[tb-ping] ' + method + ' ' + url);

const last = parseInt(read('tb_ping_last') || '0', 10) || 0;
if (now - last > 60000) {
  write(now, 'tb_ping_last');
  const cnt = (parseInt(read('tb_ping_count') || '0', 10) || 0) + 1;
  write(cnt, 'tb_ping_count');
  $notify('淘宝拦截通道正常', '第 ' + cnt + ' 次确认拦截生效', url.slice(0, 140));
}

$done({});   // 请求原样放过
