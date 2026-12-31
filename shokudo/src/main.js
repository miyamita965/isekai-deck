import * as G from './game.js';
import { createSim, CAST } from './sim.js';
import { ITEMS, SEATS, FOODS, shown } from './layout.js';
import { load, save } from './store.js';
import { loadAssets, createView } from './view.js';

const $ = id => document.getElementById(id), stage = $('stage'), canvas = $('view');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COIN = '<i class="coin"></i>';
// 品物リストに載せる絵（店に現れる物そのもの）
const PIC = { board: 'food_ingredient_tomato', mira: null, gareth: null, shino: null, rack: 'dishrack_plates', window: 'wall_window_open', frames: 'pictureframe_large_A', cabinet: 'kitchencabinet', table2: 'table_round_A_small', table3: 'table_round_A_small', table4: 'table_round_A_small' };

async function start() {
  const A = await loadAssets(p => { $('bar').style.width = p * 100 + '%'; });
  const V = createView(canvas, A);
  const goods = [...G.UPGRADES.filter(u => u.cat !== 'cast').map(u => [u.id, PIC[u.id] || ITEMS.find(i => i.need === u.id).n]), ...Object.keys(FOODS).map(d => ['dish-' + d, FOODS[d]])];
  const pics = V.photos(CAST, goods);

  let s = load(Date.now()) || G.fresh(Date.now()), sim, r, tab = 'goods', picked = null, bubble = null, focus = 0, saveOk = true, lastInvite = 0, armed = false, quiet = false;
  const tips = [];
  const store = () => { s.last = Date.now(); const ok = save(s); if (ok !== saveOk) { saveOk = ok; if (!ok) toast('この端末には保存できません。設定の引っ越しコードを控えてください'); } };

  // --- 店を今の状態に合わせる
  function apply(animate) { r = G.rules(s); const own = new Set(s.owned); sim.update(own, r); V.setOwned(own, animate && !calm); draw(); }
  function openStore() {
    clearTips(); r = G.rules(s); sim = createSim(new Set(s.owned), r, { pay });
    quiet = true; for (let i = 0; i < 15 * 25; i++) sim.step(1 / 15); quiet = false; // 開いた瞬間から営業中に見せる（この間の売上は数えない）
    stage.dataset.shop = s.shops % 4; V.setOwned(new Set(s.owned), false); choose(null); draw();
  }
  function pay({ seat, coins, tip }) {
    if (quiet) return;
    s.coins += coins; s.served++; float('+' + G.fmt(coins), { x: seat.x, z: seat.z }, 2.4);
    if (tip && tips.length < 4 && !tips.some(t => t.seat === seat)) {
      const b = document.createElement('button'); b.className = 'tip'; b.innerHTML = COIN; b.setAttribute('aria-label', 'チップを受け取る');
      const t = { seat, b, coins: coins * G.TIP, until: sim.time + 14 }; b.onclick = () => { s.coins += t.coins; float('チップ +' + G.fmt(t.coins), { x: seat.dish[0], z: seat.dish[1] }, 1.8, true); drop(t); };
      tips.push(t); $('fx').append(b);
    }
  }
  const drop = t => { t.b.remove(); tips.splice(tips.indexOf(t), 1); };
  const clearTips = () => { while (tips.length) drop(tips[0]); };
  function float(text, at, y, big) {
    const e = document.createElement('span'), [px, py] = V.screen(at, y); e.className = big ? 'gain big' : 'gain'; e.textContent = text; e.style.left = px + 'px'; e.style.top = py + 'px';
    $('fx').append(e); setTimeout(() => e.remove(), 1300);
  }
  let toastT; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('toast').hidden = true; }, 3200); }

  // --- 買い物
  function bought(u) {
    const at = u.cat === 'cast' ? { x: -5, z: 4 } : ITEMS.find(i => i.need === u.id && !i.also); apply(true); store();
    if (V.view.zoom < 1.05 && !picked && !calm) { V.view.x = at.x * 0.7; V.view.z = at.z * 0.7; V.view.zoom = 1.6; focus = performance.now() + 1500; }
    toast(u.cat === 'cast' ? u.name.replace(/を.*/, '') + 'が仲間になった' : u.name + 'を置いた');
  }
  const row = (id, pic, name, txt, cost, lock) => `<li><button id="${id}" ${lock ? 'disabled' : ''} data-cost="${cost}"><img src="${pic}" alt=""><span><b>${name}</b><small>${txt}</small></span><em>${lock ? lock : COIN + G.fmt(cost)}</em></button></li>`;
  function draw() {
    const left = G.UPGRADES.filter(u => !G.has(s, u.id)), open = left.filter(u => G.has(s, u.after));
    let h = '';
    if (tab === 'goods') {
      h = open.filter(u => u.cat !== 'cast').slice(0, 5).map(u => row('buy-' + u.id, pics[u.id], u.name, u.txt, G.costOf(s, u))).join('');
      if (!left.length) h = `<li class="big"><b>${s.shops + 2}号店を開く</b><p>品物と料理は最初からになり、コインの稼ぎがずっと3倍になります。</p><button id="shop" class="main" data-cost="${G.nextShopCost(s)}">${armed ? 'もう一度押すと開店' : COIN + G.fmt(G.nextShopCost(s))}</button></li>`;
      else if (!h) h = '<li class="big"><p>残りは「仲間」にいます。</p></li>';
    } else if (tab === 'dish') {
      h = Object.entries(G.DISHES).map(([d, o]) => { const ok = G.dishOpen(s, d); return row('dish-' + d, pics['dish-' + d], ok ? `${o.name} Lv${s.dish[d]}` : o.name, ok ? `1皿 ${G.fmt(r.pay[d])}コイン。Lv${(Math.floor(s.dish[d] / 10) + 1) * 10}で大盛りに` : G.UPGRADES.find(u => u.id === o.need).name + 'と作れる', G.dishCost(s, d), ok ? '' : '未開放'); }).join('');
    } else if (tab === 'cast') {
      h = CAST.map(c => { const u = G.UPGRADES.find(u => u.id === c.need); return !u || G.has(s, u.id) ? `<li><button id="see-${c.id}" style="--c:${c.color}"><img src="${pics[c.id]}" alt=""><span><b>${c.name}（${c.role}）</b><small>${c.about}</small></span><em class="see">会いに行く</em></button></li>` : row('buy-' + u.id, pics[c.id], c.name, u.txt, G.costOf(s, u), G.has(s, u.after) ? '' : 'ソファが必要').replace('<li>', '<li class="shade">'); }).join('');
    }
    const box = $('list'), top = box.scrollTop, f = document.activeElement?.id; box.innerHTML = h; box.hidden = tab === 'set'; $('settings').hidden = tab !== 'set'; box.scrollTop = top; if (f) $(f)?.focus({ preventScroll: true });
    for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.id === 'tab-' + tab);
    $('rank').textContent = (s.shops ? `${s.shops + 1}号店 ` : '') + G.rankOf(s); $('count').textContent = `${s.owned.length}/${G.UPGRADES.length}`; $('rate').textContent = '毎分 約' + G.fmt(G.perMinute(s)); tick();
  }
  function tick() {
    $('coins').textContent = G.fmt(s.coins); document.querySelectorAll('[data-cost]').forEach(b => b.classList.toggle('poor', s.coins < +b.dataset.cost));
    const can = c => G.UPGRADES.some(u => !G.has(s, u.id) && G.has(s, u.after) && s.coins >= G.costOf(s, u) && (u.cat === 'cast') === c);
    $('tab-goods').classList.toggle('dot', can(false)); $('tab-cast').classList.toggle('dot', can(true)); $('tab-dish').classList.toggle('dot', Object.keys(G.DISHES).some(d => G.dishOpen(s, d) && s.coins >= G.dishCost(s, d)));
  }
  $('list').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const [kind, id] = b.id.split('-');
    if (kind === 'see') return choose(id);
    if (s.coins < +b.dataset.cost) return toast(`あと${G.fmt(Math.ceil(+b.dataset.cost - s.coins))}コイン`);
    if (kind === 'buy' && G.buy(s, id)) bought(G.UPGRADES.find(u => u.id === id));
    if (kind === 'dish' && G.train(s, id)) { apply(false); store(); if (s.dish[id] % 10 === 0) toast(`${G.DISHES[id].name}が大盛りになった`); }
    if (kind === 'shop') { if (!armed) { armed = true; draw(); return; } armed = false; if (G.openShop(s)) { openStore(); store(); toast(`${s.shops + 1}号店、開店！`); } }
  };
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.id.slice(4); armed = false; $('list').scrollTop = 0; draw(); if (tab === 'set') $('code').value = G.encode({ ...s, last: Date.now() }); } };
  $('invite').onclick = () => { const now = performance.now(); if (now - lastInvite < 1500) return; lastInvite = now; sim.invite(); const full = sim.seats.every(q => q.guest || !shown(q, sim.own)); toast(full ? 'いまは満席！' : 'いらっしゃいませ！'); };

  // --- 設定（引っ越し）
  $('copy').onclick = async () => { $('code').value = G.encode({ ...s, last: Date.now() }); $('code').select(); try { await navigator.clipboard.writeText($('code').value); toast('コードをコピーした'); } catch { toast('選んだ文字をコピーしてください'); } };
  let sure = false; $('code').oninput = () => { sure = false; $('restore').textContent = 'このコードで再開'; };
  $('restore').onclick = () => {
    const n = G.decode($('code').value, Date.now()); if (!n) return toast('コードが正しくありません');
    if (!sure) { sure = true; $('restore').textContent = 'いまの店と入れ替える'; return; }
    sure = false; $('restore').textContent = 'このコードで再開'; s = n; tab = 'goods'; openStore(); home(); store(); toast('店を引き継いだ');
  };

  // --- 留守番の売上
  function home() {
    const g = G.away(s, Date.now()); s.last = Date.now(); if (g.sec < 60 || g.coins < 1) { s.coins += g.coins; return; }
    s.coins += g.coins; store(); const m = Math.floor(g.sec / 60); $('awaytext').textContent = `${m >= 60 ? Math.floor(m / 60) + '時間' : ''}${m % 60 ? m % 60 + '分' : ''}${g.sec >= 8 * 3600 ? '（上限）' : ''}の留守番の売上です。留守の間は、ふだんの4分の1のペースで営業します。`; $('awaycoins').textContent = '+' + G.fmt(g.coins); $('away').hidden = false; $('awayok').focus();
  }
  $('awayok').onclick = () => { $('away').hidden = true; tick(); };

  // --- キャラ
  function say(a) {
    const c = CAST.find(c => c.id === a.id), lines = c ? c.says : a.mood === 'wait' ? ['まだかな。', 'おなかすいた！'] : a.mood === 'eat' ? ['おいしい！', 'これ、好きだな。'] : ['いい店だね。', 'また来るよ。'];
    bubble = { a, until: performance.now() + 2600 }; $('say').textContent = lines[Math.floor(Math.random() * lines.length)]; $('say').hidden = false;
  }
  function choose(id) {
    const a = id && sim.agents.find(a => a.id === id); picked = a ? id : null; focus = 0; V.view.follow = a || null; $('whole').hidden = !a;
    if (a) { V.view.zoom = 2.6; say(a); } else whole();
  }
  const whole = () => { V.view.follow = null; V.view.zoom = 1; V.view.x = 0; V.view.z = 0.2; $('whole').hidden = true; picked = null; };
  $('whole').onclick = whole;

  // 指とマウス: ドラッグで移動、つまむ・ホイールで拡大、触ると話す
  const touch = new Map(); let moved = 0, gap = 0;
  const zoomBy = k => { focus = 0; V.view.zoom = Math.min(4, Math.max(1, V.view.zoom * k)); $('whole').hidden = V.view.zoom < 1.05; };
  canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; gap = 0; };
  canvas.onpointermove = e => {
    const o = touch.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; touch.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy);
    if (touch.size === 1) { if (moved > 8) { focus = 0; V.pan(dx, dy); $('whole').hidden = false; } } else { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) zoomBy(d / gap); gap = d; }
  };
  canvas.onpointercancel = e => { touch.delete(e.pointerId); gap = 0; };
  canvas.onpointerup = e => {
    touch.delete(e.pointerId); gap = 0; if (moved > 8 || touch.size) return;
    const q = canvas.getBoundingClientRect(), a = V.pick(e.clientX - q.left, e.clientY - q.top); if (!a) return;
    if (CAST.some(c => c.id === a.id) && a.id !== picked) choose(a.id); else say(a);
  };
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomBy(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });

  const fit = () => { const side = matchMedia('(min-width:900px)').matches; V.resize($('top').offsetHeight, side ? 0 : $('panel').offsetHeight - 10); };
  for (const e of [stage, $('panel')]) new ResizeObserver(fit).observe(e);
  openStore(); fit(); home(); draw(); $('load').hidden = true;
  if (!s.owned.length && !s.served && !s.shops) toast('お客さんが食べ終わるとコインが入ります');

  let last = performance.now(), beat = 0, alive = Date.now();
  function frame(now) {
    if (Date.now() - alive > 3000) { s.last = alive; home(); } alive = Date.now(); // 画面を閉じていた・寝かせていた時間は留守番として計算
    const dt = Math.min(0.05, (now - last) / 1000); last = now; sim.step(dt); V.render(sim, dt, f => G.DISHES[f] ? 1 + 0.12 * Math.min(4, Math.floor(s.dish[f] / 10)) : 1);
    if (focus && now > focus) whole(), focus = 0;
    const w = canvas.clientWidth;
    for (const t of [...tips]) { if (sim.time > t.until) { drop(t); continue; } const [x, y] = V.screen({ x: t.seat.dish[0], z: t.seat.dish[1] }, 1.7); t.b.style.transform = `translate(${x - 24}px,${y - 24}px)`; }
    if (bubble) { if (now > bubble.until || !sim.agents.includes(bubble.a)) { bubble = null; $('say').hidden = true; } else { const [x, y] = V.screen(bubble.a); $('say').style.transform = `translate(${Math.min(w - 90, Math.max(90, x))}px,${Math.max(100, y)}px) translate(-50%,-100%)`; } }
    if (now - beat > 250) { beat = now; tick(); if (now - (frame.saved || 0) > 5000) { frame.saved = now; store(); } }
    requestAnimationFrame(frame);
  }
  addEventListener('pagehide', store); document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });
  requestAnimationFrame(frame);
  window.shokudo = { V, get s() { return s; }, get sim() { return sim; }, tips, apply, choose, G };
}
start().catch(e => { console.error(e); $('loadtext').textContent = '読み込めませんでした。ページを開き直してください。（' + e.message + '）'; });
