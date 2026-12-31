// 画面と操作
import { CHARS, loadAssets, createView } from './view.js?v=3';
import { createSession, clean, MAX } from './session.js?v=3';
import { openNet, rid, HUBS } from './net.js?v=3';
import { MODES, ranking } from './rules.js?v=3';
import { DT } from './phys.js?v=3';
import * as Rank from './rank.js?v=3';
import * as Rate from './rate.js?v=3';
import { SKILLS } from './skills.js?v=3';
import { STAGES, COUNT, stage } from './world.js?v=3';
import { play, snd, wake } from './sound.js?v=3';

const $ = id => document.getElementById(id), show = (id, v) => { $(id).hidden = !v; }, text = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
const store = { get(k, d) { try { return localStorage.getItem('yaneoni_' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('yaneoni_' + k, v); } catch { /* 保存なしで続ける */ } } };
const oldName = (() => { try { return localStorage.getItem('etemon_name'); } catch { return ''; } })(); // エテモンの名前があれば使う
const me = { name: clean(store.get('name', oldName)) || 'プレイヤー' + (1000 + Math.floor(Math.random() * 9000)), look: Math.min(7, Math.max(0, +store.get('look', Math.floor(Math.random() * 8)) || 0)) };
const local = ['localhost', '127.0.0.1'].includes(location.hostname), q = new URLSearchParams(location.search), hubs = local && q.getAll('hub').length ? q.getAll('hub').map(h => [h]) : HUBS;
const touch = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', touch);

let rate = Rate.load(store.get('rate', '')); me.rate = rate.r;
function rateBox() { const k = Rate.rankOf(rate.r); $('rate').style.setProperty('--c', k.color); text('rname', k.name); text('rnum', String(rate.r)); text('rnote', rate.g ? `${rate.g}戦 ${rate.w}勝` + (k.next ? `　次まで ${k.next}` : '') : '「みんなで遊ぶ」で勝つと上がる'); }
function addRate(d, win) { const a = Rate.rankOf(rate.r); rate = { r: Rate.clampRate(rate.r + d), g: rate.g + 1, w: rate.w + (win ? 1 : 0) }; me.rate = rate.r; if (X) X.me.rate = rate.r; store.set('rate', JSON.stringify(rate)); rateBox(); share(X?.net); return Rate.rankOf(rate.r).i > a.i; }
// ---- 全国ランキング
let ident = null, board = null, boardAt = 0; const shareOn = () => store.get('share', '1') === '1';
const who = () => ident ||= (async () => { let k = null; try { k = JSON.parse(store.get('key', '')); } catch { /* はじめて */ } try { return await Rank.identity(k); } catch { k = await Rank.newKey(); store.set('key', JSON.stringify(k)); return Rank.identity(k); } })();
async function sealed() { const id = await who(), t = Math.max(Date.now(), +store.get('t', 0) + 1); store.set('t', t); return [id.id, await Rank.seal(id, shareOn() ? { n: me.name, c: me.look, r: rate.r, g: rate.g, w: rate.w, t } : { gone: 1, t })]; }
async function share(net) { if (!net || !rate.g || !shareOn()) return; try { const [id, raw] = await sealed(); net.keep(Rank.PRE + id, raw); } catch (e) { console.warn(e); } }
async function openBoard() {
  if (board) return; $('name').onchange(); show('board', true); $('share').checked = shareOn(); const my = await who(); let cache = []; try { cache = JSON.parse(store.get('board', '[]')); } catch { /* 空で始める */ }
  if ($('board').hidden || board) return; boardAt = Date.now(); board = Rank.createBoard({ connect: window.mqtt.connect, hubs, cache: Array.isArray(cache) ? cache : [], mine: rate.g ? await sealed() : null, on: () => drawBoard(my.id) }); drawBoard(my.id); for (const s of [3000, 10000]) setTimeout(() => board && drawBoard(my.id), s);
}
function drawBoard(id) {
  if (!board) return; const L = board.list(), i = L.findIndex(m => m.id === id), late = Date.now() - boardAt;
  text('bstate', board.up ? (L.length ? `${L.length}人中` + (i >= 0 ? ` ${i + 1}位` : '　きみはまだ入っていません') : late < 3000 ? '読み込んでいます…' : 'まだだれもいません。最初の1人になろう') : late < 10000 ? 'つないでいます…' : 'つながりません。前に見た順位を出しています');
  const row = (m, n) => { const li = document.createElement('li'), k = Rate.rankOf(m.r), add = (t, s, c) => { const e = document.createElement(t); e.textContent = s; if (c) e.style.setProperty('--c', c); li.append(e); }; add('em', n); add('i', '', CHARS[m.c].c); add('b', clean(m.n) || 'ともだち'); add('small', k.name, k.color); add('strong', m.r); if (m.id === id) li.className = 'me'; return li; };
  $('blist').replaceChildren(...L.slice(0, 50).map((m, n) => row(m, n + 1)), ...(i >= 50 ? [row(L[i], i + 1)] : []));
}
function closeBoard() { show('board', false); if (!board) return; store.set('board', JSON.stringify(board.cache())); board.close(); board = null; }
$('ranking').onclick = openBoard; $('bclose').onclick = closeBoard; $('share').onchange = async () => { store.set('share', $('share').checked ? '1' : '0'); if (board && rate.g) board.post(...await sealed()); };
let V = null, X = null, menu = false, busy = 0, sens = +store.get('sens', 5) || 5; snd.on = store.get('snd', '1') === '1';
const look = { yaw: 0, pitch: 0 }, keys = new Set(), stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, drag = { id: null, x: 0, y: 0 }, btn = { jump: false, slide: false };

// ---- 最初の画面
rateBox(); $('name').value = me.name; $('sens').value = sens; $('snd').checked = snd.on;
$('chars').append(...CHARS.map((c, i) => { const l = document.createElement('label'), r = document.createElement('input'), s = document.createElement('span'); r.type = 'radio'; r.name = 'look'; r.id = 'look' + i; r.checked = i === me.look; r.onchange = () => { me.look = i; store.set('look', i); about(); }; s.textContent = c.n; s.style.setProperty('--c', c.c); l.append(r, s); return l; }));
function about() { const k = SKILLS[me.look]; $('about').replaceChildren(Object.assign(document.createElement('b'), { textContent: '特技 ' + k.n }), '　' + k.d); } about();
$('name').onchange = () => { me.name = clean($('name').value) || me.name; $('name').value = me.name; store.set('name', me.name); };
$('sens').oninput = () => { sens = +$('sens').value; store.set('sens', sens); }; $('snd').onchange = () => { snd.on = $('snd').checked; store.set('snd', snd.on ? '1' : '0'); };
const say = s => { text('msg', s); show('msg', !!s); };
$('world').onclick = () => enter('OPEN', true); $('solo').onclick = () => enter(null); $('make').onclick = () => enter(rid(6)); $('join').onclick = join; $('code').onkeydown = e => { if (e.key === 'Enter') join(); };
function join() { const c = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 6) return say('あいことばは6文字です'); enter(c); }

async function enter(code, pub = false) {
  if (!V || X) return; closeBoard(); wake(); $('name').onchange(); const my = ++busy, lock = v => { for (const b of $('home').querySelectorAll('button')) b.disabled = v; }; lock(true); say(code ? 'つないでいます…' : '');
  try {
    let net = null, sess = null;
    if (code) {
      for (let room = 1; ; room++) { // みんなの広場は、いっぱいなら次の広場へ
        const early = [], seen = new Set(); net = await openNet({ connect: window.mqtt.connect, hubs, code: pub ? 'OPEN-' + room : code, onMsg: m => { seen.add(m.f); sess ? sess.receive(m) : early.length < 200 && early.push(m); } });
        if (my !== busy) return net.close(); if (pub && room < 20) { await new Promise(r => setTimeout(r, 1300)); if (seen.size >= MAX) { net.close(); continue; } }
        sess = make(net, pub); early.forEach(m => sess.receive(m)); break;
      }
    } else sess = make(null, false);
    X = sess; V.setStage(stage); if (local) window.game = { X, look, keys, V }; say(''); show('home', false); show('hud', true); $('skname').textContent = SKILLS[me.look].n; text('room', !code ? 'ひとり' : pub ? 'みんなの広場' : 'あいことば ' + code); show('invite', !!code && !pub); show('quitnote', pub); show('rules', !pub); setMenu(false); syncCfg();
    look.pitch = 0; look.yaw = Math.atan2(X.p.x, X.p.z); if (!touch) grabMouse();
  } catch (e) { console.warn(e); if (my === busy) say('つながりませんでした。通信を確かめて、もう一度試してください。'); }
  lock(false);
}
const RULE = { r: 'にげろ', o: '鬼', i: 'こおった' };
function make(net, pub) {
  return createSession({ net, me: { id: net ? net.id : rid(10), ...me }, pub, cfg: { m: store.get('mode', 'auto'), b: +store.get('bots', 4), s: store.get('stage', 'auto') }, on: {
    join: n => toast(n + 'さんが来ました'), leave: n => toast(n + 'さんが出ました'), old: () => show('update', true), touch: () => { V.grab(); play.tag(); },
    stage: st => V.setStage(st),
    skill: (id, k, w) => { const mine = id === X.me.id; if (k === 3) play.roar(); else if (mine) play.skill(); if (!mine || k !== 4) V.burst(w.x, w.y + 1, w.z, CHARS[k].c, 14, 5, 0.12); if (!mine && Math.hypot(w.x - X.p.x, w.z - X.p.z) < 14) toast(X.nameOf(id) + 'の' + SKILLS[k].n); }, slowed: () => toast('おたけびで足がすくんだ', true), dodge: () => { toast('ギリギリかわした', true); play.dodge(); },
    spawn: () => { look.yaw = X.p.yaw; look.pitch = 0; acc = 0; from = { ...X.p }; show('result', false); },
    phase: ph => { show('result', ph === 'end'); if (ph === 'play') play.go(); if (ph === 'end') { play.end(); result(); } },
    role: (id, a, b) => {
      const w = X.where(id), mine = id === X.me.id, n = X.nameOf(id); if (w && !mine) V.burst(w.x, w.y + 1, w.z, b === 'o' ? '#ff5a36' : b === 'i' ? '#a9e8ff' : '#ffe169', 16, 5, 0.12);
      if (b === 'o') { toast(mine ? 'きみが鬼だ。タッチしにいこう' : n + 'さんが鬼になった', mine); mine ? play.tagged() : play.tag(); }
      else if (b === 'i') { toast(mine ? 'こおった。仲間がさわると動ける' : n + 'さんがこおった', mine); mine ? play.tagged() : play.tag(); }
      else if (a === 'i') { toast(mine ? '復活' : n + 'さんが復活', mine); play.thaw(); } else if (mine) { toast('鬼をわたした。にげろ', true); play.tag(); V.grab(); }
    } } });
}
async function quit() { const x = X; if (x.rated() && x.S.ph === 'play') addRate(-Rate.QUIT, false); busy++; X = null; show('hud', false); show('result', false); show('home', true); setMenu(false); if (document.pointerLockElement) document.exitPointerLock(); V.setPeople([], 0, () => false); await x?.close(); }

// ---- あそび方の設定（だれでも変えられる。みんなの広場では自動）
const tap = (id, f) => { $(id).onclick = f; };
$('mode').onchange = () => { store.set('mode', $('mode').value); X?.setCfg({ m: $('mode').value }); }; $('stage').onchange = () => { store.set('stage', $('stage').value); X?.setCfg({ s: $('stage').value }); }; $('bots').onchange = () => { store.set('bots', $('bots').value); X?.setCfg({ b: +$('bots').value }); };
function syncCfg() { const c = X?.S?.cfg; if (!c || !$('rules').contains(document.activeElement)) { $('mode').value = c ? c.m : 'auto'; $('bots').value = c ? c.b : 4; $('stage').value = c ? c.s : 'auto'; } }
tap('open', () => setMenu(true)); tap('back', () => { setMenu(false); if (!touch) grabMouse(); }); tap('quit', quit); tap('reload', () => location.reload());
tap('invite', async () => { const c = X.net.code; try { await navigator.clipboard.writeText(c); toast('あいことばをコピーしました'); } catch { toast('あいことば ' + c); } });
function setMenu(v) { menu = v; show('menu', v); if (v) { syncCfg(); keys.clear(); btn.jump = btn.slide = false; stick.id = drag.id = null; stick.x = stick.y = 0; drawStick(); if (document.pointerLockElement) document.exitPointerLock(); } }

// ---- 操作
const scene = $('view'); let locked = false;
function grabMouse() { try { const r = scene.requestPointerLock?.(); r?.catch?.(() => {}); } catch { /* ドラッグで見回せる */ } }
document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === scene; if (locked && !l && X && !menu) setMenu(true); locked = l; });
const turn = (dx, dy, k) => { look.yaw -= dx * k * sens; look.pitch = Math.max(-1.45, Math.min(1.45, look.pitch - dy * k * sens)); };
document.addEventListener('mousemove', e => { if (locked && Math.abs(e.movementX) < 400) turn(e.movementX, e.movementY, 0.00045); });
const KEY = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'jump', ShiftLeft: 'slide', ShiftRight: 'slide', KeyC: 'slide' };
addEventListener('keydown', e => { if (!X) return; if (e.code === 'Escape' && !e.repeat && !locked) { setMenu(!menu); return; } if (menu) return; if (e.code === 'KeyE' && !e.repeat) doSkill(); if (e.code === 'KeyF' && !e.repeat) doLunge(); if (KEY[e.code]) { keys.add(KEY[e.code]); e.preventDefault(); } }); addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => keys.clear());
const doSkill = () => { if (X && !menu) X.skill(look.yaw, look.pitch) || (X.left('skill') > 0 || play.tick()); }, doLunge = () => { if (X && !menu && X.lunge(look.yaw)) { V.grab(); play.lunge(); } };
for (const [id, f] of [['skill', doSkill], ['lunge', doLunge]]) $(id).addEventListener('pointerdown', e => { f(); e.preventDefault(); });
scene.addEventListener('mousedown', e => { if (!locked) return; if (e.button === 0) doLunge(); if (e.button === 2) doSkill(); });
scene.addEventListener('pointerdown', e => {
  if (!X || menu) return; wake(); if (e.pointerType === 'mouse' && !locked) grabMouse();
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.42 && stick.id === null) Object.assign(stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: 0, y: 0 }); else if (drag.id === null && !locked) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY }); else return;
  try { scene.setPointerCapture(e.pointerId); } catch { /* なくても動く */ } drawStick(); e.preventDefault();
});
scene.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { let x = (e.clientX - stick.ox) / 52, y = (e.clientY - stick.oy) / 52; const n = Math.hypot(x, y); if (n > 1) { stick.ox += (x - x / n) * 52; stick.oy += (y - y / n) * 52; x /= n; y /= n; } stick.x = x; stick.y = y; drawStick(); }
  else if (e.pointerId === drag.id) { turn(e.clientX - drag.x, e.clientY - drag.y, 0.0011); drag.x = e.clientX; drag.y = e.clientY; }
});
const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; drawStick(); } if (e.pointerId === drag.id) drag.id = null; }; scene.addEventListener('pointerup', lift); scene.addEventListener('pointercancel', lift);
function drawStick() { const s = $('stick'), on = stick.id !== null; s.classList.toggle('on', on); s.style.transform = on ? `translate(${stick.ox - 60}px,${stick.oy - 60}px)` : ''; $('knob').style.transform = `translate(${stick.x * 34}px,${stick.y * 34}px)`; }
for (const k of ['jump', 'slide']) { // ボタンを押した指をそのまま動かしても見回せる
  const b = $(k); let id = null, x = 0, y = 0; b.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; x = e.clientX; y = e.clientY; btn[k] = true; try { b.setPointerCapture(id); } catch { /* なくても動く */ } e.preventDefault(); });
  b.addEventListener('pointermove', e => { if (e.pointerId === id) { turn(e.clientX - x, e.clientY - y, 0.0011); x = e.clientX; y = e.clientY; } }); const up = e => { if (e.pointerId === id) { id = null; btn[k] = false; } }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
}
for (const ev of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(ev, e => { if (X && !menu) e.preventDefault(); });
document.addEventListener('visibilitychange', () => X?.hide(document.hidden));
const input = () => menu ? { mx: 0, mz: 0, yaw: look.yaw, jump: false, slide: false } : { mx: (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + stick.x, mz: (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0) - stick.y, yaw: look.yaw, jump: keys.has('jump') || btn.jump, slide: keys.has('slide') || btn.slide };

// ---- 表示
let toastT = 0; function toast(s, big) { const e = $('toast'); e.textContent = s; e.classList.toggle('big', !!big); e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, big ? 2600 : 1900); }
function result() {
  const S = X.S, r = S.P[X.me.id]?.r, L = ranking(S), tag = S.md === 'tag'; text('rtitle', tag ? (r === 'o' ? '鬼のまま終わった' : 'にげきった') : S.win === 'o' ? '鬼の勝ち' : 'にげた人の勝ち'); text('rsub', tag ? '鬼だった時間が短い順' : S.md === 'grow' ? '長くにげた順' : 'こおった回数が少ない順');
  show('rchange', X.pub); if (X.pub) {
    const j = X.rated() ? Rate.judge(S, X.me.id) : null, e = $('rchange'); e.classList.remove('up', 'down');
    if (j) { const old = rate.r, up = addRate(Rate.change(rate.r, X.rates(), j), j.win), d = rate.r - old, k = Rate.rankOf(rate.r); e.textContent = `${j.win ? '勝ち' : '負け'}　レート ${rate.r}（${d < 0 ? '−' : '+'}${Math.abs(d)}）${k.name}`; e.classList.add(j.win ? 'up' : 'down'); if (up) { toast(k.name + 'に上がった', true); play.thaw(); } }
    else e.textContent = 'とちゅう参加なのでレートは変わりません';
  }
  $('rank').replaceChildren(...L.slice(0, 10).map(p => { const li = document.createElement('li'), n = document.createElement('b'), v = document.createElement('span'); n.textContent = X.nameOf(p.id); v.textContent = S.md === 'ice' ? (p.r === 'o' ? '鬼' : p.s + '回') : Math.round(p.s) + '秒'; li.className = p.id === X.me.id ? 'me' : ''; li.append(n, v); return li; }));
}
let spurting = false, tickAt = 0, lastBeep = 0, beatAt = 0, hudAt = 0;
function hud(t) {
  const S = X.S, now = Date.now(); if (t - hudAt < 90) return; hudAt = t; const left = S ? Math.max(0, Math.ceil((S.end - now) / 1000)) : 0, r = X.role(X.me.id), live = S && (S.ph === 'play' || S.ph === 'ready');
  text('time', !S ? 'じゅんび中' : S.ph === 'wait' ? '相手をまっています' : S.ph === 'end' ? `次まで ${left}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`); text('rule', S && live ? MODES[S.md].name : ''); text('role', live ? RULE[r] : 'じゆうに走ろう'); $('role').dataset.r = live ? r : '';
  const all = [{ id: X.me.id, name: X.me.name, look: X.me.look, my: 1 }, ...X.others()], pv = all.map(o => o.id + X.role(o.id) + o.name).join() + S?.ph;
  if ($('who').dataset.k !== pv) { $('who').dataset.k = pv; $('who').replaceChildren(...all.map(o => { const d = document.createElement('i'); d.style.setProperty('--c', CHARS[o.look].c); d.dataset.r = live ? X.role(o.id) : ''; d.title = o.name; d.textContent = [...o.name][0]; if (o.my) d.className = 'my'; return d; })); }
  text('ping', X.net ? `${X.peers.size + 1}人 ｜ 中継 ${X.net.up}/${X.net.total}` : 'ひとり用');
  const ready = S?.ph === 'ready'; show('count', ready); show('blind', ready && r === 'o'); if (ready) { text('num', String(left)); const T = STAGES[S.st % COUNT]; text('place', T.name); text('tip', T.tip); text('how', r === 'o' ? '目をかくして数えています。きみが鬼' : `${MODES[S.md].name}　${MODES[S.md].how}`); if (left !== lastBeep && left <= 3 && left > 0) play.beep(); lastBeep = left; }
  // 相手の向きと距離。逃げる側には鬼全員、鬼には近い順に3人
  const p = X.p, dist = o => Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z), want = r === 'r' ? 'o' : 'r', L = S?.ph === 'play' ? X.others().filter(o => X.role(o.id) === want && !(X.fx(o.id) & 1)).map(o => [dist(o), o]).sort((a, b) => a[0] - b[0]).slice(0, r === 'r' ? 7 : r === 'o' ? 3 : 1) : [], box = $('arrows'), best = L[0], bd = best ? best[0] : 1e9;
  while (box.children.length < L.length) { const a = document.createElement('i'); a.append(document.createElement('span')); box.append(a); }
  const used = []; [...box.children].forEach((e, i) => { const q = L[i]; e.hidden = !q; if (!q) return; const o = q[1], a = Math.atan2(o.x - p.x, -(o.z - p.z)) + look.yaw, dy = o.y - p.y; const lap = used.filter(u => Math.cos(u - a) > 0.93).length; used.push(a); e.style.transform = `rotate(${a}rad) scale(${i ? 0.8 : 1.1})`; e.style.setProperty('--o', lap * 64 + 'px'); // 同じ方向の矢印は外へずらす
    e.style.opacity = i && q[0] > 25 ? 0.55 : 1; e.dataset.r = r; const s = e.firstChild, t = Math.round(q[0]) + 'm' + (dy > 2 ? '↑' : dy < -2 ? '↓' : ''); s.style.transform = `rotate(${-a}rad)`; if (s.textContent !== t) s.textContent = t; });
  // 特技、とびつき、鬼パワー、ラストスパート
  const on = S?.ph === 'play' && r === 'o'; show('lunge', on); for (const k of ['skill', 'lunge']) { const l = X.left(k); $(k).style.setProperty('--p', l / X.total(k)); $(k).classList.toggle('wait', l > 0); }
  let hot = on ? X.heat(X.me.id) : 0; if (r !== 'o') for (const o of X.others()) hot = Math.max(hot, X.heat(o.id)); show('power', S?.ph === 'play'); $('power').style.setProperty('--h', hot); $('power').classList.toggle('max', hot >= 1);
  const last30 = X.spurt(); $('hud').classList.toggle('spurt', last30); if (last30 && !spurting) { play.alarm(); toast(r === 'o' ? 'のこり30秒。鬼がパワーアップ' : 'のこり30秒。鬼が速くなる', true); } spurting = last30; if (last30 && left !== tickAt) { tickAt = left; if (left > 0) play.tick(); }
  const fear = r === 'r' && best ? Math.max(0, 1 - bd / 18) : 0; $('fear').style.opacity = fear * 0.9; if (fear > 0.05 && t > beatAt) { beatAt = t + 950 - fear * 550; play.beat(0.15 + fear * 0.45); } $('ice').hidden = !(live && r === 'i');
}

let last = 0, acc = 0, from = null, stepAt = 0;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (t - last) / 1000 || 0); last = t; if (!V || document.hidden) return;
  if (!X) { V.orbit(t / 1000); V.render(dt); return; }
  const p = X.p; acc += dt; from ||= { ...p };
  while (acc >= DT) { acc -= DT; from = { x: p.x, y: p.y, z: p.z }; X.step(input()); if (!X) return; for (const e of p.ev) { play[e]?.(); if (e === 'land') { V.land(p.land || 0); if (p.land > 9) V.burst(p.x, p.y + 0.1, p.z, '#fff0d2', 9, 3); } if (e === 'bounce') V.burst(p.x, p.y, p.z, '#ff9a3c', 12, 4); } }
  X.frame(); const k = acc / DT, far = Math.hypot(p.x - from.x, p.z - from.z) > 2, r = X.role(X.me.id), at = far ? p : { ...p, x: from.x + (p.x - from.x) * k, y: from.y + (p.y - from.y) * k, z: from.z + (p.z - from.z) * k }, sp = Math.hypot(p.vx, p.vz);
  if ((p.ground && p.slide <= 0 || p.wall) && sp > 2) { stepAt -= dt * sp; if (stepAt < 0) { stepAt = 2.5; play.step(); } }
  const live = X.S?.ph === 'play'; V.first(at, look, dt, { look: X.me.look, role: X.S && X.S.ph !== 'wait' ? r : '' });
  V.setPeople(X.others().map(o => ({ id: o.id, x: o.x, y: o.y, z: o.z, a: o.a, pose: o.pose, name: o.name, look: o.look, role: X.S && X.S.ph !== 'wait' ? X.role(o.id) : 'r', floor: X.floor(o), fx: X.fx(o.id), heat: X.heat(o.id), veil: !!(X.fx(o.id) & 1) && X.role(o.id) !== r && Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z) > 3.5 })), dt, o => live && (r === 'o' || o.role === 'i' || o.role === 'o')); hud(t); V.render(dt);
}
requestAnimationFrame(frame);
document.fonts?.load('900 44px "M PLUS Rounded 1c"', 'あ鬼').catch(() => {});
loadAssets(v => { $('bar').style.width = v * 100 + '%'; }).then(A => { V = createView(scene, A); show('load', false); show('home', true); }).catch(e => { console.error(e); text('loadtext', '読み込めませんでした。もう一度開いてください。'); });
