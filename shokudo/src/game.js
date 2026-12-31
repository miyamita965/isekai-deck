// お金と成長の決まりごと。画面にも通信にも触らない。
export const CATS = { kitchen: '厨房', seat: '客席', decor: '飾り', cast: '仲間' };
// price: 料理の値段の倍率 / cook, serve: 速さの倍率 / appeal: 客の来やすさ / tip: チップの出やすさ
const U = (id, cat, name, cost, txt, fx, o = {}) => ({ id, cat, name, cost, txt, fx, ...o });
export const UPGRADES = [
  U('board', 'kitchen', 'まな板とトマト', 15, '料理の値段 +25%', { price: 1.25 }),
  U('cactus', 'decor', '入口のサボテン', 30, '客が来やすくなる', { appeal: 0.15 }),
  U('pot', 'kitchen', '黒い小鍋', 55, '料理の値段 +25%', { price: 1.25 }),
  U('table2', 'seat', '2つ目のテーブル', 85, '席が2つ増える', {}),
  U('lettuce', 'kitchen', 'レタスの木箱', 130, '料理の値段 +30%', { price: 1.3 }),
  U('sauce', 'seat', 'テーブルの調味料', 190, 'チップが出やすくなる', { tip: 0.12 }),
  U('mira', 'cast', 'ミラを雇う', 270, '煮込みが作れるようになる', {}),
  U('window', 'decor', '明るい窓', 370, '客が来やすくなる', { appeal: 0.2 }),
  U('jars', 'kitchen', 'スパイスの瓶', 500, '料理の値段 +30%', { price: 1.3 }),
  U('rack', 'kitchen', '調理台と食器かご', 680, '配膳が15%速くなる', { serve: 1.15 }),
  U('table3', 'seat', '3つ目のテーブル', 900, '席が2つ増える', {}, { after: 'table2' }),
  U('lamp', 'decor', '背の高いランプ', 1200, '客が来やすくなる', { appeal: 0.25 }),
  U('buns', 'kitchen', 'バンズの木箱', 1600, '料理の値段 +40%', { price: 1.4 }),
  U('hood', 'kitchen', '大きな換気扇', 2150, '調理が30%速くなる', { cook: 1.3 }),
  U('gareth', 'cast', 'ガレスを雇う', 2900, '新鮮な食材で値段 +50%', { price: 1.5 }),
  U('frames', 'decor', '思い出の額縁', 3900, '客が来やすくなる', { appeal: 0.25 }),
  U('fridge', 'kitchen', 'みどりの冷蔵庫', 5200, '骨付き肉の皿が作れる', {}),
  U('rug', 'decor', '丸いラグ', 6900, 'チップが出やすくなる', { tip: 0.1 }),
  U('cheese', 'kitchen', 'チーズの木箱', 9200, '料理の値段 +50%', { price: 1.5 }, { after: 'lettuce' }),
  U('table4', 'seat', '4つ目のテーブル', 12500, '席が2つ増える', {}, { after: 'table3' }),
  U('couch', 'decor', '黄色いソファ', 16500, '客が来やすくなる', { appeal: 0.35 }),
  U('shelf', 'kitchen', '飾り棚', 22000, '料理の値段 +40%', { price: 1.4 }),
  U('shino', 'cast', 'シノを迎える', 29000, '常連の口コミで客が増える', { appeal: 0.4, tip: 0.1 }, { after: 'couch' }),
  U('cactus2', 'decor', '奥のサボテン', 39000, '客が来やすくなる', { appeal: 0.2 }),
  U('carrots', 'kitchen', 'にんじんの木箱', 52000, '料理の値段 +60%', { price: 1.6 }, { after: 'buns' }),
  U('cabinet', 'kitchen', '白い吊り戸棚', 70000, '料理の値段 +50%', { price: 1.5 }),
];
export const DISHES = {
  burger: { name: 'ハンバーガー', base: 12, cost: 50 },
  stew: { name: '魔法の煮込み', base: 20, cost: 300, need: 'mira' },
  dinner: { name: '骨付き肉の皿', base: 44, cost: 5500, need: 'fridge' },
};
export const RANKS = [[0, '開店したて'], [5, '小さな店'], [12, '人気店'], [20, '大繁盛'], [26, '町いちばんの店']];
export const TIP = 4; // チップは料理の値段の何倍か
const AWAY_MAX = 8 * 3600, AWAY_PACE = 0.25, SHOP_COST = 2.2, SHOP_GAIN = 3, MAX = 1e15;
const byId = Object.fromEntries(UPGRADES.map(u => [u.id, u]));

export const fresh = now => ({ v: 1, coins: 0, owned: [], dish: { burger: 1, stew: 1, dinner: 1 }, shops: 0, served: 0, last: now });
export const has = (s, id) => !id || s.owned.includes(id);
export const costOf = (s, u) => Math.round(u.cost * SHOP_COST ** s.shops);
export const dishOpen = (s, d) => has(s, DISHES[d].need);
export const dishCost = (s, d) => Math.round(DISHES[d].cost * 1.33 ** (s.dish[d] - 1) * SHOP_COST ** s.shops);
export const dishPower = lv => (1 + 0.2 * (lv - 1)) * 1.5 ** Math.floor(lv / 10); // 10レベルごとに大きく伸びる
export const nextShopCost = s => Math.round(250000 * SHOP_COST ** s.shops);
export const canOpenShop = s => s.owned.length === UPGRADES.length && s.coins >= nextShopCost(s);
export const rankOf = s => RANKS.filter(r => s.owned.length >= r[0]).pop()[1];

export function rules(s) {
  const r = { price: SHOP_GAIN ** s.shops, cook: 1, serve: 1, appeal: 0, tip: 0.12 };
  for (const id of s.owned) { const f = byId[id].fx; r.price *= f.price || 1; r.cook *= f.cook || 1; r.serve *= f.serve || 1; r.appeal += f.appeal || 0; r.tip += f.tip || 0; }
  r.pay = Object.fromEntries(Object.keys(DISHES).map(d => [d, Math.round(DISHES[d].base * r.price * dishPower(s.dish[d]))]));
  return r;
}
export function buy(s, id) {
  const u = byId[id]; if (!u || has(s, id) || !has(s, u.after) || s.coins < costOf(s, u)) return false;
  s.coins -= costOf(s, u); s.owned.push(id); return true;
}
export function train(s, d) {
  if (!dishOpen(s, d) || s.coins < dishCost(s, d)) return false;
  s.coins -= dishCost(s, d); s.dish[d]++; return true;
}
export function openShop(s) {
  if (!canOpenShop(s)) return false;
  Object.assign(s, { coins: 0, owned: [], dish: { burger: 1, stew: 1, dinner: 1 }, shops: s.shops + 1 }); return true;
}
export const seatsOf = s => 2 + 2 * ['table2', 'table3', 'table4'].filter(t => has(s, t)).length;
export const eatTime = seats => 4 + 2.6 * seats;
export const guestGap = r => 10 / (1 + r.appeal);
export function perMinute(s) { // 放っておいたときの稼ぎの見込み（チップは含まない）
  const r = rules(s), n = seatsOf(s), guests = 1 / (1 / Math.min(60 * n / (eatTime(n) + 15), 60 / guestGap(r)) + 0.012);
  const bard = has(s, 'fridge') ? (r.pay.burger * 2 + r.pay.dinner) / 3 : r.pay.burger;
  return guests * (has(s, 'mira') ? bard * 0.55 + r.pay.stew * 0.45 : bard);
}
export function away(s, now) { // 留守の間の稼ぎ。時計が戻っていたら0
  const sec = Math.min(AWAY_MAX, Math.max(0, (now - s.last) / 1000)); return { sec, coins: Math.floor(perMinute(s) * sec / 60 * AWAY_PACE) };
}
export function clean(o, now) { // 保存データの検査。壊れた値は安全な値に直す
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const n = (v, lo, hi, d) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, s = fresh(now);
  s.coins = n(o.coins, 0, MAX, 0); s.shops = Math.floor(n(o.shops, 0, 20, 0)); s.served = Math.floor(n(o.served, 0, MAX, 0)); s.last = n(o.last, 0, now, now);
  for (const id of Array.isArray(o.owned) ? o.owned : []) if (Object.hasOwn(byId, id) && !s.owned.includes(id)) s.owned.push(id);
  for (const d in DISHES) s.dish[d] = Math.floor(n(o.dish?.[d], 1, 500, 1));
  return s;
}
export const encode = s => btoa(JSON.stringify(s));
export const decode = (t, now) => { try { return clean(JSON.parse(atob(t.replace(/\s/g, ''))), now); } catch { return null; } };
export function fmt(n) {
  n = Math.floor(n); for (const [v, u] of [[1e12, '兆'], [1e8, '億'], [1e4, '万']]) if (n >= v) { const x = n / v; return (x >= 100 ? Math.floor(x) : Math.floor(x * 10) / 10).toLocaleString('ja-JP') + u; }
  return n.toLocaleString('ja-JP');
}
