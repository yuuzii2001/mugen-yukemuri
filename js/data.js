/* =====================================================================
 * MUGEN YUKEMURI v3.0 - データベース（ちび妖怪6種＋店主・装備・印・変異）
 * ===================================================================== */

const SEALS_DB = {
    tri:    { code: "三", name: "三方向斬り",   desc: "前方3方向を同時に斬り払う" },
    boom:   { code: "爆", name: "爆裂印",       desc: "攻撃時35%で周囲8マス爆発" },
    vamp:   { code: "吸", name: "吸血印",       desc: "与ダメージの25%ぶんHP吸収" },
    gold:   { code: "金", name: "金塊化",       desc: "倒した妖怪の獲得両が2倍" },
    pierce: { code: "貫", name: "防御無視",     desc: "敵の防御力を完全に貫通" },
    dbl:    { code: "倍", name: "二連撃",       desc: "35%の確率で2回連続攻撃" },
    chaos:  { code: "自", name: "カオス自爆",   desc: "20%で特大爆発(敵80/自10)" },
    hunger: { code: "腹", name: "皮の極意",     desc: "満腹度の減りが半分になる" },
    thorn:  { code: "反", name: "鬼返し",       desc: "受けたダメージの40%反射" },
    thief:  { code: "盗", name: "韋駄天泥棒",   desc: "泥棒手配中は常時倍速逃走" },
    curse:  { code: "呪", name: "呪怨共鳴",     desc: "呪怨覚醒の瘴気ダメが2倍" }
};

const ONSEN_TRAITS = [
    { id: "iron_stomach", name: "無尽蔵の胃袋", desc: "満腹度が一切減らなくなる！" },
    { id: "bomb_walker",  name: "歩く火薬庫",   desc: "歩くたび12%で足元に自家製地雷を設置（自分は踏まない）！" },
    { id: "gold_blood",   name: "黄金体質",     desc: "被弾時に小判反撃ダメ＋獲得両が2倍！" },
    { id: "berserk_soul", name: "修羅の剛力",   desc: "与ダメージ常時1.5倍！ただし被ダメージ1.25倍！" },
    { id: "curse_lover",  name: "呪怨愛好家",   desc: "呪い装備の火力がさらに+50%（計3倍）！" },
    { id: "regen_mist",   name: "湯けむり再生", desc: "毎ターンのHP自然回復が3倍＆状態異常を即座に回復！" }
];

const FLOOR_MUTATIONS = [
    { id: "normal",   name: "通常迷宮",       desc: "標準的な異界迷宮。油断は禁物。" },
    { id: "haste",    name: "全員倍速カオス", desc: "妖怪たちが超スピードで動き回る！" },
    { id: "blizzard", name: "極寒ブリザード", desc: "凍てつく吹雪！毎ターン25%で敵が凍結(1T停止)する代わりに敵攻撃+20%！" },
    { id: "glass",    name: "修羅・超火力場", desc: "こちらの与ダメ2.5倍！敵の攻撃も1.6倍に跳ね上がる！" },
    { id: "minefield",name: "爆弾魔の庭",     desc: "フロア中に大量の爆発地雷罠が仕掛けられている！" },
    { id: "goldrush", name: "黄金フィーバー", desc: "千両箱と獲得両が通常の3倍出現！" },
    { id: "darkness", name: "濃霧の闇夜",     desc: "視界が周囲2マスのみになる代わりに経験値2倍！" }
];

const ITEM_TEMPLATES = [
    // 武器
    { key: "katana_murasame", name: "霊刀・村雨",     cat: "weapon", img: "item_katana", atk: 12, price: 350, seals: ["vamp"],   desc: "敵から精気を吸い取る妖刀。" },
    { key: "katana_sanren",   name: "三叉の妖太刀",   cat: "weapon", img: "item_katana", atk: 10, price: 420, seals: ["tri"],    desc: "前方3方向を同時に薙ぎ払う業物。" },
    { key: "katana_bakuretu", name: "紅蓮爆砕丸",     cat: "weapon", img: "item_katana", atk: 14, price: 480, seals: ["boom"],   desc: "斬りつけた敵を周囲ごと爆散させる。" },
    { key: "katana_gold",     name: "成金小判丸",     cat: "weapon", img: "item_katana", atk: 11, price: 400, seals: ["gold"],   desc: "斬り倒した妖怪が2倍の小判に変わる。" },
    { key: "katana_chaos",    name: "混沌の自爆妖刀", cat: "weapon", img: "item_katana", atk: 18, price: 520, seals: ["chaos", "dbl"], desc: "超火力だが確率で自分ごと大爆発するカオス刀。" },
    { key: "katana_pierce",   name: "鬼貫きの剛剣",   cat: "weapon", img: "item_katana", atk: 13, price: 440, seals: ["pierce"], desc: "どんな硬い装甲も紙切れのように貫く。" },

    // 盾
    { key: "shield_oni",      name: "鬼面の大盾",     cat: "shield", img: "item_shield", def: 10, price: 320, seals: ["thorn"],  desc: "受けた痛みを40%敵へ返す重厚な盾。" },
    { key: "shield_belly",    name: "皮張りの旅盾",   cat: "shield", img: "item_shield", def: 8,  price: 280, seals: ["hunger"], desc: "ハラヘリを半減させる風来人の定番盾。" },
    { key: "shield_thief",    name: "夜叉の泥棒盾",   cat: "shield", img: "item_shield", def: 9,  price: 450, seals: ["thief"],  desc: "泥棒手配中に倍速で逃走できる禁断の盾。" },
    { key: "shield_curse",    name: "呪怨の黒鉄盾",   cat: "shield", img: "item_shield", def: 13, price: 460, seals: ["curse"],  desc: "呪怨覚醒の瘴気ダメを2倍にする盾。" },

    // 食料
    { key: "onigiri_big",     name: "巨大梅おにぎり", cat: "food",   img: "item_onigiri", belly: 55, hp: 15, price: 80,  desc: "満腹度を55回復し、HPも少し回復する。" },
    { key: "onigiri_chaos",   name: "闇鍋おにぎり",   cat: "food",   img: "item_onigiri", belly: 100, chaosFood: true, price: 120, desc: "満腹度全快＋最大満腹度+5！稀に混乱する。" },
    { key: "onigiri_frozen",  name: "カチコチおにぎり", cat: "food", img: "item_onigiri", belly: 25, frozen: true, price: 60, desc: "雪女に凍らされたおにぎり。敵に投げると65氷塊ダメージ！" },

    // 霊草
    { key: "herb_heal",       name: "月下癒し草",     cat: "herb",   img: "item_herb", effect: "heal",    price: 90,  desc: "HPを65回復。骸骨など不死系に投げると120浄化ダメージ！" },
    { key: "herb_power",      name: "鬼力覚醒草",     cat: "herb",   img: "item_herb", effect: "power",   price: 160, desc: "基礎攻撃+3＆最大HP+10永続アップ！" },
    { key: "herb_chaos",      name: "狂乱キノコ草",   cat: "herb",   img: "item_herb", effect: "confuse", price: 110, desc: "飲むと混乱するが、敵に投げると混乱＋35ダメージ！" },
    { key: "herb_dragon",     name: "火龍の息吹草",   cat: "herb",   img: "item_herb", effect: "fire",    price: 180, desc: "前方の直線上の敵すべてに75炎ダメージ！" },
    { key: "herb_warp",       name: "高飛び霊草",     cat: "herb",   img: "item_herb", effect: "warp",    price: 120, desc: "フロアの別部屋へ緊急ワープ！敵に投げると敵を飛ばす。" },

    // 巻物・呪符
    { key: "scroll_boom",     name: "業火滅殺の巻物", cat: "scroll", img: "item_scroll", effect: "room_dmg",  price: 220, desc: "視界内の敵全員に90ダメージ！" },
    { key: "scroll_map",      name: "千里眼の呪符",   cat: "scroll", img: "item_scroll", effect: "reveal",    price: 140, desc: "フロア全体の地形・罠・階段をすべて暴く！" },
    { key: "scroll_uncurse",  name: "お祓いの呪符",   cat: "scroll", img: "item_scroll", effect: "uncurse",   price: 150, desc: "装備中の呪いを解き、武器と盾を+2強化！" },
    { key: "scroll_escape",   name: "帰還の湯けむり符", cat: "scroll", img: "item_scroll", effect: "escape",  price: 250, desc: "所持品を全部持ったまま温泉宿へ安全帰還！" },
    { key: "scroll_chaos",    name: "大部屋カオス符", cat: "scroll", img: "item_scroll", effect: "bigroom",   price: 260, desc: "周囲の壁を破壊し、全妖怪を混乱させる！" },

    // 魔導錫杖
    { key: "staff_swap",      name: "場所替えの錫杖", cat: "staff",  img: "item_staff", effect: "swap",     charges: 5, price: 200, desc: "当たった敵や店主と位置を瞬時に入れ替える！" },
    { key: "staff_blow",      name: "吹き飛ばし錫杖", cat: "staff",  img: "item_staff", effect: "knock",    charges: 6, price: 190, desc: "敵を遥か後方へ吹き飛ばし激突ダメージ！" },
    { key: "staff_thunder",   name: "雷撃滅破の錫杖", cat: "staff",  img: "item_staff", effect: "bolt",     charges: 5, price: 240, desc: "直線上の敵へ防御無視の65雷撃ダメージ！" },
    { key: "staff_frog",      name: "弱体化カオス杖", cat: "staff",  img: "item_staff", effect: "weaken",   charges: 4, price: 230, desc: "当たった強敵のHPを半減し鈍足＋混乱にする！" },

    // 壺・地雷
    { key: "pot_synth",       name: "合成の壺",       cat: "pot",    img: "item_pot",   price: 300, desc: "ダンジョン内で同種の武器・盾を合体し印を重ねる！" },
    { key: "item_mine",       name: "引抜いた爆発地雷", cat: "mine", img: "trap_mine",  price: 150, desc: "敵に投げつけると周囲3×3に95大爆発ダメージ！" }
];

const UNID_HERB_NAMES = ["怪しい紫の霊草", "光る青い根草", "煙を吹く毒草", "甘い香りの紅草", "脈打つ異界草"];
const UNID_SCROLL_NAMES = ["読めない血文字の巻物", "焦げた古文書", "鈴付き呪符", "光る金箔の巻物", "濡れた湯けむり符"];

// 可愛いSDちび妖怪6種＋どすこい店主
const MONSTER_DEFS = {
    tanuki: {
        key: "tanuki", name: "もちもち化け狸", img: "mob_tanuki",
        hp: 30, atk: 9, def: 2, exp: 18, gold: 30,
        undead: false, speed: 1, trick: "steal_gold",
        badge: "小判好き", desc: "お金をちょろまかす愛嬌たっぷりの序盤妖怪。"
    },
    lantern: {
        key: "lantern", name: "ぷかぷか提灯おばけ", img: "mob_lantern",
        hp: 38, atk: 12, def: 2, exp: 25, gold: 38,
        undead: false, speed: 1, trick: "fire_spit",
        badge: "2マス炎", desc: "2マス離れた場所から可愛い火の玉を吐いてくる！"
    },
    nekomata: {
        key: "nekomata", name: "ちび猫又", img: "mob_nekomata",
        hp: 46, atk: 11, def: 3, exp: 38, gold: 52,
        undead: false, speed: 2, trick: "double_fast",
        badge: "倍速2回行動", desc: "2本の尻尾で素早く2回行動してくる可愛い強敵！"
    },
    yukionna: {
        key: "yukionna", name: "ぷにぷに雪女ちゃん", img: "mob_yukionna",
        hp: 58, atk: 15, def: 4, exp: 48, gold: 65,
        undead: false, speed: 1, trick: "freeze_food",
        badge: "おにぎり凍結", desc: "冷気でこちらの手持ちおにぎりをカチコチに凍らせる！"
    },
    skeleton: {
        key: "skeleton", name: "ちび骸骨侍", img: "mob_skeleton",
        hp: 64, atk: 18, def: 5, exp: 52, gold: 68,
        undead: true, speed: 1, trick: "curse_hit",
        badge: "不死・回復弱点", desc: "不死の妖怪侍。回復霊草を投げつけると一撃浄化！"
    },
    raijin: {
        key: "raijin", name: "【深層ボス】雷神ちゃん", img: "boss_raijin",
        hp: 260, atk: 30, def: 9, exp: 300, gold: 450,
        undead: false, speed: 1, isBoss: true, trick: "thunder_aoe",
        badge: "ボス・周囲雷撃", desc: "太鼓を鳴らして周囲2マスへ落雷を落とす深層ボス！"
    },
    shopkeeper: {
        key: "shopkeeper", name: "どすこい店主たぬき", img: "npc_shopkeeper",
        hp: 520, atk: 56, def: 16, exp: 500, gold: 900,
        undead: false, speed: 2, isShopkeeper: true, trick: "abacus_smash",
        badge: "店主・泥棒厳禁", desc: "普段は陽気だが泥棒すると倍速＆鉄そろばんで襲ってくる！"
    }
};

const TRAP_DEFS = [
    { id: "mine",   name: "爆発地雷罠",   img: "trap_mine", desc: "踏むと周囲3×3に大爆発！引っこ抜いて投げられる" },
    { id: "spin",   name: "回転混乱罠",   img: "trap_mine", desc: "踏むと5ターン混乱状態になる" },
    { id: "warp",   name: "異界ワープ罠", img: "trap_mine", desc: "踏むと別部屋へ強制転移" },
    { id: "hunger", name: "ハラヘリ罠",   img: "trap_mine", desc: "満腹度が25一気に減る" }
];
