/* =====================================================================
 * MUGEN YUKEMURI v3.2 - IME完全対応・長押し十字・経路可視化・快適UI
 * ===================================================================== */

const SFX = {
    ctx: null, muted: false,
    init() {
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
    },
    toggleMute() {
        this.muted = !this.muted;
        const b = document.getElementById("btn-mute");
        if (b) b.innerText = this.muted ? "🔇" : "🔊";
    },
    tone(f, type, dur, vol = 0.08, f2 = null) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;
        try {
            const now = this.ctx.currentTime;
            const o = this.ctx.createOscillator(), g = this.ctx.createGain();
            o.type = type; o.frequency.setValueAtTime(f, now);
            if (f2) o.frequency.exponentialRampToValueAtTime(f2, now + dur);
            g.gain.setValueAtTime(vol, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            o.connect(g); g.connect(this.ctx.destination);
            o.start(now); o.stop(now + dur);
        } catch {}
    },
    step() { this.tone(180, "triangle", 0.035, 0.04, 120); },
    bump() { this.tone(95, "square", 0.05, 0.05, 70); },
    slash() { this.tone(420, "triangle", 0.07, 0.07, 160); },
    hit() { this.tone(240, "sawtooth", 0.09, 0.11, 75); },
    hurt() { this.tone(140, "sawtooth", 0.16, 0.13, 55); },
    kill() { this.tone(320, "sine", 0.08, 0.08, 640); },
    pickup() { this.tone(560, "sine", 0.06, 0.08, 840); },
    coin() { this.tone(980, "sine", 0.07, 0.08, 1320); },
    buff() { this.tone(440, "sine", 0.14, 0.09, 880); },
    levelUp() { this.tone(523, "triangle", 0.1, 0.1, 784); setTimeout(() => this.tone(784, "triangle", 0.18, 0.11, 1046), 90); },
    stairs() { this.tone(360, "sine", 0.18, 0.09, 180); },
    boom() { this.tone(110, "sawtooth", 0.3, 0.16, 28); },
    alert() { this.tone(190, "sawtooth", 0.15, 0.1, 90); },
    boss() { this.tone(90, "sawtooth", 0.35, 0.15, 50); setTimeout(() => this.tone(130, "sawtooth", 0.3, 0.15, 65), 180); }
};

const Assets = {
    imgs: {},
    ready: {},
    keys: [
        "hub_bg", "onsen_bg", "okami", "smith_oni", "hero_ronin",
        "tile_floor", "tile_wall", "tile_stairs",
        "mob_tanuki", "mob_lantern", "mob_nekomata", "mob_yukionna", "mob_skeleton",
        "boss_raijin", "npc_shopkeeper",
        "item_katana", "item_shield", "item_onigiri", "item_herb",
        "item_scroll", "item_staff", "item_pot", "trap_mine", "obj_chest"
    ],
    loadAll() {
        for (const k of this.keys) {
            if (this.imgs[k]) continue;
            const img = new Image();
            img.onload = () => {
                this.ready[k] = true;
                if (Engine.inDungeon) DungeonCanvas.render();
            };
            img.src = `assets/img/${k}.jpg`;
            this.imgs[k] = img;
        }
    },
    get(k) { return this.ready[k] ? this.imgs[k] : null; }
};

const UI = {
    invTab: "all",
    selectedInvUid: null,
    dpadVisible: true,

    showScreen(name) {
        ["title-screen", "hub-screen", "dungeon-screen"].forEach(id => {
            document.getElementById(id).classList.add("hidden");
        });
        const map = { title: "title-screen", hub: "hub-screen", dungeon: "dungeon-screen" };
        document.getElementById(map[name]).classList.remove("hidden");
        if (name === "dungeon") DungeonCanvas.ensureSizeAndRender();
    },

    toggleModal(id, show) {
        const el = document.getElementById(id);
        if (!el) return;
        if (show) {
            Engine.cancelAuto();
            el.classList.remove("hidden");
        } else {
            el.classList.add("hidden");
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        }
    },

    toggleDpad() {
        this.dpadVisible = !this.dpadVisible;
        const el = document.getElementById("dpad-container");
        if (el) el.classList.toggle("hidden", !this.dpadVisible);
        const btn = document.getElementById("btn-toggle-dpad");
        if (btn) btn.className = this.dpadVisible
            ? "px-2 py-1 rounded-xl bg-slate-800 border border-amber-500/40 text-amber-200 text-[10px] font-black"
            : "px-2 py-1 rounded-xl bg-slate-900 border border-slate-700 text-slate-500 text-[10px] font-black";
    },

    openPortrait(src, title) {
        document.getElementById("portrait-modal-img").src = src;
        document.getElementById("portrait-modal-title").innerText = title;
        this.toggleModal("portrait-modal", true);
    },

    showCutin(imgSrc, tag, title, sub) {
        const box = document.getElementById("event-cutin");
        document.getElementById("cutin-img").src = imgSrc;
        document.getElementById("cutin-tag").innerText = tag;
        document.getElementById("cutin-title").innerText = title;
        document.getElementById("cutin-sub").innerText = sub;
        box.classList.remove("hidden");
        clearTimeout(this._cutinTimer);
        this._cutinTimer = setTimeout(() => box.classList.add("hidden"), 3000);
    },

    showInspect(imgKey, title, sub) {
        const card = document.getElementById("inspect-card");
        if (!imgKey) { card.classList.add("hidden"); return; }
        document.getElementById("inspect-img").src = `assets/img/${imgKey}.jpg`;
        document.getElementById("inspect-title").innerText = title;
        document.getElementById("inspect-sub").innerText = sub;
        card.classList.remove("hidden");
    },

    log(msg, cls = "text-slate-200") {
        const box = document.getElementById("game-log");
        if (!box) return;
        const div = document.createElement("div");
        div.className = cls;
        div.innerText = msg;
        box.appendChild(div);
        while (box.children.length > 80) box.removeChild(box.firstChild);
        box.scrollTop = box.scrollHeight;
    },

    toast(msg, tone = "cyan") {
        const box = document.getElementById("toast-box");
        const el = document.createElement("div");
        const col = tone === "rose" ? "border-rose-500 bg-rose-950/95 text-rose-100"
                  : tone === "amber" ? "border-amber-400 bg-amber-950/95 text-amber-100"
                  : tone === "emerald" ? "border-emerald-400 bg-emerald-950/95 text-emerald-100"
                  : "border-cyan-400 bg-cyan-950/95 text-cyan-100";
        el.className = `toast-msg px-4 py-2 rounded-xl border ${col} text-xs font-black shadow-2xl whitespace-nowrap`;
        el.innerText = msg;
        box.appendChild(el);
        setTimeout(() => el.remove(), 2300);
    },

    /* ---------------- 拠点画面 ---------------- */
    refreshHub() {
        const p = Engine.profile;
        if (!p) return;
        document.getElementById("hub-player-name").innerText = p.name;
        document.getElementById("hub-best-floor").innerText = p.bestFloor;
        document.getElementById("hub-gold").innerText = p.gold.toLocaleString();
        document.getElementById("hub-onsen-text").innerText = p.onsenTrait ? p.onsenTrait.name : "未入浴";
        document.getElementById("hub-inv-cnt").innerText = `${p.inventory.length}/20`;
        document.getElementById("hub-wh-cnt").innerText = `${p.warehouse.length}/${Engine.WAREHOUSE_MAX}`;

        const w = Engine.getEquippedWeapon();
        const s = Engine.getEquippedShield();
        document.getElementById("hub-eq-weapon").innerText = w ? `${Engine.getItemDisplayName(w, false)} ${Engine.getItemSealsText(w)}` : "素手";
        document.getElementById("hub-eq-shield").innerText = s ? `${Engine.getItemDisplayName(s, false)} ${Engine.getItemSealsText(s)}` : "なし";
        const hwImg = document.getElementById("hub-eq-weapon-img");
        const hsImg = document.getElementById("hub-eq-shield-img");
        if (hwImg) { hwImg.src = `assets/img/${w ? w.img : "item_katana"}.jpg`; hwImg.style.opacity = w ? "1" : "0.35"; }
        if (hsImg) { hsImg.src = `assets/img/${s ? s.img : "item_shield"}.jpg`; hsImg.style.opacity = s ? "1" : "0.35"; }
    },

    openOnsenModal() {
        const p = Engine.profile;
        document.getElementById("onsen-current-box").innerHTML = p.onsenTrait
            ? `✨ 現在の体質：【${p.onsenTrait.name}】<br><span class="text-[11px] text-slate-300 font-normal">${p.onsenTrait.desc}</span>`
            : `まだ湯に浸かっていません（初回無料・2回目以降50両）`;
        this.toggleModal("onsen-modal", true);
    },

    openWarehouseModal() {
        const p = Engine.profile;
        document.getElementById("wh-inv-cnt").innerText = `${p.inventory.length}/20`;
        document.getElementById("wh-box-cnt").innerText = `${p.warehouse.length}/${Engine.WAREHOUSE_MAX}`;
        const renderInvRow = (item) => {
            const isEq = p.weaponUid === item.uid || p.shieldUid === item.uid;
            return `
                <button onclick="Engine.moveToWarehouse('${item.uid}')" class="w-full p-2 rounded-xl bg-[#161024] hover:bg-[#23193a] border border-purple-900/60 flex items-center gap-2.5 text-left transition">
                    <img src="assets/img/${item.img}.jpg" class="w-9 h-9 rounded-lg object-cover border border-amber-500/40 shrink-0">
                    <div class="flex-1 min-w-0">
                        <div class="text-xs font-black ${item.cursed ? "text-fuchsia-300" : "text-white"} truncate">${isEq ? "★" : ""}${Engine.getItemDisplayName(item, false)}</div>
                        <div class="text-[10px] text-amber-300 truncate">${Engine.getItemSealsText(item) || item.desc}</div>
                    </div>
                    <span class="text-[10px] font-black text-cyan-300 shrink-0">預ける ➔</span>
                </button>
            `;
        };
        const renderWhRow = (item) => {
            const sellVal = Math.max(20, Math.floor((item.price || 60) * 0.5) + (item.plus || 0) * 25);
            return `
                <div class="w-full p-1.5 rounded-xl bg-[#161024] border border-purple-900/60 flex items-center gap-2">
                    <button onclick="Engine.moveToInventory('${item.uid}')" class="flex-1 min-w-0 flex items-center gap-2 text-left hover:opacity-90 transition">
                        <img src="assets/img/${item.img}.jpg" class="w-9 h-9 rounded-lg object-cover border border-amber-500/40 shrink-0">
                        <div class="flex-1 min-w-0">
                            <div class="text-xs font-black ${item.cursed ? "text-fuchsia-300" : "text-white"} truncate">${Engine.getItemDisplayName(item, false)}</div>
                            <div class="text-[10px] text-amber-300 truncate">${Engine.getItemSealsText(item) || item.desc}</div>
                        </div>
                        <span class="text-[10px] font-black text-cyan-300 shrink-0">⬅ 出す</span>
                    </button>
                    <button onclick="Engine.sellFromWarehouse('${item.uid}')" class="px-2 py-1.5 rounded-lg bg-amber-950/90 hover:bg-amber-800 border border-amber-500/50 text-amber-300 font-black text-[9px] shrink-0" title="この品を売却する">
                        🪙${sellVal}両
                    </button>
                </div>
            `;
        };
        document.getElementById("wh-inv-list").innerHTML = p.inventory.length ? p.inventory.map(renderInvRow).join("") : `<div class="text-center py-6 text-xs text-slate-500">手持ちが空です</div>`;
        document.getElementById("wh-box-list").innerHTML = p.warehouse.length ? p.warehouse.map(renderWhRow).join("") : `<div class="text-center py-6 text-xs text-slate-500">倉庫は空です</div>`;
        this.toggleModal("warehouse-modal", true);
    },

    openForgeModal() {
        Engine.forgeBaseUid = null; Engine.forgeMatUid = null;
        this.renderForgeModal();
        this.toggleModal("forge-modal", true);
    },

    renderForgeModal() {
        const p = Engine.profile;
        const invEq = p.inventory.filter(x => x.cat === "weapon" || x.cat === "shield").map(it => ({ it, loc: "inv" }));
        const whEq = p.warehouse.filter(x => x.cat === "weapon" || x.cat === "shield").map(it => ({ it, loc: "wh" }));
        const allEq = [...invEq, ...whEq];
        const baseObj = allEq.find(e => e.it.uid === Engine.forgeBaseUid);
        const matObj = allEq.find(e => e.it.uid === Engine.forgeMatUid);
        const base = baseObj ? baseObj.it : null;
        const mat = matObj ? matObj.it : null;

        document.getElementById("forge-selection-status").innerText = !base
            ? "① 強化したい【ベース装備】を1つ選んでくれ！（手持ち・倉庫どっちでもOK）"
            : (!mat ? `ベース：【${Engine.getItemDisplayName(base, false)}】➔ ② 溶かす【素材装備】を選べ！`
                    : `🔥 【${Engine.getItemDisplayName(base, false)}】＋【${Engine.getItemDisplayName(mat, false)}】準備OK！${mat.cursed ? "（※呪いも移るぞ！）" : ""}`);
        document.getElementById("btn-do-synth").disabled = !(base && mat);
        document.getElementById("forge-equip-list").innerHTML = allEq.length
            ? allEq.map(({ it, loc }) => {
                const tag = it.uid === Engine.forgeBaseUid ? "🔥ベース" : (it.uid === Engine.forgeMatUid ? "⚗️素材" : "選択");
                const border = it.uid === Engine.forgeBaseUid ? "border-amber-400 bg-amber-950/35"
                             : (it.uid === Engine.forgeMatUid ? "border-rose-400 bg-rose-950/35" : "border-purple-900/50 bg-black/50");
                const locBadge = loc === "inv"
                    ? `<span class="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-500/40 text-cyan-200 text-[9px] font-black">🎒手持ち</span>`
                    : `<span class="px-1.5 py-0.5 rounded bg-amber-950 border border-amber-500/40 text-amber-200 text-[9px] font-black">📦倉庫</span>`;
                return `
                    <button onclick="Engine.selectForgeItem('${it.uid}')" class="w-full p-2.5 rounded-xl border ${border} flex items-center gap-3 text-left transition">
                        <img src="assets/img/${it.img}.jpg" class="w-10 h-10 rounded-lg object-cover border border-amber-500/40 shrink-0">
                        <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-1.5">
                                ${locBadge}
                                <span class="text-xs font-black ${it.cursed ? "text-fuchsia-300" : "text-white"} truncate">${Engine.getItemDisplayName(it, false)}</span>
                            </div>
                            <div class="text-[10px] text-amber-300 truncate mt-0.5">${it.cat === "weapon" ? "攻" : "防"}${Engine.calcItemPower(it)} ｜ 印: ${Engine.getItemSealsText(it) || "なし"}</div>
                        </div>
                        <span class="text-[10px] font-black text-cyan-300 shrink-0">${tag}</span>
                    </button>
                `;
            }).join("")
            : `<div class="text-center py-6 text-xs text-slate-400">手持ち・倉庫に武器・盾がありません</div>`;
    },

    openShopHubModal() {
        const p = Engine.profile;
        document.getElementById("hub-shop-gold").innerText = p.gold.toLocaleString();
        const catalog = ["onigiri_big", "herb_heal", "scroll_escape", "scroll_boom", "staff_swap", "pot_synth", "katana_bakuretu", "shield_belly"];
        document.getElementById("hub-shop-list").innerHTML = catalog.map(k => {
            const tpl = ITEM_TEMPLATES.find(t => t.key === k);
            return `
                <div class="p-2.5 rounded-xl bg-black/50 border border-purple-900/50 flex items-center gap-2.5">
                    <img src="assets/img/${tpl.img}.jpg" class="w-10 h-10 rounded-lg object-cover border border-amber-500/40 shrink-0">
                    <div class="flex-1 min-w-0">
                        <div class="text-xs font-black text-white">${tpl.name}</div>
                        <div class="text-[10px] text-slate-400 truncate">${tpl.desc}</div>
                    </div>
                    <button onclick="Engine.buyHubShopItem('${tpl.key}', ${tpl.price})" class="px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-black text-[10px] shrink-0">${tpl.price}両</button>
                </div>
            `;
        }).join("");
        this.toggleModal("hub-shop-modal", true);
    },

    openHubSaveModal() { Engine.save(false); this.toggleModal("save-modal", true); },

    /* ---------------- ダンジョンHUD・4枠クイック・スマート足元 ---------------- */
    refreshDungeonHUD() {
        const r = Engine.run, p = Engine.profile;
        if (!r || !p) return;

        document.getElementById("hud-floor").innerText = r.floor;
        document.getElementById("hud-lv").innerText = r.lv;
        document.getElementById("hud-hp-bar").style.width = `${Math.max(0, Math.min(100, (r.hp / r.maxHp) * 100))}%`;
        document.getElementById("hud-hp-txt").innerText = `${r.hp}/${r.maxHp}`;
        document.getElementById("hud-belly").innerText = r.belly;
        document.getElementById("hud-max-belly").innerText = r.maxBelly;
        document.getElementById("hud-gold").innerText = p.gold.toLocaleString();
        document.getElementById("hud-inv-count").innerText = p.inventory.length;
        document.getElementById("hud-mutation-text").innerText = r.mutation.name;

        const pills = [];
        if (Engine.isCurseAwakened()) pills.push(`<span class="px-1.5 py-0.5 rounded bg-fuchsia-900 border border-fuchsia-400 text-fuchsia-200 text-[9px]">🔥呪怨覚醒</span>`);
        if (r.confused > 0) pills.push(`<span class="px-1.5 py-0.5 rounded bg-purple-900 border border-purple-400 text-purple-200 text-[9px]">💫混乱(${r.confused})</span>`);
        if (p.onsenTrait) pills.push(`<span class="px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-400/60 text-cyan-200 text-[9px]">♨️${p.onsenTrait.name}</span>`);
        document.getElementById("hud-status-pills").innerHTML = pills.join("");

        const footBtn = document.getElementById("btn-smart-foot");
        const m = r.mapData;
        if (m && m.grid[r.py][r.px] === 3) {
            footBtn.innerText = "🌀 階段";
            footBtn.className = "py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 text-white font-black shadow-lg animate-pulse";
        } else if (m && m.traps.some(t => t.x === r.px && t.y === r.py && t.visible)) {
            footBtn.innerText = "💥 罠抜";
            footBtn.className = "py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-black shadow-lg";
        } else if (m && m.groundItems.some(g => g.x === r.px && g.y === r.py)) {
            footBtn.innerText = "🎒 拾う";
            footBtn.className = "py-2 rounded-xl bg-amber-500 text-black font-black shadow";
        } else {
            footBtn.innerText = "👣 足元";
            footBtn.className = "py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40";
        }

        const thiefBanner = document.getElementById("thief-banner");
        if (r.thiefMode) thiefBanner.classList.remove("hidden");
        else thiefBanner.classList.add("hidden");

        const debtBar = document.getElementById("shop-debt-bar");
        if (r.debt > 0) {
            debtBar.classList.remove("hidden");
            document.getElementById("hud-debt").innerText = r.debt;
        } else {
            debtBar.classList.add("hidden");
        }

        const w = Engine.getEquippedWeapon(), s = Engine.getEquippedShield();
        document.getElementById("eq-weapon").innerText = w ? Engine.getItemDisplayName(w, false) : "素手";
        document.getElementById("eq-weapon-atk").innerText = `攻${Engine.getPlayerAtk()}`;
        document.getElementById("eq-weapon-seals").innerText = Engine.getItemSealsText(w);
        document.getElementById("eq-shield").innerText = s ? Engine.getItemDisplayName(s, false) : "なし";
        document.getElementById("eq-shield-def").innerText = `防${Engine.getPlayerDef()}`;
        document.getElementById("eq-shield-seals").innerText = Engine.getItemSealsText(s);
        const ewImg = document.getElementById("eq-weapon-img");
        const esImg = document.getElementById("eq-shield-img");
        if (ewImg) { ewImg.src = `assets/img/${w ? w.img : "item_katana"}.jpg`; ewImg.style.opacity = w ? "1" : "0.35"; }
        if (esImg) { esImg.src = `assets/img/${s ? s.img : "item_shield"}.jpg`; esImg.style.opacity = s ? "1" : "0.35"; }

        this.renderQuickBar();
    },

    renderQuickBar() {
        const p = Engine.profile;
        const bar = document.getElementById("quick-slot-bar");
        if (!bar || !p) return;
        const slots = p.quickSlots || [null, null, null, null];
        bar.innerHTML = slots.map((uid, i) => {
            const item = uid ? p.inventory.find(x => x.uid === uid) : null;
            if (!item) {
                return `
                    <button tabindex="-1" onclick="UI.openInventoryModal(); this.blur();" class="p-1.5 rounded-xl bg-black/50 border border-dashed border-slate-700 hover:border-amber-400/60 flex flex-col items-center justify-center h-14 text-[9px] text-slate-500 transition">
                        <span class="font-black text-slate-400">[${i + 1}]</span>
                        <span>空き枠</span>
                    </button>
                `;
            }
            const label = Engine.isItemIdentified(item) ? item.name.slice(0, 5) : "未識別";
            const badge = item.charges !== undefined ? `[${item.charges}]` : (item.cat === "mine" || item.frozen ? "投" : "");
            return `
                <button tabindex="-1" onclick="Engine.triggerQuickSlot(${i}); this.blur();" class="relative p-1 rounded-xl bg-[#191229] hover:bg-[#271b40] border border-cyan-500/45 hover:border-amber-400 flex flex-col items-center justify-center h-14 transition active:scale-95">
                    <span class="absolute top-0.5 left-1 text-[9px] font-black text-amber-300">${i + 1}</span>
                    ${badge ? `<span class="absolute top-0.5 right-1 text-[8px] font-black text-cyan-300">${badge}</span>` : ""}
                    <img src="assets/img/${item.img}.jpg" class="w-7 h-7 rounded-md object-cover border border-white/20">
                    <span class="text-[9px] font-bold text-slate-100 truncate w-full text-center mt-0.5">${label}</span>
                </button>
            `;
        }).join("");
    },

    /* ---------------- 持ち物＆装備比較モーダル ---------------- */
    openInventoryModal(defaultTab = null) {
        if (defaultTab) this.invTab = defaultTab;
        if (!this.selectedInvUid && Engine.profile.inventory.length > 0) {
            this.selectedInvUid = Engine.profile.inventory[0].uid;
        }
        this.renderInventoryModal();
        this.toggleModal("inventory-modal", true);
    },

    setInvTab(tab) {
        this.invTab = tab;
        this.renderInventoryModal();
    },

    selectInvItem(uid) {
        this.selectedInvUid = uid;
        this.renderInventoryModal();
    },

    filterByTab(it) {
        if (this.invTab === "all") return true;
        if (this.invTab === "equip") return it.cat === "weapon" || it.cat === "shield";
        if (this.invTab === "heal") return it.cat === "food" || it.cat === "herb";
        if (this.invTab === "magic") return it.cat === "scroll" || it.cat === "staff";
        return it.cat === "pot" || it.cat === "mine";
    },

    renderInventoryModal() {
        const p = Engine.profile;
        document.getElementById("modal-inv-count").innerText = p.inventory.length;

        document.querySelectorAll("#inv-tabs .inv-tab").forEach(btn => {
            const active = btn.dataset.tab === this.invTab;
            btn.className = `inv-tab py-1.5 rounded-xl border transition ${active ? "inv-tab-active" : "inv-tab-idle"}`;
        });

        const filtered = p.inventory.filter(it => this.filterByTab(it));
        const list = document.getElementById("modal-inv-list");

        if (filtered.length === 0) {
            list.innerHTML = `<div class="col-span-full text-center py-8 text-xs text-slate-500">このカテゴリの道具はありません</div>`;
        } else {
            if (!filtered.some(x => x.uid === this.selectedInvUid)) this.selectedInvUid = filtered[0].uid;
            list.innerHTML = filtered.map(it => {
                const isEq = p.weaponUid === it.uid || p.shieldUid === it.uid;
                const isSel = this.selectedInvUid === it.uid;
                const qIdx = (p.quickSlots || []).indexOf(it.uid);
                return `
                    <button onclick="UI.selectInvItem('${it.uid}')" class="p-2 rounded-xl border text-left flex items-center gap-2.5 transition ${isSel ? "border-amber-400 bg-amber-950/35 ring-1 ring-amber-400/50" : "border-purple-900/60 bg-black/50 hover:bg-[#1e1532]"}">
                        <img src="assets/img/${it.img}.jpg" class="w-10 h-10 rounded-lg object-cover border border-amber-500/40 shrink-0">
                        <div class="flex-1 min-w-0">
                            <div class="text-xs font-black ${it.cursed ? "text-fuchsia-300" : "text-white"} truncate">
                                ${isEq ? "★" : ""}${Engine.getItemDisplayName(it, true)}
                            </div>
                            <div class="flex items-center gap-1.5 mt-0.5 text-[10px]">
                                ${it.cat === "weapon" ? `<span class="text-amber-300 font-bold">攻${Engine.calcItemPower(it)}</span>` : ""}
                                ${it.cat === "shield" ? `<span class="text-cyan-300 font-bold">防${Engine.calcItemPower(it)}</span>` : ""}
                                ${qIdx !== -1 ? `<span class="px-1 rounded bg-cyan-900 text-cyan-200 font-black text-[9px]">⚡${qIdx + 1}</span>` : ""}
                                ${it.forSale ? `<span class="text-rose-300 font-bold">未払${it.salePrice}両</span>` : ""}
                                <span class="text-purple-300 truncate">${Engine.getItemSealsText(it)}</span>
                            </div>
                        </div>
                    </button>
                `;
            }).join("");
        }

        const detail = document.getElementById("inv-detail-panel");
        const sel = p.inventory.find(x => x.uid === this.selectedInvUid);
        if (!sel) {
            detail.innerHTML = `<div class="text-xs text-slate-400 text-center py-2">アイテムを選択してください</div>`;
            return;
        }

        const isEq = p.weaponUid === sel.uid || p.shieldUid === sel.uid;
        const identified = Engine.isItemIdentified(sel);

        let compareHtml = "";
        if (sel.cat === "weapon" || sel.cat === "shield") {
            const cur = sel.cat === "weapon" ? Engine.getEquippedWeapon() : Engine.getEquippedShield();
            const curVal = Engine.calcItemPower(cur);
            const newVal = Engine.calcItemPower(sel);
            const diff = newVal - curVal;
            const statName = sel.cat === "weapon" ? "武器攻撃力" : "盾防御力";
            const diffStr = diff > 0 ? `<span class="text-emerald-300 font-black">(+${diff} ▲)</span>`
                          : diff < 0 ? `<span class="text-rose-400 font-black">(${diff} ▼)</span>`
                          : `<span class="text-slate-400">(±0)</span>`;
            compareHtml = `<div class="px-2.5 py-1 rounded-lg bg-[#161024] border border-amber-500/30 text-[11px] font-bold text-amber-200">${statName}: ${curVal} ➔ <b class="text-white">${newVal}</b> ${diffStr}</div>`;
        }

        const sealsDetail = (sel.seals && sel.seals.length > 0 && identified)
            ? `<div class="flex flex-wrap gap-1">${sel.seals.map(id => {
                const s = SEALS_DB[id];
                return s ? `<span class="px-1.5 py-0.5 rounded bg-purple-950 border border-purple-500/50 text-[10px] text-purple-200"><b>[${s.code}]${s.name}</b>:${s.desc}</span>` : "";
            }).join("")}</div>`
            : "";

        const mainLabel = (sel.cat === "weapon" || sel.cat === "shield") ? (isEq ? "外す" : "装備する")
                        : sel.cat === "food" ? "食べる"
                        : sel.cat === "herb" ? "飲む"
                        : sel.cat === "scroll" ? "読む"
                        : sel.cat === "staff" ? "振る"
                        : sel.cat === "mine" ? "仕掛ける"
                        : "壺で合成";
        const mainAction = (sel.cat === "weapon" || sel.cat === "shield") ? "equip" : "use";

        detail.innerHTML = `
            <div class="flex items-start gap-3">
                <img src="assets/img/${sel.img}.jpg" class="w-14 h-14 rounded-xl object-cover border-2 border-amber-400/70 shrink-0">
                <div class="flex-1 min-w-0 space-y-1">
                    <div class="text-sm font-black ${sel.cursed ? "text-fuchsia-300" : "text-white"}">${Engine.getItemDisplayName(sel, true)}</div>
                    <div class="text-[11px] text-slate-300 leading-snug">${identified ? sel.desc : "未識別の道具。飲む・読むか、敵に投げつけて正体を確かめよう！"}</div>
                    ${compareHtml}
                </div>
            </div>
            ${sealsDetail}
            <div class="flex flex-wrap items-center gap-1.5 pt-1 border-t border-purple-900/40">
                <button onclick="Engine.useInventoryItem('${sel.uid}', '${mainAction}')" class="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-black font-black text-xs">${mainLabel}</button>
                ${Engine.inDungeon ? `
                    <button onclick="Engine.useInventoryItem('${sel.uid}', 'throw')" class="py-2 px-3 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-black text-xs">🎯 投げる</button>
                    ${(Engine.run && Engine.run.mapData && Engine.run.mapData.groundItems.some(g => g.x === Engine.run.px && g.y === Engine.run.py))
                        ? `<button onclick="Engine.useInventoryItem('${sel.uid}', 'swap_floor')" class="py-2 px-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-black font-black text-xs">🔄 交換</button>`
                        : `<button onclick="Engine.useInventoryItem('${sel.uid}', 'drop')" class="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs">👣 置く</button>`
                    }
                ` : ""}
                <div class="flex items-center gap-1 ml-auto">
                    <span class="text-[9px] text-cyan-300 font-black">⚡登録:</span>
                    ${[0,1,2,3].map(si => `<button onclick="Engine.assignQuickSlot(${si}, '${sel.uid}')" class="w-6 h-6 rounded-lg ${(p.quickSlots && p.quickSlots[si] === sel.uid) ? "bg-cyan-400 text-black" : "bg-slate-800 text-cyan-200 hover:bg-cyan-900"} font-black text-[10px]">${si+1}</button>`).join("")}
                </div>
            </div>
        `;
    },

    openPotModal(potUid) {
        const p = Engine.profile;
        const equips = p.inventory.filter(x => x.cat === "weapon" || x.cat === "shield");
        const pairs = [];
        for (let i = 0; i < equips.length; i++) {
            for (let j = 0; j < equips.length; j++) {
                if (i !== j && equips[i].cat === equips[j].cat) pairs.push([equips[i], equips[j]]);
            }
        }
        const body = document.getElementById("pot-modal-body");
        body.innerHTML = pairs.length === 0
            ? `<div class="text-center py-6 text-xs text-slate-400">同種の装備（武器2本 または 盾2枚）が手持ちに必要だ！</div>`
            : pairs.map(([b, m]) => `
                <button onclick="Engine.executeDungeonPotSynth('${potUid}', '${b.uid}', '${m.uid}')" class="w-full p-2.5 rounded-xl bg-black/60 hover:bg-cyan-950/60 border border-cyan-500/40 text-left text-xs transition">
                    <div class="font-black text-amber-300">${Engine.getItemDisplayName(b, false)} <span class="text-white">＋</span> ${Engine.getItemDisplayName(m, false)}</div>
                    <div class="text-[10px] text-cyan-200 mt-0.5">結果: +${(b.plus||0)+(m.plus||0)+1} / 印合体（壺は割れて消滅）</div>
                </button>
            `).join("");
        this.toggleModal("pot-modal", true);
    },
    /* ---------------- 敗北時：形見2つを倉庫へ直送UI ---------------- */
    renderResultSalvage() {
        const box = document.getElementById("res-salvage-box");
        const list = document.getElementById("res-salvage-list");
        const cntEl = document.getElementById("res-salvage-count");
        const noteEl = document.getElementById("res-salvage-note");
        const retBtn = document.getElementById("btn-res-return");
        const s = Engine.pendingSalvage;

        if (!s || !s.items || s.items.length === 0) {
            box.classList.add("hidden");
            retBtn.innerText = "♨️ 湯けむり万屋へ戻る";
            return;
        }

        box.classList.remove("hidden");
        const selCount = s.selectedUids.length;
        const maxPick = Math.min(2, s.items.length);
        cntEl.innerText = `${selCount} / ${maxPick}`;

        const whNow = Engine.profile ? Engine.profile.warehouse.length : 0;
        noteEl.innerText = whNow >= Engine.WAREHOUSE_MAX
            ? `※倉庫は現在 ${whNow}/${Engine.WAREHOUSE_MAX} だが、形見2個は特別枠でそのまま受け入れるぞ！`
            : `現在の倉庫空き：${whNow}/${Engine.WAREHOUSE_MAX}枠（選んだ品は倉庫へ直送されるぞ！）`;

        list.innerHTML = s.items.map(it => {
            const picked = s.selectedUids.includes(it.uid);
            const isEq = s.weaponUid === it.uid || s.shieldUid === it.uid;
            const stat = it.cat === "weapon" ? `攻${Engine.calcItemPower(it)}`
                       : it.cat === "shield" ? `防${Engine.calcItemPower(it)}` : "";
            return `
                <button onclick="Engine.toggleSalvageItem('${it.uid}')" class="p-2 rounded-xl border text-left flex items-center gap-2 transition ${picked ? "border-amber-400 bg-amber-500/25 ring-2 ring-amber-400/70" : "border-purple-900/60 bg-black/55 hover:bg-[#1e1532]"}">
                    <img src="assets/img/${it.img}.jpg" class="w-9 h-9 rounded-lg object-cover border ${picked ? "border-amber-300" : "border-slate-700"} shrink-0">
                    <div class="flex-1 min-w-0">
                        <div class="text-[11px] font-black ${it.cursed ? "text-fuchsia-300" : "text-white"} truncate">
                            ${isEq ? "★" : ""}${Engine.getItemDisplayName(it, false)}
                        </div>
                        <div class="text-[9px] text-amber-200 truncate">
                            ${stat ? stat + " " : ""}${Engine.getItemSealsText(it) || it.desc}
                        </div>
                    </div>
                    <span class="text-xs font-black shrink-0 ${picked ? "text-amber-300" : "text-slate-600"}">${picked ? "✅" : "○"}</span>
                </button>
            `;
        }).join("");

        if (selCount > 0) {
            retBtn.innerText = `🦊 選んだ${selCount}個を倉庫へ送り、湯けむり万屋へ戻る`;
        } else {
            retBtn.innerText = `♨️ 何も送らず湯けむり万屋へ戻る（${maxPick}個まで選択可）`;
        }
    }
};

/* =====================================================================
 * Canvas ダンジョン描画・タップ自動歩行・経路プレビュー・ミニマップ
 * ===================================================================== */
const DungeonCanvas = {
    canvas: null, ctx: null, tileSize: 52, ro: null,

    init() {
        this.canvas = document.getElementById("dungeon-canvas");
        this.ctx = this.canvas.getContext("2d");
        window.addEventListener("resize", () => this.ensureSizeAndRender());

        if (window.ResizeObserver) {
            const wrap = document.getElementById("canvas-wrapper");
            this.ro = new ResizeObserver(() => this.ensureSizeAndRender());
            if (wrap) this.ro.observe(wrap);
        }

        const getTileAtClient = (clientX, clientY) => {
            const rect = this.canvas.getBoundingClientRect();
            const mx = (clientX - rect.left) * (this.canvas.width / rect.width);
            const my = (clientY - rect.top) * (this.canvas.height / rect.height);
            const ts = this.tileSize;
            const camX = Engine.run.px * ts - this.canvas.width / 2 + ts / 2;
            const camY = Engine.run.py * ts - this.canvas.height / 2 + ts / 2;
            return { tx: Math.floor((mx + camX) / ts), ty: Math.floor((my + camY) / ts) };
        };

        this.canvas.addEventListener("pointermove", (e) => {
            if (!Engine.inDungeon || !Engine.run || !Engine.run.mapData) return;
            const { tx, ty } = getTileAtClient(e.clientX, e.clientY);
            const r = Engine.run, m = r.mapData;
            if (tx < 0 || tx >= MapGen.width || ty < 0 || ty >= MapGen.height || !r.revealed[ty][tx]) {
                UI.showInspect(null); return;
            }
            const mob = m.monsters.find(o => o.x === tx && o.y === ty && o.hp > 0 && r.visible[ty][tx]);
            if (mob) {
                UI.showInspect(mob.img, `${mob.name}  HP ${mob.hp}/${mob.maxHp}`, `[${mob.badge}] ${mob.desc}`);
                return;
            }
            const gi = m.groundItems.find(o => o.x === tx && o.y === ty);
            if (gi) {
                UI.showInspect(gi.item.img, Engine.getItemDisplayName(gi.item, true), gi.item.forSale ? `商品：${gi.item.salePrice}両` : (Engine.isItemIdentified(gi.item) ? gi.item.desc : "未識別の道具"));
                return;
            }
            const tr = m.traps.find(o => o.x === tx && o.y === ty && o.visible);
            if (tr) {
                UI.showInspect("trap_mine", tr.name, tr.friendly ? "自分が仕掛けた味方地雷！" : "踏むと危険！上でFキーを押すと引っこ抜ける！");
                return;
            }
            if (m.grid[ty][tx] === 3) {
                UI.showInspect("tile_stairs", "次階層への階段", "乗ってSpace/Fで次のフロアへ進める！");
                return;
            }
            UI.showInspect(null);
        });

        // タップ／クリックで最短経路自動歩行（敵や壁際でも絶対引っかからない！）
        this.canvas.addEventListener("pointerdown", (e) => {
            if (!Engine.inDungeon || !Engine.run || Engine.run.dead) return;
            e.preventDefault();
            if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            const { tx, ty } = getTileAtClient(e.clientX, e.clientY);
            Engine.walkToTile(tx, ty, e.shiftKey);
        });

        // 十字キー（D-pad）長押し連続移動バインド！
        this.initDpadHold();

        let last = performance.now();
        const tick = (now) => {
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            if (Engine.inDungeon && Engine.run) {
                let dirty = false;
                if (Engine.run.shake > 0) { Engine.run.shake = Math.max(0, Engine.run.shake - dt); dirty = true; }
                for (let i = Engine.run.effects.length - 1; i >= 0; i--) {
                    Engine.run.effects[i].life -= dt; dirty = true;
                    if (Engine.run.effects[i].life <= 0) Engine.run.effects.splice(i, 1);
                }
                for (let i = Engine.run.floats.length - 1; i >= 0; i--) {
                    Engine.run.floats[i].life -= dt; dirty = true;
                    if (Engine.run.floats[i].life <= 0) Engine.run.floats.splice(i, 1);
                }
                for (const mob of Engine.run.mapData.monsters) {
                    if (mob.flash > 0) { mob.flash = Math.max(0, mob.flash - dt * 5); dirty = true; }
                }
                if (dirty) this.render();
            }
            requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    },

    initDpadHold() {
        let holdDelay = null;
        let holdInterval = null;
        let activeBtn = null;

        const stopHold = () => {
            if (holdDelay) { clearTimeout(holdDelay); holdDelay = null; }
            if (holdInterval) { clearInterval(holdInterval); holdInterval = null; }
            if (activeBtn) { activeBtn.classList.remove("dpad-pressed"); activeBtn = null; }
        };

        document.querySelectorAll(".dpad-dir").forEach(btn => {
            const dx = parseInt(btn.dataset.dx, 10);
            const dy = parseInt(btn.dataset.dy, 10);
            btn.addEventListener("pointerdown", (e) => {
                e.preventDefault();
                e.stopPropagation();
                stopHold();
                activeBtn = btn;
                btn.classList.add("dpad-pressed");
                Engine.inputDir(dx, dy, e.shiftKey);
                holdDelay = setTimeout(() => {
                    holdInterval = setInterval(() => {
                        if (!Engine.inDungeon || !Engine.run || Engine.run.dead) { stopHold(); return; }
                        Engine.playerMove(dx, dy);
                    }, 115);
                }, 220);
            });
            btn.addEventListener("pointerup", stopHold);
            btn.addEventListener("pointercancel", stopHold);
            btn.addEventListener("pointerleave", stopHold);
        });
        window.addEventListener("pointerup", stopHold);
        window.addEventListener("blur", stopHold);
    },

    ensureSizeAndRender() {
        if (!this.canvas) return;
        const wrap = document.getElementById("canvas-wrapper");
        if (!wrap) return;
        const rect = wrap.getBoundingClientRect();
        const w = Math.max(320, Math.floor(rect.width));
        const h = Math.max(240, Math.floor(rect.height));
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w; this.canvas.height = h;
        }
        this.render();
        requestAnimationFrame(() => {
            const r2 = wrap.getBoundingClientRect();
            const w2 = Math.max(320, Math.floor(r2.width));
            const h2 = Math.max(240, Math.floor(r2.height));
            if (this.canvas.width !== w2 || this.canvas.height !== h2) {
                this.canvas.width = w2; this.canvas.height = h2;
                this.render();
            }
        });
    },

    drawChibiToken(ctx, cx, cy, rad, imgKey, ringColor, flash = 0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = "rgba(0,0,0,0.65)";
        ctx.beginPath(); ctx.ellipse(0, rad * 0.85, rad * 0.88, rad * 0.3, 0, 0, Math.PI * 2); ctx.fill();

        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.save(); ctx.clip();
        const img = Assets.get(imgKey);
        if (img) ctx.drawImage(img, -rad, -rad, rad * 2, rad * 2);
        else { ctx.fillStyle = ringColor; ctx.fillRect(-rad, -rad, rad * 2, rad * 2); }
        if (flash > 0.15) {
            ctx.fillStyle = `rgba(255,255,255,${flash * 0.7})`;
            ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
        }
        ctx.restore();

        ctx.strokeStyle = ringColor;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    },

    drawItemBadge(ctx, px, py, size, imgKey, borderColor) {
        ctx.save();
        const r = 7;
        ctx.beginPath();
        ctx.moveTo(px + r, py); ctx.lineTo(px + size - r, py);
        ctx.quadraticCurveTo(px + size, py, px + size, py + r);
        ctx.lineTo(px + size, py + size - r);
        ctx.quadraticCurveTo(px + size, py + size, px + size - r, py + size);
        ctx.lineTo(px + r, py + size);
        ctx.quadraticCurveTo(px, py + size, px, py + size - r);
        ctx.lineTo(px, py + r);
        ctx.quadraticCurveTo(px, py, px + r, py);
        ctx.closePath();

        ctx.save(); ctx.clip();
        const im = Assets.get(imgKey);
        if (im) ctx.drawImage(im, px, py, size, size);
        else { ctx.fillStyle = borderColor; ctx.fillRect(px, py, size, size); }
        ctx.restore();

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    },

    render() {
        const r = Engine.run;
        if (!this.ctx || !r || !r.mapData) return;
        const ctx = this.ctx;
        const w = this.canvas.width, h = this.canvas.height;
        const ts = this.tileSize;
        const m = r.mapData;

        ctx.save();
        ctx.fillStyle = "#06040b";
        ctx.fillRect(0, 0, w, h);

        if (r.shake > 0) {
            const mag = r.shake * 16;
            ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
        }

        const camX = Math.floor(r.px * ts - w / 2 + ts / 2);
        const camY = Math.floor(r.py * ts - h / 2 + ts / 2);

        ctx.save();
        ctx.translate(-camX, -camY);

        const imgFloor = Assets.get("tile_floor");
        const imgWall = Assets.get("tile_wall");
        const imgStairs = Assets.get("tile_stairs");

        const startX = Math.max(0, Math.floor(camX / ts) - 1);
        const endX = Math.min(MapGen.width - 1, Math.ceil((camX + w) / ts) + 1);
        const startY = Math.max(0, Math.floor(camY / ts) - 1);
        const endY = Math.min(MapGen.height - 1, Math.ceil((camY + h) / ts) + 1);

        // 1. 地形タイル
        for (let y = startY; y <= endY; y++) {
            for (let x = startX; x <= endX; x++) {
                if (!r.revealed[y][x]) continue;
                const t = m.grid[y][x];
                const px = x * ts, py = y * ts;
                if (t === 0) {
                    if (imgWall) ctx.drawImage(imgWall, px, py, ts, ts);
                    else { ctx.fillStyle = "#221a35"; ctx.fillRect(px, py, ts, ts); }
                } else {
                    if (imgFloor) ctx.drawImage(imgFloor, px, py, ts, ts);
                    else { ctx.fillStyle = "#161224"; ctx.fillRect(px, py, ts, ts); }
                    ctx.strokeStyle = "rgba(255,255,255,0.06)";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(px, py, ts, ts);

                    if (t === 4) {
                        ctx.fillStyle = "rgba(185, 28, 28, 0.45)";
                        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
                        ctx.strokeStyle = "rgba(251, 191, 36, 0.75)";
                        ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
                    } else if (t === 3) {
                        if (imgStairs) ctx.drawImage(imgStairs, px, py, ts, ts);
                        else { ctx.fillStyle = "#22d3ee"; ctx.fillRect(px + 6, py + 6, ts - 12, ts - 12); }
                    }
                    if (r.mutation.id === "blizzard") {
                        ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
                        ctx.fillRect(px, py, ts, ts);
                    }
                }
                if (!r.visible[y][x]) {
                    ctx.fillStyle = "rgba(5, 4, 12, 0.62)";
                    ctx.fillRect(px, py, ts, ts);
                }
            }
        }

        // 1.5 自動歩行ルート＆目的地ハイライト
        if (Engine.autoPath && Engine.autoPath.length > 0) {
            ctx.save();
            ctx.fillStyle = "rgba(34, 211, 238, 0.55)";
            for (const step of Engine.autoPath) {
                ctx.beginPath();
                ctx.arc(step.x * ts + ts / 2, step.y * ts + ts / 2, 4.5, 0, Math.PI * 2);
                ctx.fill();
            }
            if (Engine.autoTarget) {
                ctx.strokeStyle = "#22d3ee";
                ctx.lineWidth = 2.5;
                ctx.strokeRect(Engine.autoTarget.x * ts + 4, Engine.autoTarget.y * ts + 4, ts - 8, ts - 8);
            }
            ctx.restore();
        }

        // 2. 罠
        for (const tr of m.traps) {
            if (!tr.visible || !r.revealed[tr.y][tr.x]) continue;
            this.drawItemBadge(ctx, tr.x * ts + 8, tr.y * ts + 8, ts - 16, "trap_mine", tr.friendly ? "#34d399" : "#fb923c");
        }

        // 3. 千両箱
        for (const ch of m.chests) {
            if (!r.revealed[ch.y][ch.x]) continue;
            this.drawItemBadge(ctx, ch.x * ts + 6, ch.y * ts + 6, ts - 12, "obj_chest", "#fde047");
        }

        // 4. 落ちているアイテム
        for (const gi of m.groundItems) {
            if (!r.revealed[gi.y][gi.x]) continue;
            this.drawItemBadge(ctx, gi.x * ts + 7, gi.y * ts + 7, ts - 14, gi.item.img, gi.item.forSale ? "#f59e0b" : "#38bdf8");
        }

        // 5. ちび妖怪＆どすこい店主
        for (const mob of m.monsters) {
            if (!r.visible[mob.y][mob.x]) continue;
            const cx = mob.x * ts + ts / 2, cy = mob.y * ts + ts / 2;
            const ring = mob.isShopkeeper ? (mob.hostile ? "#ef4444" : "#f59e0b")
                       : mob.isBoss ? "#f43f5e"
                       : mob.speed >= 2 ? "#22d3ee"
                       : "#c084fc";
            this.drawChibiToken(ctx, cx, cy, mob.isBoss ? ts * 0.48 : ts * 0.43, mob.img, ring, mob.flash);

            const bw = ts * 0.78;
            ctx.fillStyle = "rgba(0,0,0,0.88)";
            ctx.fillRect(cx - bw / 2, mob.y * ts + 1, bw, 5);
            ctx.fillStyle = mob.isShopkeeper ? "#f59e0b" : "#f43f5e";
            ctx.fillRect(cx - bw / 2, mob.y * ts + 1, bw * Math.max(0, mob.hp / mob.maxHp), 5);
            if (mob.confused > 0 || mob.stunned > 0) {
                ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fde047";
                ctx.fillText(mob.stunned > 0 ? "⚡" : "💫", cx, mob.y * ts);
            }
        }

        // 6. ちび主人公＋向き三角形
        const pcx = r.px * ts + ts / 2, pcy = r.py * ts + ts / 2;
        if (Engine.isCurseAwakened()) {
            ctx.save();
            ctx.strokeStyle = "rgba(192,132,252,0.9)";
            ctx.lineWidth = 3.5; ctx.shadowColor = "#c084fc"; ctx.shadowBlur = 14;
            ctx.beginPath(); ctx.arc(pcx, pcy, ts * 0.49, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }
        this.drawChibiToken(ctx, pcx, pcy, ts * 0.44, "hero_ronin", "#fbbf24", 0);

        const ang = Math.atan2(r.dir.dy, r.dir.dx);
        const ax = pcx + Math.cos(ang) * (ts * 0.54), ay = pcy + Math.sin(ang) * (ts * 0.54);
        ctx.save();
        ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#000"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();

        // 7. 斬撃・爆発
        for (const ef of r.effects) {
            const a = Math.max(0, ef.life / ef.maxLife);
            const ex = ef.x * ts + ts / 2, ey = ef.y * ts + ts / 2;
            ctx.save(); ctx.globalAlpha = a;
            if (ef.kind === "boom") {
                ctx.fillStyle = "#f97316";
                ctx.beginPath(); ctx.arc(ex, ey, ts * 1.45 * (1.2 - a * 0.4), 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.strokeStyle = ef.color || "#fbbf24"; ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(ex - 16, ey - 16); ctx.lineTo(ex + 16, ey + 16);
                ctx.moveTo(ex + 16, ey - 16); ctx.lineTo(ex - 16, ey + 16);
                ctx.stroke();
            }
            ctx.restore();
        }

        // 8. ポップアップ数値
        for (const fl of r.floats) {
            const prog = 1 - fl.life / fl.maxLife;
            ctx.save(); ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
            ctx.font = "900 14px Noto Sans JP, sans-serif"; ctx.textAlign = "center";
            ctx.lineWidth = 3; ctx.strokeStyle = "#000";
            const fx = fl.x * ts + ts / 2, fy = fl.y * ts + 10 - prog * 28;
            ctx.strokeText(fl.text, fx, fy);
            ctx.fillStyle = fl.color; ctx.fillText(fl.text, fx, fy);
            ctx.restore();
        }

        ctx.restore(); // カメラ解除

        // 9. 右上ミニマップ（階段と現在地をくっきり強調！）
        const ms = 4;
        const mw = MapGen.width * ms, mh = MapGen.height * ms;
        const mx0 = w - mw - 10, my0 = 10;
        ctx.fillStyle = "rgba(7, 5, 14, 0.84)";
        ctx.fillRect(mx0 - 3, my0 - 3, mw + 6, mh + 6);
        ctx.strokeStyle = "rgba(245, 158, 11, 0.55)"; ctx.lineWidth = 1.5;
        ctx.strokeRect(mx0 - 3, my0 - 3, mw + 6, mh + 6);

        let stairPos = null;
        for (let y = 0; y < MapGen.height; y++) {
            for (let x = 0; x < MapGen.width; x++) {
                if (!r.revealed[y][x]) continue;
                const t = m.grid[y][x];
                if (t === 0) continue;
                if (t === 3) stairPos = { x, y };
                ctx.fillStyle = t === 3 ? "#22d3ee" : (t === 4 ? "#f59e0b" : "rgba(139, 92, 246, 0.58)");
                ctx.fillRect(mx0 + x * ms, my0 + y * ms, ms, ms);
            }
        }
        for (const gi of m.groundItems) {
            if (r.revealed[gi.y][gi.x]) { ctx.fillStyle = "#38bdf8"; ctx.fillRect(mx0 + gi.x * ms, my0 + gi.y * ms, ms, ms); }
        }
        if (stairPos) {
            ctx.fillStyle = "#22d3ee";
            ctx.fillRect(mx0 + stairPos.x * ms - 1, my0 + stairPos.y * ms - 1, ms + 2, ms + 2);
            ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1;
            ctx.strokeRect(mx0 + stairPos.x * ms - 1, my0 + stairPos.y * ms - 1, ms + 2, ms + 2);
        }
        for (const mob of m.monsters) {
            if (r.visible[mob.y][mob.x]) { ctx.fillStyle = mob.isShopkeeper ? "#fbbf24" : "#f43f5e"; ctx.fillRect(mx0 + mob.x * ms, my0 + mob.y * ms, ms, ms); }
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(mx0 + r.px * ms - 1, my0 + r.py * ms - 1, ms + 2, ms + 2);

        ctx.restore();
    }
};

// PCキーボード操作（e.code 最優先判定で日本語IME ONでも100%確実に動作！）
let lastKeyMoveTs = 0;
window.addEventListener("keydown", (e) => {
    if (!Engine.inDungeon || !Engine.run || Engine.run.dead) return;

    // テキスト入力欄にフォーカスがある時だけ邪魔しない
    const tag = e.target && e.target.tagName ? e.target.tagName.toUpperCase() : "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    const invOpen = !document.getElementById("inventory-modal").classList.contains("hidden");
    const anyModal = ["inventory-modal", "pot-modal", "result-modal", "help-modal", "portrait-modal"]
        .some(id => !document.getElementById(id).classList.contains("hidden"));

    const c = e.code || "";
    const k = (e.key || "").toLowerCase();

    if (anyModal) {
        if (c === "Escape" || k === "escape" || (invOpen && (c === "KeyI" || c === "Tab"))) {
            e.preventDefault();
            ["inventory-modal", "pot-modal", "help-modal", "portrait-modal"].forEach(id => UI.toggleModal(id, false));
        }
        return;
    }

    // 移動系キーリピートを適度な速度にスロットル（ヌルヌルかつ暴走しない）
    const now = performance.now();
    const isMoveKey = ["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD","KeyQ","KeyE","KeyZ","KeyC","Numpad1","Numpad2","Numpad3","Numpad4","Numpad6","Numpad7","Numpad8","Numpad9"].includes(c);
    if (isMoveKey) {
        e.preventDefault();
        if (e.repeat && now - lastKeyMoveTs < 82) return;
        lastKeyMoveTs = now;
    }

    const dash = e.shiftKey;
    if (c === "ArrowUp" || c === "KeyW" || c === "Numpad8") Engine.inputDir(0, -1, dash);
    else if (c === "ArrowDown" || c === "KeyS" || c === "Numpad2") Engine.inputDir(0, 1, dash);
    else if (c === "ArrowLeft" || c === "KeyA" || c === "Numpad4") Engine.inputDir(-1, 0, dash);
    else if (c === "ArrowRight" || c === "KeyD" || c === "Numpad6") Engine.inputDir(1, 0, dash);
    else if (c === "KeyQ" || c === "Numpad7") Engine.inputDir(-1, -1, dash);
    else if (c === "KeyE" || c === "Numpad9") Engine.inputDir(1, -1, dash);
    else if (c === "KeyZ" || c === "Numpad1") Engine.inputDir(-1, 1, dash);
    else if (c === "KeyC" || c === "Numpad3") Engine.inputDir(1, 1, dash);
    else if (c === "Space" || c === "Enter" || c === "NumpadEnter") { e.preventDefault(); Engine.playerActionFront(); }
    else if (c === "KeyG") { e.preventDefault(); Engine.playerGrabThrow(); }
    else if (c === "KeyF") { e.preventDefault(); Engine.playerFootAction(); }
    else if (c === "KeyX" || c === "Period" || c === "Numpad5") { e.preventDefault(); Engine.playerWait(); }
    else if (c === "KeyR") { e.preventDefault(); Engine.restUntilHealed(); }
    else if (c === "KeyI" || c === "Tab") { e.preventDefault(); UI.openInventoryModal(); }
    else if (c === "Digit1" || c === "Digit2" || c === "Digit3" || c === "Digit4") {
        e.preventDefault();
        Engine.triggerQuickSlot(parseInt(c.slice(5), 10) - 1);
    }
});

window.addEventListener("DOMContentLoaded", () => {
    Assets.loadAll();
    DungeonCanvas.init();
});
