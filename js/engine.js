/* =====================================================================
 * MUGEN YUKEMURI v2.0 - アカウント管理・拠点・カオス迷宮エンジン
 * ===================================================================== */

const AccountMgr = {
    KEY: "mugen_yukemuri_accounts_v2",
    SAVE_PREFIX: "mugen_yukemuri_save_v2_",
    currentId: null,

    hash(s) {
        if (!s) return "";
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
        return "my_" + (h >>> 0).toString(16);
    },
    norm(name) { return name.trim().toLowerCase().replace(/\s+/g, "_"); },
    getAll() { try { return JSON.parse(localStorage.getItem(this.KEY) || "{}"); } catch { return {}; } },
    saveAll(obj) { localStorage.setItem(this.KEY, JSON.stringify(obj)); },
    err(msg) { const el = document.getElementById("auth-err"); el.innerText = msg; el.classList.remove("hidden"); },
    clearErr() { document.getElementById("auth-err").classList.add("hidden"); },

    register() {
        this.clearErr();
        const name = document.getElementById("auth-user").value.trim();
        const pass = document.getElementById("auth-pass").value;
        if (!name) return this.err("⚠️ 風来人名を入力してくれ！");
        const id = this.norm(name);
        const all = this.getAll();
        if (all[id]) return this.err("⚠️ その名前は登録済みだ！「宿へ入る」を押してくれ。");
        all[id] = { id, displayName: name, passHash: this.hash(pass), bestFloor: 0, gold: 300, lastPlayed: Date.now() };
        this.saveAll(all);
        this.enter(id, true);
    },

    login() {
        this.clearErr();
        const name = document.getElementById("auth-user").value.trim();
        const pass = document.getElementById("auth-pass").value;
        if (!name) return this.err("⚠️ 名前を入力するか、一覧から選んでくれ！");
        const id = this.norm(name);
        const acc = this.getAll()[id];
        if (!acc) return this.err("⚠️ アカウントが見つからないぞ！「新規作成」を押そう。");
        if (acc.passHash && acc.passHash !== this.hash(pass)) return this.err("🔒 パスコードが違うぞ！");
        this.enter(id, false);
    },

    quickPick(id) {
        const acc = this.getAll()[id];
        if (!acc) return;
        this.clearErr();
        document.getElementById("auth-user").value = acc.displayName;
        document.getElementById("auth-pass").value = "";
        if (!acc.passHash) this.enter(id, false);
        else {
            document.getElementById("auth-pass").focus();
            UI.toast(`🔒 [${acc.displayName}] のパスコードを入力してくれ`, "amber");
        }
    },

    enter(id, isNew) {
        const all = this.getAll();
        this.currentId = id;
        all[id].lastPlayed = Date.now();
        this.saveAll(all);
        Engine.bootAccount(all[id], isNew);
    },

    updateMeta(bestFloor, gold) {
        if (!this.currentId) return;
        const all = this.getAll();
        if (!all[this.currentId]) return;
        all[this.currentId].bestFloor = bestFloor;
        all[this.currentId].gold = gold;
        all[this.currentId].lastPlayed = Date.now();
        this.saveAll(all);
    },

    logout() {
        Engine.save(false);
        this.currentId = null;
        UI.showScreen("title");
        document.getElementById("auth-pass").value = "";
        this.renderList();
        UI.toast("💾 宿データを保存してログアウトした！", "emerald");
    },

    deleteCurrent() {
        if (!this.currentId) return;
        const acc = this.getAll()[this.currentId];
        const name = acc ? acc.displayName : this.currentId;
        if (!confirm(`風来人【${name}】のデータを完全に削除するか？`)) return;
        const all = this.getAll();
        delete all[this.currentId];
        this.saveAll(all);
        localStorage.removeItem(this.SAVE_PREFIX + this.currentId);
        this.currentId = null;
        UI.toggleModal("save-modal", false);
        UI.showScreen("title");
        this.renderList();
        UI.toast(`🗑️ 【${name}】を削除した。`, "rose");
    },

    renderList() {
        const box = document.getElementById("acc-list");
        const cnt = document.getElementById("acc-count");
        const list = Object.values(this.getAll()).sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0));
        cnt.innerText = `${list.length}件`;
        if (list.length === 0) {
            box.innerHTML = `<div class="text-center py-8 text-[11px] text-slate-500">まだ宿泊客がいません。<br>左から「新規作成」しよう！</div>`;
            return;
        }
        box.innerHTML = list.map(a => `
            <button onclick="AccountMgr.quickPick('${a.id}')" class="w-full p-2.5 rounded-xl bg-[#181126] hover:bg-[#271b3d] border border-purple-900/60 hover:border-amber-400 text-left flex justify-between items-center transition">
                <div class="min-w-0">
                    <div class="font-black text-xs text-white truncate">${a.passHash ? "🔒" : "🦊"} ${a.displayName}</div>
                    <div class="text-[10px] text-slate-400 mt-0.5">最深 ${a.bestFloor || 0}F · ${a.gold || 0}両</div>
                </div>
                <span class="text-[10px] font-black text-cyan-300 shrink-0">${a.passHash ? "選択 ➔" : "即入室 ➔"}</span>
            </button>
        `).join("");
    }
};

function makeItemInstance(key, plus = 0, extraSeals = [], cursed = false) {
    const tpl = ITEM_TEMPLATES.find(t => t.key === key) || ITEM_TEMPLATES[0];
    const item = {
        uid: Math.random().toString(36).slice(2, 10),
        key: tpl.key,
        name: tpl.name,
        cat: tpl.cat,
        img: tpl.img,
        price: tpl.price,
        desc: tpl.desc,
        plus: plus || 0,
        seals: Array.from(new Set([...(tpl.seals || []), ...extraSeals])),
        cursed: !!cursed
    };
    if (tpl.atk !== undefined) item.atk = tpl.atk;
    if (tpl.def !== undefined) item.def = tpl.def;
    if (tpl.belly !== undefined) item.belly = tpl.belly;
    if (tpl.hp !== undefined) item.hp = tpl.hp;
    if (tpl.chaosFood) item.chaosFood = true;
    if (tpl.effect) item.effect = tpl.effect;
    if (tpl.charges !== undefined) item.charges = tpl.charges;
    return item;
}

const Engine = {
    profile: null, // 永続データ（拠点・倉庫・所持金・装備・持ち物・温泉体質・最深記録）
    run: null,     // ダンジョン探索中ステート
    inDungeon: false,
    forgeBaseUid: null,
    forgeMatUid: null,

    createFreshProfile(name) {
        const w = makeItemInstance("katana_murasame", 1, [], false);
        const sh = makeItemInstance("shield_oni", 1, [], false);
        return {
            name,
            gold: 300,
            bestFloor: 0,
            totalKills: 0,
            onsenTrait: null,
            onsenFreeUsed: false,
            weaponUid: w.uid,
            shieldUid: sh.uid,
            inventory: [
                w,
                sh,
                makeItemInstance("onigiri_big"),
                makeItemInstance("herb_heal"),
                makeItemInstance("scroll_boom"),
                makeItemInstance("staff_swap"),
                makeItemInstance("pot_synth")
            ],
            warehouse: [
                makeItemInstance("katana_sanren", 0, [], false),
                makeItemInstance("scroll_escape")
            ]
        };
    },

    bootAccount(acc, isNew) {
        SFX.init();
        Assets.loadAll();
        this.profile = this.createFreshProfile(acc.displayName);
        if (!isNew) this.load();
        this.profile.name = acc.displayName;
        this.inDungeon = false;
        this.run = null;
        this.enterHub();
    },

    enterHub() {
        this.inDungeon = false;
        this.run = null;
        UI.showScreen("hub");
        UI.refreshHub();
        this.save(false);
    },

    /* ---------------- 拠点機能：カオス温泉 / 倉庫 / 合成釜 / 仕入れ ---------------- */
    batheOnsen() {
        const p = this.profile;
        const cost = p.onsenFreeUsed ? 50 : 0;
        if (p.gold < cost) {
            SFX.alert(); UI.toast("⚠️ 入浴料の50両が足りないぞ！", "rose"); return;
        }
        p.gold -= cost;
        p.onsenFreeUsed = true;
        const pool = ONSEN_TRAITS.filter(t => !p.onsenTrait || t.id !== p.onsenTrait.id);
        p.onsenTrait = pool[Math.floor(Math.random() * pool.length)];
        SFX.buff();
        UI.toast(`♨️ 温泉体質【${p.onsenTrait.name}】が宿った！`, "cyan");
        document.getElementById("talk-okami").innerText = `「まあ素敵♪『${p.onsenTrait.name}』の霊気が馴染みましたね。迷宮でもきっと役立ちますよ！」`;
        UI.refreshHub();
        UI.openOnsenModal();
        this.save(false);
    },

    moveToWarehouse(uid) {
        const p = this.profile;
        if (p.warehouse.length >= 30) { UI.toast("⚠️ 倉庫がいっぱいだ(30/30)！", "rose"); return; }
        const idx = p.inventory.findIndex(x => x.uid === uid);
        if (idx === -1) return;
        const item = p.inventory[idx];
        if (item.cursed && (p.weaponUid === uid || p.shieldUid === uid)) {
            SFX.alert(); UI.toast("🔥 呪われた装備は外せない！紅蓮にお祓いしてもらえ！", "rose"); return;
        }
        if (p.weaponUid === uid) p.weaponUid = null;
        if (p.shieldUid === uid) p.shieldUid = null;
        p.inventory.splice(idx, 1);
        p.warehouse.push(item);
        SFX.step();
        UI.refreshHub();
        UI.openWarehouseModal();
        this.save(false);
    },

    moveToInventory(uid) {
        const p = this.profile;
        if (p.inventory.length >= 20) { UI.toast("⚠️ 手持ちがいっぱいだ(20/20)！", "rose"); return; }
        const idx = p.warehouse.findIndex(x => x.uid === uid);
        if (idx === -1) return;
        const item = p.warehouse.splice(idx, 1)[0];
        p.inventory.push(item);
        SFX.step();
        UI.refreshHub();
        UI.openWarehouseModal();
        this.save(false);
    },

    selectForgeItem(uid) {
        if (this.forgeBaseUid === uid) { this.forgeBaseUid = null; this.forgeMatUid = null; }
        else if (!this.forgeBaseUid) { this.forgeBaseUid = uid; }
        else if (this.forgeMatUid === uid) { this.forgeMatUid = null; }
        else {
            const base = this.profile.inventory.find(x => x.uid === this.forgeBaseUid);
            const mat = this.profile.inventory.find(x => x.uid === uid);
            if (!base || !mat || base.cat !== mat.cat) {
                UI.toast("⚠️ 同じ種類（武器＋武器 / 盾＋盾）を選んでくれ！", "rose");
                return;
            }
            this.forgeMatUid = uid;
        }
        UI.renderForgeModal();
    },

    executeHubSynth() {
        const p = this.profile;
        if (!this.forgeBaseUid || !this.forgeMatUid) return;
        if (p.gold < 100) { SFX.alert(); UI.toast("⚠️ 合成費用100両が足りないぞ！", "rose"); return; }
        const base = p.inventory.find(x => x.uid === this.forgeBaseUid);
        const matIdx = p.inventory.findIndex(x => x.uid === this.forgeMatUid);
        if (!base || matIdx === -1) return;
        const mat = p.inventory[matIdx];
        if (base.cat !== mat.cat) return;

        p.gold -= 100;
        base.plus += (mat.plus || 0) + 1;
        base.seals = Array.from(new Set([...(base.seals || []), ...(mat.seals || [])]));
        if (mat.cursed) base.cursed = true;
        if (p.weaponUid === mat.uid) p.weaponUid = base.uid;
        if (p.shieldUid === mat.uid) p.shieldUid = base.uid;
        p.inventory.splice(matIdx, 1);

        this.forgeBaseUid = null;
        this.forgeMatUid = null;
        SFX.levelUp();
        UI.toast(`🔥 無限印合成成功！【${this.getItemDisplayName(base, false)}】誕生！`, "amber");
        document.getElementById("talk-guren").innerText = `「カンッ！最高にヤバい印が宿ったぜ！こいつで迷宮の妖怪どもをぶった斬ってこい！」`;
        UI.refreshHub();
        UI.renderForgeModal();
        this.save(false);
    },

    uncurseAllHub() {
        const p = this.profile;
        const cursedList = p.inventory.filter(x => x.cursed);
        if (cursedList.length === 0) { UI.toast("✨ 呪われた装備は持っていないぞ！", "cyan"); return; }
        if (p.gold < 50) { SFX.alert(); UI.toast("⚠️ お祓い代50両が足りないぞ！", "rose"); return; }
        p.gold -= 50;
        cursedList.forEach(x => x.cursed = false);
        SFX.buff();
        UI.toast(`✨ ${cursedList.length}個の装備の呪いを解いた！`, "emerald");
        UI.refreshHub();
        UI.renderForgeModal();
        this.save(false);
    },

    buyHubShopItem(key, price) {
        const p = this.profile;
        if (p.gold < price) { SFX.alert(); UI.toast("⚠️ 両が足りないぞ！", "rose"); return; }
        if (p.inventory.length >= 20) { SFX.alert(); UI.toast("⚠️ 手持ちがいっぱいだ！", "rose"); return; }
        p.gold -= price;
        p.inventory.push(makeItemInstance(key));
        SFX.coin();
        UI.toast(`🛒 購入した！`, "emerald");
        UI.refreshHub();
        UI.openShopHubModal();
        this.save(false);
    },

    /* ---------------- ランダムアイテム生成＆未識別 ---------------- */
    rollRandomItem(floor, isShop = false) {
        const r = Math.random();
        let cat = "herb";
        if (r < 0.22) cat = "weapon";
        else if (r < 0.40) cat = "shield";
        else if (r < 0.54) cat = "food";
        else if (r < 0.72) cat = "herb";
        else if (r < 0.86) cat = "scroll";
        else if (r < 0.95) cat = "staff";
        else cat = "pot";

        const candidates = ITEM_TEMPLATES.filter(t => t.cat === cat);
        const tpl = candidates[Math.floor(Math.random() * candidates.length)];
        const plus = (cat === "weapon" || cat === "shield")
            ? Math.floor(Math.random() * (2 + Math.floor(floor / 2)))
            : 0;
        const cursed = (cat === "weapon" || cat === "shield") && !isShop && Math.random() < 0.22;
        return makeItemInstance(tpl.key, plus, [], cursed);
    },

    isItemIdentified(item) {
        if (!this.run || !this.inDungeon) return true;
        if (item.cat !== "herb" && item.cat !== "scroll") return true;
        if (this.run.floor < 3 && !this.run.hardcoreUnid) return true;
        return !!this.run.identified[item.key];
    },

    getItemDisplayName(item, respectUnid = true) {
        if (respectUnid && !this.isItemIdentified(item)) {
            return `【未識別】${this.run.fakeNames[item.key] || "謎の道具"}`;
        }
        let s = item.name;
        if (item.plus > 0) s += `+${item.plus}`;
        if (item.charges !== undefined) s += `[${item.charges}]`;
        if (item.cursed) s = `[呪]${s}`;
        return s;
    },

    getItemSealsText(item) {
        if (!item || !item.seals || item.seals.length === 0) return "";
        return item.seals.map(id => `[${SEALS_DB[id] ? SEALS_DB[id].code : id}]`).join("");
    },

    /* ---------------- ダンジョン出撃＆階層セットアップ ---------------- */
    startDungeonRun(barehandedMode = false) {
        const p = this.profile;
        if (barehandedMode) {
            // 持ち物を倉庫へ一時退避（入らない分はそのまま警告）
            while (p.inventory.length > 0 && p.warehouse.length < 30) {
                const it = p.inventory.pop();
                if (it.uid === p.weaponUid) p.weaponUid = null;
                if (it.uid === p.shieldUid) p.shieldUid = null;
                p.warehouse.push(it);
            }
            if (p.inventory.length === 0) {
                p.inventory.push(makeItemInstance("onigiri_big"));
            }
        }

        // 未識別シャッフルマップ構築
        const fakeNames = {};
        const herbs = ITEM_TEMPLATES.filter(t => t.cat === "herb");
        const scrolls = ITEM_TEMPLATES.filter(t => t.cat === "scroll");
        const shHerb = [...UNID_HERB_NAMES].sort(() => 0.5 - Math.random());
        const shScroll = [...UNID_SCROLL_NAMES].sort(() => 0.5 - Math.random());
        herbs.forEach((h, i) => fakeNames[h.key] = shHerb[i % shHerb.length]);
        scrolls.forEach((sc, i) => fakeNames[sc.key] = shScroll[i % shScroll.length]);

        this.run = {
            floor: 1,
            lv: 1,
            exp: 0,
            nextExp: 35,
            hp: 100,
            maxHp: 100,
            belly: 100,
            maxBelly: 100,
            baseAtk: 8,
            baseDef: 2,
            dir: { dx: 0, dy: 1 },
            confused: 0,
            hasted: 0,
            thiefMode: false,
            debt: 0,
            turns: 0,
            killsThisRun: 0,
            hardcoreUnid: barehandedMode,
            identified: {},
            fakeNames,
            mutation: FLOOR_MUTATIONS[0],
            mapData: null,
            revealed: null,
            visible: null,
            effects: [],
            floats: [],
            shake: 0,
            dead: false
        };

        this.inDungeon = true;
        this.profile.onsenFreeUsed = false; // 次の帰還後にまた初回無料
        document.getElementById("game-log").innerHTML = "";
        UI.showScreen("dungeon");
        this.setupFloor(1);
    },

    setupFloor(floorNum) {
        const r = this.run;
        r.floor = floorNum;
        r.thiefMode = false;
        r.debt = 0;
        r.effects = [];
        r.floats = [];
        if (floorNum > this.profile.bestFloor) {
            this.profile.bestFloor = floorNum;
            this.save(false);
        }

        // カオス変異ルーレット（1Fは通常、2F以降は高確率で変異！）
        if (floorNum === 1) {
            r.mutation = FLOOR_MUTATIONS[0];
        } else {
            r.mutation = Math.random() < 0.72
                ? FLOOR_MUTATIONS[1 + Math.floor(Math.random() * (FLOOR_MUTATIONS.length - 1))]
                : FLOOR_MUTATIONS[0];
        }

        r.mapData = MapGen.generate(floorNum, r.mutation.id);
        r.px = r.mapData.px;
        r.py = r.mapData.py;
        r.revealed = Array.from({ length: MapGen.height }, () => Array(MapGen.width).fill(false));
        r.visible = Array.from({ length: MapGen.height }, () => Array(MapGen.width).fill(false));

        this.updateVision();

        UI.log(`=== 🌀 第 ${floorNum} 階層へ到達 ===`, "text-amber-300 font-black");
        UI.log(`🎲 フロア変異：【${r.mutation.name}】${r.mutation.desc}`, "text-rose-300");

        if (floorNum % 5 === 0) {
            SFX.boss();
            UI.showCutin("assets/img/boss_raijin.jpg", "BOSS ENCOUNTER", `第${floorNum}層 雷神鬼 降臨！`, "階段部屋に深層ボスが待ち構えている！");
        } else {
            SFX.stairs();
        }

        UI.refreshDungeonHUD();
        // Canvasの0x0防止：必ずサイズ再計算してから描画！
        DungeonCanvas.ensureSizeAndRender();
    },

    /* ---------------- 視界計算（シレン方式：部屋内全体＋通路周囲2マス） ---------------- */
    updateVision() {
        const r = this.run;
        const m = r.mapData;
        for (let y = 0; y < MapGen.height; y++) {
            for (let x = 0; x < MapGen.width; x++) r.visible[y][x] = false;
        }

        const isDark = r.mutation.id === "darkness";
        const curRoomId = m.roomGrid[r.py][r.px];

        if (curRoomId !== -1 && !isDark) {
            const rm = m.rooms[curRoomId];
            for (let y = Math.max(0, rm.y - 1); y <= Math.min(MapGen.height - 1, rm.y + rm.h); y++) {
                for (let x = Math.max(0, rm.x - 1); x <= Math.min(MapGen.width - 1, rm.x + rm.w); x++) {
                    r.visible[y][x] = true;
                    r.revealed[y][x] = true;
                }
            }
            // モンスターハウス突入イベント！
            if (rm.isMonsterHouse && !m.mhTriggered) {
                m.mhTriggered = true;
                SFX.boss();
                UI.showCutin("assets/img/mob_skeleton.jpg", "MONSTER HOUSE!!", "👹 モンスタアハウスだ！！", "部屋中に妖怪と秘宝がひしめいている！");
                UI.log("🚨 なんと！モンスターハウスに踏み込んでしまった！！", "text-rose-400 font-black");
            }
        }

        const rad = isDark ? 2 : 2;
        for (let dy = -rad; dy <= rad; dy++) {
            for (let dx = -rad; dx <= rad; dx++) {
                const nx = r.px + dx, ny = r.py + dy;
                if (nx >= 0 && nx < MapGen.width && ny >= 0 && ny < MapGen.height) {
                    r.visible[ny][nx] = true;
                    r.revealed[ny][nx] = true;
                }
            }
        }
    },

    /* ---------------- 装備・ステータス・呪怨覚醒 ---------------- */
    getEquippedWeapon() {
        return this.profile.inventory.find(x => x.uid === this.profile.weaponUid) || null;
    },
    getEquippedShield() {
        return this.profile.inventory.find(x => x.uid === this.profile.shieldUid) || null;
    },
    isCurseAwakened() {
        const w = this.getEquippedWeapon(), s = this.getEquippedShield();
        return (w && w.cursed) || (s && s.cursed);
    },
    hasSeal(sealId) {
        const w = this.getEquippedWeapon(), s = this.getEquippedShield();
        return (w && w.seals && w.seals.includes(sealId)) || (s && s.seals && s.seals.includes(sealId));
    },
    getPlayerAtk() {
        const w = this.getEquippedWeapon();
        let atk = this.run.baseAtk + (this.run.lv - 1) * 3 + (w ? (w.atk + (w.plus || 0) * 2) : 0);
        if (this.isCurseAwakened()) {
            atk = Math.floor(atk * (this.profile.onsenTrait && this.profile.onsenTrait.id === "curse_lover" ? 3.0 : 2.5));
        }
        if (this.profile.onsenTrait && this.profile.onsenTrait.id === "berserk_soul") atk = Math.floor(atk * 1.5);
        if (this.run.mutation.id === "glass") atk *= 3;
        return atk;
    },
    getPlayerDef() {
        const s = this.getEquippedShield();
        return this.run.baseDef + Math.floor((this.run.lv - 1) * 1.5) + (s ? (s.def + (s.plus || 0) * 2) : 0);
    },

    /* ---------------- プレイヤー操作（移動・攻撃・掴み投げ・足元） ---------------- */
    playerMove(dx, dy) {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        const r = this.run;

        // 混乱中はランダム方向！
        if (r.confused > 0) {
            const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
            const pick = dirs[Math.floor(Math.random() * dirs.length)];
            dx = pick[0]; dy = pick[1];
            UI.log("💫 混乱してフラフラと動いた！", "text-purple-300");
        }
        r.dir = { dx, dy };

        const m = r.mapData;
        const stepOnce = (cdx, cdy) => {
            const nx = r.px + cdx, ny = r.py + cdy;
            if (nx < 0 || nx >= MapGen.width || ny < 0 || ny >= MapGen.height) return "wall";
            if (m.grid[ny][nx] === 0) return "wall";

            const mob = m.monsters.find(e => e.x === nx && e.y === ny && e.hp > 0);
            if (mob) {
                if (mob.isShopkeeper && !mob.hostile) {
                    this.interactShopkeeper(mob);
                    return "interact";
                }
                this.attackDirection(cdx, cdy);
                return "attack";
            }

            const prevRoom = m.roomGrid[r.py][r.px];
            r.px = nx; r.py = ny;
            const nextRoom = m.roomGrid[r.py][r.px];

            // 歩く火薬庫体質：12%で味方地雷を設置！
            if (this.profile.onsenTrait && this.profile.onsenTrait.id === "bomb_walker" && Math.random() < 0.12) {
                if (!m.traps.some(t => t.x === r.px && t.y === r.py)) {
                    m.traps.push({ id: Math.random().toString(36).slice(2,8), x: r.px, y: r.py, type: "mine", name: "自家製地雷", visible: true, friendly: true });
                    UI.log("💣 温泉体質で足元に自家製地雷を産み落とした！", "text-amber-300");
                }
            }

            // 未払いのまま店の外に出たら「泥棒」発動！！
            if (prevRoom === m.shopRoomId && nextRoom !== m.shopRoomId && r.debt > 0 && !r.thiefMode) {
                this.triggerThiefMode();
            }

            // 千両箱自動回収
            const cIdx = m.chests.findIndex(c => c.x === r.px && c.y === r.py);
            if (cIdx !== -1) {
                const ch = m.chests.splice(cIdx, 1)[0];
                const g = ch.gold * (this.profile.onsenTrait && this.profile.onsenTrait.id === "gold_blood" ? 2 : 1);
                this.profile.gold += g;
                SFX.coin();
                this.spawnFloat(r.px, r.py, `+${g}両`, "#fde047");
                UI.log(`💰 千両箱を開け ${g}両 を手に入れた！`, "text-yellow-300 font-bold");
            }

            // アイテム自動拾い（満杯なら足元通知）
            const iIdx = m.groundItems.findIndex(g => g.x === r.px && g.y === r.py);
            if (iIdx !== -1) {
                const gi = m.groundItems[iIdx];
                if (this.profile.inventory.length < 20) {
                    m.groundItems.splice(iIdx, 1);
                    if (gi.item.forSale) {
                        r.debt += gi.item.salePrice;
                        UI.log(`🛒 商品【${this.getItemDisplayName(gi.item)}】(${gi.item.salePrice}両) を手に取った！`, "text-amber-300");
                    } else {
                        UI.log(`🎒 【${this.getItemDisplayName(gi.item)}】を拾った！`, "text-cyan-300");
                    }
                    this.profile.inventory.push(gi.item);
                    SFX.pickup();
                } else {
                    UI.log(`⚠️ 持ち物が満杯で【${this.getItemDisplayName(gi.item)}】の上に乗った。`, "text-amber-400");
                }
            }

            // 罠判定（味方地雷は踏まない）
            const trap = m.traps.find(t => t.x === r.px && t.y === r.py && !t.friendly);
            if (trap) {
                trap.visible = true;
                this.triggerTrapOnPlayer(trap);
            }

            if (m.grid[r.py][r.px] === 3) {
                UI.log("🌀 足元に次の階層への階段がある！", "text-cyan-300 font-black");
            }
            return "moved";
        };

        const res = stepOnce(dx, dy);
        if (res === "wall") {
            SFX.bump();
            UI.refreshDungeonHUD();
            DungeonCanvas.render();
            return;
        }

        // 氷結ツルツル床変異：滑走する！
        if (res === "moved" && r.mutation.id === "ice") {
            let slides = 0;
            while (slides++ < 12 && !r.dead) {
                const nx = r.px + dx, ny = r.py + dy;
                if (m.grid[ny][nx] === 0 || m.monsters.some(e => e.x === nx && e.y === ny && e.hp > 0)) break;
                if (m.grid[r.py][r.px] === 3) break;
                if (stepOnce(dx, dy) !== "moved") break;
            }
        }

        if (res === "moved") SFX.step();
        this.updateVision();
        if (res !== "interact") this.endPlayerTurn();
        else { UI.refreshDungeonHUD(); DungeonCanvas.render(); }
    },

    playerWait() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.endPlayerTurn();
    },

    playerActionFront() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        const r = this.run, m = r.mapData;
        if (m.grid[r.py][r.px] === 3) {
            this.descendStairs();
            return;
        }
        const tx = r.px + r.dir.dx, ty = r.py + r.dir.dy;
        const mob = m.monsters.find(e => e.x === tx && e.y === ty && e.hp > 0);
        if (mob && mob.isShopkeeper && !mob.hostile) {
            this.interactShopkeeper(mob);
            return;
        }
        this.attackDirection(r.dir.dx, r.dir.dy);
        this.endPlayerTurn();
    },

    // 足元の階段 / 罠引っこ抜き / アイテム拾い
    playerFootAction() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        const r = this.run, m = r.mapData;
        if (m.grid[r.py][r.px] === 3) {
            this.descendStairs();
            return;
        }
        const tIdx = m.traps.findIndex(t => t.x === r.px && t.y === r.py && t.visible);
        if (tIdx !== -1) {
            if (this.profile.inventory.length >= 20) {
                UI.toast("⚠️ 持ち物が満杯で罠を引っこ抜けない！", "rose"); return;
            }
            const tr = m.traps.splice(tIdx, 1)[0];
            this.profile.inventory.push(makeItemInstance("item_mine"));
            SFX.pickup();
            UI.log(`💥 【${tr.name}】を床から引っこ抜き、投擲用爆弾として回収した！`, "text-amber-300 font-bold");
            this.endPlayerTurn();
            return;
        }
        const iIdx = m.groundItems.findIndex(g => g.x === r.px && g.y === r.py);
        if (iIdx !== -1) {
            if (this.profile.inventory.length >= 20) {
                UI.toast("⚠️ 持ち物が満杯だ！何か捨てるか使おう", "rose"); return;
            }
            const gi = m.groundItems.splice(iIdx, 1)[0];
            this.profile.inventory.push(gi.item);
            SFX.pickup();
            UI.log(`🎒 足元の【${this.getItemDisplayName(gi.item)}】を拾った！`, "text-cyan-300");
            this.endPlayerTurn();
            return;
        }
        UI.toast("👣 足元には何もないぞ", "amber");
    },

    // カオス物理：「掴み投げ」（目の前の敵や店主を掴んで遠くへ投げ飛ばす！）
    playerGrabThrow() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        const r = this.run, m = r.mapData;
        const tx = r.px + r.dir.dx, ty = r.py + r.dir.dy;
        let target = m.monsters.find(e => e.x === tx && e.y === ty && e.hp > 0);
        if (!target) {
            // 隣接8マスのどこかにいれば自動でそっちを掴む親切仕様
            target = m.monsters.find(e => e.hp > 0 && Math.abs(e.x - r.px) <= 1 && Math.abs(e.y - r.py) <= 1);
            if (target) {
                r.dir = { dx: Math.sign(target.x - r.px), dy: Math.sign(target.y - r.py) };
            }
        }
        if (!target) {
            // 足元に罠があれば引っこ抜く
            if (m.traps.some(t => t.x === r.px && t.y === r.py && t.visible)) {
                this.playerFootAction();
                return;
            }
            UI.toast("💥 隣接マスに掴める敵や店主がいない！", "amber");
            return;
        }

        if (target.isShopkeeper && !target.hostile) {
            this.triggerThiefMode();
        }

        const dx = r.dir.dx, dy = r.dir.dy;
        let cx = target.x, cy = target.y;
        let collidedMob = null;
        for (let step = 0; step < 7; step++) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || nx >= MapGen.width || ny < 0 || ny >= MapGen.height || m.grid[ny][nx] === 0) break;
            const other = m.monsters.find(e => e.id !== target.id && e.x === nx && e.y === ny && e.hp > 0);
            if (other) { collidedMob = other; break; }
            cx = nx; cy = ny;
        }

        target.x = cx; target.y = cy;
        target.stunned = 2;
        SFX.boom();
        r.shake = 0.25;
        const slamDmg = Math.floor(24 + this.getPlayerAtk() * 0.9);
        UI.log(`💥 ${target.name} を豪快に掴んで投げ飛ばした！（${slamDmg}ダメージ＋2T気絶）`, "text-fuchsia-300 font-black");
        this.damageMonster(target, slamDmg, true);
        if (collidedMob) {
            UI.log(`🎳 吹き飛んだ ${target.name} が ${collidedMob.name} に激突！！`, "text-amber-300 font-black");
            this.damageMonster(collidedMob, slamDmg, true);
        }
        // 着地点に地雷罠があれば起爆！
        const hitTrap = m.traps.find(t => t.x === cx && t.y === cy);
        if (hitTrap && hitTrap.type === "mine") {
            m.traps = m.traps.filter(t => t.id !== hitTrap.id);
            this.triggerExplosion(cx, cy, 85, false);
        }
        this.endPlayerTurn();
    },

    attackDirection(dx, dy) {
        const r = this.run, m = r.mapData;
        const targets = [];

        const dirs = [[dx, dy]];
        if (this.hasSeal("tri")) {
            // 前方3方向斬り！
            if (dx === 0) { dirs.push([-1, dy], [1, dy]); }
            else if (dy === 0) { dirs.push([dx, -1], [dx, 1]); }
            else { dirs.push([dx, 0], [0, dy]); }
        }

        for (const [ax, ay] of dirs) {
            const tx = r.px + ax, ty = r.py + ay;
            r.effects.push({ kind: "slash", x: tx, y: ty, life: 0.22, maxLife: 0.22, color: this.isCurseAwakened() ? "#c084fc" : "#fbbf24" });
            const mob = m.monsters.find(e => e.x === tx && e.y === ty && e.hp > 0);
            if (mob && !targets.includes(mob)) targets.push(mob);
        }

        if (targets.length === 0) {
            SFX.slash();
            return;
        }

        const strikes = (this.hasSeal("dbl") && Math.random() < 0.35) ? 2 : 1;
        if (strikes === 2) UI.log("⚡ [倍] 二連撃が発動！", "text-cyan-300 font-bold");

        for (let s = 0; s < strikes; s++) {
            for (const mob of targets) {
                if (mob.hp <= 0) continue;
                if (mob.isShopkeeper && !mob.hostile) this.triggerThiefMode();

                const atk = this.getPlayerAtk();
                const def = this.hasSeal("pierce") ? 0 : mob.def;
                const dmg = Math.max(2, Math.floor((atk - def * 0.5) * (0.9 + Math.random() * 0.2)));
                SFX.hit();
                this.damageMonster(mob, dmg, false);

                if (this.hasSeal("vamp")) {
                    const heal = Math.max(2, Math.floor(dmg * 0.25));
                    r.hp = Math.min(r.maxHp, r.hp + heal);
                    this.spawnFloat(r.px, r.py, `+${heal}`, "#34d399");
                }
                if (this.hasSeal("boom") && Math.random() < 0.35) {
                    this.triggerExplosion(mob.x, mob.y, Math.floor(atk * 0.8), false);
                }
                if (this.hasSeal("chaos") && Math.random() < 0.20) {
                    UI.log("💣 [自] 混沌の自爆妖刀が暴発した！！", "text-rose-400 font-black");
                    this.triggerExplosion(mob.x, mob.y, 80, true);
                }
            }
        }
    },

    damageMonster(mob, dmg, isSpecial = false) {
        const r = this.run, m = r.mapData;
        mob.hp -= dmg;
        mob.flash = 1;
        this.spawnFloat(mob.x, mob.y, `-${dmg}`, isSpecial ? "#f59e0b" : "#ffffff");
        UI.log(`⚔️ ${mob.name} に ${dmg} のダメージ！`);

        if (mob.hp <= 0) {
            m.monsters = m.monsters.filter(e => e.id !== mob.id);
            r.killsThisRun++;
            this.profile.totalKills++;
            const expGain = mob.exp * (r.mutation.id === "darkness" ? 2 : 1);
            let goldGain = mob.gold * (r.mutation.id === "goldrush" ? 3 : 1);
            if (this.hasSeal("gold")) goldGain *= 2;
            if (this.profile.onsenTrait && this.profile.onsenTrait.id === "gold_blood") goldGain *= 2;

            this.profile.gold += goldGain;
            r.exp += expGain;
            SFX.kill();
            UI.log(`✨ ${mob.name} を撃破！(+${expGain}EXP / +${goldGain}両)`, "text-emerald-300 font-bold");

            if (mob.isBoss) {
                UI.log("🏆 深層ボス・雷神鬼を討伐！極上アイテムがドロップした！", "text-amber-300 font-black");
                m.groundItems.push({ x: mob.x, y: mob.y, item: makeItemInstance("katana_chaos", 3, ["tri"], false) });
            } else if (Math.random() < 0.22) {
                m.groundItems.push({ x: mob.x, y: mob.y, item: this.rollRandomItem(r.floor, false) });
            }

            while (r.exp >= r.nextExp) {
                r.exp -= r.nextExp;
                r.lv++;
                r.nextExp = Math.floor(r.nextExp * 1.38);
                r.maxHp += 14;
                r.hp = Math.min(r.maxHp, r.hp + 20);
                SFX.levelUp();
                this.spawnFloat(r.px, r.py, `Lv.${r.lv} UP!`, "#fde047");
                UI.log(`🎉 レベルアップ！Lv.${r.lv}（最大HP ${r.maxHp}）`, "text-amber-300 font-black");
            }
        }
    },

    triggerExplosion(cx, cy, dmg, hurtPlayer = false) {
        const r = this.run, m = r.mapData;
        SFX.boom();
        r.shake = 0.3;
        r.effects.push({ kind: "boom", x: cx, y: cy, life: 0.35, maxLife: 0.35 });
        for (const mob of [...m.monsters]) {
            if (Math.abs(mob.x - cx) <= 1 && Math.abs(mob.y - cy) <= 1) {
                this.damageMonster(mob, dmg, true);
            }
        }
        if (hurtPlayer && Math.abs(r.px - cx) <= 1 && Math.abs(r.py - cy) <= 1) {
            const pDmg = Math.min(18, Math.floor(dmg * 0.25));
            this.damagePlayer(pDmg, "爆発");
        }
    },

    triggerTrapOnPlayer(trap) {
        const r = this.run;
        if (trap.type === "mine") {
            UI.log("💥 爆発地雷罠を踏んだ！！大爆発！！", "text-rose-400 font-black");
            r.mapData.traps = r.mapData.traps.filter(t => t.id !== trap.id);
            this.triggerExplosion(r.px, r.py, 65, true);
        } else if (trap.type === "spin") {
            r.confused = 5;
            SFX.alert();
            UI.log("💫 回転混乱罠を踏んだ！5ターン混乱！", "text-purple-300 font-bold");
        } else if (trap.type === "warp") {
            this.warpPlayerRandom();
        } else if (trap.type === "hunger") {
            if (!this.profile.onsenTrait || this.profile.onsenTrait.id !== "iron_stomach") {
                r.belly = Math.max(0, r.belly - 25);
                SFX.alert();
                UI.log("🍙 ハラヘリ罠を踏んだ！満腹度が25減った！", "text-amber-400");
            }
        }
    },

    warpPlayerRandom() {
        const r = this.run, m = r.mapData;
        const rm = m.rooms[Math.floor(Math.random() * m.rooms.length)];
        for (let k = 0; k < 20; k++) {
            const nx = rm.x + Math.floor(Math.random() * rm.w);
            const ny = rm.y + Math.floor(Math.random() * rm.h);
            if (!m.monsters.some(e => e.x === nx && e.y === ny)) {
                r.px = nx; r.py = ny;
                SFX.buff();
                UI.log("✨ 異界の空間が歪み、別の部屋へワープした！", "text-cyan-300 font-bold");
                this.updateVision();
                return;
            }
        }
    },

    /* ---------------- 店＆泥棒システム ---------------- */
    interactShopkeeper(mob) {
        const r = this.run;
        if (r.debt > 0) {
            this.payShopkeeper();
        } else {
            UI.toast("🦝 店主「へいらっしゃい！絨毯の品は手に取って会計してくんな！」", "amber");
        }
    },

    payShopkeeper() {
        const r = this.run;
        if (r.debt <= 0) return;
        if (this.profile.gold < r.debt) {
            SFX.alert();
            UI.toast(`⚠️ 支払いに ${r.debt}両 必要だ！（所持 ${this.profile.gold}両）…泥棒して逃げるか！？`, "rose");
            return;
        }
        this.profile.gold -= r.debt;
        this.profile.inventory.forEach(it => { it.forSale = false; });
        UI.log(`🪙 店主に ${r.debt}両 をきっちり支払った！「毎度ありぃ！」`, "text-emerald-300 font-bold");
        r.debt = 0;
        SFX.coin();
        UI.refreshDungeonHUD();
    },

    triggerThiefMode() {
        const r = this.run, m = r.mapData;
        r.thiefMode = true;
        r.debt = 0;
        this.profile.inventory.forEach(it => { it.forSale = false; });
        SFX.boss();
        UI.showCutin("assets/img/npc_shopkeeper.jpg", "THIEF ALERT!!", "🚨 泥棒だぁぁぁ！！", "鬼強い倍速店主と番犬妖怪が襲いかかってくる！階段へ逃げろ！");
        UI.log("🚨 泥棒手配中！迷宮の店主が激怒して倍速で追いかけてきた！！", "text-rose-400 font-black");
        m.monsters.forEach(mob => { if (mob.isShopkeeper) mob.hostile = true; });
    },

    /* ---------------- アイテム使用・装備・投擲・壺合成 ---------------- */
    useInventoryItem(uid, action) {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        const p = this.profile, r = this.run, m = r.mapData;
        const idx = p.inventory.findIndex(x => x.uid === uid);
        if (idx === -1) return;
        const item = p.inventory[idx];

        if (action === "equip") {
            if (item.cat === "weapon") {
                const cur = this.getEquippedWeapon();
                if (cur && cur.cursed && cur.uid !== item.uid) {
                    SFX.alert(); UI.toast("🔥 現在の武器は呪われて外せない！", "rose"); return;
                }
                p.weaponUid = (p.weaponUid === item.uid) ? null : item.uid;
                UI.log(p.weaponUid ? `⚔️ 【${this.getItemDisplayName(item)}】を装備した！` : "⚔️ 武器を外した。", "text-amber-300");
                if (p.weaponUid && item.cursed) UI.log("🔥 呪怨覚醒！！攻撃力が2.5倍＆毎ターン周囲に瘴気を放つ！", "text-fuchsia-400 font-black");
            } else if (item.cat === "shield") {
                const cur = this.getEquippedShield();
                if (cur && cur.cursed && cur.uid !== item.uid) {
                    SFX.alert(); UI.toast("🔥 現在の盾は呪われて外せない！", "rose"); return;
                }
                p.shieldUid = (p.shieldUid === item.uid) ? null : item.uid;
                UI.log(p.shieldUid ? `🛡️ 【${this.getItemDisplayName(item)}】を装備した！` : "🛡️ 盾を外した。", "text-cyan-300");
            }
            SFX.step();
            UI.toggleModal("inventory-modal", false);
            this.endPlayerTurn();
            return;
        }

        if (action === "throw") {
            if (item.cursed && (p.weaponUid === uid || p.shieldUid === uid)) {
                SFX.alert(); UI.toast("🔥 呪われていて投げられない！", "rose"); return;
            }
            if (p.weaponUid === uid) p.weaponUid = null;
            if (p.shieldUid === uid) p.shieldUid = null;
            p.inventory.splice(idx, 1);
            UI.toggleModal("inventory-modal", false);
            this.throwItemInDir(item, r.dir.dx, r.dir.dy);
            this.endPlayerTurn();
            return;
        }

        if (action === "use") {
            if (item.cat === "pot") {
                UI.toggleModal("inventory-modal", false);
                UI.openPotModal(uid);
                return;
            }
            if (item.cat === "mine") {
                p.inventory.splice(idx, 1);
                m.traps.push({ id: Math.random().toString(36).slice(2,8), x: r.px, y: r.py, type: "mine", name: "設置地雷", visible: true, friendly: true });
                UI.log("💣 足元に爆発地雷を仕掛けた（敵が踏むと大爆発）！", "text-amber-300");
                UI.toggleModal("inventory-modal", false);
                this.endPlayerTurn();
                return;
            }
            if (item.cat === "food") {
                p.inventory.splice(idx, 1);
                r.belly = Math.min(r.maxBelly, r.belly + item.belly);
                if (item.hp) r.hp = Math.min(r.maxHp, r.hp + item.hp);
                if (item.chaosFood) {
                    r.maxBelly += 5; r.belly = r.maxBelly;
                    if (Math.random() < 0.3) { r.confused = 4; UI.log("🍙 闇鍋おにぎりが効きすぎて少し混乱した！", "text-purple-300"); }
                }
                SFX.buff();
                UI.log(`🍙 【${item.name}】を食べた！満腹度 ${r.belly}/${r.maxBelly}`, "text-emerald-300");
            } else if (item.cat === "herb") {
                p.inventory.splice(idx, 1);
                r.identified[item.key] = true;
                this.applyHerbEffect(item, null);
            } else if (item.cat === "scroll") {
                p.inventory.splice(idx, 1);
                r.identified[item.key] = true;
                const escaped = this.applyScrollEffect(item);
                if (escaped) return;
            } else if (item.cat === "staff") {
                if (item.charges <= 0) {
                    UI.toast("🪄 錫杖の回数が0だ！敵に投げつけよう！", "amber"); return;
                }
                item.charges--;
                this.fireStaffBeam(item);
            }
            UI.toggleModal("inventory-modal", false);
            this.endPlayerTurn();
        }
    },

    applyHerbEffect(item, targetMob) {
        const r = this.run, m = r.mapData;
        if (!targetMob) {
            SFX.buff();
            if (item.effect === "heal") {
                r.hp = Math.min(r.maxHp, r.hp + 65);
                this.spawnFloat(r.px, r.py, "+65 HP", "#34d399");
                UI.log(`🌿 【${item.name}】を飲みHPが65回復！`, "text-emerald-300");
            } else if (item.effect === "power") {
                r.baseAtk += 3; r.maxHp += 10; r.hp += 10;
                UI.log(`🌿 【${item.name}】で力が漲った！基礎攻撃+3＆最大HP+10！`, "text-amber-300 font-bold");
            } else if (item.effect === "confuse") {
                r.confused = 5;
                UI.log(`🌿 【${item.name}】は狂乱キノコだった！5T混乱！`, "text-purple-300");
            } else if (item.effect === "fire") {
                this.fireLineAttack(r.dir.dx, r.dir.dy, 75, "#f97316", "🔥 火龍の息吹");
            } else if (item.effect === "warp") {
                this.warpPlayerRandom();
            }
        } else {
            if (item.effect === "heal" && targetMob.undead) {
                UI.log(`✨ 回復霊草が不死の ${targetMob.name} を浄化！120特効ダメージ！`, "text-cyan-300 font-black");
                this.damageMonster(targetMob, 120, true);
            } else if (item.effect === "confuse") {
                targetMob.confused = 6;
                UI.log(`💫 ${targetMob.name} に狂乱キノコが命中！6T混乱＆35ダメ！`, "text-purple-300 font-bold");
                this.damageMonster(targetMob, 35, true);
            } else if (item.effect === "fire") {
                this.triggerExplosion(targetMob.x, targetMob.y, 75, false);
            } else if (item.effect === "warp") {
                const rm = m.rooms[Math.floor(Math.random() * m.rooms.length)];
                targetMob.x = rm.x + Math.floor(Math.random() * rm.w);
                targetMob.y = rm.y + Math.floor(Math.random() * rm.h);
                UI.log(`✨ ${targetMob.name} は彼方へワープした！`, "text-cyan-300");
            } else {
                this.damageMonster(targetMob, 25, true);
            }
        }
    },

    applyScrollEffect(item) {
        const r = this.run, m = r.mapData;
        SFX.levelUp();
        if (item.effect === "room_dmg") {
            UI.log(`📜 【${item.name}】発動！視界内の妖怪すべてに90ダメージ！`, "text-rose-300 font-black");
            for (const mob of [...m.monsters]) {
                if (r.visible[mob.y][mob.x]) {
                    if (mob.isShopkeeper) this.triggerThiefMode();
                    this.damageMonster(mob, 90, true);
                }
            }
        } else if (item.effect === "reveal") {
            for (let y = 0; y < MapGen.height; y++) for (let x = 0; x < MapGen.width; x++) r.revealed[y][x] = true;
            m.traps.forEach(t => t.visible = true);
            UI.log("📜 千里眼の呪符！フロア全体の地形と罠がすべて見通せた！", "text-cyan-300 font-bold");
        } else if (item.effect === "uncurse") {
            const w = this.getEquippedWeapon(), s = this.getEquippedShield();
            if (w) { w.cursed = false; w.plus = (w.plus || 0) + 2; }
            if (s) { s.cursed = false; s.plus = (s.plus || 0) + 2; }
            UI.log("📜 お祓いの呪符！呪いが解け、装備中の武器・盾が+2強化された！", "text-amber-300 font-bold");
        } else if (item.effect === "escape") {
            UI.toggleModal("inventory-modal", false);
            this.finishRun(true, `第${r.floor}層から全アイテムを持って優雅に帰還した！`);
            return true;
        } else if (item.effect === "bigroom") {
            for (let y = Math.max(1, r.py - 3); y <= Math.min(MapGen.height - 2, r.py + 3); y++) {
                for (let x = Math.max(1, r.px - 3); x <= Math.min(MapGen.width - 2, r.px + 3); x++) {
                    if (m.grid[y][x] === 0) m.grid[y][x] = 1;
                }
            }
            m.monsters.forEach(mob => mob.confused = 6);
            this.updateVision();
            UI.log("💥 大部屋カオス符！周囲の壁が吹き飛び全妖怪が混乱した！", "text-fuchsia-300 font-black");
        }
        return false;
    },

    fireLineAttack(dx, dy, dmg, color, label) {
        const r = this.run, m = r.mapData;
        SFX.boom();
        let cx = r.px, cy = r.py;
        for (let step = 0; step < 8; step++) {
            cx += dx; cy += dy;
            if (cx < 0 || cx >= MapGen.width || cy < 0 || cy >= MapGen.height || m.grid[cy][cx] === 0) break;
            r.effects.push({ kind: "slash", x: cx, y: cy, life: 0.25, maxLife: 0.25, color });
            const mob = m.monsters.find(e => e.x === cx && e.y === cy && e.hp > 0);
            if (mob) {
                if (mob.isShopkeeper) this.triggerThiefMode();
                UI.log(`${label} が ${mob.name} を貫いた！`, "text-cyan-300 font-bold");
                this.damageMonster(mob, dmg, true);
            }
        }
    },

    fireStaffBeam(item) {
        const r = this.run, m = r.mapData;
        const { dx, dy } = r.dir;
        if (item.effect === "bolt") {
            this.fireLineAttack(dx, dy, 65, "#38bdf8", "⚡ 雷撃錫杖");
            return;
        }
        SFX.buff();
        let cx = r.px, cy = r.py;
        for (let step = 0; step < 9; step++) {
            cx += dx; cy += dy;
            if (cx < 0 || cx >= MapGen.width || cy < 0 || cy >= MapGen.height || m.grid[cy][cx] === 0) break;
            r.effects.push({ kind: "slash", x: cx, y: cy, life: 0.22, maxLife: 0.22, color: "#a855f7" });
            const mob = m.monsters.find(e => e.x === cx && e.y === cy && e.hp > 0);
            if (mob) {
                if (item.effect === "swap") {
                    const ox = r.px, oy = r.py;
                    r.px = mob.x; r.py = mob.y;
                    mob.x = ox; mob.y = oy;
                    UI.log(`🪄 場所替え！${mob.name} と位置を入れ替えた！`, "text-cyan-300 font-bold");
                    this.updateVision();
                } else if (item.effect === "knock") {
                    if (mob.isShopkeeper) this.triggerThiefMode();
                    let bx = mob.x, by = mob.y;
                    for (let k = 0; k < 6; k++) {
                        const nx = bx + dx, ny = by + dy;
                        if (m.grid[ny][nx] === 0 || m.monsters.some(e => e.x === nx && e.y === ny)) break;
                        bx = nx; by = ny;
                    }
                    mob.x = bx; mob.y = by;
                    UI.log(`🪄 ${mob.name} を遥か彼方へ吹き飛ばした！`, "text-amber-300 font-bold");
                    this.damageMonster(mob, 30, true);
                } else if (item.effect === "weaken") {
                    if (mob.isShopkeeper) this.triggerThiefMode();
                    mob.hp = Math.max(1, Math.floor(mob.hp * 0.5));
                    mob.confused = 5; mob.slowed = 6;
                    UI.log(`🪄 カオス弱体化！${mob.name} のHPが半減＆混乱＋鈍足！`, "text-fuchsia-300 font-bold");
                }
                return;
            }
        }
        UI.log("🪄 錫杖の光弾は壁に消えた。");
    },

    throwItemInDir(item, dx, dy) {
        const r = this.run, m = r.mapData;
        let cx = r.px, cy = r.py;
        let hitMob = null;
        for (let step = 0; step < 8; step++) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || nx >= MapGen.width || ny < 0 || ny >= MapGen.height || m.grid[ny][nx] === 0) break;
            r.effects.push({ kind: "slash", x: nx, y: ny, life: 0.18, maxLife: 0.18, color: "#fde047" });
            const mob = m.monsters.find(e => e.x === nx && e.y === ny && e.hp > 0);
            if (mob) { hitMob = mob; cx = nx; cy = ny; break; }
            cx = nx; cy = ny;
        }

        if (item.cat === "mine" || item.cat === "pot") {
            UI.log(`💥 【${item.name}】を投げつけ大爆発！！`, "text-amber-300 font-black");
            this.triggerExplosion(cx, cy, item.cat === "mine" ? 95 : 55, false);
            return;
        }
        if (hitMob) {
            if (hitMob.isShopkeeper) this.triggerThiefMode();
            if (item.cat === "herb") {
                r.identified[item.key] = true;
                this.applyHerbEffect(item, hitMob);
            } else {
                const dmg = (item.atk || item.def || 15) * 2 + (item.plus || 0) * 5;
                UI.log(`🎯 投げた【${this.getItemDisplayName(item)}】が ${hitMob.name} に直撃！`, "text-amber-300 font-bold");
                this.damageMonster(hitMob, dmg, true);
            }
        } else {
            m.groundItems.push({ x: cx, y: cy, item });
            SFX.step();
            UI.log(`投げた【${this.getItemDisplayName(item)}】が床に落ちた。`);
        }
    },

    executeDungeonPotSynth(potUid, baseUid, matUid) {
        const p = this.profile;
        const potIdx = p.inventory.findIndex(x => x.uid === potUid);
        const base = p.inventory.find(x => x.uid === baseUid);
        const matIdx = p.inventory.findIndex(x => x.uid === matUid);
        if (potIdx === -1 || !base || matIdx === -1) return;
        const mat = p.inventory[matIdx];
        base.plus += (mat.plus || 0) + 1;
        base.seals = Array.from(new Set([...(base.seals || []), ...(mat.seals || [])]));
        if (p.weaponUid === mat.uid) p.weaponUid = base.uid;
        if (p.shieldUid === mat.uid) p.shieldUid = base.uid;
        // 素材と壺を消費
        p.inventory = p.inventory.filter(x => x.uid !== matUid && x.uid !== potUid);
        SFX.levelUp();
        UI.toggleModal("pot-modal", false);
        UI.log(`🏺 合成の壺が輝き【${this.getItemDisplayName(base)}】が完成した！`, "text-cyan-300 font-black");
        this.endPlayerTurn();
    },

    descendStairs() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        const r = this.run;
        if (r.mapData.grid[r.py][r.px] !== 3) return;
        if (r.thiefMode) {
            UI.toast("🏆 泥棒大成功！！盗んだ品は全部タダだぜ！！", "amber");
        }
        this.setupFloor(r.floor + 1);
    },

    /* ---------------- ターン終了・敵行動・満腹度・呪怨瘴気 ---------------- */
    endPlayerTurn() {
        const r = this.run, m = r.mapData;
        if (!r || r.dead) return;
        r.turns++;

        // 1. 満腹度減少＆自然回復
        const ironStomach = this.profile.onsenTrait && this.profile.onsenTrait.id === "iron_stomach";
        if (!ironStomach && r.turns % (this.hasSeal("hunger") ? 6 : 3) === 0) {
            r.belly = Math.max(0, r.belly - 1);
        }
        if (r.belly <= 0) {
            this.damagePlayer(2, "空腹");
            if (r.dead) return;
        } else if (r.hp < r.maxHp) {
            const regen = (this.profile.onsenTrait && this.profile.onsenTrait.id === "regen_mist") ? 4 : 1;
            r.hp = Math.min(r.maxHp, r.hp + regen);
        }

        if (r.confused > 0) {
            r.confused -= (this.profile.onsenTrait && this.profile.onsenTrait.id === "regen_mist") ? 2 : 1;
            if (r.confused < 0) r.confused = 0;
        }

        // 2. 呪怨覚醒の瘴気（周囲の敵へ毎ターン自動ダメージ！）
        if (this.isCurseAwakened()) {
            const miasma = this.hasSeal("curse") ? 18 : 9;
            for (const mob of [...m.monsters]) {
                if (mob.hostile && Math.abs(mob.x - r.px) <= 1 && Math.abs(mob.y - r.py) <= 1) {
                    this.damageMonster(mob, miasma, true);
                }
            }
        }

        // 3. 敵AIターン（泥棒中や倍速変異は2回行動！）
        const hasteBonus = r.mutation.id === "haste" ? 1 : 0;
        const playerFast = r.thiefMode && this.hasSeal("thief");

        for (const mob of [...m.monsters]) {
            if (mob.hp <= 0 || !mob.hostile) continue;
            if (mob.stunned > 0) { mob.stunned--; continue; }
            if (mob.slowed > 0) { mob.slowed--; if (r.turns % 2 === 0) continue; }

            const actions = Math.max(1, mob.speed + hasteBonus - (playerFast ? 1 : 0));
            for (let a = 0; a < actions; a++) {
                if (r.dead || mob.hp <= 0) break;
                this.stepMonsterAI(mob);
            }
        }

        // 泥棒中は3ターンごとに増援！
        if (r.thiefMode && r.turns % 3 === 0 && m.monsters.length < 18) {
            const rm = m.rooms[Math.floor(Math.random() * m.rooms.length)];
            const sx = rm.x + Math.floor(Math.random() * rm.w);
            const sy = rm.y + Math.floor(Math.random() * rm.h);
            if ((sx !== r.px || sy !== r.py) && !m.monsters.some(e => e.x === sx && e.y === sy)) {
                m.monsters.push({
                    id: Math.random().toString(36).slice(2,8),
                    key: "skeleton", name: "泥棒番犬・骸骨", img: "mob_skeleton",
                    x: sx, y: sy, hp: 70 + r.floor * 15, maxHp: 70 + r.floor * 15,
                    atk: 24 + r.floor * 4, def: 6, exp: 50, gold: 40,
                    undead: true, speed: 2, isBoss: false, isShopkeeper: false, hostile: true,
                    confused: 0, stunned: 0, slowed: 0, flash: 0
                });
            }
        }

        this.updateVision();
        UI.refreshDungeonHUD();
        DungeonCanvas.render();
    },

    stepMonsterAI(mob) {
        const r = this.run, m = r.mapData;
        const dist = Math.max(Math.abs(mob.x - r.px), Math.abs(mob.y - r.py));

        if (mob.confused > 0) {
            mob.confused--;
            const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
            const [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
            const nx = mob.x + dx, ny = mob.y + dy;
            if (m.grid[ny] && m.grid[ny][nx] !== 0 && !m.monsters.some(e => e.x === nx && e.y === ny) && !(nx === r.px && ny === r.py)) {
                mob.x = nx; mob.y = ny;
            }
            return;
        }

        if (dist <= 1) {
            // 隣接攻撃
            let raw = mob.atk * (r.mutation.id === "glass" ? 3 : 1);
            if (this.profile.onsenTrait && this.profile.onsenTrait.id === "berserk_soul") raw *= 1.25;
            const dmg = Math.max(1, Math.floor(raw - this.getPlayerDef() * 0.55));
            this.damagePlayer(dmg, mob.name);

            if (!r.dead && this.hasSeal("thorn")) {
                const ref = Math.max(3, Math.floor(dmg * 0.4));
                UI.log(`🛡️ [反] 鬼返し！${mob.name} へ ${ref} 反射！`, "text-cyan-300");
                this.damageMonster(mob, ref, true);
            }
            if (!r.dead && this.profile.onsenTrait && this.profile.onsenTrait.id === "gold_blood") {
                this.damageMonster(mob, 12, true);
            }
            return;
        }

        // 接近移動（10マス以内で気づく）
        if (dist <= 10 || r.thiefMode) {
            const dx = Math.sign(r.px - mob.x);
            const dy = Math.sign(r.py - mob.y);
            const candidates = [
                [dx, dy],
                Math.abs(r.px - mob.x) >= Math.abs(r.py - mob.y) ? [dx, 0] : [0, dy],
                Math.abs(r.px - mob.x) >= Math.abs(r.py - mob.y) ? [0, dy] : [dx, 0]
            ];
            for (const [mx, my] of candidates) {
                if (mx === 0 && my === 0) continue;
                const nx = mob.x + mx, ny = mob.y + my;
                if (m.grid[ny] && m.grid[ny][nx] !== 0 &&
                    !m.monsters.some(e => e.x === nx && e.y === ny) &&
                    !(nx === r.px && ny === r.py)) {
                    mob.x = nx; mob.y = ny;
                    // 敵が味方地雷を踏んだら大爆発！
                    const tr = m.traps.find(t => t.x === nx && t.y === ny && t.friendly);
                    if (tr) {
                        m.traps = m.traps.filter(t => t.id !== tr.id);
                        UI.log(`💥 ${mob.name} が仕掛けた地雷を踏んで吹っ飛んだ！`, "text-amber-300 font-black");
                        this.triggerExplosion(nx, ny, 85, false);
                    }
                    return;
                }
            }
        }
    },

    damagePlayer(dmg, sourceName) {
        const r = this.run;
        r.hp = Math.max(0, r.hp - dmg);
        r.shake = 0.2;
        SFX.hurt();
        this.spawnFloat(r.px, r.py, `-${dmg}`, "#fb7185");
        UI.log(`🩸 ${sourceName} から ${dmg} のダメージを受けた！`, "text-rose-400 font-bold");
        if (r.hp <= 0) {
            r.dead = true;
            this.finishRun(false, `第${r.floor}層で ${sourceName} に倒された……`);
        }
    },

    finishRun(survived, descText) {
        const r = this.run, p = this.profile;
        if (!survived) {
            // シレン流：倒れると持ち物ロスト（ただし倉庫のアイテムと所持金の半分は残る！）
            p.gold = Math.floor(p.gold * 0.5);
            p.inventory = [
                makeItemInstance("katana_murasame", 0),
                makeItemInstance("shield_oni", 0),
                makeItemInstance("onigiri_big"),
                makeItemInstance("herb_heal")
            ];
            p.weaponUid = p.inventory[0].uid;
            p.shieldUid = p.inventory[1].uid;
        }
        p.onsenTrait = null;
        this.save(false);

        document.getElementById("res-tag").innerText = survived ? "SAFE RETURN // VICTORY" : "DEFEATED IN LABYRINTH";
        document.getElementById("res-tag").className = survived
            ? "inline-block px-3 py-1 rounded-full bg-emerald-950 text-emerald-300 text-[10px] font-black tracking-widest"
            : "inline-block px-3 py-1 rounded-full bg-rose-950 text-rose-300 text-[10px] font-black tracking-widest";
        document.getElementById("res-title").innerText = survived ? "♨️ 生還成功！" : "💀 迷宮で力尽きた……";
        document.getElementById("res-desc").innerText = survived
            ? descText + " 持ち帰った装備を倉庫や合成釜で活かそう！"
            : descText + " 手持ちは失ったが、玉藻の倉庫と基本装備は無事だ！";
        document.getElementById("res-stats").innerHTML = `
            <div class="flex justify-between"><span>到達階層</span><b class="text-amber-300">${r.floor}F (最深 ${p.bestFloor}F)</b></div>
            <div class="flex justify-between"><span>到達レベル</span><b class="text-cyan-300">Lv.${r.lv}</b></div>
            <div class="flex justify-between"><span>今回撃破数</span><b class="text-white">${r.killsThisRun}体</b></div>
            <div class="flex justify-between"><span>残所持金</span><b class="text-yellow-300">${p.gold}両</b></div>
        `;
        UI.toggleModal("result-modal", true);
    },

    returnToHubFromResult() {
        UI.toggleModal("result-modal", false);
        this.enterHub();
    },

    spawnFloat(gx, gy, text, color) {
        if (!this.run) return;
        this.run.floats.push({ x: gx, y: gy, text, color, life: 0.85, maxLife: 0.85 });
    },

    /* ---------------- セーブ / ロード ---------------- */
    save(notify = false) {
        if (!AccountMgr.currentId || !this.profile) return;
        const raw = btoa(unescape(encodeURIComponent(JSON.stringify(this.profile))));
        localStorage.setItem(AccountMgr.SAVE_PREFIX + AccountMgr.currentId, raw);
        AccountMgr.updateMeta(this.profile.bestFloor, this.profile.gold);
        const out = document.getElementById("save-code-out");
        if (out) out.value = raw;
        if (notify) UI.toast(`💾 【${this.profile.name}】の宿データを保存した！`, "emerald");
    },

    load() {
        const raw = localStorage.getItem(AccountMgr.SAVE_PREFIX + AccountMgr.currentId);
        if (!raw) return;
        try {
            const p = JSON.parse(decodeURIComponent(escape(atob(raw))));
            this.profile = Object.assign(this.createFreshProfile(this.profile.name), p);
            const out = document.getElementById("save-code-out");
            if (out) out.value = raw;
        } catch (e) { console.error(e); }
    },

    importSaveCode() {
        const raw = document.getElementById("save-code-in").value.trim();
        if (!raw || !AccountMgr.currentId) return;
        try {
            const p = JSON.parse(decodeURIComponent(escape(atob(raw))));
            if (!Array.isArray(p.inventory)) throw new Error("invalid");
            localStorage.setItem(AccountMgr.SAVE_PREFIX + AccountMgr.currentId, raw);
            this.load();
            UI.refreshHub();
            UI.toggleModal("save-modal", false);
            UI.toast("💾 セーブコードを復元した！", "emerald");
        } catch {
            UI.toast("⚠️ コードが不正または破損しているぞ！", "rose");
        }
    }
};

window.addEventListener("DOMContentLoaded", () => {
    AccountMgr.renderList();
});
