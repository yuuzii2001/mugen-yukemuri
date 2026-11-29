/* =====================================================================
 * MUGEN YUKEMURI v2.0 - 全21枚CGプリロード・Canvas描画・ミニマップ・サウンド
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

// 全21枚のCG画像プリローダー（読み込み完了時に自動再描画！）
const Assets = {
    imgs: {},
    ready: {},
    keys: [
        "hub_bg", "onsen_bg", "okami", "smith_oni", "hero_ronin",
        "tile_floor", "tile_wall", "tile_stairs",
        "mob_tanuki", "mob_skeleton", "boss_raijin", "npc_shopkeeper",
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
    showScreen(name) {
        ["title-screen", "hub-screen", "dungeon-screen"].forEach(id => {
            document.getElementById(id).classList.add("hidden");
        });
        const map = { title: "title-screen", hub: "hub-screen", dungeon: "dungeon-screen" };
        document.getElementById(map[name]).classList.remove("hidden");
        if (name === "dungeon") {
            DungeonCanvas.ensureSizeAndRender();
        }
    },

    toggleModal(id, show) {
        const el = document.getElementById(id);
        if (!el) return;
        if (show) el.classList.remove("hidden");
        else el.classList.add("hidden");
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
        setTimeout(() => el.remove(), 2500);
    },

    /* ---------------- 拠点UI更新＆モーダル群 ---------------- */
    refreshHub() {
        const p = Engine.profile;
        if (!p) return;
        document.getElementById("hub-player-name").innerText = p.name;
        document.getElementById("hub-best-floor").innerText = p.bestFloor;
        document.getElementById("hub-gold").innerText = p.gold.toLocaleString();
        document.getElementById("hub-onsen-text").innerText = p.onsenTrait ? p.onsenTrait.name : "未入浴";
        document.getElementById("hub-inv-cnt").innerText = `${p.inventory.length}/20`;
        document.getElementById("hub-wh-cnt").innerText = `${p.warehouse.length}/30`;

        const w = Engine.getEquippedWeapon();
        const s = Engine.getEquippedShield();
        document.getElementById("hub-eq-weapon").innerText = w ? `${Engine.getItemDisplayName(w, false)} ${Engine.getItemSealsText(w)}` : "素手";
        document.getElementById("hub-eq-shield").innerText = s ? `${Engine.getItemDisplayName(s, false)} ${Engine.getItemSealsText(s)}` : "なし";
    },

    openOnsenModal() {
        const p = Engine.profile;
        const box = document.getElementById("onsen-current-box");
        box.innerHTML = p.onsenTrait
            ? `✨ 現在の体質：【${p.onsenTrait.name}】<br><span class="text-[11px] text-slate-300 font-normal">${p.onsenTrait.desc}</span>`
            : `まだ湯に浸かっていません（初回無料・2回目以降50両）`;
        this.toggleModal("onsen-modal", true);
    },

    openWarehouseModal() {
        const p = Engine.profile;
        document.getElementById("wh-inv-cnt").innerText = `${p.inventory.length}/20`;
        document.getElementById("wh-box-cnt").innerText = `${p.warehouse.length}/30`;

        const renderRow = (item, actionLabel, fnName) => {
            const isEq = p.weaponUid === item.uid || p.shieldUid === item.uid;
            return `
                <button onclick="Engine.${fnName}('${item.uid}')" class="w-full p-2 rounded-xl bg-[#161024] hover:bg-[#23193a] border border-purple-900/60 flex items-center gap-2.5 text-left transition">
                    <img src="assets/img/${item.img}.jpg" class="w-9 h-9 rounded-lg object-cover border border-amber-500/40 shrink-0">
                    <div class="flex-1 min-w-0">
                        <div class="text-xs font-black ${item.cursed ? "text-fuchsia-300" : "text-white"} truncate">${isEq ? "[装] " : ""}${Engine.getItemDisplayName(item, false)}</div>
                        <div class="text-[10px] text-amber-300 truncate">${Engine.getItemSealsText(item) || item.desc}</div>
                    </div>
                    <span class="text-[10px] font-black text-cyan-300 shrink-0">${actionLabel}</span>
                </button>
            `;
        };

        document.getElementById("wh-inv-list").innerHTML = p.inventory.length
            ? p.inventory.map(it => renderRow(it, "預ける ➔", "moveToWarehouse")).join("")
            : `<div class="text-center py-6 text-xs text-slate-500">手持ちが空です</div>`;

        document.getElementById("wh-box-list").innerHTML = p.warehouse.length
            ? p.warehouse.map(it => renderRow(it, "⬅ 出す", "moveToInventory")).join("")
            : `<div class="text-center py-6 text-xs text-slate-500">倉庫は空です</div>`;

        this.toggleModal("warehouse-modal", true);
    },

    openForgeModal() {
        Engine.forgeBaseUid = null;
        Engine.forgeMatUid = null;
        this.renderForgeModal();
        this.toggleModal("forge-modal", true);
    },

    renderForgeModal() {
        const p = Engine.profile;
        const equips = p.inventory.filter(x => x.cat === "weapon" || x.cat === "shield");
        const base = equips.find(x => x.uid === Engine.forgeBaseUid);
        const mat = equips.find(x => x.uid === Engine.forgeMatUid);

        const st = document.getElementById("forge-selection-status");
        st.innerText = !base
            ? "① 強化したい【ベース装備】を1つ選んでくれ！"
            : (!mat ? `ベース：【${Engine.getItemDisplayName(base, false)}】➔ ② 溶かして印を移す【素材装備】を選べ！`
                    : `🔥 【${Engine.getItemDisplayName(base, false)}】＋【${Engine.getItemDisplayName(mat, false)}】準備OK！`);

        document.getElementById("btn-do-synth").disabled = !(base && mat);
        document.getElementById("forge-equip-list").innerHTML = equips.length
            ? equips.map(it => {
                const tag = it.uid === Engine.forgeBaseUid ? "🔥ベース" : (it.uid === Engine.forgeMatUid ? "⚗️素材" : "選択");
                const border = it.uid === Engine.forgeBaseUid ? "border-amber-400 bg-amber-950/35"
                             : (it.uid === Engine.forgeMatUid ? "border-rose-400 bg-rose-950/35" : "border-purple-900/50 bg-black/50");
                return `
                    <button onclick="Engine.selectForgeItem('${it.uid}')" class="w-full p-2.5 rounded-xl border ${border} flex items-center gap-3 text-left transition">
                        <img src="assets/img/${it.img}.jpg" class="w-10 h-10 rounded-lg object-cover border border-amber-500/40 shrink-0">
                        <div class="flex-1 min-w-0">
                            <div class="text-xs font-black text-white truncate">${Engine.getItemDisplayName(it, false)}</div>
                            <div class="text-[10px] text-amber-300 truncate">印: ${Engine.getItemSealsText(it) || "なし"}</div>
                        </div>
                        <span class="text-[10px] font-black text-cyan-300 shrink-0">${tag}</span>
                    </button>
                `;
            }).join("")
            : `<div class="text-center py-6 text-xs text-slate-400">手持ちに武器・盾がありません</div>`;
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

    openHubSaveModal() {
        Engine.save(false);
        this.toggleModal("save-modal", true);
    },

    /* ---------------- ダンジョンHUD＆持ち物モーダル ---------------- */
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

        const stairsBtn = document.getElementById("btn-stairs");
        if (r.mapData && r.mapData.grid[r.py][r.px] === 3) stairsBtn.classList.remove("hidden");
        else stairsBtn.classList.add("hidden");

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

        const w = Engine.getEquippedWeapon();
        const s = Engine.getEquippedShield();
        document.getElementById("eq-weapon").innerText = w ? Engine.getItemDisplayName(w, false) : "素手";
        document.getElementById("eq-weapon-atk").innerText = `攻${Engine.getPlayerAtk()}`;
        document.getElementById("eq-weapon-seals").innerText = Engine.getItemSealsText(w);
        document.getElementById("eq-shield").innerText = s ? Engine.getItemDisplayName(s, false) : "なし";
        document.getElementById("eq-shield-def").innerText = `防${Engine.getPlayerDef()}`;
        document.getElementById("eq-shield-seals").innerText = Engine.getItemSealsText(s);
    },

    openInventoryModal() {
        const p = Engine.profile;
        document.getElementById("modal-inv-count").innerText = p.inventory.length;
        const list = document.getElementById("modal-inv-list");

        if (p.inventory.length === 0) {
            list.innerHTML = `<div class="text-center py-8 text-xs text-slate-500">持ち物は空です</div>`;
        } else {
            list.innerHTML = p.inventory.map(it => {
                const isEq = p.weaponUid === it.uid || p.shieldUid === it.uid;
                const identified = Engine.isItemIdentified(it);
                const mainBtnLabel = (it.cat === "weapon" || it.cat === "shield") ? (isEq ? "外す" : "装備")
                                   : it.cat === "food" ? "食べる"
                                   : it.cat === "herb" ? "飲む"
                                   : it.cat === "scroll" ? "読む"
                                   : it.cat === "staff" ? "振る"
                                   : it.cat === "mine" ? "仕掛ける"
                                   : "合成";
                const mainAction = (it.cat === "weapon" || it.cat === "shield") ? "equip" : "use";
                return `
                    <div class="p-2.5 rounded-xl bg-black/55 border ${isEq ? "border-amber-400" : "border-purple-900/60"} flex items-center gap-2.5">
                        <img src="assets/img/${it.img}.jpg" class="w-11 h-11 rounded-lg object-cover border border-amber-500/40 shrink-0">
                        <div class="flex-1 min-w-0">
                            <div class="text-xs font-black ${it.cursed ? "text-fuchsia-300" : "text-white"} truncate">
                                ${isEq ? "★" : ""}${Engine.getItemDisplayName(it, true)}
                                ${it.forSale ? `<span class="text-amber-300 text-[10px]">(未払${it.salePrice}両)</span>` : ""}
                            </div>
                            <div class="text-[10px] text-slate-300 truncate mt-0.5">${identified ? (Engine.getItemSealsText(it) + " " + it.desc) : "使って効果を確認するか、敵に投げて試そう！"}</div>
                        </div>
                        <div class="flex flex-col gap-1 shrink-0">
                            <button onclick="Engine.useInventoryItem('${it.uid}', '${mainAction}')" class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-black text-[10px]">${mainBtnLabel}</button>
                            <button onclick="Engine.useInventoryItem('${it.uid}', 'throw')" class="px-2.5 py-1 rounded-lg bg-purple-800 hover:bg-purple-700 text-white font-black text-[10px]">投げる</button>
                        </div>
                    </div>
                `;
            }).join("");
        }
        this.toggleModal("inventory-modal", true);
    },

    openPotModal(potUid) {
        const p = Engine.profile;
        const equips = p.inventory.filter(x => x.cat === "weapon" || x.cat === "shield");
        const pairs = [];
        for (let i = 0; i < equips.length; i++) {
            for (let j = 0; j < equips.length; j++) {
                if (i !== j && equips[i].cat === equips[j].cat) {
                    pairs.push([equips[i], equips[j]]);
                }
            }
        }
        const body = document.getElementById("pot-modal-body");
        if (pairs.length === 0) {
            body.innerHTML = `<div class="text-center py-6 text-xs text-slate-400">同種の装備（武器2本 または 盾2枚）が手持ちに必要だ！</div>`;
        } else {
            body.innerHTML = pairs.map(([b, m]) => `
                <button onclick="Engine.executeDungeonPotSynth('${potUid}', '${b.uid}', '${m.uid}')" class="w-full p-2.5 rounded-xl bg-black/60 hover:bg-cyan-950/60 border border-cyan-500/40 text-left text-xs transition">
                    <div class="font-black text-amber-300">${Engine.getItemDisplayName(b, false)} <span class="text-white">＋</span> ${Engine.getItemDisplayName(m, false)}</div>
                    <div class="text-[10px] text-cyan-200 mt-0.5">結果: +${(b.plus||0)+(m.plus||0)+1} / 印合体（壺は割れて消滅）</div>
                </button>
            `).join("");
        }
        this.toggleModal("pot-modal", true);
    }
};

/* =====================================================================
 * Canvas ダンジョン＆リアルタイムミニマップレンダラー
 * ===================================================================== */
const DungeonCanvas = {
    canvas: null, ctx: null, tileSize: 48,
    ro: null,

    init() {
        this.canvas = document.getElementById("dungeon-canvas");
        this.ctx = this.canvas.getContext("2d");
        window.addEventListener("resize", () => this.ensureSizeAndRender());

        if (window.ResizeObserver) {
            const wrap = document.getElementById("canvas-wrapper");
            this.ro = new ResizeObserver(() => this.ensureSizeAndRender());
            if (wrap) this.ro.observe(wrap);
        }

        // マップクリックで隣接移動/攻撃（遠くなら一歩近づく）
        this.canvas.addEventListener("pointerdown", (e) => {
            if (!Engine.inDungeon || !Engine.run || Engine.run.dead) return;
            const rect = this.canvas.getBoundingClientRect();
            const mx = (e.clientX - rect.left) * (this.canvas.width / rect.width);
            const my = (e.clientY - rect.top) * (this.canvas.height / rect.height);
            const ts = this.tileSize;
            const camX = Engine.run.px * ts - this.canvas.width / 2 + ts / 2;
            const camY = Engine.run.py * ts - this.canvas.height / 2 + ts / 2;
            const tx = Math.floor((mx + camX) / ts);
            const ty = Math.floor((my + camY) / ts);
            const dx = Math.sign(tx - Engine.run.px);
            const dy = Math.sign(ty - Engine.run.py);
            if (dx === 0 && dy === 0) Engine.playerFootAction();
            else Engine.playerMove(dx, dy);
        });

        // 演出用アニメーションループ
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

    ensureSizeAndRender() {
        if (!this.canvas) return;
        const wrap = document.getElementById("canvas-wrapper");
        if (!wrap) return;
        const rect = wrap.getBoundingClientRect();
        const w = Math.max(320, Math.floor(rect.width));
        const h = Math.max(240, Math.floor(rect.height));
        if (this.canvas.width !== w || this.canvas.height !== h) {
            this.canvas.width = w;
            this.canvas.height = h;
        }
        this.render();
        // レイアウト確定直後の保険再描画
        requestAnimationFrame(() => {
            const r2 = wrap.getBoundingClientRect();
            const w2 = Math.max(320, Math.floor(r2.width));
            const h2 = Math.max(240, Math.floor(r2.height));
            if (this.canvas.width !== w2 || this.canvas.height !== h2) {
                this.canvas.width = w2;
                this.canvas.height = h2;
                this.render();
            }
        });
    },

    drawToken(ctx, cx, cy, rad, imgKey, ringColor, flash = 0) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.beginPath(); ctx.ellipse(0, rad * 0.82, rad * 0.85, rad * 0.3, 0, 0, Math.PI * 2); ctx.fill();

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
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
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

        // 1. 地形タイル描画（視界＆霧）
        const startX = Math.max(0, Math.floor(camX / ts) - 1);
        const endX = Math.min(MapGen.width - 1, Math.ceil((camX + w) / ts) + 1);
        const startY = Math.max(0, Math.floor(camY / ts) - 1);
        const endY = Math.min(MapGen.height - 1, Math.ceil((camY + h) / ts) + 1);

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

                    if (t === 4) {
                        // 店の高級朱色絨毯
                        ctx.fillStyle = "rgba(185, 28, 28, 0.45)";
                        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 4);
                        ctx.strokeStyle = "rgba(251, 191, 36, 0.7)";
                        ctx.lineWidth = 1.5;
                        ctx.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
                    } else if (t === 3) {
                        if (imgStairs) ctx.drawImage(imgStairs, px, py, ts, ts);
                        else { ctx.fillStyle = "#22d3ee"; ctx.fillRect(px + 6, py + 6, ts - 12, ts - 12); }
                    }
                    if (r.mutation.id === "ice") {
                        ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
                        ctx.fillRect(px, py, ts, ts);
                    }
                }

                // 探索済みだが現在視界外は暗くする
                if (!r.visible[y][x]) {
                    ctx.fillStyle = "rgba(5, 4, 12, 0.62)";
                    ctx.fillRect(px, py, ts, ts);
                }
            }
        }

        // 2. 可視化された罠
        const imgMine = Assets.get("trap_mine");
        for (const tr of m.traps) {
            if (!tr.visible || !r.revealed[tr.y][tr.x]) continue;
            const px = tr.x * ts + 6, py = tr.y * ts + 6;
            if (imgMine) ctx.drawImage(imgMine, px, py, ts - 12, ts - 12);
            if (tr.friendly) {
                ctx.strokeStyle = "#34d399"; ctx.lineWidth = 2;
                ctx.strokeRect(px, py, ts - 12, ts - 12);
            }
        }

        // 3. 千両箱
        const imgChest = Assets.get("obj_chest");
        for (const ch of m.chests) {
            if (!r.revealed[ch.y][ch.x]) continue;
            if (imgChest) ctx.drawImage(imgChest, ch.x * ts + 4, ch.y * ts + 4, ts - 8, ts - 8);
        }

        // 4. 落ちているアイテム（全種専用CGアイコン描画）
        for (const gi of m.groundItems) {
            if (!r.revealed[gi.y][gi.x]) continue;
            const im = Assets.get(gi.item.img);
            const px = gi.x * ts + 6, py = gi.y * ts + 6;
            if (im) ctx.drawImage(im, px, py, ts - 12, ts - 12);
            ctx.strokeStyle = gi.item.forSale ? "#f59e0b" : "#38bdf8";
            ctx.lineWidth = 1.6;
            ctx.strokeRect(px, py, ts - 12, ts - 12);
        }

        // 5. モンスター＆店主（視界内のみ表示）
        for (const mob of m.monsters) {
            if (!r.visible[mob.y][mob.x]) continue;
            const cx = mob.x * ts + ts / 2, cy = mob.y * ts + ts / 2;
            const ring = mob.isShopkeeper ? (mob.hostile ? "#ef4444" : "#f59e0b") : (mob.isBoss ? "#f43f5e" : "#a855f7");
            this.drawToken(ctx, cx, cy, mob.isBoss ? ts * 0.48 : ts * 0.42, mob.img, ring, mob.flash);

            // HPバー
            const bw = ts * 0.78;
            ctx.fillStyle = "rgba(0,0,0,0.85)";
            ctx.fillRect(cx - bw / 2, mob.y * ts + 2, bw, 4);
            ctx.fillStyle = mob.isShopkeeper ? "#f59e0b" : "#f43f5e";
            ctx.fillRect(cx - bw / 2, mob.y * ts + 2, bw * Math.max(0, mob.hp / mob.maxHp), 4);
            if (mob.confused > 0 || mob.stunned > 0) {
                ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.fillStyle = "#fde047";
                ctx.fillText(mob.stunned > 0 ? "⚡" : "💫", cx, mob.y * ts + 1);
            }
        }

        // 6. 主人公（風来人）＋向きインジケータ
        const pcx = r.px * ts + ts / 2, pcy = r.py * ts + ts / 2;
        if (Engine.isCurseAwakened()) {
            ctx.save();
            ctx.strokeStyle = "rgba(192,132,252,0.85)";
            ctx.lineWidth = 3;
            ctx.shadowColor = "#c084fc"; ctx.shadowBlur = 14;
            ctx.beginPath(); ctx.arc(pcx, pcy, ts * 0.48, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }
        this.drawToken(ctx, pcx, pcy, ts * 0.43, "hero_ronin", "#fbbf24", 0);

        // 向き矢印
        const ax = pcx + r.dir.dx * (ts * 0.52), ay = pcy + r.dir.dy * (ts * 0.52);
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.arc(ax, ay, 4, 0, Math.PI * 2); ctx.fill();

        // 7. 斬撃＆爆発エフェクト
        for (const ef of r.effects) {
            const a = Math.max(0, ef.life / ef.maxLife);
            const ex = ef.x * ts + ts / 2, ey = ef.y * ts + ts / 2;
            ctx.save(); ctx.globalAlpha = a;
            if (ef.kind === "boom") {
                ctx.fillStyle = "#f97316";
                ctx.beginPath(); ctx.arc(ex, ey, ts * 1.45 * (1.2 - a * 0.4), 0, Math.PI * 2); ctx.fill();
            } else {
                ctx.strokeStyle = ef.color || "#fbbf24";
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(ex - 16, ey - 16); ctx.lineTo(ex + 16, ey + 16);
                ctx.moveTo(ex + 16, ey - 16); ctx.lineTo(ex - 16, ey + 16);
                ctx.stroke();
            }
            ctx.restore();
        }

        // 8. ダメージポップアップ
        for (const fl of r.floats) {
            const prog = 1 - fl.life / fl.maxLife;
            ctx.save();
            ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
            ctx.font = "900 14px Noto Sans JP, sans-serif";
            ctx.textAlign = "center";
            ctx.lineWidth = 3; ctx.strokeStyle = "#000";
            const fx = fl.x * ts + ts / 2, fy = fl.y * ts + 10 - prog * 28;
            ctx.strokeText(fl.text, fx, fy);
            ctx.fillStyle = fl.color;
            ctx.fillText(fl.text, fx, fy);
            ctx.restore();
        }

        ctx.restore(); // カメラ解除

        // 9. 右上リアルタイムミニマップ
        const ms = 4;
        const mw = MapGen.width * ms, mh = MapGen.height * ms;
        const mx0 = w - mw - 10, my0 = 10;
        ctx.fillStyle = "rgba(7, 5, 14, 0.78)";
        ctx.fillRect(mx0 - 3, my0 - 3, mw + 6, mh + 6);
        ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx0 - 3, my0 - 3, mw + 6, mh + 6);

        for (let y = 0; y < MapGen.height; y++) {
            for (let x = 0; x < MapGen.width; x++) {
                if (!r.revealed[y][x]) continue;
                const t = m.grid[y][x];
                if (t === 0) continue;
                ctx.fillStyle = t === 3 ? "#22d3ee" : (t === 4 ? "#f59e0b" : "rgba(139, 92, 246, 0.55)");
                ctx.fillRect(mx0 + x * ms, my0 + y * ms, ms, ms);
            }
        }
        for (const gi of m.groundItems) {
            if (r.revealed[gi.y][gi.x]) {
                ctx.fillStyle = "#38bdf8";
                ctx.fillRect(mx0 + gi.x * ms, my0 + gi.y * ms, ms, ms);
            }
        }
        for (const mob of m.monsters) {
            if (r.visible[mob.y][mob.x]) {
                ctx.fillStyle = mob.isShopkeeper ? "#fbbf24" : "#f43f5e";
                ctx.fillRect(mx0 + mob.x * ms, my0 + mob.y * ms, ms, ms);
            }
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(mx0 + r.px * ms, my0 + r.py * ms, ms, ms);

        ctx.restore();
    }
};

// PCキーボード操作完全バインド
window.addEventListener("keydown", (e) => {
    if (!Engine.inDungeon || !Engine.run || Engine.run.dead) return;
    const anyModal = ["inventory-modal", "pot-modal", "result-modal", "help-modal", "portrait-modal"]
        .some(id => !document.getElementById(id).classList.contains("hidden"));
    if (anyModal) {
        if (e.key === "Escape") {
            ["inventory-modal", "pot-modal", "help-modal", "portrait-modal"].forEach(id => UI.toggleModal(id, false));
        }
        return;
    }

    const k = e.key.toLowerCase();
    if (k === "arrowup" || k === "w") { e.preventDefault(); Engine.playerMove(0, -1); }
    else if (k === "arrowdown" || k === "s") { e.preventDefault(); Engine.playerMove(0, 1); }
    else if (k === "arrowleft" || k === "a") { e.preventDefault(); Engine.playerMove(-1, 0); }
    else if (k === "arrowright" || k === "d") { e.preventDefault(); Engine.playerMove(1, 0); }
    else if (k === "q") { e.preventDefault(); Engine.playerMove(-1, -1); }
    else if (k === "e") { e.preventDefault(); Engine.playerMove(1, -1); }
    else if (k === " " || k === "enter") { e.preventDefault(); Engine.playerActionFront(); }
    else if (k === "g") { e.preventDefault(); Engine.playerGrabThrow(); }
    else if (k === "f") { e.preventDefault(); Engine.playerFootAction(); }
    else if (k === "z") { e.preventDefault(); Engine.playerWait(); }
    else if (k === "i") { e.preventDefault(); UI.openInventoryModal(); }
});

window.addEventListener("DOMContentLoaded", () => {
    Assets.loadAll();
    DungeonCanvas.init();
});
