// 全国ランキング。専用サーバーは持たず、署名つきの成績を中継サーバーに「最後の内容」として残す。
// 署名があるので、他人の成績は書き換えられない（自分の成績を盛ることまでは防げない）。
// 内容を残さない・忘れる中継サーバーもあるので、見た人の端末が、足りない成績を書き戻す。
import { clampRate } from './rate.js?v=3';
export const PRE = 'yaneoni/rank1/', KEEP = 60 * 864e5, MAX = 300;
const C = globalThis.crypto.subtle, TE = new TextEncoder(), TD = new TextDecoder(), ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const idOf = async pk => [...new Uint8Array(await C.digest('SHA-256', un64(pk)))].slice(0, 10).map(v => v.toString(16).padStart(2, '0')).join('');

export const newKey = async () => C.exportKey('jwk', (await C.generateKey(ALG, true, ['sign', 'verify'])).privateKey);
export async function identity({ kty, crv, x, y, d }) {
  const key = await C.importKey('jwk', { kty, crv, x, y, d }, ALG, false, ['sign']), pk = b64(await C.exportKey('raw', await C.importKey('jwk', { kty, crv, x, y }, ALG, true, ['verify']))); return { key, pk, id: await idOf(pk) };
}
export async function seal(me, body) { const b = JSON.stringify(body); return JSON.stringify({ k: me.pk, b, s: b64(await C.sign(SIG, me.key, TE.encode(PRE + me.id + '\n' + b))) }); }
export async function open(topic, text, now) {
  try {
    if (text.length > 900) return null; const { k, b, s } = JSON.parse(text), id = await idOf(k); if (topic !== PRE + id) return null;
    if (!await C.verify(SIG, await C.importKey('raw', un64(k), ALG, false, ['verify']), un64(s), TE.encode(topic + '\n' + b))) return null;
    const o = JSON.parse(b); if (!Number.isFinite(o.t) || o.t > now + 864e5 || o.t < now - KEEP) return null; if (o.gone) return { id, t: o.t, gone: true };
    const g = o.g | 0, w = o.w | 0, r = clampRate(o.r); return g > 0 && w >= 0 && w <= g && r <= 1000 + w * 40 ? { id, t: o.t, r, g, w, c: Math.max(0, Math.min(7, o.c | 0)), n: String(o.n ?? '').slice(0, 20) } : null; // 試合数に合わない成績は数えない
  } catch { return null; }
}

// ランキング画面を開いている間だけつなぐ。mine: 自分の成績(seal済み)か null、cache: 前に見た成績 [[id, 文], …]
export function createBoard({ connect, hubs, mine, cache = [], on, now = Date.now, patch = 5000 }) {
  const links = [], all = new Map(); let closed = false, load = 0;
  async function take(topic, raw, l) {
    const id = topic.slice(PRE.length), old = all.get(id); if (old?.raw === raw) { l?.has.set(id, old.t); return; } const m = await open(topic, raw, now()); if (!m || closed) return; l?.has.set(id, m.t);
    if (all.get(id)?.t >= m.t) return; all.set(id, { ...m, raw }); if (all.size > MAX) { const low = [...all.values()].sort((a, b) => (a.gone ? -1 : a.r) - (b.gone ? -1 : b.r) || a.t - b.t)[0]; all.delete(low.id); } on();
  }
  const put = (l, id, raw) => { try { l.c.publish(PRE + id, raw, { qos: 1, retain: true }); } catch { /* 次に開いたとき送る */ } };
  function link([url, username, password]) {
    const l = { ok: false, has: new Map() }; links.push(l); try { l.c = connect(url, { clientId: 'ynr' + b64(crypto.getRandomValues(new Uint8Array(9))).replace(/\W/g, 'x'), clean: true, reconnectPeriod: 8000, connectTimeout: 9000, keepalive: 30, ...(username ? { username, password } : {}) }); } catch { return; }
    l.c.on('connect', () => l.c.subscribe(PRE + '+', { qos: 1 }, e => { if (e || closed) return; l.ok = true; on(); clearTimeout(l.fix); l.fix = setTimeout(() => { let n = 0; for (const m of [...all.values()].sort((a, b) => (b.r || 0) - (a.r || 0))) if ((l.has.get(m.id) ?? 0) < m.t && n++ < 60) put(l, m.id, m.raw); }, patch * (0.7 + Math.random() * 0.6)); }));
    l.c.on('close', () => { l.ok = false; }); l.c.on('error', () => {});
    l.c.on('message', (t, buf) => { if (closed || load > 400 || buf.length > 900 || !buf.length) return; load++; take(t, TD.decode(buf), l).catch(() => {}).finally(() => { load--; }); });
  }
  const B = {
    get up() { return links.filter(l => l.ok).length; }, list: () => [...all.values()].filter(m => !m.gone).sort((a, b) => b.r - a.r || b.w - a.w || a.t - b.t),
    cache: () => [...all.values()].sort((a, b) => (b.r || 0) - (a.r || 0)).slice(0, 100).map(m => [m.id, m.raw]),
    async post(id, raw) { await take(PRE + id, raw); for (const l of links) if (l.ok) put(l, id, raw); },
    close() { closed = true; for (const l of links) { l.ok = false; clearTimeout(l.fix); try { l.c?.end(); } catch { /* 閉じるだけ */ } } }
  };
  B.ready = (async () => { for (const [id, raw] of cache) if (typeof raw === 'string') await take(PRE + id, raw); if (mine) await take(PRE + mine[0], mine[1]); if (!closed) hubs.forEach(link); })();
  return B;
}
