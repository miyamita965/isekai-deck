// この端末への保存。直前の控えも残し、片方が壊れてももう片方から戻す。
import { clean } from './game.js?v=3';
import { cleanSocial } from './social.js?v=3';
const KEY = 'shokudo.save.v1', BAK = KEY + '.bak';
const read = (k, now) => { try { return clean(JSON.parse(localStorage.getItem(k)), now); } catch { return null; } };
export const load = now => read(KEY, now) || read(BAK, now);
export function save(s) {
  try { const old = localStorage.getItem(KEY); if (old && read(KEY, Date.now())) localStorage.setItem(BAK, old); localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}
const SOC = 'shokudo.social.v1';
export const loadSocial = () => { try { return cleanSocial(JSON.parse(localStorage.getItem(SOC))); } catch { return cleanSocial(null); } };
export const saveSocial = S => { try { localStorage.setItem(SOC, JSON.stringify(S)); } catch { /* 店の保存側で知らせる */ } };
