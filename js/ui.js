/* =====================================================================
 * MUGEN YUKEMURI v1.0 - UI＆Canvas描画
 * ===================================================================== */
const SFX = {
    init() {},
    buff() {}
};

const UI = {
    toggleModal(id, show) {
        const el = document.getElementById(id);
        if (show) el.classList.remove("hidden");
        else el.classList.add("hidden");
    },
    openPortrait(src, title) {
        document.getElementById("portrait-modal-img").src = src;
        document.getElementById("portrait-modal-title").innerText = title;
        this.toggleModal("portrait-modal", true);
    },
    log(msg) {
        const box = document.getElementById("game-log");
        const div = document.createElement("div");
        div.innerText = `> ${msg}`;
        box.appendChild(div);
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
        setTimeout(() => el.remove(), 2400);
    }
};

const DungeonCanvas = {
    canvas: null, ctx: null, tileSize: 36,
    init() {
        this.canvas = document.getElementById("dungeon-canvas");
        this.ctx = this.canvas.getContext("2d");
        this.resize();
        window.addEventListener("resize", () => this.resize());
    },
    resize() {
        if (!this.canvas) return;
        const rect = this.canvas.parentElement.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
        this.render();
    },
    render() {
        if (!this.ctx || !Engine.map) return;
        const ctx = this.ctx;
        const w = this.canvas.width, h = this.canvas.height;
        ctx.fillStyle = "#07060c";
        ctx.clearRect(0, 0, w, h);

        const ts = this.tileSize;
        const camX = Engine.px * ts - w / 2 + ts / 2;
        const camY = Engine.py * ts - h / 2 + ts / 2;

        ctx.save();
        ctx.translate(-camX, -camY);

        for (let y = 0; y < MapGen.height; y++) {
            for (let x = 0; x < MapGen.width; x++) {
                if (!Engine.revealed[y][x]) continue;
                const t = Engine.map[y][x];
                const px = x * ts, py = y * ts;
                if (t === 0) {
                    ctx.fillStyle = "#1e1b4b";
                    ctx.fillRect(px, py, ts, ts);
                } else if (t === 1 || t === 2) {
                    ctx.fillStyle = "#13101f";
                    ctx.fillRect(px, py, ts, ts);
                    ctx.strokeStyle = "rgba(168,85,247,0.12)";
                    ctx.strokeRect(px, py, ts, ts);
                } else if (t === 3) {
                    ctx.fillStyle = "#22d3ee";
                    ctx.fillRect(px, py, ts, ts);
                    ctx.fillStyle = "#000"; ctx.font = "bold 14px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
                    ctx.fillText("🌀", px + ts/2, py + ts/2);
                }
            }
        }

        // プレイヤー描画
        Icons.renderToCanvas(ctx, Engine.px * ts, Engine.py * ts, ts, 'hero');

        ctx.restore();
    }
};

window.addEventListener("DOMContentLoaded", () => {
    DungeonCanvas.init();
});
