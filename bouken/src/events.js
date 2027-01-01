// 道中の出来事。階を越えたときに、ときどき起きる。画面には触らない。
// pic: 絵 / ask: 問いかけ / opts: [ボタンの文, ひとことの手がかり, 結果を起こす関数]。いちばん最後は、いつも何も起きない選び方。
// c は run.js が渡す道具: gold(分) loot(数) item(運,最低の希少さ) relic() bless(数) hurt(割合) heal() ambush(名) gauge() skip(階) pay(割合) reforge()
const pass = ['立ち去る', '何も起きない', () => 'そっとその場をはなれた。'];
export const EVENTS = [
  { id: 'chest', name: 'あやしい宝箱', pic: 'chest', from: 4, ask: '道のまん中に、大きな宝箱がひとつ。かすかに息をしている気もする。', opts: [
    ['開ける', '宝か、牙か', c => c.rand() < .6 ? (c.item(.08, 2), c.item(.08, 1), c.loot(8), '大当たり！ 装備と宝がつまっていた。') : (c.ambush('mimic'), '宝箱が牙をむいた！ 倒せば、飲みこんだ宝が手に入る。')], ['けとばす', '用心ぶかく', c => c.rand() < .5 ? (c.loot(5), '宝がいくつか転がり出た。') : 'びくともしない。足が痛い。'], pass] },
  { id: 'fork', name: '三つの道', pic: 'post_lantern', from: 8, ask: '道が3つに分かれている。どこへ進む？', opts: [
    ['明るい道', '宝の光が見える', c => (c.loot(10), '床に宝が散らばっていた！')], ['暗い道', '近道らしい', c => (c.skip(3), c.rand() < .5 ? (c.ambush('elite'), '3階ぶん先へ出た。だが、強敵が待っていた！') : '3階ぶん先へ出た！')], ['細い道', '風の音がする', c => c.rand() < .35 && c.relic() ? '奥の台座に、遺物が置かれていた！' : (c.gold(1), '行き止まり。それでも小銭を見つけた。')]] },
  { id: 'altar', name: '血の祭壇', pic: 'shrine_candles', from: 14, ask: '赤い光がゆれている。「力がほしいか」と声がする。', opts: [
    ['血を捧げる', '全員の体力が6割減る', c => (c.hurt(.6), c.bless(2), '体力と引きかえに、加護を2つ授かった！')], ['祈る', '効くかは運しだい', c => c.rand() < .5 ? (c.bless(1), '願いが届き、加護を1つ授かった。') : '静けさだけが返ってきた。'], pass] },
  { id: 'well', name: '願いの井戸', pic: 'coin_stack_large', from: 20, ask: '底の見えない井戸。金貨を投げ入れると、願いがかなうという。', opts: [
    ['たくさん投げる', '持っている金貨の3割', c => { c.pay(.3); const x = c.rand(); return x < .3 ? (c.gold(12), '投げたより、ずっと多くの金貨があふれ出た！') : x < .5 && c.relic() ? '水面から遺物が浮かんできた！' : x < .8 ? (c.item(.12, 3), '光る装備が浮かんできた！') : 'ぽちゃん。……何も起きない。'; }], ['少しだけ投げる', '持っている金貨の5分', c => { c.pay(.05); return c.rand() < .5 ? (c.item(.03, 1), '装備が1つ浮かんできた。') : (c.heal(), '井戸の水で、全員の傷がいえた。'); }], pass] },
  { id: 'giant', name: '眠る黄金の骨', pic: 'skull', from: 28, ask: '金色に光る大きな骸骨が、いびきをかいている。', opts: [
    ['たたき起こす', '強いが、金貨のかたまり', c => (c.ambush('golden'), '黄金の骸骨たちが起き上がった！')], ['そっと金貨をはがす', '起きるかも', c => c.rand() < .6 ? (c.gold(4), '気づかれずに、金貨をいただいた。') : (c.ambush('golden'), '起こしてしまった！')], pass] },
  { id: 'smith', name: '鍛冶屋の亡霊', pic: 'table_medium_decorated_A', from: 36, ask: '「いい武器だ。ひとつ、打ち直してやろうか」', opts: [
    ['まかせる', '付けている装備の1つが対象', c => c.reforge()], ['昔話を聞く', '長くなりそう', c => (c.gauge(), '話に熱が入り、奥義の力がたまった！')], pass] },
  { id: 'coffin', name: '三つの棺', pic: 'coffin_decorated', from: 46, ask: '「1つだけ開けてよい」。壁にそう刻まれている。', opts: ['左の棺', 'まん中の棺', '右の棺'].map(n => [n, '？？？', c => { const x = c.rand(); return x < .25 && c.relic() ? '遺物が眠っていた！' : x < .55 ? (c.item(.1, 2), '副葬品の装備を手に入れた！') : x < .8 ? (c.loot(9), '宝がぎっしり入っていた！') : (c.ambush('elite'), '中の住人が、怒って飛び出した！'); }]) },
  { id: 'dice', name: '骨の賭博師', pic: 'table_small_decorated_A', from: 58, ask: '「どうだい、ひと勝負。勝てば3倍だ」', opts: [
    ['大きく賭ける', '持っている金貨の3割', c => { const g = c.pay(.3); return c.rand() < .45 ? (c.give(g * 3), '勝った！ 賭けた金貨が3倍になった！') : '負けた。骨が、からからと笑っている。'; }], ['いかさまを見破る', '失敗すると戦いに', c => c.rand() < .5 ? (c.item(.12, 3), '見破った！ おわびに装備をくれた。') : (c.ambush('elite'), '「言いがかりだ！」と用心棒が出てきた。')], pass] },
  { id: 'merchant', name: '闇の行商人', pic: 'trunk_large_C', from: 72, ask: '「中身は秘密。返品はなしだよ」', opts: [
    ['黒い箱を買う', '金貨の半分。遺物の匂い', c => { c.pay(.5); return c.rand() < .7 && c.relic() ? '遺物が入っていた！' : (c.item(.15, 3), '見事な装備が入っていた！'); }], ['赤い箱を買う', '金貨の2割。装備の匂い', c => { c.pay(.2); c.item(.1, 2); return '良い装備が入っていた。'; }], pass] },
  { id: 'star', name: '星の降る窓', pic: 'candle_triple', from: 90, ask: '割れた窓から、星が降ってくる。願いごとはひとつだけ。', opts: [
    ['力を', '加護と奥義', c => (c.bless(2), c.gauge(), '星の力が、全員に宿った！')], ['富を', '黄金の群れ', c => (c.ambush('golden'), '星が、黄金の骸骨に姿を変えた！')], ['未知を', '？？？', c => c.rand() < .5 && c.relic() ? '星のかけらが、遺物になった！' : (c.skip(5), '気がつくと、5階も先にいた！')]] },
  { id: 'camp', name: '消えかけのたき火', pic: 'c_Campfire_Logs', from: 6, ask: 'だれかが残した、たき火。まだ、あたたかい。', opts: [
    ['ひと休みする', '傷がいえる', c => (c.heal(), c.bless(1), '温まって、傷がいえた。力もわいてきた！')], ['灰をさぐる', '何かある？', c => c.rand() < .6 ? (c.loot(6), '灰の中から、宝が出てきた。') : (c.hurt(.2), 'あつい！ やけどをした。')], pass] },
  { id: 'cat', name: 'しゃべる人形', pic: 'x_gingerbread_man', from: 11, ask: '「ぼくを食べないなら、いいこと教えてあげる」', opts: [
    ['食べない', '約束を守る', c => c.rand() < .5 ? (c.skip(2), '「近道はこっち！」2階ぶん先へ出た。') : (c.item(.06, 1), '「これ、あげる」装備をくれた！')], ['ひとくち食べる', 'おいしそう', c => (c.heal(), c.ambush('elite'), 'おいしい！ ……が、兄さん人形が怒って出てきた！')], pass] },
  { id: 'cards', name: '裏返しの札', pic: 'g_card_spades_ace', from: 17, ask: '机に、札が3枚。「1枚めくれ」と書いてある。', opts: ['左の札', 'まん中の札', '右の札'].map(n => [n, '？？？', c => { const x = c.rand(); return x < .3 ? (c.gold(8), '金の札！ 金貨がふってきた！') : x < .6 ? (c.bless(2), '力の札！ 加護を2つ授かった！') : x < .8 ? (c.gauge(), '星の札！ 奥義の力がたまった！') : (c.ambush('elite'), '骨の札！ 強敵があらわれた！'); }]) },
  { id: 'fish', name: '地底の釣り場', pic: 't_fishing_rod', from: 23, ask: '暗い水面に、何かが光っている。', opts: [
    ['大物をねらう', 'ねばる', c => c.rand() < .5 ? (c.item(.1, 2), '重い！ 装備が釣れた！') : c.rand() < .3 && c.relic() ? '遺物が釣れた！！' : '長ぐつが釣れた。'], ['網ですくう', '数でせまる', c => (c.loot(9), '小さな宝が、たくさんとれた。')], pass] },
  { id: 'statue', name: '剣を待つ像', pic: 'c_paladin_statue', from: 26, ask: '金の騎士像が、手を差し出している。', opts: [
    ['金貨をにぎらせる', '持っている金貨の2割', c => { c.pay(.2); return c.rand() < .6 ? (c.bless(3), '像がうなずいた。加護を3つ授かった！') : (c.item(.1, 3), '像が、自分の剣をくれた！'); }], ['握手する', 'ただの礼儀', c => c.rand() < .5 ? (c.gauge(), '像の力が流れこみ、奥義がたまった！') : '冷たくて、かたい手だった。'], pass] },
  { id: 'cauldron', name: 'だれもいない大鍋', pic: 'c_Cauldron', from: 31, ask: '大鍋が、ひとりでに煮えている。', opts: [
    ['飲みほす', '勇気がいる', c => { const x = c.rand(); return x < .45 ? (c.bless(2), '体が熱い！ 加護を2つ得た！') : x < .75 ? (c.heal(), '意外とおいしい。元気になった。') : (c.hurt(.5), 'まずい！！ 体力が半分になった。'); }], ['金貨を入れて煮る', '持っている金貨の1割', c => { const g = c.pay(.1); return c.rand() < .6 ? (c.give(g * 4), '金貨が4倍にふくらんだ！') : '金貨は、とけてなくなった。'; }], pass] },
  { id: 'mirror', name: '映らない鏡', pic: 'f_pictureframe_standing_A', from: 34, ask: '鏡の中の自分だけが、笑っている。', opts: [
    ['手をふる', '向こうもふり返す', c => c.rand() < .5 ? (c.item(.1, 2), '鏡の自分が、装備を投げてよこした！') : (c.ambush('elite'), '鏡の自分が、怪物に化けて出てきた！')], ['鏡をくぐる', 'どこへ出る？', c => (c.skip(4), '4階も先の部屋に出た！')], pass] },
  { id: 'train', name: '地下鉄道', pic: 'x_train_locomotive', from: 40, ask: '小さな機関車が、湯気をはいて待っている。', opts: [
    ['飛び乗る', '先へ進む', c => (c.skip(5), 'ガタンゴトン。5階ぶん先へ着いた！')], ['荷物を調べる', '車掌にばれるかも', c => c.rand() < .6 ? (c.loot(14), '荷台の宝を、いただいた！') : (c.ambush('elite'), '車掌が、ものすごく怒っている！')], pass] },
  { id: 'chess', name: '動く駒', pic: 'g_chess_black_king', from: 43, ask: '「次の一手を指せ」。黒の王が、こちらを見ている。', opts: [
    ['攻める', '一か八か', c => c.rand() < .45 ? (c.item(.16, 3), '王手！ 黒の王が、宝をさし出した。') : (c.ambush('elite'), 'しまった！ 駒が、いっせいに動きだす。')], ['守る', '手がたく', c => (c.bless(1), '引き分け。加護を1つ授かった。')], ['盤をひっくり返す', 'それは反則', c => (c.loot(8), c.hurt(.3), '駒が飛びちり、宝が出てきた。少し痛かった。')]] },
  { id: 'baby', name: '迷子の子鬼', pic: 'c_Orc_DrinkingHorn', from: 51, ask: '小さなオークが、べそをかいている。', opts: [
    ['送りとどける', '回り道になる', c => (c.gold(8), c.item(.06, 2), '親鬼が大よろこび。金貨と装備をくれた！')], ['飴をあげる', 'にっこり', c => (c.bless(1), c.heal(), '泣きやんだ。なんだか力がわいてきた。')], pass] },
  { id: 'vault', name: '三重の錠前', pic: 't_lock_C', from: 55, ask: '分厚い扉に、錠前が3つ。中から、かすかに光がもれている。', opts: [
    ['こじ開ける', '腕しだい', c => { const x = c.rand(); return x < .35 ? (c.item(.2, 3), c.loot(10), '全部はずれた！ すごい装備が眠っていた！') : x < .7 ? (c.loot(8), '1つだけ開いた。手前の宝をいただいた。') : 'びくともしない。針金が折れた。'; }], ['爆破する', '派手に', c => (c.hurt(.4), c.loot(12), 'どかん！ 宝が飛びちった。体も少しこげた。')], pass] },
  { id: 'painter', name: '絵を描く骸骨', pic: 'f_pictureframe_large_A', from: 62, ask: '「動かないで。今、いいところなんだ」', opts: [
    ['じっとしている', '足がしびれる', c => c.rand() < .4 && c.relic() ? '「お礼だ」と、遺物をくれた！' : (c.gold(6), '「モデル代だよ」と、金貨をくれた。')], ['変な顔をする', 'おこる？', c => c.rand() < .5 ? (c.gauge(), '大笑い！ 奥義の力がたまった。') : (c.ambush('elite'), '「芸術をばかにしたな！」')], pass] },
  { id: 'snow', name: '雪だるまの頼み', pic: 'x_snowman_B', from: 67, ask: '「とけそうなんだ。なんとかしておくれ」', opts: [
    ['涼しい所へ運ぶ', '体が冷える', c => (c.hurt(.3), c.item(.12, 2), '「ありがとう！」雪の中から装備が出てきた。')], ['いっしょに温まる', 'それはだめでは', c => (c.loot(7), 'とけてしまった……。宝だけが残った。')], pass] },
  { id: 'scale', name: '金のてんびん', pic: 'r_Gold_Bars', from: 76, ask: '「片方に金貨を。もう片方に、運を」', opts: [
    ['全部のせる', '持っている金貨の半分', c => { const g = c.pay(.5); return c.rand() < .5 ? (c.give(g * 3.2), '運が勝った！ 3倍以上になって返ってきた！') : 'てんびんは、かたむいたまま消えた。'; }], ['指でおさえる', 'ずる', c => c.rand() < .5 ? (c.gold(10), 'ばれなかった。金貨をせしめた！') : (c.hurt(.5), 'ばちん！ 手をはじかれた。')], pass] },
  { id: 'balloon', name: '風船売り', pic: 'c_balloon_red', from: 82, ask: 'こんな所に、風船売り。「どれでも、ひとつ」', opts: [
    ['赤い風船', '空へ', c => (c.skip(6), 'ふわり。6階も上……いや、下へ！')], ['青い風船', '夢', c => (c.bless(2), '割れた風船から、加護が2つ出てきた。')], ['黄色い風船', '黄金', c => (c.ambush('golden'), 'パン！ 黄金の骸骨が出てきた！')]] },
  { id: 'library', name: '開いたままの本', pic: 'c_Lorekeeper_Tome', from: 95, ask: '最後のページに、あなたの名前が書いてある。', opts: [
    ['続きを読む', '気になる', c => (c.gauge(), c.bless(1), '「そして、大技が決まった」。本当にそうなった！')], ['書きかえる', 'こっそり', c => c.rand() < .5 ? (c.item(.18, 3), '「すごい装備を見つけた」。……本当にあった！') : (c.ambush('mimic'), '本が、かみついてきた！')], pass] },
  { id: 'ship', name: '瓶の中の船', pic: 'm_ship', from: 115, ask: '瓶の中で、小さな船が嵐にもまれている。', opts: [
    ['栓をぬく', '水びたしになる', c => c.rand() < .5 && c.relic() ? '船長が、お礼に遺物をくれた！' : (c.loot(14), '宝が、波といっしょに流れ出た！')], ['応援する', '声を出す', c => (c.bless(2), '船が嵐をぬけた！ こちらまで元気が出た。')], pass] },
  { id: 'robot', name: '動かない番人', pic: 'c_Robot_ChargingStation', from: 135, ask: '古いからくりが、手をのばしたまま止まっている。', opts: [
    ['油をさす', '動くかも', c => c.rand() < .6 ? (c.item(.15, 3), 'ギギ……。礼のしるしに、装備を出してくれた。') : (c.ambush('elite'), '敵と思われた！')], ['部品をもらう', '少しだけ', c => (c.gold(12), '良い部品だ。高く売れた。')], ['直してやる', '時間がかかる', c => c.reforge()]] },
  { id: 'throne', name: '空の玉座', pic: 'c_Vampire_Throne', from: 180, ask: 'だれもいない玉座。すわれと言われている気がする。', opts: [
    ['すわる', '？？？', c => { const x = c.rand(); return x < .4 ? (c.bless(4), '王の力が、全員に宿った！ 加護が4つ増えた！') : x < .7 && c.relic() ? '足もとに、遺物が置かれていた！' : (c.ambush('elite'), '玉座の主が、帰ってきた！'); }], ['ひざまずく', '敬意', c => (c.item(.15, 3), '見えない手が、装備をさずけてくれた。')], pass] },
  { id: 'moonwell', name: '月をうつす井戸', pic: 's_lander_A', from: 260, ask: '井戸の底に、知らない空が見える。', opts: [
    ['飛びこむ', '戻れる？', c => (c.skip(10), '気がつくと、10階も先にいた！')], ['星をすくう', 'そっと', c => c.rand() < .6 && c.relic() ? '手の中に、遺物が残った！' : (c.item(.2, 4), '星が、装備に変わった！')], pass] },
];

// --- 自動選択。選択肢ごとに何が起きるかを先に何度か試し、方針に合う物を選ぶ
export const EVAUTO = [['', '自分で選ぶ'], ['best', 'おまかせ'], ['safe', '安全に'], ['rare', '装備と遺物'], ['deep', '先へ進む']];
const TRY = 200, memo = new Map(), W = { // 1回ぶんの値打ち。ambush は待ちぶせ、pay は払う金貨
  best: { gold: .6, loot: .35, item: 1, relic: 12, bless: 3, hurt: -4, heal: 1.5, ambush: -1, rich: 4, gauge: 2, skip: 1.2, pay: -12, forge: 5 }, rare: { gold: .1, loot: .1, item: 2, relic: 30, bless: 1, hurt: -2, heal: .5, ambush: -.5, rich: 1, gauge: .5, skip: .3, pay: -3, forge: 8 }, deep: { gold: .2, loot: .1, item: .6, relic: 5, bless: 3, hurt: -4, heal: 1.5, ambush: -3, rich: 0, gauge: 2, skip: 20, pay: -4, forge: 3 } };
export function foresee(e, i) { // 1回あたりの平均。いつも同じ結果になる
  const key = e.id + i; if (memo.has(key)) return memo.get(key); let x = 7 + i; const o = { gold: 0, loot: 0, item: 0, relic: 0, bless: 0, hurt: 0, heal: 0, ambush: 0, rich: 0, gauge: 0, skip: 0, pay: 0, forge: 0 }, add = (k, v = 1) => { o[k] += v / TRY; }, rand = () => (x = x * 16807 % 2147483647) / 2147483647;
  const c = { rand, gold: m => add('gold', m), give: v => add('pay', -v), loot: n => add('loot', n), item: (l, r) => add('item', 2 + l * 20 + r * 1.5), relic: () => { add('relic'); return true; }, bless: n => add('bless', n), hurt: f => add('hurt', f), heal: () => add('heal'), ambush: k => add(k === 'golden' ? 'rich' : 'ambush'), gauge: () => add('gauge'), skip: n => add('skip', n), pay: f => { add('pay', f); return f; }, reforge: () => { add('forge'); return ''; } };
  for (let q = 0; q < TRY; q++) e.opts[i][2](c); memo.set(key, o); return o;
}
export function eventPick(e, mode, rand) { // 安全に: 戦い・けが・支払い・階飛ばしが起こりうる物は、ほかがあれば選ばない
  let L = e.opts.map((_, i) => i); const w = W[mode] || W.best; if (mode === 'safe') { const risk = i => { const o = foresee(e, i); return o.ambush + o.rich + o.hurt + o.skip + Math.abs(o.pay); }, calm = L.filter(i => risk(i) === 0), low = Math.min(...L.map(risk)); L = calm.length ? calm : L.filter(i => risk(i) === low); }
  const v = L.map(i => { const o = foresee(e, i); return Object.keys(o).reduce((n, k) => n + o[k] * w[k], 0); }), top = Math.max(...v), same = L.filter((_, q) => v[q] >= top - Math.max(.1, Math.abs(top) * .08) || String(e.opts[L[q]][2]) === String(e.opts[L[v.indexOf(top)]][2])); return same[Math.floor(rand() * same.length)]; // ほとんど同じなら、どれか
}
