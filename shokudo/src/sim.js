// 店の中の動き。描画とは切り離してあり、Node だけでも動かして確かめられる。
import { ITEMS, SEATS, PASS, SPOT, shown } from './layout.js?v=3';
import { makeNav } from './path.js?v=3';
import { eatTime, guestGap } from './game.js?v=3';

export const CAST = [
  { id: 'bard', name: 'バルド', role: '料理長', model: 'Barbarian', tex: 'barbarian', color: '#5b7fa6',
    about: '元は熊狩りの戦士。斧をフライパンに持ちかえた。', says: ['肉は、強火だ。', '残さず食え。', 'いい焼き色だろう。'] },
  { id: 'leaf', name: 'リーフ', role: '配膳係', model: 'Rogue', tex: 'rogue', color: '#2f9a63',
    about: '足の速さが自慢。皿を落としたことは、たぶんない。', says: ['はい、ただいま！', '熱いうちにどうぞ！', '次はどの席？'] },
  { id: 'mira', name: 'ミラ', role: '煮込み担当', need: 'mira', model: 'Mage', tex: 'mage', color: '#6a5bb0',
    about: '鍋を魔法でかき混ぜる。何を入れたかは秘密。', says: ['もう少し、弱火で。', 'ふふ、いい香り。', '隠し味は秘密よ。'] },
  { id: 'gareth', name: 'ガレス', role: '仕入れ係', need: 'gareth', model: 'Knight', tex: 'knight', color: '#8a939c',
    about: '重い鎧のまま木箱を運ぶ。本人は鍛錬のつもり。', says: ['荷は任せろ！', 'これも鍛錬だ。', '道をあけてくれ！'] },
  { id: 'shino', name: 'シノ', role: '常連', need: 'shino', model: 'Rogue_Hooded', tex: 'rogue_plum', color: '#b4506e',
    about: '毎日ソファにいる謎の客。注文したところを誰も見ていない。', says: ['……いつもの。', 'ここが落ち着く。', '……悪くない。'] },
];

const GUESTS = [
  { model: 'Knight', tex: 'knight', bare: true }, { model: 'Mage', tex: 'mage_teal', bare: true },
  { model: 'Rogue', tex: 'rogue_mustard' }, { model: 'Barbarian', tex: 'barbarian_red', bare: true },
  { model: 'Mage', tex: 'mage', bare: true }, { model: 'Rogue', tex: 'rogue_blue' }, { model: 'Barbarian', tex: 'barbarian_green', bare: true },
];
const BACK = Math.PI, FRONT = 0;

// own: 買った物の Set / rules: game.js の rules() / on: 出来事の知らせ先
export function createSim(own, rules, on = {}, rand = Math.random) {
  const sim = { own, rules, time: 0, agents: [], friends: [], served: 0, entered: 0, left: 0,
    pass: PASS.map(q => ({ ...q, food: null, taken: false })),
    seats: SEATS.map(q => ({ ...q, guest: null, food: null, eaten: 0, waiting: false, claimed: false })) };
  let nav, nextGuest = 0.5, guestNo = 0;
  const pick = a => a[Math.floor(rand() * a.length)];

  // --- 行動の部品（各キャラは generator で書いた台本を順に実行する）
  function* wait(a, sec, anim = 'Idle', ry, speed = 1) {
    a.anim = anim; a.speed = speed; if (ry !== undefined) a.want = ry;
    const end = sim.time + sec; while (sim.time < end) yield;
  }
  function* slide(a, to, sec) { // 椅子への出入りのように、家具をまたぐ短い移動
    const [x, z] = [a.x, a.z], t0 = sim.time;
    for (;;) { const t = Math.min(1, (sim.time - t0) / sec), e = t * t * (3 - 2 * t); a.x = x + (to[0] - x) * e; a.z = z + (to[1] - z) * e; if (t >= 1) return; yield; }
  }
  function* go(a, to) {
    const run = a.pace > 2.6;
    let path = nav.find([a.x, a.z], to), made = nav, held = 0, last = 1e9, stuck = 0; if (!path) return;
    while (path.length) {
      if (made !== nav) { path = nav.find([a.x, a.z], to) || []; made = nav; if (!path.length) return; }
      const [tx, tz] = path[0], dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz);
      if (d < 0.03) { path.shift(); last = 1e9; continue; }
      if (d < last - 0.02) { last = d; stuck = Math.max(0, stuck - sim.dt); } else stuck += sim.dt; // 進めない時間
      const ux = dx / d, uz = dz / d;
      // 前をふさぐ人がいたら少し待つ（番号が若い方が優先。待ちすぎたら通り抜ける）
      const blocked = held < 1.4 && stuck < 2 && sim.agents.some(o => o !== a && o.id0 < a.id0 && !o.sitting && Math.hypot(o.x - a.x, o.z - a.z) < 1 && (o.x - a.x) * ux + (o.z - a.z) * uz > 0.35);
      if (blocked) { held += sim.dt; a.anim = 'Idle'; a.speed = 1; yield; continue; }
      held = Math.max(0, held - sim.dt * 0.5);
      a.anim = run ? 'Running_A' : 'Walking_A'; a.speed = a.pace / (run ? 3.4 : 1.7); a.want = Math.atan2(dx, dz);
      const st = Math.min(d, a.pace * sim.dt); a.x += ux * st; a.z += uz * st;
      for (const o of sim.agents) { // すれ違うときは互いに右へよける
        const ox = a.x - o.x, oz = a.z - o.z, r = Math.hypot(ox, oz); if (o === a || o.sitting || r > 1.1 || stuck > 2) continue;
        const k = (1.1 - r) * 2.8 * sim.dt, px = (r > 0.01 ? ox / r : 0) - uz * 0.9, pz = (r > 0.01 ? oz / r : 0) + ux * 0.9;
        for (const [mx, mz] of [[px * k, 0], [0, pz * k]]) if (nav.free(a.x + mx, a.z + mz)) { a.x += mx; a.z += mz; }
      }
      yield;
    }
    a.anim = 'Idle'; a.speed = 1;
  }

  function* cook(a, spot, food, slots) {
    for (;;) {
      yield* go(a, spot);
      const slot = slots.map(i => sim.pass[i]).find(q => !q.food && shown(q, sim.own));
      if (!slot) { yield* wait(a, 1, 'Idle', FRONT); continue; }
      if (food === 'stew') { a.prop = 'staff'; yield* wait(a, 3.6 / sim.rules.cook, 'Spellcasting', BACK - 0.9); a.prop = null; }
      else {
        a.prop = 'pan'; yield* wait(a, 2.6 / sim.rules.cook, 'Interact', BACK - 0.8);
        a.prop = 'knife'; yield* wait(a, 2.2 / sim.rules.cook, '1H_Melee_Attack_Chop', FRONT, 1.2); a.prop = null;
      }
      const f = food === 'stew' ? 'stew' : sim.own.has('fridge') ? pick(['burger', 'burger', 'dinner']) : 'burger';
      a.carry = f; yield* go(a, [slot.x, spot[1]]); yield* wait(a, 0.35, 'Interact', FRONT);
      a.carry = null; slot.food = f; slot.since = sim.time; yield* wait(a, 0.5, 'Interact', FRONT);
    }
  }

  function* serve(a) {
    for (;;) {
      a.pace = 3.1 * sim.rules.serve;
      const seat = sim.seats.find(s => s.waiting && !s.claimed), slot = sim.pass.filter(q => q.food && !q.taken).sort((p, q) => p.since - q.since)[0];
      if (seat && slot) {
        seat.claimed = slot.taken = true;
        yield* go(a, [slot.x, 0]); yield* wait(a, 0.35, 'Interact', BACK);
        a.carry = slot.food; slot.food = null; slot.taken = false;
        yield* go(a, seat.at); yield* wait(a, 0.4, 'Interact', Math.atan2(seat.dish[0] - a.x, seat.dish[1] - a.z));
        seat.food = a.carry; seat.eaten = 0; seat.waiting = false; a.carry = null; sim.served++;
        yield* wait(a, 0.3, 'Idle'); continue;
      }
      const isDirty = s => s.food === 'dirty' && !s.guest?.leaving;
      if (sim.seats.some(isDirty)) { // 皿はまとめて下げる
        for (let n = 0; n < 4; n++) {
          const d = sim.seats.filter(isDirty).sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z))[0]; if (!d) break;
          yield* go(a, d.at); yield* wait(a, 0.35, 'Interact', Math.atan2(d.dish[0] - a.x, d.dish[1] - a.z)); if (isDirty(d)) d.food = null; a.carry = 'dirty';
        }
        yield* go(a, SPOT.drop); yield* wait(a, 0.4, 'Interact', BACK); a.carry = null; continue;
      }
      if (Math.hypot(a.x - SPOT.waiter[0], a.z - SPOT.waiter[1]) > 0.3) yield* go(a, SPOT.waiter);
      yield* wait(a, 0.5, 'Idle', 0.7);
    }
  }

  function* haul(a) {
    for (;;) {
      a.carry = pick(['crate_onions', 'crate_ham']);
      yield* go(a, SPOT.storage); yield* wait(a, 0.7, 'PickUp', Math.PI / 2, 1.4); a.carry = null;
      yield* wait(a, 1.6, 'Cheer', 0.6); yield* wait(a, 1.5, 'Idle', 0.6);
      yield* go(a, SPOT.yard); yield* wait(a, 2.5, 'Idle');
    }
  }

  function* lounge(a) {
    yield* go(a, SPOT.couch);
    for (;;) {
      a.want = Math.PI / 2; yield* slide(a, [-4.9, 1.7], 0.6); a.sitting = true;
      a.prop = 'mug'; yield* wait(a, 14 + rand() * 6, 'Sit_Chair_Idle', Math.PI / 2);
      a.prop = null; a.sitting = false; yield* slide(a, SPOT.couch, 0.6);
      yield* go(a, [-4.2, 4.6]); yield* wait(a, 2.4, 'Use_Item', -2.2); yield* wait(a, 1.6, 'Idle', 0.6);
      yield* go(a, SPOT.couch);
    }
  }

  function* dine(a, seat) {
    yield* go(a, seat.at); a.want = seat.ry; yield* slide(a, [seat.x, seat.z], 0.5); a.sitting = true;
    seat.waiting = true; a.mood = 'wait';
    while (!seat.food || seat.food === 'dirty') yield* wait(a, 0.2, 'Sit_Chair_Idle', seat.ry);
    a.mood = 'eat'; a.eating = true; const t0 = sim.time, ate = seat.food, dur = eatTime(sim.seats.filter(s => shown(s, sim.own)).length) * (0.85 + rand() * 0.3);
    while (sim.time - t0 < dur) { seat.eaten = (sim.time - t0) / dur; a.anim = 'Sit_Chair_Idle'; yield; }
    a.eating = false; a.leaving = true; seat.food = 'dirty'; a.mood = 'happy';
    on.pay?.({ seat, food: ate, coins: sim.rules.pay[ate], tip: rand() < sim.rules.tip }); yield* wait(a, 1.2, 'Sit_Chair_Idle');
    a.sitting = false; yield* slide(a, seat.at, 0.5); seat.guest = null; a.mood = null;
    yield* go(a, SPOT.doorOut); a.gone = true; sim.left++;
  }

  let serial = 0;
  function add(def, at, pace, script) {
    const a = { ...def, id0: serial++, x: at[0], z: at[1], ry: 0.6, want: 0.6, anim: 'Idle', speed: 1, pace, carry: null, prop: null, mood: null, sitting: false, eating: false, gone: false };
    a.run = script(a); sim.agents.push(a); return a;
  }
  const scripts = {
    bard: c => add(c, SPOT.stove, 1.7, a => cook(a, SPOT.stove, 'burger', [0, 1])),
    leaf: c => add(c, SPOT.waiter, 3.1, serve),
    mira: c => add(c, SPOT.stew, 1.6, a => cook(a, SPOT.stew, 'stew', [3, 2])),
    gareth: c => add(c, SPOT.yard, 1.5, haul),
    shino: c => add(c, SPOT.doorIn, 1.6, lounge),
  };

  sim.update = (own, rules) => {
    sim.own = own; sim.rules = rules; nav = makeNav(ITEMS.filter(i => shown(i, own))); sim.nav = nav;
    for (const c of CAST) if ((!c.need || own.has(c.need)) && !sim.agents.some(a => a.id === c.id)) scripts[c.id](c);
  };
  sim.step = dt => {
    sim.dt = dt; sim.time += dt;
    if (sim.time > nextGuest) {
      const free = sim.seats.filter(s => shown(s, sim.own) && !s.guest);
      nextGuest = sim.time + guestGap(sim.rules) * (0.7 + rand() * 0.6);
      if (free.length && !sim.agents.some(o => Math.hypot(o.x - SPOT.doorOut[0], o.z - SPOT.doorOut[1]) < 1)) { const s = pick(free), count = g => sim.agents.filter(a => !a.name && a.tex === g.tex).length, few = Math.min(...GUESTS.map(count)), g = pick(GUESTS.filter(g => count(g) === few)); guestNo++; s.claimed = false; s.guest = add({ ...g, id: 'guest' + guestNo, from: sim.friends.shift() }, SPOT.doorOut, 1.7 + rand() * 0.3, a => dine(a, s)); sim.entered++; }
    }
    for (const a of sim.agents) {
      a.run.next();
      const d = Math.atan2(Math.sin(a.want - a.ry), Math.cos(a.want - a.ry)); a.ry += d * Math.min(1, dt * 10);
    }
    sim.agents = sim.agents.filter(a => !a.gone);
  };
  sim.update(own, rules);
  sim.invite = () => { nextGuest = Math.min(nextGuest, sim.time); }; // 呼び込み
  return sim;
}
