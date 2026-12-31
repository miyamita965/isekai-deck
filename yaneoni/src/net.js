// 通信。エテモンと同じ方式：公開の中継サーバー（MQTT）を複数同時に使い、中身は合言葉から作った鍵で暗号化する。
// 鬼ごっこは位置を細かく送るので、エテモンの方式に「速い中継だけを選んで送る(fast)」を足してある。
export const HUBS = [['wss://mqtt.eclipseprojects.io:443/mqtt'], ['wss://public.cloud.shiftr.io:443', 'public', 'public'], ['wss://broker.emqx.io:8084/mqtt'], ['wss://broker.hivemq.com:8884/mqtt'], ['wss://test.mosquitto.org:8081/mqtt']];
const C = globalThis.crypto.subtle, TE = new TextEncoder(), TD = new TextDecoder();
export const rid = n => { const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(n)); return [...b].map(v => a[v % a.length]).join(''); };
const hexOf = u => [...u].map(v => v.toString(16).padStart(2, '0')).join('');
export const isId = s => typeof s === 'string' && /^[A-Z0-9]{10}$/.test(s);

// 全員に届く中継の組を、速い順に最大2本選ぶ。hubs: [{i,rtt}]、masks: 相手ごとの「つながっている中継」のビット
export function pickHubs(hubs, masks) {
  const L = [...hubs].sort((a, b) => a.rtt - b.rtt), out = L.slice(0, 2);
  for (const m of masks) if (!out.some(h => m >> h.i & 1)) { const h = L.find(h => m >> h.i & 1); if (h) out.push(h); }
  return out.map(h => h.i);
}

export async function openNet({ connect, code, onMsg, hubs = HUBS, id = rid(10), timeout = 16000 }) {
  const b = await C.importKey('raw', TE.encode(code), 'PBKDF2', false, ['deriveBits']);
  const k = new Uint8Array(await C.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: TE.encode('yaneoni-1'), iterations: 100000 }, b, 384));
  const key = await C.importKey('raw', k.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), topic = 'yaneoni/3/' + hexOf(k.slice(32));
  const links = [], seen = new Set(), got = new Set(), wait = new Map(), masks = new Map(), sent = new Map(); let seq = 0, closed = false, timer;

  async function pack(m) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await C.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify({ f: id, ...m }))));
    const p = new Uint8Array(12 + ct.length); p.set(iv); p.set(ct, 12); return p;
  }
  const put = (l, p) => { if (l.ok) try { l.c.publish(topic, p, { qos: 0 }); } catch { /* 次の送信で届く */ } };
  async function send(m, fast) {
    if (closed) return;
    const p = await pack(m), up = links.filter(l => l.ok), use = fast ? pickHubs(up, masks.values()) : null;
    sent.set(hexOf(p.slice(0, 12)), Date.now()); if (sent.size > 200) sent.delete(sent.keys().next().value);
    for (const l of up) if (!use || use.includes(l.i)) put(l, p);
  }
  async function receive(l, buf) {
    if (closed || !buf || buf.length < 30 || buf.length > 9000) return;
    const u = new Uint8Array(buf), n = hexOf(u.slice(0, 12)), at = sent.get(n);
    if (at) { l.rtt += (Date.now() - at - l.rtt) * 0.2; return; } // 自分の送信が戻るまでの時間で、中継の速さを測る
    if (seen.has(n)) return; seen.add(n); if (seen.size > 6000) { let i = 0; for (const x of seen) { if (i++ > 3000) break; seen.delete(x); } }
    let m; try { m = JSON.parse(TD.decode(await C.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)))); } catch { return; }
    if (closed || !m || !isId(m.f) || m.f === id || m.to && m.to !== id) return;
    if (Number.isInteger(m.hb)) masks.set(m.f, m.hb);
    if (m.t === 'bye') masks.delete(m.f);
    if (m.t === 'ack') { wait.delete(m.a); return; }
    if (m.k) { send({ to: m.f, t: 'ack', a: m.k }); const g = m.f + ':' + m.k; if (got.has(g)) return; got.add(g); if (got.size > 2000) got.delete(got.values().next().value); }
    try { onMsg(m); } catch (e) { console.warn(e); }
  }
  const net = {
    id, code, send,
    // 大事な連絡は、相手から返事があるまで送り直す
    tell(to, m) { const q = ++seq, msg = { to, k: q, ...m }; wait.set(q, { msg, at: Date.now(), born: Date.now() }); return send(msg); },
    get up() { return links.filter(l => l.ok).length; }, total: hubs.length,
    get mask() { return links.reduce((v, l) => v | (l.ok ? 1 << l.i : 0), 0); },
    get ping() { const r = links.filter(l => l.ok).map(l => l.rtt); return r.length ? Math.round(Math.min(...r)) : 0; },
    keep(t, text) { for (const l of links) if (l.ok) try { l.c.publish(t, text, { qos: 1, retain: true }); } catch { /* ランキングを開いたときにも送る */ } }, // 中継サーバーに残す
    forget(pid) { masks.delete(pid); },
    close() { closed = true; clearInterval(timer); for (const l of links) { l.ok = false; try { l.c.end(true); } catch { /* 閉じるだけ */ } } }
  };
  await new Promise((ok, ng) => {
    const to = setTimeout(() => { net.close(); ng(new Error('network')); }, timeout);
    hubs.forEach(([url, username, password], i) => {
      try {
        const l = { i, ok: false, rtt: 400, c: connect(url, { clientId: 'yno' + rid(12), clean: true, reconnectPeriod: 2500, connectTimeout: 9000, keepalive: 25, ...(username ? { username, password } : {}) }) }; links.push(l);
        l.c.on('connect', () => l.c.subscribe(topic, { qos: 0 }, e => { if (!e && !closed) { l.ok = true; clearTimeout(to); ok(); } }));
        l.c.on('close', () => { l.ok = false; }); l.c.on('error', () => {}); l.c.on('message', (t, buf) => receive(l, buf));
      } catch { /* ほかの中継を使う */ }
    });
  });
  timer = setInterval(() => { const n = Date.now(); wait.forEach((w, q) => { if (n - w.born > 8000) wait.delete(q); else if (n - w.at > 600) { w.at = n; send(w.msg); } }); }, 200);
  return net;
}
