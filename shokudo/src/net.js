// プレイヤーどうしのつながり。専用のサーバーは持たず、公開の中継サーバー（MQTT）に「最後の内容」を残す。
//  shop/<店ID>        … 店の姿。持ち主が不在でも、残った内容で訪問できる
//  mail/<宛先>/<差出人> … いいね・差し入れの「累計」。同じものが何度届いても、増えた分だけ数える
//  hello/<店ID>       … 「今つないだ」という合図（残さない）。聞いた人が、知っている店と預かった手紙を送り直す。
//                      これで、内容を残さない中継サーバーでも、互いに開いていれば見える
// どれも店ごとの鍵で署名する。だから、別の人の端末が代わりに書き戻しても、中身は書き換えられない。
export const HUBS = [['wss://mqtt.eclipseprojects.io:443/mqtt'], ['wss://public.cloud.shiftr.io:443', 'public', 'public'], ['wss://broker.emqx.io:8084/mqtt'], ['wss://broker.hivemq.com:8884/mqtt'], ['wss://test.mosquitto.org:8081/mqtt']];
const PRE = 'shokudo/1/', DAY = 864e5, KEEP = 30 * DAY, MAX_SHOPS = 200, ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const C = globalThis.crypto.subtle, TE = new TextEncoder(), TD = new TextDecoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const idOf = async pk => [...new Uint8Array(await C.digest('SHA-256', un64(pk)))].slice(0, 10).map(v => v.toString(16).padStart(2, '0')).join('');
export const isId = s => typeof s === 'string' && /^[0-9a-f]{20}$/.test(s);

export async function newKey() { const k = await C.generateKey(ALG, true, ['sign', 'verify']); return C.exportKey('jwk', k.privateKey); }
export async function identity(jwk) {
  const { kty, crv, x, y, d } = jwk, key = await C.importKey('jwk', { kty, crv, x, y, d }, ALG, false, ['sign']);
  const pk = b64(await C.exportKey('raw', await C.importKey('jwk', { kty, crv, x, y }, ALG, true, ['verify'])));
  return { key, pk, id: await idOf(pk) };
}
export async function seal(me, topic, body) { // 置き場所(topic)ごと署名し、別の場所への使い回しを防ぐ
  const b = JSON.stringify(body); return JSON.stringify({ k: me.pk, b, s: b64(await C.sign(SIG, me.key, TE.encode(topic + '\n' + b))) });
}
export async function open(topic, text, now) {
  try {
    if (text.length > 2500) return null;
    const { k, b, s } = JSON.parse(text), id = await idOf(k), author = topic.split('/').pop(); if (id !== author) return null;
    const pub = await C.importKey('raw', un64(k), ALG, false, ['verify']); if (!await C.verify(SIG, pub, un64(s), TE.encode(topic + '\n' + b))) return null;
    const o = JSON.parse(b); return o && Number.isFinite(o.t) && o.t < now + DAY && o.t > now - KEEP ? { id, o } : null;
  } catch { return null; }
}

// me: identity() / shops: 前回までに見た店 {id:{t,raw}} / on: { shop(id,body), gone(id), mail(from,body), state() }
export function createNet({ connect, hubs = HUBS, me, shops = {}, on, now = Date.now, patch = 9000 }) {
  const links = [], known = new Map(), outbox = new Map(); let mine = null, closed = false, load = 0;
  const net = { me, known, get up() { return links.filter(l => l.ok).length; }, total: hubs.length };
  const T = { shop: id => PRE + 'shop/' + id, mail: (to, from) => PRE + 'mail/' + to + '/' + from };
  const put = (l, topic, raw) => { if (l.ok) try { l.c.publish(topic, raw, { qos: 1, retain: true }); } catch { /* つなぎ直しで送る */ } };
  const spread = (topic, raw) => links.forEach(l => put(l, topic, raw));

  function greet(l, id) { // 来た人に教える。続けて来ても、まとめて答える
    for (const [t, raw] of outbox) if (t.startsWith(PRE + 'mail/' + id + '/')) put(l, t, raw);
    if (l.told) return; const from = now(); if (mine) put(l, T.shop(me.id), mine);
    l.told = setTimeout(() => {
      l.told = 0; let n = 0; for (const [k, r] of known) if (k !== me.id && r.t > now() - KEEP && !(l.heard.get(k) >= from) && n++ < 20) put(l, T.shop(k), r.raw);
    }, patch * (0.15 + Math.random() * 0.35));
  }
  async function take(topic, raw, l) {
    const p = topic.slice(PRE.length).split('/');
    if (p[0] === 'hello') { if (isId(p[1]) && p[1] !== me.id && l) greet(l, p[1]); return; }
    if (p[0] === 'shop' && l) l.heard.set(p[1], now());
    if (p[0] === 'shop' && isId(p[1]) && p.length === 2) {
      const old = known.get(p[1]); if (old && old.raw === raw) { l?.has.set(p[1], old.t); return; }
      const m = await open(topic, raw, now()); if (!m) return; l?.has.set(m.id, m.o.t);
      const cur = known.get(m.id); if (cur && cur.t >= m.o.t) return;
      if (!cur && known.size >= MAX_SHOPS) { const o = [...known].sort((a, b) => a[1].t - b[1].t)[0]; if (o[1].t > m.o.t) return; known.delete(o[0]); }
      known.set(m.id, { t: m.o.t, raw }); if (m.id !== me.id) m.o.gone ? on.gone(m.id) : on.shop(m.id, m.o);
    } else if (p[0] === 'mail' && p[1] === me.id && isId(p[2]) && p[2] !== me.id) { const m = await open(topic, raw, now()); if (m && m.o.to === me.id) on.mail(m.id, m.o); }
  }
  // 自分が知っている店が、その中継サーバーから消えていたら書き戻す
  function repair(l) {
    let n = 0; for (const [id, r] of known) if (id !== me.id && r.t > now() - KEEP && (l.has.get(id) ?? 0) < r.t && n++ < 40) put(l, T.shop(id), r.raw);
  }
  function link([url, username, password]) {
    const l = { ok: false, has: new Map(), heard: new Map(), kept: 0, live: 0, url }; links.push(l);
    try { l.c = connect(url, { clientId: 'k' + [...crypto.getRandomValues(new Uint8Array(8))].map(v => v.toString(16).padStart(2, '0')).join(''), clean: true, reconnectPeriod: 8000, connectTimeout: 9000, keepalive: 30, ...(username ? { username, password } : {}) }); } catch { return; }
    l.c.on('connect', () => l.c.subscribe([PRE + 'shop/+', PRE + 'mail/' + me.id + '/+', PRE + 'hello/+'], { qos: 1 }, e => {
      if (e || closed) return; l.ok = true; l.has.clear(); on.state();
      if (mine) put(l, T.shop(me.id), mine); for (const [t, raw] of outbox) put(l, t, raw);
      l.c.publish(PRE + 'hello/' + me.id, '1', { qos: 1 });
      clearTimeout(l.fix); l.fix = setTimeout(() => repair(l), patch * (0.7 + Math.random() * 0.6));
    }));
    l.c.on('close', () => { if (l.ok) { l.ok = false; on.state(); } }); l.c.on('error', () => {});
    l.c.on('message', (t, buf, pk) => { if (t.startsWith(PRE + 'shop/') && !t.endsWith(me.id)) pk.retain ? l.kept++ : l.live++; if (load > 400 || buf.length > 2500 || !buf.length) return; load++; take(t, TD.decode(buf), l).catch(() => {}).finally(() => { load--; }); });
  }
  let stamp = 0; const tick = () => (stamp = Math.max(now(), stamp + 1));
  net.ready = (async () => { for (const id in shops) if (isId(id) && typeof shops[id]?.raw === 'string') await take(T.shop(id), shops[id].raw); if (!closed) hubs.forEach(link); })();
  net.post = async body => { const t = tick(); mine = await seal(me, T.shop(me.id), { ...body, t }); known.set(me.id, { t, raw: mine }); spread(T.shop(me.id), mine); };
  net.mail = async (to, body) => { const topic = T.mail(to, me.id), raw = await seal(me, topic, { ...body, to, t: tick() }); outbox.set(topic, raw); spread(topic, raw); };
  net.leave = async () => { await net.post({ gone: 1 }); await new Promise(r => setTimeout(r, 600)); net.close(); };
  net.search = () => { for (const l of links) if (l.ok) l.c.publish(PRE + 'hello/' + me.id, '1', { qos: 1 }); };
  net.status = () => links.map(l => ({ name: new URL(l.url).hostname, ok: l.ok, kept: l.kept, live: l.live }));
  net.cache = () => Object.fromEntries([...known].filter(([id]) => id !== me.id).sort((a, b) => b[1].t - a[1].t).slice(0, 80));
  net.close = () => { closed = true; for (const l of links) { l.ok = false; clearTimeout(l.fix); clearTimeout(l.told); l.c?.end(true); } };
  return net;
}
