/* =====================================================================
 * MUGEN YUKEMURI v3.2 - タップ自動歩行・カーブ追従ダッシュ・中断セーブ・完全改修エンジン
 * ===================================================================== */

const AccountMgr = {
    KEY: "mugen_yukemuri_accounts_v3",
    SAVE_PREFIX: "mugen_yukemuri_save_v3_",
    RUN_PREFIX: "mugen_yukemuri_run_v3_",
    currentId: null,

    hash(s) {
        if (!s) return "";
        let h = 2166136261;
        for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
        return "my3_" + (h >>> 0).toString(16);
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
        if (!name) return this.err("⚠️ 名前を入力するか一覧から選んでくれ！");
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
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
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
        Engine.cancelAuto();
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
        localStorage.removeItem(this.RUN_PREFIX + this.currentId);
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
        key: tpl.key, name: tpl.name, cat: tpl.cat, img: tpl.img,
        price: tpl.price, desc: tpl.desc,
        plus: plus || 0,
        seals: Array.from(new Set([...(tpl.seals || []), ...extraSeals])),
        cursed: !!cursed
    };
    if (tpl.atk !== undefined) item.atk = tpl.atk;
    if (tpl.def !== undefined) item.def = tpl.def;
    if (tpl.belly !== undefined) item.belly = tpl.belly;
    if (tpl.hp !== undefined) item.hp = tpl.hp;
    if (tpl.chaosFood) item.chaosFood = true;
    if (tpl.frozen) item.frozen = true;
    if (tpl.effect) item.effect = tpl.effect;
    if (tpl.charges !== undefined) item.charges = tpl.charges;
    return item;
}

const Engine = {
    profile: null,
    run: null,
    inDungeon: false,
    autoFace: true,
    dashMode: false,
    WAREHOUSE_MAX: 50,
    forgeBaseUid: null,
    forgeMatUid: null,
    pendingSalvage: null,

    // 自動歩行・自動回復用ステート
    autoTimer: null,
    autoPath: [],
    autoTarget: null,

    createFreshProfile(name) {
        const w = makeItemInstance("katana_murasame", 1, [], false);
        const sh = makeItemInstance("shield_oni", 1, [], false);
        const oni = makeItemInstance("onigiri_big");
        const heal = makeItemInstance("herb_heal");
        const boom = makeItemInstance("scroll_boom");
        const swap = makeItemInstance("staff_swap");
        return {
            name,
            gold: 300,
            bestFloor: 0,
            totalKills: 0,
            onsenTrait: null,
            onsenFreeUsed: false,
            weaponUid: w.uid,
            shieldUid: sh.uid,
            quickSlots: [oni.uid, heal.uid, boom.uid, swap.uid],
            inventory: [w, sh, oni, heal, boom, swap, makeItemInstance("pot_synth")],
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
        if (!Array.isArray(this.profile.quickSlots)) this.profile.quickSlots = [null, null, null, null];
        this.inDungeon = false;
        this.run = null;
        this.enterHub();
    },

    enterHub() {
        this.cancelAuto();
        this.inDungeon = false;
        this.run = null;
        this.dashMode = false;
        UI.showScreen("hub");
        UI.refreshHub();
        this.updateResumeButton();
        this.save(false);
    },

    /* ---------------- 中断セーブ（探索状態の自動保存＆再開） ---------------- */
    getSavedRunState() {
        if (!AccountMgr.currentId) return null;
        try {
            const raw = localStorage.getItem(AccountMgr.RUN_PREFIX + AccountMgr.currentId);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || parsed.dead || !parsed.mapData) return null;
            return parsed;
        } catch { return null; }
    },

    saveRunState() {
        if (!AccountMgr.currentId || !this.inDungeon || !this.run || this.run.dead) return;
        try {
            const snap = Object.assign({}, this.run, { effects: [], floats: [], shake: 0 });
            localStorage.setItem(AccountMgr.RUN_PREFIX + AccountMgr.currentId, JSON.stringify(snap));
            this.save(false);
        } catch (e) { console.warn("run autosave skipped", e); }
    },

    clearRunState() {
        if (!AccountMgr.currentId) return;
        localStorage.removeItem(AccountMgr.RUN_PREFIX + AccountMgr.currentId);
    },

    updateResumeButton() {
        const btn = document.getElementById("btn-resume-run");
        const num = document.getElementById("resume-floor-num");
        if (!btn) return;
        const saved = this.getSavedRunState();
        if (saved) {
            if (num) num.innerText = saved.floor || 1;
            btn.classList.remove("hidden");
        } else {
            btn.classList.add("hidden");
        }
    },

    resumeDungeonRun() {
        const saved = this.getSavedRunState();
        if (!saved) { UI.toast("⚠️ 再開できる中断データがないぞ！", "amber"); this.updateResumeButton(); return; }
        this.cancelAuto();
        this.run = Object.assign(saved, { effects: [], floats: [], shake: 0, dead: false });
        this.inDungeon = true;
        this.dashMode = false;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        document.getElementById("game-log").innerHTML = "";
        UI.showScreen("dungeon");
        UI.log(`=== 🌀 第 ${this.run.floor} 階層から探索を再開！ ===`, "text-cyan-300 font-black");
        UI.log(`🎲 フロア変異：【${this.run.mutation.name}】${this.run.mutation.desc}`, "text-rose-300");
        this.updateVision();
        UI.refreshDungeonHUD();
        DungeonCanvas.ensureSizeAndRender();
        SFX.buff();
    },

    /* ---------------- 拠点機能：カオス温泉 / 倉庫 / 合成釜 / 仕入れ ---------------- */
    batheOnsen() {
        const p = this.profile;
        const cost = p.onsenFreeUsed ? 50 : 0;
        if (p.gold < cost) { SFX.alert(); UI.toast("⚠️ 入浴料50両が足りないぞ！", "rose"); return; }
        p.gold -= cost;
        p.onsenFreeUsed = true;
        const pool = ONSEN_TRAITS.filter(t => !p.onsenTrait || t.id !== p.onsenTrait.id);
        p.onsenTrait = pool[Math.floor(Math.random() * pool.length)];
        SFX.buff();
        UI.toast(`♨️ 温泉体質【${p.onsenTrait.name}】が宿った！`, "cyan");
        document.getElementById("talk-okami").innerText = `「まあ素敵♪『${p.onsenTrait.name}』の霊気が馴染みましたね！」`;
        UI.refreshHub();
        UI.openOnsenModal();
        this.save(false);
    },

    moveToWarehouse(uid) {
        const p = this.profile;
        if (p.warehouse.length >= this.WAREHOUSE_MAX) { UI.toast(`⚠️ 倉庫がいっぱいだ(${p.warehouse.length}/${this.WAREHOUSE_MAX})！不要品を売ろう`, "rose"); return; }
        const idx = p.inventory.findIndex(x => x.uid === uid);
        if (idx === -1) return;
        const item = p.inventory[idx];
        if (item.cursed && (p.weaponUid === uid || p.shieldUid === uid)) {
            SFX.alert(); UI.toast("🔥 呪われた装備は外せない！紅蓮にお祓いしてもらえ！", "rose"); return;
        }
        if (p.weaponUid === uid) p.weaponUid = null;
        if (p.shieldUid === uid) p.shieldUid = null;
        p.quickSlots = p.quickSlots.map(q => q === uid ? null : q);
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

    sellFromWarehouse(uid) {
        const p = this.profile;
        const idx = p.warehouse.findIndex(x => x.uid === uid);
        if (idx === -1) return;
        const item = p.warehouse[idx];
        const gain = Math.max(20, Math.floor((item.price || 60) * 0.5) + (item.plus || 0) * 25);
        p.warehouse.splice(idx, 1);
        p.gold += gain;
        SFX.coin();
        UI.toast(`🪙 【${this.getItemDisplayName(item, false)}】を ${gain}両 で売却した！`, "amber");
        UI.refreshHub();
        UI.openWarehouseModal();
        this.save(false);
    },

    // 手持ち・倉庫の両方から装備を検索（二度手間ゼロ合成用！）
    findHubItem(uid) {
        const p = this.profile;
        const iIdx = p.inventory.findIndex(x => x.uid === uid);
        if (iIdx !== -1) return { list: p.inventory, idx: iIdx, item: p.inventory[iIdx], loc: "inv" };
        const wIdx = p.warehouse.findIndex(x => x.uid === uid);
        if (wIdx !== -1) return { list: p.warehouse, idx: wIdx, item: p.warehouse[wIdx], loc: "wh" };
        return null;
    },

    selectForgeItem(uid) {
        if (this.forgeBaseUid === uid) { this.forgeBaseUid = null; this.forgeMatUid = null; }
        else if (!this.forgeBaseUid) { this.forgeBaseUid = uid; }
        else if (this.forgeMatUid === uid) { this.forgeMatUid = null; }
        else {
            const baseRef = this.findHubItem(this.forgeBaseUid);
            const matRef = this.findHubItem(uid);
            if (!baseRef || !matRef || baseRef.item.cat !== matRef.item.cat) {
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
        const baseRef = this.findHubItem(this.forgeBaseUid);
        const matRef = this.findHubItem(this.forgeMatUid);
        if (!baseRef || !matRef || baseRef.item.cat !== matRef.item.cat) return;

        const base = baseRef.item;
        const mat = matRef.item;

        p.gold -= 100;
        base.plus += (mat.plus || 0) + 1;
        base.seals = Array.from(new Set([...(base.seals || []), ...(mat.seals || [])]));
        if (mat.cursed) base.cursed = true;
        if (baseRef.loc === "inv") {
            if (p.weaponUid === mat.uid) p.weaponUid = base.uid;
            if (p.shieldUid === mat.uid) p.shieldUid = base.uid;
        } else {
            if (p.weaponUid === mat.uid) p.weaponUid = null;
            if (p.shieldUid === mat.uid) p.shieldUid = null;
        }
        p.quickSlots = p.quickSlots.map(q => q === mat.uid ? null : q);
        matRef.list.splice(matRef.idx, 1);

        this.forgeBaseUid = null;
        this.forgeMatUid = null;
        SFX.levelUp();
        UI.toast(`🔥 無限印合成成功！【${this.getItemDisplayName(base, false)}】誕生！`, "amber");
        document.getElementById("talk-guren").innerText = `「カンッ！倉庫の素材も丸ごと溶かして最強の印を宿したぜ！こいつで迷宮をぶった斬ってこい！」`;
        UI.refreshHub();
        UI.renderForgeModal();
        this.save(false);
    },

    uncurseAllHub() {
        const p = this.profile;
        const cursedList = [...p.inventory, ...p.warehouse].filter(x => x.cursed);
        if (cursedList.length === 0) { UI.toast("✨ 呪われた装備は手持ちにも倉庫にも無いぞ！", "cyan"); return; }
        if (p.gold < 50) { SFX.alert(); UI.toast("⚠️ お祓い代50両が足りないぞ！", "rose"); return; }
        p.gold -= 50;
        cursedList.forEach(x => x.cursed = false);
        SFX.buff();
        UI.toast(`✨ 手持ち＆倉庫の計${cursedList.length}個の呪いを解いた！`, "emerald");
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
        UI.toast("🛒 購入した！", "emerald");
        UI.refreshHub();
        UI.openShopHubModal();
        this.save(false);
    },

    /* ---------------- 持ち物：自動整頓 ＆ 4枠ショートカット ---------------- */
    sortInventory() {
        const p = this.profile;
        const catRank = { weapon: 1, shield: 2, food: 3, herb: 4, scroll: 5, staff: 6, pot: 7, mine: 8 };
        p.inventory.sort((a, b) => {
            const eqA = (a.uid === p.weaponUid || a.uid === p.shieldUid) ? 0 : 1;
            const eqB = (b.uid === p.weaponUid || b.uid === p.shieldUid) ? 0 : 1;
            if (eqA !== eqB) return eqA - eqB;
            const cA = catRank[a.cat] || 9, cB = catRank[b.cat] || 9;
            if (cA !== cB) return cA - cB;
            return ((b.atk || b.def || 0) + (b.plus || 0)) - ((a.atk || a.def || 0) + (a.plus || 0));
        });
        SFX.pickup();
        UI.toast("✨ 持ち物を種類＆強さ順に自動整頓した！", "cyan");
        UI.renderInventoryModal();
        if (this.inDungeon) UI.refreshDungeonHUD();
    },

    assignQuickSlot(slotIdx, uid) {
        const p = this.profile;
        if (!Array.isArray(p.quickSlots)) p.quickSlots = [null, null, null, null];
        p.quickSlots = p.quickSlots.map((q, i) => (q === uid && i !== slotIdx) ? null : q);
        p.quickSlots[slotIdx] = uid;
        SFX.pickup();
        UI.toast(`⚡ クイック枠 [${slotIdx + 1}] に登録した！`, "cyan");
        UI.renderInventoryModal();
        if (this.inDungeon) UI.renderQuickBar();
        this.save(false);
    },

    triggerQuickSlot(slotIdx) {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        const p = this.profile;
        const uid = p.quickSlots && p.quickSlots[slotIdx];
        if (!uid) {
            UI.toast(`⚡ 枠[${slotIdx + 1}]は空だ！持ち物画面から登録しよう`, "amber");
            return;
        }
        const item = p.inventory.find(x => x.uid === uid);
        if (!item) {
            p.quickSlots[slotIdx] = null;
            UI.renderQuickBar();
            UI.toast(`⚡ 枠[${slotIdx + 1}]の道具はもう使い切ったぞ！`, "amber");
            return;
        }
        const action = (item.cat === "weapon" || item.cat === "shield") ? "equip"
                     : (item.cat === "mine" || item.frozen) ? "throw"
                     : "use";
        this.useInventoryItem(uid, action);
    },

    autoRefillQuickSlot(consumedItem) {
        const p = this.profile;
        if (!Array.isArray(p.quickSlots)) return;
        const idx = p.quickSlots.indexOf(consumedItem.uid);
        if (idx === -1) return;
        const replacement = p.inventory.find(x => x.key === consumedItem.key && x.uid !== consumedItem.uid);
        p.quickSlots[idx] = replacement ? replacement.uid : null;
    },

    /* ---------------- 幾何・安全ヘルパー ---------------- */
    inBounds(x, y) {
        return x >= 0 && x < MapGen.width && y >= 0 && y < MapGen.height;
    },

    // 斜め角抜け・角越し攻撃の共通判定（両脇のどちらかが壁なら斜め不可）
    canStepDiag(x, y, dx, dy) {
        if (dx === 0 || dy === 0) return true;
        const g = this.run.mapData.grid;
        if (!this.inBounds(x + dx, y) || !this.inBounds(x, y + dy)) return false;
        return g[y][x + dx] !== 0 && g[y + dy][x] !== 0;
    },

    // ドロップアイテムが既存アイテムに重ならないよう空き床へ配置
    dropItemNear(x, y, item) {
        const m = this.run.mapData;
        const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
        for (const [dx, dy] of dirs) {
            const nx = x + dx, ny = y + dy;
            if (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0 || m.grid[ny][nx] === 3) continue;
            if (!m.groundItems.some(g => g.x === nx && g.y === ny)) {
                m.groundItems.push({ x: nx, y: ny, item });
                return;
            }
        }
        m.groundItems.push({ x, y, item });
    },

    checkShopThiefExit() {
        const r = this.run, m = r.mapData;
        if (!r || !m || r.debt <= 0 || r.thiefMode) return;
        if (m.roomGrid[r.py][r.px] !== m.shopRoomId) {
            this.triggerThiefMode();
        }
    },

    confirmGiveUp() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        if (confirm("迷宮の探索を諦めて『湯けむり万屋』へ帰還しますか？（※手持ちの道具は失われますが倉庫と基本装備は無事です）")) {
            this.run.dead = true;
            this.finishRun(false, `第${this.run.floor}層から探索を断念し、湯けむり万屋へ逃げ帰った……`);
        }
    },

    /* ---------------- ランダムアイテム＆未識別 ---------------- */
    rollRandomItem(floor, isShop = false) {
        const r = Math.random();
        let cat = "herb";
        if (r < 0.20) cat = "weapon";
        else if (r < 0.37) cat = "shield";
        else if (r < 0.55) cat = "food";
        else if (r < 0.73) cat = "herb";
        else if (r < 0.86) cat = "scroll";
        else if (r < 0.95) cat = "staff";
        else cat = "pot";

        const candidates = ITEM_TEMPLATES.filter(t => t.cat === cat && !t.frozen);
        const tpl = candidates[Math.floor(Math.random() * candidates.length)];
        const plus = (cat === "weapon" || cat === "shield")
            ? Math.floor(Math.random() * (2 + Math.floor(floor / 2)))
            : 0;
        const cursed = (cat === "weapon" || cat === "shield") && !isShop && Math.random() < 0.20;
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

    /* ---------------- 探索開始＆フロア構築 ---------------- */
    startDungeonRun(barehandedMode = false) {
        const p = this.profile;
        if (barehandedMode) {
            if (p.inventory.length + p.warehouse.length > this.WAREHOUSE_MAX) {
                SFX.alert();
                UI.toast(`⚠️ 倉庫の空きが足りない（手持ち${p.inventory.length}個を預けるには倉庫に空きが必要）！`, "rose");
                return;
            }
            while (p.inventory.length > 0 && p.warehouse.length < this.WAREHOUSE_MAX) {
                const it = p.inventory.pop();
                if (it.uid === p.weaponUid) p.weaponUid = null;
                if (it.uid === p.shieldUid) p.shieldUid = null;
                p.warehouse.push(it);
            }
            p.quickSlots = [null, null, null, null];
            if (p.inventory.length === 0) {
                const o = makeItemInstance("onigiri_big");
                p.inventory.push(o);
                p.quickSlots[0] = o.uid;
            }
        }

        this.cancelAuto();
        this.clearRunState();

        const fakeNames = {};
        const herbs = ITEM_TEMPLATES.filter(t => t.cat === "herb");
        const scrolls = ITEM_TEMPLATES.filter(t => t.cat === "scroll");
        const shHerb = [...UNID_HERB_NAMES].sort(() => 0.5 - Math.random());
        const shScroll = [...UNID_SCROLL_NAMES].sort(() => 0.5 - Math.random());
        herbs.forEach((h, i) => fakeNames[h.key] = shHerb[i % shHerb.length]);
        scrolls.forEach((sc, i) => fakeNames[sc.key] = shScroll[i % shScroll.length]);

        this.run = {
            floor: 1, lv: 1, exp: 0, nextExp: 35,
            hp: 100, maxHp: 100, belly: 100, maxBelly: 100,
            baseAtk: 8, baseDef: 2,
            dir: { dx: 0, dy: 1 },
            confused: 0, slowed: 0, thiefMode: false, debt: 0,
            turns: 0, killsThisRun: 0,
            hardcoreUnid: barehandedMode,
            identified: {}, fakeNames,
            mutation: FLOOR_MUTATIONS[0],
            mapData: null, revealed: null, visible: null,
            effects: [], floats: [], shake: 0, dead: false
        };

        this.inDungeon = true;
        this.dashMode = false;
        this.profile.onsenFreeUsed = false;
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        document.getElementById("game-log").innerHTML = "";
        UI.showScreen("dungeon");
        this.setupFloor(1);
    },

    setupFloor(floorNum) {
        this.cancelAuto();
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

        if (floorNum === 1) {
            r.mutation = FLOOR_MUTATIONS[0];
        } else if (floorNum === 2) {
            const safeMuts = FLOOR_MUTATIONS.filter(x => ["blizzard", "minefield", "goldrush", "darkness"].includes(x.id));
            r.mutation = Math.random() < 0.65 ? safeMuts[Math.floor(Math.random() * safeMuts.length)] : FLOOR_MUTATIONS[0];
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
        this.saveRunState();

        UI.log(`=== 🌀 第 ${floorNum} 階層へ到達 ===`, "text-amber-300 font-black");
        UI.log(`🎲 フロア変異：【${r.mutation.name}】${r.mutation.desc}`, "text-rose-300");

        if (floorNum % 5 === 0) {
            SFX.boss();
            UI.showCutin("assets/img/boss_raijin.jpg", "BOSS ENCOUNTER", `第${floorNum}層 雷神ちゃん 降臨！`, "階段部屋で太鼓を鳴らして待ち構えているぞ！");
        } else {
            SFX.stairs();
        }

        UI.refreshDungeonHUD();
        DungeonCanvas.ensureSizeAndRender();
    },

    /* ---------------- 自動歩行・自動回復・カーブ追従ダッシュ ---------------- */
    cancelAuto() {
        if (this.autoTimer) {
            clearInterval(this.autoTimer);
            this.autoTimer = null;
        }
        this.autoPath = [];
        this.autoTarget = null;
    },

    toggleAutoFace() {
        this.autoFace = !this.autoFace;
        const b = document.getElementById("btn-autoface");
        if (b) {
            b.innerText = this.autoFace ? "🎯 自動照準:ON" : "🎯 自動照準:OFF";
            b.className = this.autoFace
                ? "px-2 py-1 rounded-xl bg-cyan-950 border border-cyan-400/60 text-cyan-200 text-[10px] font-black"
                : "px-2 py-1 rounded-xl bg-slate-800 border border-slate-600 text-slate-400 text-[10px] font-black";
        }
    },

    toggleDashMode() {
        this.dashMode = !this.dashMode;
        const b = document.getElementById("btn-dash-toggle");
        if (b) {
            b.innerText = this.dashMode ? "💨 ダッシュ: ON!!" : "💨 ダッシュ: OFF (Shift)";
            b.className = this.dashMode
                ? "px-2.5 py-1 rounded-xl bg-cyan-500 text-black font-black text-[10px] shadow-lg transition"
                : "px-2.5 py-1 rounded-xl bg-black/80 border border-cyan-500/50 text-cyan-300 font-black text-[10px] shadow transition";
        }
    },

    // 攻撃・杖・投擲時のみ、正面に敵がいなければ攻撃可能な隣接敵へ自動照準！
    autoAimForCombat() {
        if (!this.autoFace || !this.run || !this.run.mapData) return;
        const r = this.run, m = r.mapData;
        const fx = r.px + r.dir.dx, fy = r.py + r.dir.dy;
        if (this.canStepDiag(r.px, r.py, r.dir.dx, r.dir.dy) &&
            m.monsters.some(e => e.hp > 0 && e.hostile && e.x === fx && e.y === fy)) {
            return; // すでに正面に敵がいる
        }
        const adj = m.monsters.find(e =>
            e.hp > 0 && e.hostile &&
            Math.abs(e.x - r.px) <= 1 && Math.abs(e.y - r.py) <= 1 &&
            this.canStepDiag(r.px, r.py, Math.sign(e.x - r.px), Math.sign(e.y - r.py))
        );
        if (adj) {
            r.dir = { dx: Math.sign(adj.x - r.px), dy: Math.sign(adj.y - r.py) };
        }
    },

    // BFS最短経路探索（タップ／クリック自動歩行用）
    findPath(tx, ty) {
        const r = this.run, m = r.mapData;
        if (!this.inBounds(tx, ty) || m.grid[ty][tx] === 0 || !r.revealed[ty][tx]) return null;

        const key = (x, y) => y * MapGen.width + x;
        const startK = key(r.px, r.py), goalK = key(tx, ty);
        if (startK === goalK) return [];

        const prev = new Int32Array(MapGen.width * MapGen.height).fill(-1);
        const vis = new Uint8Array(MapGen.width * MapGen.height);
        const q = [startK];
        vis[startK] = 1;
        let head = 0;

        // 4方向を優先しつつ8方向も探索（見やすい自然なルート）
        const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];

        while (head < q.length) {
            const cur = q[head++];
            if (cur === goalK) break;
            const cx = cur % MapGen.width, cy = Math.floor(cur / MapGen.width);

            for (const [dx, dy] of dirs) {
                const nx = cx + dx, ny = cy + dy;
                if (!this.inBounds(nx, ny)) continue;
                const nk = key(nx, ny);
                if (vis[nk]) continue;
                if (m.grid[ny][nx] === 0 || !r.revealed[ny][nx]) continue;
                if (!this.canStepDiag(cx, cy, dx, dy)) continue;

                // 目的地以外の「視界内の敵」や「既知の敵罠」は避けて通る
                if (nk !== goalK) {
                    if (m.monsters.some(e => e.hp > 0 && e.x === nx && e.y === ny && r.visible[ny][nx])) continue;
                    if (m.traps.some(t => t.x === nx && t.y === ny && t.visible && !t.friendly)) continue;
                }
                vis[nk] = 1;
                prev[nk] = cur;
                q.push(nk);
            }
        }

        if (!vis[goalK]) return null;
        const path = [];
        let c = goalK;
        while (c !== startK) {
            path.push({ x: c % MapGen.width, y: Math.floor(c / MapGen.width) });
            c = prev[c];
        }
        path.reverse();
        return path;
    },

    // マップのマスをクリック／タップしたときの超快適スマート移動！
    walkToTile(tx, ty, forceDash = false) {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        const r = this.run, m = r.mapData;

        // 足元タップ：階段・罠抜・アイテム拾い
        if (tx === r.px && ty === r.py) {
            this.playerFootAction();
            return;
        }

        const rawDx = Math.sign(tx - r.px);
        const rawDy = Math.sign(ty - r.py);
        const cheb = Math.max(Math.abs(tx - r.px), Math.abs(ty - r.py));

        // 隣接1マスかつ直接進める（角越しでない）なら即1歩移動／攻撃！
        if (cheb === 1 && this.canStepDiag(r.px, r.py, rawDx, rawDy)) {
            this.inputDir(rawDx, rawDy, forceDash);
            return;
        }

        // 離れた探索済み床マスなら BFS 最短経路でトコトコ自動歩行！
        const path = this.findPath(tx, ty);
        if (path && path.length > 0 && r.confused <= 0) {
            // 歩行開始時点で視界内にいる敵IDを記録（新規に敵が見えたら即停止するため）
            const initSeenIds = new Set(
                m.monsters.filter(e => e.hp > 0 && e.hostile && r.visible[e.y][e.x]).map(e => e.id)
            );
            const targetMob = m.monsters.find(e => e.hp > 0 && e.x === tx && e.y === ty && r.visible[ty][tx]);

            this.autoPath = path;
            this.autoTarget = { x: tx, y: ty };
            DungeonCanvas.render();

            const stepAuto = () => {
                if (!this.inDungeon || !this.run || this.run.dead || this.autoPath.length === 0) {
                    this.cancelAuto();
                    DungeonCanvas.render();
                    return;
                }
                const next = this.autoPath.shift();
                const dx = next.x - this.run.px;
                const dy = next.y - this.run.py;
                if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || (dx === 0 && dy === 0)) {
                    this.cancelAuto();
                    DungeonCanvas.render();
                    return;
                }

                const prevFloor = this.run.floor;
                const prevHp = this.run.hp;
                const prevThief = this.run.thiefMode;
                const movedOrActed = this.playerMove(dx, dy, true);

                if (!movedOrActed || !this.run || this.run.dead || this.run.floor !== prevFloor) {
                    this.cancelAuto();
                    DungeonCanvas.render();
                    return;
                }
                // 敵への攻撃、被弾、混乱、泥棒発動、階段到着で即停止！
                if (this.run.hp < prevHp || this.run.confused > 0 || (!prevThief && this.run.thiefMode)) {
                    this.cancelAuto();
                    DungeonCanvas.render();
                    return;
                }
                if (this.run.mapData.grid[this.run.py][this.run.px] === 3 && this.autoPath.length === 0) {
                    this.cancelAuto();
                    DungeonCanvas.render();
                    return;
                }
                // 新たな敵が視界に入ったら即安全停止！（狙っていた敵本人のみ例外）
                const dangerMob = this.run.mapData.monsters.find(e =>
                    e.hp > 0 && e.hostile && this.run.visible[e.y][e.x] &&
                    (!initSeenIds.has(e.id) || (Math.abs(e.x - this.run.px) <= 1 && Math.abs(e.y - this.run.py) <= 1 && (!targetMob || e.id !== targetMob.id)))
                );
                if (dangerMob) {
                    this.cancelAuto();
                    DungeonCanvas.render();
                    return;
                }
            };

            // 最初の1歩は即実行（レスポンス最速！）
            stepAuto();
            if (this.autoPath.length > 0) {
                this.autoTimer = setInterval(stepAuto, 72);
            }
            return;
        }

        // フォールバック：壁や未踏エリアをクリックした場合でも、クリック方向へ進める軸へ1歩スライド！
        const adx = Math.abs(tx - r.px), ady = Math.abs(ty - r.py);
        const candidates = [];
        if (rawDx !== 0 && rawDy !== 0) {
            if (this.canStepDiag(r.px, r.py, rawDx, rawDy)) candidates.push([rawDx, rawDy]);
            if (adx >= ady) { candidates.push([rawDx, 0], [0, rawDy]); }
            else { candidates.push([0, rawDy], [rawDx, 0]); }
        } else {
            candidates.push([rawDx, rawDy]);
        }
        for (const [cdx, cdy] of candidates) {
            if (cdx === 0 && cdy === 0) continue;
            const nx = r.px + cdx, ny = r.py + cdy;
            if (this.inBounds(nx, ny) && m.grid[ny][nx] !== 0 && this.canStepDiag(r.px, r.py, cdx, cdy)) {
                this.inputDir(cdx, cdy, forceDash);
                return;
            }
        }
        SFX.bump();
    },

    // 💤 HP全快まで安全足踏み回復！
    restUntilHealed() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        const r = this.run, m = r.mapData;
        if (r.hp >= r.maxHp) { UI.toast("✨ HPはすでに全快だ！", "emerald"); return; }
        if (r.belly <= 25) { SFX.alert(); UI.toast("🍙 満腹度が低いぞ！先におにぎりを食べよう", "amber"); return; }
        if (m.monsters.some(e => e.hp > 0 && e.hostile && r.visible[e.y][e.x])) {
            SFX.alert(); UI.toast("⚠️ 視界内に妖怪がいるので足踏み回復できない！", "rose"); return;
        }

        UI.toast("💤 安全にHP回復中…（敵が見えたら即停止）", "emerald");
        this.autoTimer = setInterval(() => {
            if (!this.inDungeon || !this.run || this.run.dead) { this.cancelAuto(); return; }
            const cr = this.run, cm = cr.mapData;
            if (cr.hp >= cr.maxHp || cr.belly <= 25 || cr.confused > 0 ||
                cm.monsters.some(e => e.hp > 0 && e.hostile && cr.visible[e.y][e.x])) {
                this.cancelAuto();
                if (cr.hp >= cr.maxHp) UI.toast("✨ HPが全快した！", "emerald");
                return;
            }
            const prevHp = cr.hp;
            this.endPlayerTurn();
            if (this.run && this.run.hp < prevHp) this.cancelAuto();
        }, 45);
    },

    inputDir(dx, dy, forceDash = false) {
        this.cancelAuto();
        if (forceDash || this.dashMode) {
            this.dashMove(dx, dy);
            if (this.dashMode) this.toggleDashMode();
        } else {
            this.playerMove(dx, dy);
        }
    },

    // 通路L字カーブも自動で曲がるシレン流ダッシュ！
    dashMove(dx, dy) {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        const r = this.run, m = r.mapData;
        if (r.confused > 0) { this.playerMove(dx, dy); return; }

        let cdx = dx, cdy = dy;
        for (let step = 0; step < 16; step++) {
            const prevHp = r.hp;
            const prevRoom = m.roomGrid[r.py][r.px];
            let nx = r.px + cdx, ny = r.py + cdy;

            // 通路で突き当たったら、L字カーブ（来た方向以外に道が1本だけ）を自動追従！
            if (step > 0 && prevRoom === -1 && (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0)) {
                const turns = [];
                for (const [tx, ty] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    if (tx === -cdx && ty === -cdy) continue;
                    const ax = r.px + tx, ay = r.py + ty;
                    if (this.inBounds(ax, ay) && m.grid[ay][ax] !== 0) turns.push([tx, ty]);
                }
                if (turns.length === 1) {
                    [cdx, cdy] = turns[0];
                    nx = r.px + cdx; ny = r.py + cdy;
                } else {
                    break; // 分岐点または行き止まりで停止
                }
            }

            if (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0) break;
            if (!this.canStepDiag(r.px, r.py, cdx, cdy)) break;

            if (m.monsters.some(e => e.x === nx && e.y === ny && e.hp > 0)) {
                if (step === 0) this.playerMove(cdx, cdy);
                break;
            }
            const moved = this.playerMove(cdx, cdy);
            if (!moved || r.dead || r.hp < prevHp) break;
            if (m.monsters.some(e => e.hp > 0 && e.hostile && r.visible[e.y][e.x])) break;
            if (m.grid[r.py][r.px] === 3) break;
            if (m.roomGrid[r.py][r.px] !== prevRoom) break;
            if (m.traps.some(t => t.x === r.px && t.y === r.py && t.visible)) break;
            // 通路の分岐点でも自動停止
            if (m.roomGrid[r.py][r.px] === -1) {
                let openCount = 0;
                for (const [tx, ty] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const ax = r.px + tx, ay = r.py + ty;
                    if (this.inBounds(ax, ay) && m.grid[ay][ax] !== 0) openCount++;
                }
                if (openCount >= 3) break;
            }
        }
    },

    updateVision() {
        const r = this.run, m = r.mapData;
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
            if (rm.isMonsterHouse && !m.mhTriggered) {
                m.mhTriggered = true;
                this.cancelAuto();
                SFX.boss();
                UI.showCutin("assets/img/mob_nekomata.jpg", "MONSTER HOUSE!!", "👹 モンスターハウスだ！！", "ちび妖怪と秘宝が部屋中にひしめいている！");
                UI.log("🚨 モンスターハウスに踏み込んでしまった！！", "text-rose-400 font-black");
            }
        }
        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
                const nx = r.px + dx, ny = r.py + dy;
                if (nx >= 0 && nx < MapGen.width && ny >= 0 && ny < MapGen.height) {
                    r.visible[ny][nx] = true;
                    r.revealed[ny][nx] = true;
                }
            }
        }
    },

    /* ---------------- 装備・ステータス計算 ---------------- */
    getEquippedWeapon() { return this.profile.inventory.find(x => x.uid === this.profile.weaponUid) || null; },
    getEquippedShield() { return this.profile.inventory.find(x => x.uid === this.profile.shieldUid) || null; },
    isCurseAwakened() {
        const w = this.getEquippedWeapon(), s = this.getEquippedShield();
        return (w && w.cursed) || (s && s.cursed);
    },
    hasSeal(sealId) {
        const w = this.getEquippedWeapon(), s = this.getEquippedShield();
        return (w && w.seals && w.seals.includes(sealId)) || (s && s.seals && s.seals.includes(sealId));
    },
    calcItemPower(item) {
        if (!item) return 0;
        if (item.cat === "weapon") return (item.atk || 0) + (item.plus || 0) * 2;
        if (item.cat === "shield") return (item.def || 0) + (item.plus || 0) * 2;
        return 0;
    },
    getPlayerAtk() {
        const w = this.getEquippedWeapon();
        let atk = (this.run ? this.run.baseAtk + (this.run.lv - 1) * 3 : 8) + this.calcItemPower(w);
        if (this.isCurseAwakened()) {
            atk = Math.floor(atk * (this.profile.onsenTrait && this.profile.onsenTrait.id === "curse_lover" ? 3.0 : 2.5));
        }
        if (this.profile.onsenTrait && this.profile.onsenTrait.id === "berserk_soul") atk = Math.floor(atk * 1.5);
        if (this.run && this.run.mutation.id === "glass") atk = Math.floor(atk * 2.5);
        return atk;
    },
    getPlayerDef() {
        const s = this.getEquippedShield();
        return (this.run ? this.run.baseDef + Math.floor((this.run.lv - 1) * 1.5) : 2) + this.calcItemPower(s);
    },

    /* ---------------- 移動・攻撃・掴み投げ・足元 ---------------- */
    playerMove(dx, dy, fromAuto = false) {
        if (!this.inDungeon || !this.run || this.run.dead) return false;
        if (!fromAuto) this.cancelAuto();
        const r = this.run, m = r.mapData;

        if (r.confused > 0) {
            const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
            [dx, dy] = dirs[Math.floor(Math.random() * dirs.length)];
            UI.log("💫 混乱してフラフラと動いた！", "text-purple-300");
        }
        r.dir = { dx, dy };

        const nx = r.px + dx, ny = r.py + dy;
        if (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0 || !this.canStepDiag(r.px, r.py, dx, dy)) {
            SFX.bump();
            UI.refreshDungeonHUD();
            DungeonCanvas.render();
            return false;
        }

        const mob = m.monsters.find(e => e.x === nx && e.y === ny && e.hp > 0);
        if (mob) {
            if (mob.isShopkeeper && !mob.hostile) {
                this.interactShopkeeper(mob);
                UI.refreshDungeonHUD();
                DungeonCanvas.render();
                return false;
            }
            this.attackDirection(dx, dy);
            this.endPlayerTurn();
            return false; // 攻撃時は自動歩行を止めるためfalse返し
        }

        const prevRoom = m.roomGrid[r.py][r.px];
        r.px = nx; r.py = ny;
        const nextRoom = m.roomGrid[r.py][r.px];

        if (this.profile.onsenTrait && this.profile.onsenTrait.id === "bomb_walker" && Math.random() < 0.12) {
            if (m.grid[r.py][r.px] !== 3 && m.grid[r.py][r.px] !== 4 && !m.traps.some(t => t.x === r.px && t.y === r.py)) {
                m.traps.push({ id: Math.random().toString(36).slice(2,8), x: r.px, y: r.py, type: "mine", name: "自家製地雷", visible: true, friendly: true });
                UI.log("💣 歩く火薬庫：足元に自家製地雷を産み落とした！", "text-amber-300");
            }
        }

        if (prevRoom === m.shopRoomId && nextRoom !== m.shopRoomId && r.debt > 0 && !r.thiefMode) {
            this.triggerThiefMode();
        }

        const cIdx = m.chests.findIndex(c => c.x === r.px && c.y === r.py);
        if (cIdx !== -1) {
            const ch = m.chests.splice(cIdx, 1)[0];
            const g = ch.gold * (this.profile.onsenTrait && this.profile.onsenTrait.id === "gold_blood" ? 2 : 1);
            this.profile.gold += g;
            SFX.coin();
            this.spawnFloat(r.px, r.py, `+${g}両`, "#fde047");
            UI.log(`💰 千両箱から ${g}両 を手に入れた！`, "text-yellow-300 font-bold");
        }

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

        const trap = m.traps.find(t => t.x === r.px && t.y === r.py && !t.friendly);
        if (trap) {
            trap.visible = true;
            this.cancelAuto();
            this.triggerTrapOnPlayer(trap);
        }

        if (m.grid[r.py][r.px] === 3) {
            UI.log("🌀 足元に次の階層への階段がある！", "text-cyan-300 font-black");
        }

        SFX.step();
        this.updateVision();
        this.endPlayerTurn();
        return true;
    },

    playerWait() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        this.endPlayerTurn();
    },

    playerActionFront() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        const r = this.run, m = r.mapData;
        if (m.grid[r.py][r.px] === 3) { this.descendStairs(); return; }
        this.autoAimForCombat();
        const tx = r.px + r.dir.dx, ty = r.py + r.dir.dy;
        const mob = m.monsters.find(e => e.x === tx && e.y === ty && e.hp > 0);
        if (mob && mob.isShopkeeper && !mob.hostile) { this.interactShopkeeper(mob); return; }
        this.attackDirection(r.dir.dx, r.dir.dy);
        this.endPlayerTurn();
    },

    playerFootAction() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        const r = this.run, m = r.mapData;
        if (m.grid[r.py][r.px] === 3) { this.descendStairs(); return; }
        const tIdx = m.traps.findIndex(t => t.x === r.px && t.y === r.py && t.visible);
        if (tIdx !== -1) {
            if (this.profile.inventory.length >= 20) { UI.toast("⚠️ 持ち物が満杯で罠を引っこ抜けない！", "rose"); return; }
            const tr = m.traps.splice(tIdx, 1)[0];
            this.profile.inventory.push(makeItemInstance("item_mine"));
            SFX.pickup();
            UI.log(`💥 【${tr.name}】を床から引っこ抜き、投擲爆弾として回収！`, "text-amber-300 font-bold");
            this.endPlayerTurn();
            return;
        }
        const iIdx = m.groundItems.findIndex(g => g.x === r.px && g.y === r.py);
        if (iIdx !== -1) {
            if (this.profile.inventory.length >= 20) { UI.toast("⚠️ 持ち物が満杯だ！持ち物画面から「🔄交換」しよう", "amber"); return; }
            const gi = m.groundItems.splice(iIdx, 1)[0];
            this.profile.inventory.push(gi.item);
            SFX.pickup();
            UI.log(`🎒 足元の【${this.getItemDisplayName(gi.item)}】を拾った！`, "text-cyan-300");
            this.endPlayerTurn();
            return;
        }
        UI.toast("👣 足元には何もないぞ", "amber");
    },

    playerGrabThrow() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        const r = this.run, m = r.mapData;
        this.autoAimForCombat();
        let target = m.monsters.find(e => e.x === r.px + r.dir.dx && e.y === r.py + r.dir.dy && e.hp > 0 && this.canStepDiag(r.px, r.py, r.dir.dx, r.dir.dy));
        if (!target) {
            target = m.monsters.find(e => e.hp > 0 && Math.abs(e.x - r.px) <= 1 && Math.abs(e.y - r.py) <= 1 && this.canStepDiag(r.px, r.py, Math.sign(e.x - r.px), Math.sign(e.y - r.py)));
            if (target) r.dir = { dx: Math.sign(target.x - r.px), dy: Math.sign(target.y - r.py) };
        }
        if (!target) {
            if (m.traps.some(t => t.x === r.px && t.y === r.py && t.visible)) { this.playerFootAction(); return; }
            UI.toast("💥 隣接マスに掴める敵がいない！", "amber");
            return;
        }
        if (target.isShopkeeper && !target.hostile) this.triggerThiefMode();

        const { dx, dy } = r.dir;
        let cx = target.x, cy = target.y, collidedMob = null;
        for (let step = 0; step < 7; step++) {
            const nx = cx + dx, ny = cy + dy;
            if (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0 || !this.canStepDiag(cx, cy, dx, dy)) break;
            const other = m.monsters.find(e => e.id !== target.id && e.x === nx && e.y === ny && e.hp > 0);
            if (other) { collidedMob = other; break; }
            cx = nx; cy = ny;
        }
        target.x = cx; target.y = cy; target.stunned = 2;
        SFX.boom(); r.shake = 0.25;
        const slamDmg = Math.floor(24 + this.getPlayerAtk() * 0.9);
        UI.log(`💥 ${target.name} を掴んでブン投げた！（${slamDmg}ダメ＋2T気絶）`, "text-fuchsia-300 font-black");
        this.damageMonster(target, slamDmg, true);
        if (collidedMob) {
            UI.log(`🎳 ${target.name} が ${collidedMob.name} に激突！！`, "text-amber-300 font-black");
            this.damageMonster(collidedMob, slamDmg, true);
        }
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
            if (dx === 0) dirs.push([-1, dy], [1, dy]);
            else if (dy === 0) dirs.push([dx, -1], [dx, 1]);
            else dirs.push([dx, 0], [0, dy]);
        }

        for (const [ax, ay] of dirs) {
            if (!this.canStepDiag(r.px, r.py, ax, ay)) continue;
            const tx = r.px + ax, ty = r.py + ay;
            if (!this.inBounds(tx, ty)) continue;
            r.effects.push({ kind: "slash", x: tx, y: ty, life: 0.22, maxLife: 0.22, color: this.isCurseAwakened() ? "#c084fc" : "#fbbf24" });
            const mob = m.monsters.find(e => e.x === tx && e.y === ty && e.hp > 0);
            if (mob && !targets.includes(mob)) targets.push(mob);
        }
        if (targets.length === 0) { SFX.slash(); return; }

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
                    UI.log("💣 [自] 混沌の自爆妖刀が暴発！！", "text-rose-400 font-black");
                    this.triggerExplosion(mob.x, mob.y, 80, true);
                }
            }
        }
    },

    damageMonster(mob, dmg, isSpecial = false) {
        const r = this.run, m = r.mapData;
        mob.hp -= dmg; mob.flash = 1;
        this.spawnFloat(mob.x, mob.y, `-${dmg}`, isSpecial ? "#f59e0b" : "#ffffff");
        UI.log(`⚔️ ${mob.name} に ${dmg} ダメージ！`);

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
                UI.log("🏆 深層ボス・雷神ちゃんを撃破！豪華な妖刀をドロップ！", "text-amber-300 font-black");
                this.dropItemNear(mob.x, mob.y, makeItemInstance("katana_chaos", 3, ["tri"], false));
            } else if (Math.random() < 0.24) {
                this.dropItemNear(mob.x, mob.y, this.rollRandomItem(r.floor, false));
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
        SFX.boom(); r.shake = 0.28;
        r.effects.push({ kind: "boom", x: cx, y: cy, life: 0.35, maxLife: 0.35 });
        for (const mob of [...m.monsters]) {
            if (Math.abs(mob.x - cx) <= 1 && Math.abs(mob.y - cy) <= 1) this.damageMonster(mob, dmg, true);
        }
        if (hurtPlayer && Math.abs(r.px - cx) <= 1 && Math.abs(r.py - cy) <= 1) {
            this.damagePlayer(Math.min(18, Math.floor(dmg * 0.25)), "爆発");
        }
    },

    triggerTrapOnPlayer(trap) {
        const r = this.run;
        if (trap.type === "mine") {
            UI.log("💥 爆発地雷罠を踏んだ！！大爆発！！", "text-rose-400 font-black");
            r.mapData.traps = r.mapData.traps.filter(t => t.id !== trap.id);
            this.triggerExplosion(r.px, r.py, 65, true);
        } else if (trap.type === "spin") {
            r.confused = 5; SFX.alert();
            UI.log("💫 回転混乱罠を踏んだ！5ターン混乱！", "text-purple-300 font-bold");
        } else if (trap.type === "warp") {
            this.warpPlayerRandom();
        } else if (trap.type === "hunger") {
            if (!this.profile.onsenTrait || this.profile.onsenTrait.id !== "iron_stomach") {
                r.belly = Math.max(0, r.belly - 25); SFX.alert();
                UI.log("🍙 ハラヘリ罠を踏んだ！満腹度-25！", "text-amber-400");
            }
        }
    },

    warpPlayerRandom() {
        const r = this.run, m = r.mapData;
        this.cancelAuto();
        for (let k = 0; k < 30; k++) {
            const rm = m.rooms[Math.floor(Math.random() * m.rooms.length)];
            const nx = rm.x + Math.floor(Math.random() * rm.w);
            const ny = rm.y + Math.floor(Math.random() * rm.h);
            if (!m.monsters.some(e => e.x === nx && e.y === ny && e.hp > 0)) {
                r.px = nx; r.py = ny; SFX.buff();
                UI.log("✨ 異界の空間が歪み、別の部屋へワープした！", "text-cyan-300 font-bold");
                this.checkShopThiefExit();
                this.updateVision();
                return;
            }
        }
    },

    interactShopkeeper(mob) {
        if (this.run.debt > 0) this.payShopkeeper();
        else UI.toast("🦝 店主「へいらっしゃい！絨毯の品は手に取って精算してくんな！」", "amber");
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
        UI.log(`🪙 店主に ${r.debt}両 を支払った！「毎度ありぃ！」`, "text-emerald-300 font-bold");
        r.debt = 0; SFX.coin();
        UI.refreshDungeonHUD();
        this.saveRunState();
    },

    triggerThiefMode() {
        const r = this.run, m = r.mapData;
        this.cancelAuto();
        r.thiefMode = true; r.debt = 0;
        this.profile.inventory.forEach(it => { it.forSale = false; });
        SFX.boss();
        UI.showCutin("assets/img/npc_shopkeeper.jpg", "THIEF ALERT!!", "🚨 泥棒だぁぁぁ！！", "どすこい店主が倍速で追いかけてくる！階段へ逃げろ！");
        UI.log("🚨 泥棒手配中！どすこい店主が激怒して倍速で追いかけてきた！！", "text-rose-400 font-black");
        m.monsters.forEach(mob => { if (mob.isShopkeeper) mob.hostile = true; });
    },

    /* ---------------- 道具使用・装備・投擲・置く・交換・壺合成 ---------------- */
    useInventoryItem(uid, action) {
        this.cancelAuto();
        const p = this.profile;
        const idx = p.inventory.findIndex(x => x.uid === uid);
        if (idx === -1) return;
        const item = p.inventory[idx];

        if (action === "equip") {
            if (item.cat === "weapon") {
                const cur = this.getEquippedWeapon();
                if (cur && cur.cursed && cur.uid !== item.uid) { SFX.alert(); UI.toast("🔥 現在の武器は呪われて外せない！", "rose"); return; }
                p.weaponUid = (p.weaponUid === item.uid) ? null : item.uid;
                if (this.inDungeon) {
                    UI.log(p.weaponUid ? `⚔️ 【${this.getItemDisplayName(item)}】を装備した！` : "⚔️ 武器を外した。", "text-amber-300");
                    if (p.weaponUid && item.cursed) UI.log("🔥 呪怨覚醒！！火力2.5倍＆毎ターン周囲に瘴気ダメ！", "text-fuchsia-400 font-black");
                }
            } else if (item.cat === "shield") {
                const cur = this.getEquippedShield();
                if (cur && cur.cursed && cur.uid !== item.uid) { SFX.alert(); UI.toast("🔥 現在の盾は呪われて外せない！", "rose"); return; }
                p.shieldUid = (p.shieldUid === item.uid) ? null : item.uid;
                if (this.inDungeon) UI.log(p.shieldUid ? `🛡️ 【${this.getItemDisplayName(item)}】を装備した！` : "🛡️ 盾を外した。", "text-cyan-300");
            }
            SFX.step();
            if (!this.inDungeon) {
                UI.refreshHub(); UI.renderInventoryModal(); this.save(false); return;
            }
            UI.toggleModal("inventory-modal", false);
            this.endPlayerTurn();
            return;
        }

        if (!this.inDungeon || !this.run || this.run.dead) {
            UI.toast("♨️ 拠点では装備変更・倉庫・合成釜を使おう！", "amber");
            return;
        }

        const r = this.run, m = r.mapData;

        if (action === "drop") {
            if (item.cursed && (p.weaponUid === uid || p.shieldUid === uid)) { SFX.alert(); UI.toast("🔥 呪われていて置けない！", "rose"); return; }
            if (p.weaponUid === uid) p.weaponUid = null;
            if (p.shieldUid === uid) p.shieldUid = null;
            p.inventory.splice(idx, 1);
            this.autoRefillQuickSlot(item);
            if (item.forSale && m.grid[r.py][r.px] === 4 && !r.thiefMode) {
                r.debt = Math.max(0, r.debt - (item.salePrice || 0));
                UI.log(`🛒 商品【${this.getItemDisplayName(item)}】を棚へ返却した（未払残: ${r.debt}両）。`, "text-emerald-300");
            } else {
                UI.log(`👣 【${this.getItemDisplayName(item)}】を足元に置いた。`);
            }
            this.dropItemNear(r.px, r.py, item);
            SFX.step();
            UI.toggleModal("inventory-modal", false);
            this.endPlayerTurn();
            return;
        }

        if (action === "swap_floor") {
            const gIdx = m.groundItems.findIndex(g => g.x === r.px && g.y === r.py);
            if (gIdx === -1) { UI.toast("👣 足元に交換できるアイテムがないぞ！", "amber"); return; }
            if (item.cursed && (p.weaponUid === uid || p.shieldUid === uid)) { SFX.alert(); UI.toast("🔥 呪われていて交換できない！", "rose"); return; }
            if (p.weaponUid === uid) p.weaponUid = null;
            if (p.shieldUid === uid) p.shieldUid = null;
            const groundItem = m.groundItems.splice(gIdx, 1)[0].item;
            p.inventory.splice(idx, 1);
            this.autoRefillQuickSlot(item);
            if (item.forSale && m.grid[r.py][r.px] === 4 && !r.thiefMode) {
                r.debt = Math.max(0, r.debt - (item.salePrice || 0));
            }
            m.groundItems.push({ x: r.px, y: r.py, item });
            if (groundItem.forSale) r.debt += (groundItem.salePrice || 0);
            p.inventory.push(groundItem);
            SFX.pickup();
            UI.log(`🔄 【${this.getItemDisplayName(item)}】を置き、【${this.getItemDisplayName(groundItem)}】と交換した！`, "text-cyan-300 font-bold");
            UI.toggleModal("inventory-modal", false);
            this.endPlayerTurn();
            return;
        }

        if (action === "throw") {
            if (item.cursed && (p.weaponUid === uid || p.shieldUid === uid)) { SFX.alert(); UI.toast("🔥 呪われていて投げられない！", "rose"); return; }
            if (p.weaponUid === uid) p.weaponUid = null;
            if (p.shieldUid === uid) p.shieldUid = null;
            p.inventory.splice(idx, 1);
            this.autoRefillQuickSlot(item);
            UI.toggleModal("inventory-modal", false);
            this.autoAimForCombat();
            this.throwItemInDir(item, r.dir.dx, r.dir.dy);
            this.endPlayerTurn();
            return;
        }

        if (action === "use") {
            if (item.cat === "pot") { UI.toggleModal("inventory-modal", false); UI.openPotModal(uid); return; }
            if (item.cat === "mine") {
                p.inventory.splice(idx, 1);
                this.autoRefillQuickSlot(item);
                m.traps.push({ id: Math.random().toString(36).slice(2,8), x: r.px, y: r.py, type: "mine", name: "設置地雷", visible: true, friendly: true });
                UI.log("💣 足元に爆発地雷を仕掛けた！", "text-amber-300");
                UI.toggleModal("inventory-modal", false);
                this.endPlayerTurn();
                return;
            }
            if (item.cat === "food") {
                p.inventory.splice(idx, 1);
                this.autoRefillQuickSlot(item);
                r.belly = Math.min(r.maxBelly, r.belly + item.belly);
                if (item.hp) r.hp = Math.min(r.maxHp, r.hp + item.hp);
                if (item.chaosFood) {
                    r.maxBelly += 5; r.belly = r.maxBelly;
                    if (Math.random() < 0.3) { r.confused = 4; UI.log("🍙 闇鍋おにぎりで少し混乱した！", "text-purple-300"); }
                }
                SFX.buff();
                UI.log(`🍙 【${item.name}】を食べた！満腹度 ${r.belly}/${r.maxBelly}`, "text-emerald-300");
            } else if (item.cat === "herb") {
                p.inventory.splice(idx, 1);
                this.autoRefillQuickSlot(item);
                r.identified[item.key] = true;
                this.applyHerbEffect(item, null);
            } else if (item.cat === "scroll") {
                p.inventory.splice(idx, 1);
                this.autoRefillQuickSlot(item);
                r.identified[item.key] = true;
                const escaped = this.applyScrollEffect(item);
                if (escaped) return;
            } else if (item.cat === "staff") {
                if (item.charges <= 0) { UI.toast("🪄 回数が0だ！敵に投げつけよう！", "amber"); return; }
                item.charges--;
                this.autoAimForCombat();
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
                UI.log(`🌿 【${item.name}】を飲みHP65回復！`, "text-emerald-300");
            } else if (item.effect === "power") {
                r.baseAtk += 3; r.maxHp += 10; r.hp += 10;
                UI.log(`🌿 【${item.name}】で基礎攻撃+3＆最大HP+10！`, "text-amber-300 font-bold");
            } else if (item.effect === "confuse") {
                r.confused = 5;
                UI.log(`🌿 【${item.name}】は狂乱キノコだった！5T混乱！`, "text-purple-300");
            } else if (item.effect === "fire") {
                this.autoAimForCombat();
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
                for (let tries = 0; tries < 30; tries++) {
                    const rm = m.rooms[Math.floor(Math.random() * m.rooms.length)];
                    const wx = rm.x + Math.floor(Math.random() * rm.w);
                    const wy = rm.y + Math.floor(Math.random() * rm.h);
                    if ((wx !== r.px || wy !== r.py) && !m.monsters.some(e => e.id !== targetMob.id && e.x === wx && e.y === wy && e.hp > 0)) {
                        targetMob.x = wx; targetMob.y = wy;
                        break;
                    }
                }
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
            const nx = cx + dx, ny = cy + dy;
            if (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0 || !this.canStepDiag(cx, cy, dx, dy)) break;
            cx = nx; cy = ny;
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
        if (item.effect === "bolt") { this.fireLineAttack(dx, dy, 65, "#38bdf8", "⚡ 雷撃錫杖"); return; }
        SFX.buff();
        let cx = r.px, cy = r.py;
        for (let step = 0; step < 9; step++) {
            const nx = cx + dx, ny = cy + dy;
            if (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0 || !this.canStepDiag(cx, cy, dx, dy)) break;
            cx = nx; cy = ny;
            r.effects.push({ kind: "slash", x: cx, y: cy, life: 0.22, maxLife: 0.22, color: "#a855f7" });
            const mob = m.monsters.find(e => e.x === cx && e.y === cy && e.hp > 0);
            if (mob) {
                if (item.effect === "swap") {
                    const ox = r.px, oy = r.py;
                    r.px = mob.x; r.py = mob.y; mob.x = ox; mob.y = oy;
                    UI.log(`🪄 場所替え！${mob.name} と位置を入れ替えた！`, "text-cyan-300 font-bold");
                    this.checkShopThiefExit();
                    this.updateVision();
                } else if (item.effect === "knock") {
                    if (mob.isShopkeeper) this.triggerThiefMode();
                    let bx = mob.x, by = mob.y;
                    for (let k = 0; k < 6; k++) {
                        const kx = bx + dx, ky = by + dy;
                        if (!this.inBounds(kx, ky) || m.grid[ky][kx] === 0 || !this.canStepDiag(bx, by, dx, dy) || (kx === r.px && ky === r.py) || m.monsters.some(e => e.id !== mob.id && e.x === kx && e.y === ky && e.hp > 0)) break;
                        bx = kx; by = ky;
                    }
                    mob.x = bx; mob.y = by;
                    UI.log(`🪄 ${mob.name} を吹き飛ばした！`, "text-amber-300 font-bold");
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
        let cx = r.px, cy = r.py, hitMob = null;
        for (let step = 0; step < 8; step++) {
            const nx = cx + dx, ny = cy + dy;
            if (!this.inBounds(nx, ny) || m.grid[ny][nx] === 0 || !this.canStepDiag(cx, cy, dx, dy)) break;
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
            if (item.frozen) {
                UI.log(`❄️ カチコチおにぎりが ${hitMob.name} に直撃！65氷塊ダメージ！`, "text-cyan-300 font-black");
                this.damageMonster(hitMob, 65, true);
            } else if (item.cat === "herb") {
                r.identified[item.key] = true;
                this.applyHerbEffect(item, hitMob);
            } else {
                const dmg = (item.atk || item.def || 15) * 2 + (item.plus || 0) * 5;
                UI.log(`🎯 投げた【${this.getItemDisplayName(item)}】が ${hitMob.name} に直撃！`, "text-amber-300 font-bold");
                this.damageMonster(hitMob, dmg, true);
            }
        } else {
            this.dropItemNear(cx, cy, item);
            SFX.step();
            UI.log(`投げた【${this.getItemDisplayName(item)}】が床に落ちた。`);
        }
    },

    executeDungeonPotSynth(potUid, baseUid, matUid) {
        const p = this.profile;
        const base = p.inventory.find(x => x.uid === baseUid);
        const mat = p.inventory.find(x => x.uid === matUid);
        if (!base || !mat) return;
        base.plus += (mat.plus || 0) + 1;
        base.seals = Array.from(new Set([...(base.seals || []), ...(mat.seals || [])]));
        if (mat.cursed) base.cursed = true;
        if (p.weaponUid === mat.uid) p.weaponUid = base.uid;
        if (p.shieldUid === mat.uid) p.shieldUid = base.uid;
        p.inventory = p.inventory.filter(x => x.uid !== matUid && x.uid !== potUid);
        p.quickSlots = p.quickSlots.map(q => (q === matUid || q === potUid) ? null : q);
        SFX.levelUp();
        UI.toggleModal("pot-modal", false);
        UI.log(`🏺 合成の壺が輝き【${this.getItemDisplayName(base)}】が完成した！`, "text-cyan-300 font-black");
        this.endPlayerTurn();
    },

    descendStairs() {
        if (!this.inDungeon || !this.run || this.run.dead) return;
        this.cancelAuto();
        const r = this.run;
        if (r.mapData.grid[r.py][r.px] !== 3) return;
        if (r.thiefMode) UI.toast("🏆 泥棒大成功！！盗んだ品は全部タダだぜ！！", "amber");
        this.profile.inventory.forEach(it => { it.forSale = false; });
        this.setupFloor(r.floor + 1);
    },

    /* ---------------- ターン進行＆個性派6種妖怪AI ---------------- */
    endPlayerTurn() {
        const r = this.run, m = r.mapData;
        if (!r || r.dead) return;
        r.turns++;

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
            r.confused = Math.max(0, r.confused - ((this.profile.onsenTrait && this.profile.onsenTrait.id === "regen_mist") ? 2 : 1));
        }

        if (this.isCurseAwakened()) {
            const miasma = this.hasSeal("curse") ? 18 : 9;
            for (const mob of [...m.monsters]) {
                if (mob.hostile && Math.abs(mob.x - r.px) <= 1 && Math.abs(mob.y - r.py) <= 1) {
                    this.damageMonster(mob, miasma, true);
                }
            }
        }

        const hasteBonus = r.mutation.id === "haste" ? 1 : 0;
        const playerFast = r.thiefMode && this.hasSeal("thief");

        for (const mob of [...m.monsters]) {
            if (mob.hp <= 0 || !mob.hostile) continue;
            if (r.mutation.id === "blizzard" && Math.random() < 0.25) {
                mob.stunned = Math.max(mob.stunned, 1);
                if (r.visible[mob.y][mob.x]) this.spawnFloat(mob.x, mob.y, "❄️凍結!", "#38bdf8");
            }
            if (mob.stunned > 0) { mob.stunned--; continue; }
            if (mob.slowed > 0) { mob.slowed--; if (r.turns % 2 === 0) continue; }
            const actions = Math.min(2, Math.max(1, mob.speed + hasteBonus - (playerFast ? 1 : 0)));
            for (let a = 0; a < actions; a++) {
                if (r.dead || mob.hp <= 0) break;
                this.stepMonsterAI(mob);
            }
        }

        if (r.thiefMode && r.turns % 3 === 0 && m.monsters.length < 18) {
            const rm = m.rooms[Math.floor(Math.random() * m.rooms.length)];
            const sx = rm.x + Math.floor(Math.random() * rm.w);
            const sy = rm.y + Math.floor(Math.random() * rm.h);
            if ((sx !== r.px || sy !== r.py) && !m.monsters.some(e => e.x === sx && e.y === sy)) {
                m.monsters.push({
                    id: Math.random().toString(36).slice(2,8),
                    key: "nekomata", name: "泥棒番犬・猫又", img: "mob_nekomata",
                    badge: "倍速番犬", desc: "泥棒を追撃する倍速妖怪！",
                    x: sx, y: sy, hp: 65 + r.floor * 14, maxHp: 65 + r.floor * 14,
                    atk: 20 + r.floor * 3, def: 5, exp: 45, gold: 45,
                    undead: false, speed: 2, isBoss: false, isShopkeeper: false, hostile: true,
                    trick: "double_fast", confused: 0, stunned: 0, slowed: 0, flash: 0
                });
            }
        }

        this.updateVision();
        this.saveRunState();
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
            if (this.inBounds(nx, ny) && m.grid[ny][nx] !== 0 && !m.monsters.some(e => e.x === nx && e.y === ny && e.hp > 0) && !(nx === r.px && ny === r.py)) {
                mob.x = nx; mob.y = ny;
            }
            return;
        }

        // 特殊遠隔技：提灯おばけの2マス火の玉（間に壁がないときのみ！）
        if (mob.trick === "fire_spit" && dist === 2 && (mob.x === r.px || mob.y === r.py) && Math.random() < 0.45) {
            const mx = (mob.x + r.px) >> 1, my = (mob.y + r.py) >> 1;
            if (m.grid[my][mx] !== 0) {
                r.effects.push({ kind: "slash", x: r.px, y: r.py, life: 0.25, maxLife: 0.25, color: "#f97316" });
                const dmg = Math.max(2, Math.floor(mob.atk * 0.9 - this.getPlayerDef() * 0.3));
                UI.log(`🏮 ${mob.name} が可愛い火の玉を吐いた！`, "text-orange-300");
                this.damagePlayer(dmg, mob.name);
                return;
            }
        }
        if (mob.trick === "thunder_aoe" && dist <= 2 && Math.random() < 0.35) {
            r.effects.push({ kind: "boom", x: r.px, y: r.py, life: 0.3, maxLife: 0.3 });
            const dmg = Math.max(6, Math.floor(mob.atk * 1.15 - this.getPlayerDef() * 0.4));
            UI.log(`⚡ ${mob.name} が太鼓を打ち鳴らし落雷を落とした！！`, "text-yellow-300 font-black");
            this.damagePlayer(dmg, mob.name);
            return;
        }

        // 近接攻撃（敵も角越し攻撃は禁止！公平性統一）
        const canHitMelee = dist <= 1 && this.canStepDiag(mob.x, mob.y, r.px - mob.x, r.py - mob.y);
        if (canHitMelee) {
            if (mob.trick === "freeze_food" && Math.random() < 0.28) {
                const food = this.profile.inventory.find(it => it.cat === "food" && !it.frozen);
                if (food) {
                    food.key = "onigiri_frozen";
                    food.name = "カチコチおにぎり";
                    food.frozen = true;
                    food.belly = 25;
                    food.desc = "雪女に凍らされたおにぎり。敵に投げると65氷塊ダメージ！";
                    SFX.alert();
                    UI.log(`❄️ ${mob.name} の冷気で手持ちのおにぎりがカチコチに凍った！（投げて武器にできるぞ！）`, "text-cyan-300 font-bold");
                }
            }

            if (mob.trick === "steal_gold" && this.profile.gold >= 10 && Math.random() < 0.25) {
                const stolen = Math.min(15, this.profile.gold);
                this.profile.gold -= stolen;
                mob.gold += stolen;
                UI.log(`🦝 ${mob.name} に ${stolen}両 をちょろまかされた！（倒せば取り返せる！）`, "text-amber-300");
            }
            if (mob.trick === "curse_hit" && Math.random() < 0.12) {
                const eq = Math.random() < 0.5 ? this.getEquippedWeapon() : this.getEquippedShield();
                if (eq && !eq.cursed) {
                    eq.cursed = true;
                    UI.log(`💀 ${mob.name} の怨念で【${eq.name}】が呪われた！🔥 呪怨覚醒（火力2.5倍＆瘴気）発動！`, "text-fuchsia-300 font-black");
                }
            }

            let raw = mob.atk * (r.mutation.id === "glass" ? 1.6 : (r.mutation.id === "blizzard" ? 1.2 : 1));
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

        if (dist <= 10 || r.thiefMode) {
            const dx = Math.sign(r.px - mob.x), dy = Math.sign(r.py - mob.y);
            const candidates = [
                [dx, dy],
                Math.abs(r.px - mob.x) >= Math.abs(r.py - mob.y) ? [dx, 0] : [0, dy],
                Math.abs(r.px - mob.x) >= Math.abs(r.py - mob.y) ? [0, dy] : [dx, 0]
            ];
            for (const [mx, my] of candidates) {
                if (mx === 0 && my === 0) continue;
                const nx = mob.x + mx, ny = mob.y + my;
                if (this.inBounds(nx, ny) && m.grid[ny][nx] !== 0 &&
                    this.canStepDiag(mob.x, mob.y, mx, my) &&
                    !m.monsters.some(e => e.x === nx && e.y === ny && e.hp > 0) &&
                    !(nx === r.px && ny === r.py)) {
                    mob.x = nx; mob.y = ny;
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
        this.cancelAuto();
        r.hp = Math.max(0, r.hp - dmg);
        r.shake = 0.2;
        SFX.hurt();
        this.spawnFloat(r.px, r.py, `-${dmg}`, "#fb7185");
        UI.log(`🩸 ${sourceName} から ${dmg} ダメージ！`, "text-rose-400 font-bold");
        if (r.hp <= 0) {
            r.dead = true;
            this.finishRun(false, `第${r.floor}層で ${sourceName} に倒された……`);
        }
    },

    finishRun(survived, descText) {
        this.cancelAuto();
        this.clearRunState();
        const r = this.run, p = this.profile;
        this.pendingSalvage = null;

        if (!survived) {
            // 敗北時点の所持品を「玉藻の飛脚便（最大2個直送）」候補として退避（未払いフラグは解除）
            const snapshotItems = p.inventory.map(it => {
                const clone = Object.assign({}, it, {
                    seals: Array.isArray(it.seals) ? [...it.seals] : [],
                    forSale: false
                });
                delete clone.salePrice;
                return clone;
            });
            this.pendingSalvage = {
                items: snapshotItems,
                selectedUids: [],
                weaponUid: p.weaponUid,
                shieldUid: p.shieldUid
            };

            // リロード悪用防止のため先に基本装備＆所持金半減を確定セーブ
            p.gold = Math.floor(p.gold * 0.5);
            const w = makeItemInstance("katana_murasame", 0);
            const s = makeItemInstance("shield_oni", 0);
            const o = makeItemInstance("onigiri_big");
            const h = makeItemInstance("herb_heal");
            p.inventory = [w, s, o, h];
            p.weaponUid = w.uid;
            p.shieldUid = s.uid;
            p.quickSlots = [o.uid, h.uid, null, null];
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
            : descText + " 倒れる直前に玉藻の狐火が飛んできた！手持ちから2つだけ倉庫へ直送できるぞ！";
        document.getElementById("res-stats").innerHTML = `
            <div class="flex justify-between"><span>到達階層</span><b class="text-amber-300">${r.floor}F (最深 ${p.bestFloor}F)</b></div>
            <div class="flex justify-between"><span>到達レベル</span><b class="text-cyan-300">Lv.${r.lv}</b></div>
            <div class="flex justify-between"><span>今回撃破数</span><b class="text-white">${r.killsThisRun}体</b></div>
            <div class="flex justify-between"><span>残所持金</span><b class="text-yellow-300">${p.gold}両</b></div>
        `;

        UI.renderResultSalvage();
        UI.toggleModal("result-modal", true);
    },

    toggleSalvageItem(uid) {
        const s = this.pendingSalvage;
        if (!s) return;
        const idx = s.selectedUids.indexOf(uid);
        if (idx !== -1) {
            s.selectedUids.splice(idx, 1);
            SFX.step();
        } else {
            if (s.selectedUids.length >= 2) {
                SFX.alert();
                UI.toast("⚠️ 倉庫へ送れるのは2つまで！別を選ぶには一度タップして外してくれ", "amber");
                return;
            }
            s.selectedUids.push(uid);
            SFX.pickup();
        }
        UI.renderResultSalvage();
    },

    returnToHubFromResult() {
        const s = this.pendingSalvage;
        if (s && s.selectedUids.length > 0) {
            const p = this.profile;
            const sentNames = [];
            for (const uid of s.selectedUids) {
                const it = s.items.find(x => x.uid === uid);
                if (it) {
                    // 倉庫が上限でも形見直送は溢れさせず確実に受け取る！
                    p.warehouse.push(it);
                    sentNames.push(this.getItemDisplayName(it, false));
                }
            }
            this.save(false);
            SFX.buff();
            if (sentNames.length > 0) {
                UI.toast(`🦊 倉庫へ直送完了！【${sentNames.join(" / ")}】`, "emerald");
            }
        }
        this.pendingSalvage = null;
        UI.toggleModal("result-modal", false);
        this.enterHub();
    },

    spawnFloat(gx, gy, text, color) {
        if (!this.run) return;
        this.run.floats.push({ x: gx, y: gy, text, color, life: 0.85, maxLife: 0.85 });
    },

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

window.addEventListener("DOMContentLoaded", () => { AccountMgr.renderList(); });
