// この端末への保存。成長と人とのかかわりを1つにまとめ、交換の途中で片方だけ残ることを防ぐ。直前の控えも残す。
import { clean } from './core.js?v=2';
import { cleanSocial } from './social.js?v=2';
const KEY = 'bouken.save.v1', BAK = KEY + '.bak';
export const parse = (t, now) => { try { const o = JSON.parse(t), s = clean(o.s, now); return s ? { s, S: cleanSocial(o.S) } : null; } catch { return null; } };
export const load = now => { try { return parse(localStorage.getItem(KEY), now) || parse(localStorage.getItem(BAK), now); } catch { return null; } };
let n = 0; export function save(s, S) { try { if (n++ % 10 === 0) { const old = localStorage.getItem(KEY); if (old && parse(old, Date.now())) localStorage.setItem(BAK, old); } localStorage.setItem(KEY, JSON.stringify({ s, S })); return true; } catch { return false; } }
export const code = (s, S) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({ s, S: { ...S, shops: {} } }))));
export const decode = (t, now) => { try { return parse(new TextDecoder().decode(Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0))), now); } catch { return null; } };
