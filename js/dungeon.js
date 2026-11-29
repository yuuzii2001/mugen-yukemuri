/* =====================================================================
 * MUGEN YUKEMURI v1.0 - ランダム迷宮自動生成
 * ===================================================================== */
const MapGen = {
    width: 64,
    height: 40,
    generate(floor) {
        const w = this.width, h = this.height;
        // 0=壁, 1=床, 2=通路, 3=階段
        const grid = Array.from({length: h}, () => Array(w).fill(0));
        const rooms = [];

        // 部屋生成試行
        for (let i = 0; i < 7; i++) {
            const rw = 7 + Math.floor(Math.random() * 8);
            const rh = 5 + Math.floor(Math.random() * 5);
            const rx = 2 + Math.floor(Math.random() * (w - rw - 4));
            const ry = 2 + Math.floor(Math.random() * (h - rh - 4));

            let overlap = false;
            for (const rm of rooms) {
                if (rx < rm.x + rm.w + 1 && rx + rw + 1 > rm.x && ry < rm.y + rm.h + 1 && ry + rh + 1 > rm.y) {
                    overlap = true; break;
                }
            }
            if (!overlap) {
                rooms.push({x: rx, y: ry, w: rw, h: rh});
                for (let yy = ry; yy < ry + rh; yy++) {
                    for (let xx = rx; xx < rx + rw; xx++) {
                        grid[yy][xx] = 1;
                    }
                }
            }
        }

        // 部屋同士を通路で接続
        for (let i = 0; i < rooms.length - 1; i++) {
            const r1 = rooms[i], r2 = rooms[i+1];
            let cx = Math.floor(r1.x + r1.w/2), cy = Math.floor(r1.y + r1.h/2);
            let tx = Math.floor(r2.x + r2.w/2), ty = Math.floor(r2.y + r2.h/2);

            while (cx !== tx) {
                if (grid[cy][cx] === 0) grid[cy][cx] = 2;
                cx += (tx > cx) ? 1 : -1;
            }
            while (cy !== ty) {
                if (grid[cy][cx] === 0) grid[cy][cx] = 2;
                cy += (ty > cy) ? 1 : -1;
            }
        }

        // 階段配置（最後の部屋）
        const lastRoom = rooms[rooms.length - 1] || rooms[0];
        const sx = Math.floor(lastRoom.x + lastRoom.w/2);
        const sy = Math.floor(lastRoom.y + lastRoom.h/2);
        grid[sy][sx] = 3;

        // プレイヤー初期位置（最初の部屋）
        const firstRoom = rooms[0];
        const px = Math.floor(firstRoom.x + firstRoom.w/2);
        const py = Math.floor(firstRoom.y + firstRoom.h/2);

        return { grid, px, py, rooms };
    }
};
