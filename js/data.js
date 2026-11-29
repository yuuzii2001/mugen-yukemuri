/* =====================================================================
 * MUGEN YUKEMURI v1.0 - データベース定義
 * ===================================================================== */
const ITEMS_DB = {
    weapon_katana: { name: "霊刀・村雨", type: "weapon", atk: 12, rarity: 2, icon: "⚔️", desc: "霊力を纏った呪いの妖刀。敵に確率で麻痺付与。" },
    weapon_magus: { name: "破魔の錫杖", type: "weapon", atk: 8, rarity: 1, icon: "🪄", desc: "遠隔の敵へ霊撃弾を放つ錫杖。" },
    shield_oni: { name: "鬼面の大盾", type: "shield", def: 10, rarity: 2, icon: "🛡️", desc: "鬼の面が刻まれた重厚な大盾。物理ダメージ軽減。" },
    food_onigiri: { name: "特大梅おにぎり", type: "food", val: 50, rarity: 0, icon: "🍙", desc: "満腹度を50回復し、HPも少し回復する。" },
    herb_heal: { name: "月下草", type: "medicine", hpHeal: 60, rarity: 0, icon: "🌿", desc: "飲むとHPが60回復する神秘の薬草。" },
    scroll_warp: { name: "瞬動の呪符", type: "scroll", rarity: 1, icon: "📜", desc: "読んだ瞬間、フロア内のランダムな場所へ瞬間移動する。" },
    pot_synth: { name: "合成の壺[4]", type: "pot", capacity: 4, rarity: 3, icon: "🏺", desc: "中に入れた武器と別の武器の印を合成できる神秘の壺。" }
};

const MONSTERS_DB = {
    tanuki: { name: "化け狸", hp: 35, atk: 12, exp: 15, ai: "wander", icon: "狸" },
    skeleton: { name: "呪いの骸骨武者", hp: 65, atk: 22, exp: 40, ai: "chase", icon: "骸" },
    raijin: { name: "雷神鬼", hp: 450, atk: 55, exp: 500, ai: "boss", icon: "雷" }
};
