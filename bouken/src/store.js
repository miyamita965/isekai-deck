// この端末への保存。成長と人とのかかわりを1つにまとめ、交換の途中で片方だけ残ることを防ぐ。直前の控えも残す。
// 遊び方が大きく変わる前(v1)の記録は、一団の名前と鍵だけを引き継いで、最初から始める。
import { clean, fresh } from './core.js?v=15';
import { cleanSocial, renew } from './social.js?v=15';
import { cleanLink } from './sync.js?v=15';
const KEY = 'bouken.save.v2', OLD = 'bouken.save.v1', BAK = KEY + '.bak';
export const parse = (t, now) => { try { const o = JSON.parse(t); if (o.s?.v === 1) return { s: fresh(now), S: renew(cleanSocial(o.S)), old: true }; const s = clean(o.s, now); return s ? { s, S: cleanSocial(o.S), link: cleanLink(o.link) } : null; } catch { return null; } };
export const load = now => { try { return parse(localStorage.getItem(KEY), now) || parse(localStorage.getItem(BAK), now) || parse(localStorage.getItem(OLD), now); } catch { return null; } };
let n = 0; export function save(s, S, link) { try { if (n++ % 10 === 0) { const old = localStorage.getItem(KEY); if (old && parse(old, Date.now())) localStorage.setItem(BAK, old); } localStorage.setItem(KEY, JSON.stringify({ s, S, link })); return true; } catch { return false; } }
export const pack = (s, S) => ({ s, S: { ...S, shops: {} } }), unpack = (o, now) => parse(JSON.stringify(o), now); // 端末どうしで渡す形。よその一団の姿は、端末ごとに覚える
export const blank = o => (o?.s?.best || 1) < 4 && !o?.s?.stars; // まだほとんど遊んでいない記録
