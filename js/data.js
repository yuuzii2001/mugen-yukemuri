/* =====================================================================
 * MUGEN YUKEMURI v2.0 - 装備・印・道具・未識別・変異・妖怪データベース
 * ===================================================================== */

// 印（イン）定義：武器・盾に無制限で合成可能！
const SEALS_DB = {
    tri:    { code: "三", name: "三方向斬り",   desc: "前方3方向を同時に斬り払う" },
    boom:   { code: "爆", name: "爆裂印",       desc: "攻撃時35%で周囲8マスを巻き込む爆発" },
    vamp:   { code: "吸", name: "吸血印",       desc: "与ダメージの25%ぶんHPを吸収" },
    gold:   { code: "金", name: "金塊化",       desc: "トドメを刺した敵を大金に変える" },
    pierce: { code: "貫", name: "防御無視",     desc: "敵の防御力を完全に貫通する" },
    dbl:    { code: "倍", name: "二連撃",       desc: "35%の確率で2回連続攻撃" },
    chaos:  { code: "自", name: "カオス自爆",   desc: "20%で特大爆発(敵80ダメ/自分10ダメ)" },
    hunger: { code: "腹", name: "皮の極意",     desc: "満腹度の減りが半分になる" },
    thorn:  { code: "反", name: "鬼返し",       desc: "受けたダメージの40%を敵へ反射" },
    thief:  { code: "盗", name: "韋駄天泥棒",   desc: "泥棒手配中、常時倍速になる" },
    curse:  { code: "呪", name: "呪怨共鳴",     desc: "呪怨覚醒時の瘴気ダメージが2倍" }
};

// カオス温泉体質バフ
const ONSEN_TRAITS = [
    { id: "iron_stomach", name: "無尽蔵の胃袋", desc: "満腹度が一切減らなくなる！" },
    { id: "bomb_walker",  name: "歩く火薬庫",   desc: "歩くたび12%の確率で足元に爆発地雷を産み落とす（自分は踏まない）！" },
    { id: "gold_blood",   name: "黄金体質",     desc: "被弾時に周囲の敵へ金貨を撒き散らし反撃ダメ＋獲得両が2倍！" },
    { id: "berserk_soul", name: "修羅の剛力",   desc: "与ダメージ常時1.5倍！ただし被ダメージも1.25倍！" },
    { id: "curse_lover",  name: "呪怨愛好家",   desc: "最初から呪怨の瘴気を纏い、呪い装備の火力がさらに+50%！" },
    { id: "regen_mist",   name: "湯けむり再生", desc: "毎ターンHPの自然回復量が3倍＆状態異常を即座に治す！" }
];

// 階層ごとのカオス変異ルーレット
const FLOOR_MUTATIONS = [
    { id: "normal",   name: "通常迷宮",       desc: "標準的な異界迷宮。油断は禁物。" },
    { id: "haste",    name: "全員倍速カオス", desc: "敵も味方も全員が超スピードで動き回る！" },
    { id: "ice",      name: "氷結ツルツル床", desc: "一歩動くと壁か敵にぶつかるまで滑走する！" },
    { id: "glass",    name: "修羅・一撃必殺", desc: "敵も味方も与ダメージが3倍に跳ね上がる！" },
    { id: "minefield",name: "爆弾魔の庭",     desc: "フロア中に大量の爆発地雷罠が仕掛けられている！" },
    { id: "goldrush", name: "黄金フィーバー", desc: "千両箱と獲得ゴールドが通常の3倍出現！" },
    { id: "darkness", name: "濃霧の闇夜",     desc: "視界が周囲2マスのみに狭まる代わりに経験値2倍！" }
];

// アイテムテンプレート
const ITEM_TEMPLATES = [
    // 武器
    { key: "katana_murasame", name: "霊刀・村雨",     cat: "weapon", img: "item_katana", atk: 12, price: 350, seals: ["vamp"],   desc: "敵から精気を吸い取る呪われし妖刀。" },
    { key: "katana_sanren",   name: "三叉の妖太刀",   cat: "weapon", img: "item_katana", atk: 10, price: 420, seals: ["tri"],    desc: "前方3方向を同時に薙ぎ払う業物。" },
    { key: "katana_bakuretu", name: "紅蓮爆砕丸",     cat: "weapon", img: "item_katana", atk: 14, price: 480, seals: ["boom"],   desc: "斬りつけた敵を周囲ごと爆散させる危険な刀。" },
    { key: "katana_gold",     name: "成金小判丸",     cat: "weapon", img: "item_katana", atk: 11, price: 400, seals: ["gold"],   desc: "斬り倒した妖怪が千両箱に変わる商人の刀。" },
    { key: "katana_chaos",    name: "混沌の自爆妖刀", cat: "weapon", img: "item_katana", atk: 18, price: 520, seals: ["chaos", "dbl"], desc: "超火力だが確率で自分ごと大爆発するカオス刀。" },
    { key: "katana_pierce",   name: "鬼貫きの剛剣",   cat: "weapon", img: "item_katana", atk: 13, price: 440, seals: ["pierce"], desc: "どんな硬い装甲も紙切れのように貫く。" },

    // 盾
    { key: "shield_oni",      name: "鬼面の大盾",     cat: "shield", img: "item_shield", def: 10, price: 320, seals: ["thorn"],  desc: "受けた痛みをそのまま敵へ返す重厚な盾。" },
    { key: "shield_belly",    name: "皮張りの旅盾",   cat: "shield", img: "item_shield", def: 8,  price: 280, seals: ["hunger"], desc: "ハラヘリを半減させる風来人の定番盾。" },
    { key: "shield_thief",    name: "夜叉の泥棒盾",   cat: "shield", img: "item_shield", def: 9,  price: 450, seals: ["thief"],  desc: "泥棒手配中に倍速で逃走できる禁断の盾。" },
    { key: "shield_curse",    name: "呪怨の黒鉄盾",   cat: "shield", img: "item_shield", def: 13, price: 460, seals: ["curse"],  desc: "呪怨覚醒の瘴気を倍増させる禍々しい盾。" },

    // 食料
    { key: "onigiri_big",     name: "巨大梅おにぎり", cat: "food",   img: "item_onigiri", belly: 55, hp: 15, price: 80,  desc: "満腹度を55回復し、HPも少し回復する。" },
    { key: "onigiri_chaos",   name: "闇鍋おにぎり",   cat: "food",   img: "item_onigiri", belly: 100, chaosFood: true, price: 120, desc: "満腹度全快＋最大満腹度+5！ただし稀に混乱する。" },

    // 霊草（3F以降は未識別対象）
    { key: "herb_heal",       name: "月下癒し草",     cat: "herb",   img: "item_herb", effect: "heal",    price: 90,  desc: "HPを65回復。骸骨など不死系に投げると120浄化ダメージ！" },
    { key: "herb_power",      name: "鬼力覚醒草",     cat: "herb",   img: "item_herb", effect: "power",   price: 160, desc: "攻撃力が永続+3上昇＆最大HP+10！" },
    { key: "herb_chaos",      name: "狂乱キノコ草",   cat: "herb",   img: "item_herb", effect: "confuse", price: 110, desc: "飲むと混乱するが、敵に投げると混乱＋大ダメージ！" },
    { key: "herb_dragon",     name: "火龍の息吹草",   cat: "herb",   img: "item_herb", effect: "fire",    price: 180, desc: "前方の直線上の敵すべてに75の炎ダメージ！" },
    { key: "herb_warp",       name: "高飛び霊草",     cat: "herb",   img: "item_herb", effect: "warp",    price: 120, desc: "フロアの別部屋へ緊急ワープ！敵に投げると敵を飛ばす。" },

    // 巻物・呪符（3F以降は未識別対象）
    { key: "scroll_boom",     name: "業火滅殺の巻物", cat: "scroll", img: "item_scroll", effect: "room_dmg",  price: 220, desc: "視界内の敵全員に90ダメージ＆吹き飛ばし！" },
    { key: "scroll_map",      name: "千里眼の呪符",   cat: "scroll", img: "item_scroll", effect: "reveal",    price: 140, desc: "フロア全体の地形・敵・罠・階段をすべて暴く！" },
    { key: "scroll_uncurse",  name: "お祓いの呪符",   cat: "scroll", img: "item_scroll", effect: "uncurse",   price: 150, desc: "装備中の呪いを解き、武器と盾を+2強化する！" },
    { key: "scroll_escape",   name: "帰還の湯けむり符", cat: "scroll", img: "item_scroll", effect: "escape",  price: 250, desc: "所持品を全部持ったまま安全に温泉宿へ帰還する！" },
    { key: "scroll_chaos",    name: "大部屋カオス符", cat: "scroll", img: "item_scroll", effect: "bigroom",   price: 260, desc: "壁を破壊して周囲を吹き飛ばし、敵全員を混乱させる！" },

    // 魔導錫杖（回数制）
    { key: "staff_swap",      name: "場所替えの錫杖", cat: "staff",  img: "item_staff", effect: "swap",     charges: 5, price: 200, desc: "光弾が当たった敵や店主と位置を瞬時に入れ替える！" },
    { key: "staff_blow",      name: "吹き飛ばし錫杖", cat: "staff",  img: "item_staff", effect: "knock",    charges: 6, price: 190, desc: "敵を遥か後方へ吹き飛ばし、激突ダメージを与える！" },
    { key: "staff_thunder",   name: "雷撃滅破の錫杖", cat: "staff",  img: "item_staff", effect: "bolt",     charges: 5, price: 240, desc: "直線上の敵へ防御無視の65雷撃ダメージ！" },
    { key: "staff_frog",      name: "弱体化カオス杖", cat: "staff",  img: "item_staff", effect: "weaken",   charges: 4, price: 230, desc: "当たった強敵のHPを半分にし、鈍足＋混乱にする！" },

    // 壺・罠アイテム
    { key: "pot_synth",       name: "合成の壺",       cat: "pot",    img: "item_pot",   price: 300, desc: "ダンジョン内で同種の武器・盾を合体し印を重ねる！" },
    { key: "item_mine",       name: "引抜いた爆発地雷", cat: "mine", img: "trap_mine",  price: 150, desc: "敵に投げつけると周囲3×3に95大爆発ダメージ！" }
];

// 未識別用の仮名プール
const UNID_HERB_NAMES = ["怪しい紫の霊草", "光る青い根草", "煙を吹く毒々しい草", "甘い香りの紅草", "脈打つ異界草"];
const UNID_SCROLL_NAMES = ["読めない血文字の巻物", "焦げた古文書", "鈴の付いた呪符", "光る金箔の巻物", "濡れた湯けむり符"];

// モンスター定義
const MONSTER_DEFS = {
    tanuki: {
        key: "tanuki", name: "化け狸", img: "mob_tanuki",
        hp: 34, atk: 10, def: 2, exp: 18, gold: 28,
        undead: false, speed: 1, trick: "steal_gold"
    },
    skeleton: {
        key: "skeleton", name: "呪いの骸骨武者", img: "mob_skeleton",
        hp: 62, atk: 17, def: 5, exp: 42, gold: 55,
        undead: true, speed: 1, trick: "curse_hit"
    },
    raijin: {
        key: "raijin", name: "【深層ボス】雷神鬼", img: "boss_raijin",
        hp: 260, atk: 32, def: 9, exp: 280, gold: 400,
        undead: false, speed: 1, isBoss: true, trick: "thunder_aoe"
    },
    shopkeeper: {
        key: "shopkeeper", name: "迷宮の鬼強い店主", img: "npc_shopkeeper",
        hp: 480, atk: 58, def: 16, exp: 500, gold: 800,
        undead: false, speed: 2, isShopkeeper: true, trick: "abacus_smash"
    }
};

// 罠定義
const TRAP_DEFS = [
    { id: "mine",    name: "爆発地雷罠",   img: "trap_mine", desc: "踏むと周囲3×3に大爆発！引っこ抜いて投げられる" },
    { id: "spin",    name: "回転混乱罠",   img: "trap_mine", desc: "踏むと5ターン混乱状態になる" },
    { id: "warp",    name: "異界ワープ罠", img: "trap_mine", desc: "踏むと別部屋へ強制転移" },
    { id: "hunger",  name: "ハラヘリ罠",   img: "trap_mine", desc: "満腹度が25一気に減る" }
];
