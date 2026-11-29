/* =====================================================================
 * MUGEN YUKEMURI v1.0 - ゲームエンジン＆アカウント管理
 * ===================================================================== */
const AccountMgr = {
    KEY: "mugen_yukemuri_accounts_v1",
    SAVE_PREFIX: "mugen_yukemuri_save_v1_",
    currentId: null,

    getAll() {
        try { return JSON.parse(localStorage.getItem(this.KEY) || "{}"); } catch { return {}; }
    },
    saveAll(obj) { localStorage.setItem(this.KEY, JSON.stringify(obj)); },
    norm(name) { return name.trim().toLowerCase().replace(/\s+/g, "_"); },
    err(msg) {
        const el = document.getElementById("auth-err");
        el.innerText = msg; el.classList.remove("hidden");
    },
    register() {
        const name = document.getElementById("auth-user").value.trim();
        if (!name) return this.err("⚠️ 風来人名を入力してくれ！");
        const id = this.norm(name);
        const all = this.getAll();
        if (all[id]) return this.err("⚠️ すでに登録されている名前だ！ログインしよう。");
        all[id] = { id, displayName: name, lastPlayed: Date.now() };
        this.saveAll(all);
        this.enter(id);
    },
    login() {
        const name = document.getElementById("auth-user").value.trim();
        if (!name) return this.err("⚠️ 風来人名を入力するか一覧から選んでくれ！");
        const id = this.norm(name);
        const all = this.getAll();
        if (!all[id]) return this.err("⚠️ 登録されていない名前だ！新規作成しよう。");
        this.enter(id);
    },
    quickPick(id) {
        const all = this.getAll();
        if (all[id]) this.enter(id);
    },
    enter(id) {
        this.currentId = id;
        const all = this.getAll();
        all[id].lastPlayed = Date.now();
        this.saveAll(all);
        Engine.startHub();
    },
    logout() {
        Engine.save(false);
        this.currentId = null;
        document.getElementById("hub-screen").classList.add("hidden");
        document.getElementById("dungeon-screen").classList.add("hidden");
        document.getElementById("title-screen").classList.remove("hidden");
        this.renderList();
        UI.toast("💾 宿データを保存して退出した！", "emerald");
    },
    renderList() {
        const box = document.getElementById("acc-list");
        const cnt = document.getElementById("acc-count");
        const all = Object.values(this.getAll()).sort((a,b)=>(b.lastPlayed||0)-(a.lastPlayed||0));
        cnt.innerText = `${all.length}件`;
        if (all.length === 0) {
            box.innerHTML = `<div class="text-center py-8 text-xs text-slate-500">まだ風来人がいません。<br>左から新規作成しよう！</div>`;
            return;
        }
        box.innerHTML = all.map(a => `
            <button onclick="AccountMgr.quickPick('${a.id}')" class="w-full p-2.5 rounded-xl bg-[#181226] hover:bg-[#251b3b] border border-purple-900/50 text-left flex justify-between items-center transition">
                <span class="font-black text-xs text-white">🦊 ${a.displayName}</span>
                <span class="text-[10px] text-cyan-300">入室 ➔</span>
            </button>
        `).join("");
    }
};

const Engine = {
    s: null,
    startHub() {
        document.getElementById("title-screen").classList.add("hidden");
        document.getElementById("dungeon-screen").classList.add("hidden");
        document.getElementById("hub-screen").classList.remove("hidden");
        this.s = this.s || {
            gold: 500, hp: 100, maxHp: 100, belly: 100, floor: 1,
            weapon: {...ITEMS_DB.weapon_katana}, shield: {...ITEMS_DB.shield_oni},
            inventory: [{...ITEMS_DB.food_onigiri}, {...ITEMS_DB.herb_heal}, {...ITEMS_DB.scroll_warp}],
            warehouse: [], mutation: "通常"
        };
        document.getElementById("hub-gold").innerText = this.s.gold.toLocaleString();
        this.save(false);
        UI.toast("♨️ 湯けむり万屋へおかえりなさいませ！", "amber");
    },
    enterOnsen() {
        const buffs = ["無双の剛力（与ダメ2倍）", "金運招来（獲得ゴールド2倍）", "霊力チャージ（常時HP自動回復）", "通常"];
        this.s.mutation = buffs[Math.floor(Math.random() * buffs.length)];
        SFX.buff();
        UI.toast(`♨️ カオス温泉の効能：『${this.s.mutation}』が付与された！`, "cyan");
    },
    openWarehouse() { UI.toast("📦 倉庫機能は準備中だ！", "amber"); },
    openForge() { UI.toast("🔥 合成釜は準備中だ！", "amber"); },
    startDungeonRun() {
        document.getElementById("hub-screen").classList.add("hidden");
        document.getElementById("dungeon-screen").classList.remove("hidden");
        this.setupFloor(1);
    },
    setupFloor(floor) {
        this.s.floor = floor;
        const mapData = MapGen.generate(floor);
        this.map = mapData.grid;
        this.px = mapData.px;
        this.py = mapData.py;
        this.revealed = Array.from({length: MapGen.height}, () => Array(MapGen.width).fill(false));
        this.updateVision();

        document.getElementById("hud-floor").innerText = floor;
        document.getElementById("hud-mutation-text").innerText = this.s.mutation;
        if (this.s.mutation !== "通常") document.getElementById("hud-mutation-badge").classList.remove("hidden");
        
        UI.log(`--- 迷宮 第 ${floor} 階層へ踏み込んだ ---`);
        this.refreshDungeonUI();
    },
    updateVision() {
        // 簡易視界更新（周囲3マス）
        for (let y = Math.max(0, this.py-3); y <= Math.min(MapGen.height-1, this.py+3); y++) {
            for (let x = Math.max(0, this.px-3); x <= Math.min(MapGen.width-1, this.px+3); x++) {
                this.revealed[y][x] = true;
            }
        }
    },
    playerMove(dx, dy) {
        const nx = this.px + dx, ny = this.py + dy;
        if (nx < 0 || nx >= MapGen.width || ny < 0 || ny >= MapGen.height) return;
        if (this.map[ny][nx] === 0) {
            UI.log("壁にぶつかった。");
            return;
        }
        this.px = nx; this.py = ny;
        this.updateVision();
        if (this.map[ny][nx] === 3) {
            document.getElementById("btn-stairs").classList.remove("hidden");
            UI.log("✨ 足元に次の階層へ続く階段がある！");
        } else {
            document.getElementById("btn-stairs").classList.add("hidden");
        }
        this.refreshDungeonUI();
    },
    playerWait() {
        UI.log("その場ですっと息を整えた。");
        this.refreshDungeonUI();
    },
    playerAttackOrInteract() {
        UI.log("目の前には誰もいない。");
    },
    playerPickUp() {
        UI.log("足元には何も落ちていない。");
    },
    descendStairs() {
        this.setupFloor(this.s.floor + 1);
    },
    refreshDungeonUI() {
        document.getElementById("hud-hp").innerText = this.s.hp;
        document.getElementById("hud-max-hp").innerText = this.s.maxHp;
        document.getElementById("hud-belly").innerText = this.s.belly;
        document.getElementById("hud-gold").innerText = this.s.gold.toLocaleString();
        document.getElementById("hud-inv-count").innerText = this.s.inventory.length;
        document.getElementById("eq-weapon").innerText = this.s.weapon ? this.s.weapon.name : "なし (素手)";
        document.getElementById("eq-shield").innerText = this.s.shield ? this.s.shield.name : "なし";
        DungeonCanvas.render();
    },
    save(notify = false) {
        if (!AccountMgr.currentId || !this.s) return;
        localStorage.setItem(AccountMgr.SAVE_PREFIX + AccountMgr.currentId, JSON.stringify(this.s));
        if (notify) UI.toast("💾 宿データを保存した！", "emerald");
    }
};

window.addEventListener("DOMContentLoaded", () => {
    AccountMgr.renderList();
});
