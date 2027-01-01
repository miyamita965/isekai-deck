// 端末どうしの共有。1つの記録を、持ち主の端末だけでそろえる。
//  ・記録は端末の中で暗号化してから中継サーバーへ置く。鍵を持つ端末のほかは、読むことも書きかえることもできない
//  ・動くのは1台ずつ。別の端末を開くと「ask」が届き、動いていた端末は最新の記録を渡して休む
//  ・版は端末ごとの通し番号(vv)で比べる。片方がもう片方をすべて含むなら新しいほう、別々に進んでいたら持ち主に選んでもらう
export const FMT = 3; // 記録の形。形を変えたら上げる。古い画面が、新しい記録を壊さないようにする
const PRE = 'bouken/sync/', SMALL = 90, MAX = 400000, C = globalThis.crypto.subtle, TE = new TextEncoder(), TD = new TextDecoder();
const b64 = b => { let t = ''; for (const v of b) t += String.fromCharCode(v); return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, un64 = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const secret = (n = 16) => b64(globalThis.crypto.getRandomValues(new Uint8Array(n))), isSecret = t => typeof t === 'string' && /^[A-Za-z0-9_-]{22}$/.test(t);
async function keyOf(sec) { // 合言葉から、置き場所と暗号の鍵を作る。置き場所から合言葉は分からない
  const raw = await C.importKey('raw', un64(sec), 'HKDF', false, ['deriveKey', 'deriveBits']), h = info => ({ name: 'HKDF', hash: 'SHA-256', salt: TE.encode('bouken-share'), info: TE.encode(info) });
  return { topic: PRE + [...new Uint8Array(await C.deriveBits(h('topic'), raw, 128))].map(v => v.toString(16).padStart(2, '0')).join(''), key: await C.deriveKey(h('key'), raw, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']) };
}
const pipe = async (b, T, way) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new T(way))).arrayBuffer());
export async function seal(k, topic, o) { let b = TE.encode(JSON.stringify(o)), z = 0; if (globalThis.CompressionStream) { b = await pipe(b, CompressionStream, 'deflate'); z = 1; } const iv = globalThis.crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv, additionalData: TE.encode(topic) }, k.key, b)), r = new Uint8Array(13 + c.length); r[0] = z; r.set(iv, 1); r.set(c, 13); return b64(r); }
export async function open(k, topic, r) { try { r = un64(TD.decode(r)); let b = new Uint8Array(await C.decrypt({ name: 'AES-GCM', iv: r.slice(1, 13), additionalData: TE.encode(topic) }, k.key, r.slice(13))); if (r[0]) b = await pipe(b, DecompressionStream, 'deflate'); return JSON.parse(TD.decode(b)); } catch { return null; } }

// 版くらべ: 1 = a が新しい / -1 = a は古い / 0 = 同じ / 2 = 別々に進んだ
export function cmp(a, b) { let up = 0, dn = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = a[k] || 0, y = b[k] || 0; if (x > y) up = 1; if (x < y) dn = 1; } return up && dn ? 2 : up - dn; }
const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k]); return o; };
const goodVV = v => v && typeof v === 'object' && Object.entries(v).length < 40 && Object.values(v).every(n => Number.isSafeInteger(n) && n >= 0);
export const safe = t => String(t ?? '').replace(/[^\p{L}\p{N} ー]/gu, '').slice(0, 12) || 'ほかの端末'; // 画面に出す端末の呼び名
export const newLink = k => ({ k: k || secret(), dev: secret(6), vv: {}, ack: null, loose: 0, peers: [] }); // loose: まだ渡していない遊びの秒数
export const cleanLink = o => o && isSecret(o.k) && typeof o.dev === 'string' && goodVV(o.vv) ? { k: o.k, dev: o.dev.slice(0, 12), vv: o.vv, ack: goodVV(o.ack) ? o.ack : null, loose: Number.isFinite(o.loose) ? o.loose : 0, peers: (Array.isArray(o.peers) ? o.peers : []).filter(p => typeof p === 'string').map(p => p.slice(0, 12)).slice(0, 8) } : null;

// 中継サーバーの束。どれか1つでもつながれば使える
function pool(connect, hubs, topics, on) {
  const L = hubs.map(([url, username, password]) => { const l = { ok: false, url }; try { l.c = connect(url, { clientId: 'y' + secret(9), clean: true, reconnectPeriod: 3000, connectTimeout: 9000, keepalive: 30, ...(username ? { username, password } : {}) }); } catch { return l; }
    l.c.on('connect', () => l.c.subscribe(topics, { qos: 1 }, e => { if (e) return; l.ok = true; on.up(l); })); l.c.on('close', () => { if (l.ok) { l.ok = false; on.state?.(); } }); l.c.on('error', () => {}); l.c.on('message', (t, b, p) => { if (b.length > 13 && b.length < MAX) on.msg(t, b, p.retain); }); return l; });
  return { L, get up() { return L.filter(l => l.ok).length; }, send(t, raw, retain, ack) { for (const l of L) if (l.ok) try { l.c.publish(t, raw, { qos: 1, retain }, e => { if (!e) ack?.(); }); } catch { /* 次に送る */ } }, close() { for (const l of L) { l.ok = false; l.c?.end(true); } } };
}

/* link: 保存してある共有の情報 / name: この端末の呼び名 / get(): いまの記録
   on: adopt(data) 届いた記録に入れかえる / rest(name) 別の端末が動いた / choose(remote) → 'mine' | 'theirs' / keep(link) 保存する / newer() 画面が古い / state() */
export async function createSync({ connect, hubs, link, name, get, on, blank = () => false, check = () => true, wait = 1800, limit = 6500, now = Date.now }) {
  const k = await keyOf(link.k), ses = secret(6), T = { doc: k.topic + '/doc', ask: k.topic + '/ask' }; let mode = 'rest', askId = '', best = null, done = null, timer = 0, end = 0, last = null, closed = false, claimed = 0, base = null, stuck = false, chain = Promise.resolve();
  const y = { link, get mode() { return mode; }, get up() { return P.up; }, total: hubs.length };
  const serial = f => (chain = chain.then(f).catch(e => console.warn(e))); // 1つずつ順番に
  async function push(re) { if (closed || stuck) return; link.vv = { ...link.vv, [link.dev]: (link.vv[link.dev] || 0) + 1 }; const mark = link.loose, sent = link.vv; last = { f: FMT, vv: link.vv, ses, name, at: now(), on: claimed, data: get() }; on.keep(link); const raw = await seal(k, T.doc, { ...last, re }); let hit = 0; P.send(T.doc, raw, true, () => { if (!hit++) { link.loose = Math.max(0, link.loose - mark); link.ack = sent; on.keep(link); } }); }
  const ask = async l => { const raw = await seal(k, T.ask, { id: askId, ses, name, t: now() }); if (l) l.c.publish(T.ask, raw, { qos: 1 }); else P.send(T.ask, raw, false); };
  function adopt(d) { link.vv = merge(link.vv, d.vv); link.ack = d.vv; link.loose = 0; last = { ...d, re: undefined }; on.adopt(d.data, d.name); on.keep(link); }
  async function settle() { // 集まった中でいちばん新しい記録と、この端末の記録をくらべて、動きはじめる
    clearTimeout(timer); clearTimeout(end); if (mode !== 'ask') return; mode = 'settle'; const d = best; best = null; if (d) await meet(d); if (stuck || closed) return; mode = 'on'; claimed = now(); base = link.loose <= SMALL ? { ...link.vv } : null; await push(); const f = done; done = null; f?.(true);
  }
  const young = d => base && now() - claimed < SMALL * 1000 && cmp(d.vv, base) === 1; // 相手が「始めた時点」をすべて含む。失うのは、始めてからの少しだけ
  async function meet(d) { // 届いた記録をどうするか決める
    const c = cmp(d.vv, link.vv); if (c <= 0) return; if (blank(d.data) && link.loose > SMALL) { link.vv = merge(link.vv, d.vv); return; }
    if (c === 1 && link.loose <= SMALL || young(d) || link.ack && link.loose <= SMALL && cmp(d.vv, link.ack) === 1) return adopt(d); if (blank(get())) return adopt(d);
    const m = mode; mode = 'choose'; const a = await on.choose(d); mode = m; if (a === 'theirs') adopt(d); else link.vv = merge(link.vv, d.vv);
  }
  const P = pool(connect, hubs, [T.doc, T.ask], {
    state: () => on.state?.(), up(l) { on.state?.(); if (mode === 'ask') { ask(l); if (!timer) timer = setTimeout(() => serial(settle), wait); } else if (mode === 'on') serial(() => push()); },
    msg: (t, b, kept) => serial(async () => {
      if (closed) return; const o = await open(k, t, b); if (!o || o.ses === ses) return;
      if (t === T.ask) { if (mode === 'on') { if (now() - claimed < 1500 && o.t < claimed) return; mode = 'rest'; await push(o.id); on.rest(o.name); } else if (mode === 'rest' && last) P.send(T.doc, await seal(k, T.doc, last), true); return; }
      if (!goodVV(o.vv) || !o.data) return; if (o.f <= FMT && !check(o.data)) return; if (o.f > FMT) { stuck = true; mode = 'rest'; on.newer(); return; }
      if (mode === 'ask') { if (!best || cmp(o.vv, best.vv) === 1 || cmp(o.vv, best.vv) === 2 && o.at > best.at) best = o; if (o.re === askId) await settle(); return; }
      const c = cmp(o.vv, link.vv); if (c <= 0) return; if (mode === 'rest') { if (c === 1 && link.loose <= SMALL) { adopt(o); on.rest(o.name); } return; }
      if (mode !== 'on') return; if (c === 2 && !kept && o.re !== askId && young(o) && o.at - o.on < 20000 && now() - claimed < 20000) { if (o.on < claimed || o.on === claimed && o.ses < ses) { link.vv = merge(link.vv, o.vv); return push(); } adopt(o); mode = 'rest'; return on.rest(o.name); } // 2台を同時に開いた: 後から開いたほうが動く
      const live = !kept && c === 1 && link.loose <= SMALL; mode = 'settle'; await meet(o); if (live) { mode = 'rest'; on.rest(o.name); } else { mode = 'on'; await push(); }
    }),
  });
  y.take = () => new Promise(res => { if (closed) return res(false); const f = done; done = v => { f?.(v); res(v); }; if (mode === 'ask' || mode === 'settle' || mode === 'choose') return; mode = 'ask'; askId = secret(6); best = null; timer = 0; end = setTimeout(() => serial(settle), limit); if (P.up) { ask(); timer = setTimeout(() => serial(settle), wait); } }); // この端末で遊びはじめる
  y.push = () => { if (mode === 'on') return serial(() => mode === 'on' && push()); }; y.play = sec => { if (mode === 'on') link.loose += sec; }; y.idle = () => chain;
  y.close = () => { closed = true; clearTimeout(timer); clearTimeout(end); P.close(); }; return y;
}

// --- つなぐときの受け渡し。QRコードには一度きりの合言葉だけを入れ、記録の鍵は、それで暗号化して渡す
export async function host({ connect, hubs, once, key, name, on }) { // 見せる側。on.joined(name)
  const k = await keyOf(once), t = k.topic + '/pair'; let used = ''; const P = pool(connect, hubs, [t], { up: () => on.state?.(), state: () => on.state?.(), msg: async (_, b) => { const o = await open(k, t, b); if (!o || o.w !== 'join' || used && used !== o.id) return; const first = !used; used = o.id; P.send(t, await seal(k, t, { w: 'grant', id: o.id, k: key, name }), false); if (first) on.joined(String(o.name).slice(0, 12)); } });
  return { get up() { return P.up; }, close: P.close };
}
export async function join({ connect, hubs, once, name, limit = 60000, on = {} }) { // 読みとった側。記録の鍵と、相手の呼び名を返す。だめなら null
  const k = await keyOf(once), t = k.topic + '/pair', id = secret(6); return new Promise(res => { let beat = 0; const fin = v => { clearInterval(beat); clearTimeout(stop); P.close(); res(v); }, say = async () => P.send(t, await seal(k, t, { w: 'join', id, name }), false), stop = setTimeout(() => fin(null), limit);
    const P = pool(connect, hubs, [t], { up: () => { on.state?.(P.up); say(); }, msg: async (_, b) => { const o = await open(k, t, b); if (o?.w === 'grant' && o.id === id && isSecret(o.k)) fin({ k: o.k, name: String(o.name).slice(0, 12) }); } }); beat = setInterval(say, 2500); on.stop = () => fin(null); });
}
