/* =====================================================================
 * MUGEN YUKEMURI v3.1 - 100%到達保証・店主非封鎖・6種妖怪ジェネレーター
 * ===================================================================== */

const MapGen = {
    width: 34,
    height: 24,

    // BFSで (sx,sy) から (tx,ty) へ到達可能か検証（blockedSetは通行不可座標）
    isReachable(grid, sx, sy, tx, ty, blockedSet = null) {
        const w = this.width, h = this.height;
        const vis = Array.from({ length: h }, () => Array(w).fill(false));
        const q = [[sx, sy]];
        vis[sy][sx] = true;
        let head = 0;
        const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        while (head < q.length) {
            const [cx, cy] = q[head++];
            if (cx === tx && cy === ty) return true;
            for (const [dx, dy] of dirs) {
                const nx = cx + dx, ny = cy + dy;
                if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
                if (vis[ny][nx] || grid[ny][nx] === 0) continue;
                if (blockedSet && blockedSet.has(`${nx},${ny}`)) continue;
                vis[ny][nx] = true;
                q.push([nx, ny]);
            }
        }
        return false;
    },

    // タイル: 0=壁, 1=部屋床, 2=通路床, 3=階段, 4=店の絨毯
    generate(floor, mutationId) {
        const w = this.width, h = this.height;
        const grid = Array.from({ length: h }, () => Array(w).fill(0));
        const roomGrid = Array.from({ length: h }, () => Array(w).fill(-1));
        const rooms = [];

        for (let attempt = 0; attempt < 50 && rooms.length < 7; attempt++) {
            const rw = 5 + Math.floor(Math.random() * 5);
            const rh = 4 + Math.floor(Math.random() * 4);
            const rx = 2 + Math.floor(Math.random() * (w - rw - 4));
            const ry = 2 + Math.floor(Math.random() * (h - rh - 4));

            let overlap = false;
            for (const rm of rooms) {
                if (rx <= rm.x + rm.w + 1 && rx + rw + 1 >= rm.x &&
                    ry <= rm.y + rm.h + 1 && ry + rh + 1 >= rm.y) {
                    overlap = true; break;
                }
            }
            if (!overlap) {
                const rIdx = rooms.length;
                rooms.push({ id: rIdx, x: rx, y: ry, w: rw, h: rh, isMonsterHouse: false, isShop: false });
                for (let yy = ry; yy < ry + rh; yy++) {
                    for (let xx = rx; xx < rx + rw; xx++) {
                        grid[yy][xx] = 1;
                        roomGrid[yy][xx] = rIdx;
                    }
                }
            }
        }

        if (rooms.length < 2) {
            rooms.length = 0;
            const fallback = [
                { id: 0, x: 3, y: 4, w: 7, h: 6, isMonsterHouse: false, isShop: false },
                { id: 1, x: 14, y: 12, w: 8, h: 6, isMonsterHouse: false, isShop: false },
                { id: 2, x: 24, y: 4, w: 7, h: 6, isMonsterHouse: false, isShop: false }
            ];
            for (const rm of fallback) {
                rooms.push(rm);
                for (let yy = rm.y; yy < rm.y + rm.h; yy++) {
                    for (let xx = rm.x; xx < rm.x + rm.w; xx++) {
                        grid[yy][xx] = 1;
                        roomGrid[yy][xx] = rm.id;
                    }
                }
            }
        }

        const connectRooms = (r1, r2) => {
            let cx = Math.floor(r1.x + r1.w / 2);
            let cy = Math.floor(r1.y + r1.h / 2);
            const tx = Math.floor(r2.x + r2.w / 2);
            const ty = Math.floor(r2.y + r2.h / 2);
            if (Math.random() < 0.5) {
                while (cx !== tx) { if (grid[cy][cx] === 0) grid[cy][cx] = 2; cx += tx > cx ? 1 : -1; }
                while (cy !== ty) { if (grid[cy][cx] === 0) grid[cy][cx] = 2; cy += ty > cy ? 1 : -1; }
            } else {
                while (cy !== ty) { if (grid[cy][cx] === 0) grid[cy][cx] = 2; cy += ty > cy ? 1 : -1; }
                while (cx !== tx) { if (grid[cy][cx] === 0) grid[cy][cx] = 2; cx += tx > cx ? 1 : -1; }
            }
        };

        for (let i = 0; i < rooms.length - 1; i++) connectRooms(rooms[i], rooms[i + 1]);
        if (rooms.length >= 3) connectRooms(rooms[0], rooms[rooms.length - 1]);

        const startRoom = rooms[0];
        const px = Math.floor(startRoom.x + startRoom.w / 2);
        const py = Math.floor(startRoom.y + startRoom.h / 2);

        const endRoom = rooms[rooms.length - 1];
        const sx = Math.floor(endRoom.x + endRoom.w / 2);
        const sy = Math.floor(endRoom.y + endRoom.h / 2);
        grid[sy][sx] = 3;

        // 念のため全部屋の到達性をBFS保証（未接続があれば強制接続）
        for (let i = 1; i < rooms.length; i++) {
            const rx = Math.floor(rooms[i].x + rooms[i].w / 2);
            const ry = Math.floor(rooms[i].y + rooms[i].h / 2);
            if (!this.isReachable(grid, px, py, rx, ry)) {
                connectRooms(startRoom, rooms[i]);
            }
        }

        let shopRoom = null, mhRoom = null;
        const midRooms = rooms.slice(1, rooms.length - 1);
        if (floor >= 2 && midRooms.length > 0) {
            // 絨毯を敷ける広さ（5x4以上）がある部屋を店候補にする
            const shopCandidate = midRooms.find(r => r.w >= 5 && r.h >= 4);
            if (shopCandidate && Math.random() < 0.40) {
                shopRoom = shopCandidate;
                shopRoom.isShop = true;
                for (let yy = shopRoom.y + 1; yy < shopRoom.y + shopRoom.h - 1; yy++) {
                    for (let xx = shopRoom.x + 1; xx < shopRoom.x + shopRoom.w - 1; xx++) {
                        grid[yy][xx] = 4;
                    }
                }
            }
            const mhCandidates = midRooms.filter(r => !r.isShop);
            if (mhCandidates.length > 0 && Math.random() < 0.28) {
                mhRoom = mhCandidates[0];
                mhRoom.isMonsterHouse = true;
            }
        }

        const isFree = (x, y, usedSet) => {
            if (x === px && y === py) return false;
            if (x === sx && y === sy) return false;
            if (grid[y][x] !== 1 && grid[y][x] !== 4) return false;
            return !usedSet.has(`${x},${y}`);
        };
        const randTileInRoom = (rm, usedSet, carpetOnly = false) => {
            for (let t = 0; t < 40; t++) {
                const x = rm.x + Math.floor(Math.random() * rm.w);
                const y = rm.y + Math.floor(Math.random() * rm.h);
                if (carpetOnly && grid[y][x] !== 4) continue;
                if (isFree(x, y, usedSet)) return { x, y };
            }
            return null;
        };

        const usedMob = new Set(), usedItem = new Set(), usedTrap = new Set();
        const monsters = [], groundItems = [], traps = [], chests = [];

        const makeEnemy = (defKey, x, y, floorScale = 1) => {
            const base = MONSTER_DEFS[defKey];
            const mult = 1 + (floor - 1) * 0.23;
            const maxHp = Math.floor(base.hp * mult * floorScale);
            return {
                id: Math.random().toString(36).slice(2, 9),
                key: defKey, name: base.name, img: base.img,
                badge: base.badge, desc: base.desc,
                x, y, hp: maxHp, maxHp,
                atk: Math.floor(base.atk * (1 + (floor - 1) * 0.15)),
                def: Math.floor(base.def * (1 + (floor - 1) * 0.11)),
                exp: Math.floor(base.exp * (1 + (floor - 1) * 0.2)),
                gold: Math.floor(base.gold * (1 + (floor - 1) * 0.2)),
                undead: !!base.undead, speed: base.speed,
                isBoss: !!base.isBoss, isShopkeeper: !!base.isShopkeeper,
                hostile: !base.isShopkeeper, trick: base.trick,
                confused: 0, stunned: 0, slowed: 0, flash: 0
            };
        };

        const pickMobKey = () => {
            const pool = ["tanuki"];
            if (floor >= 1) pool.push("lantern");
            if (floor >= 2) pool.push("nekomata");
            if (floor >= 3) pool.push("yukionna", "skeleton");
            if (floor >= 4) pool.push("nekomata", "yukionna", "skeleton");
            return pool[Math.floor(Math.random() * pool.length)];
        };

        // 店主配置：絶対に通路口を塞がない安全な外周マスを選定！
        if (shopRoom) {
            const isAdjCorridor = (x, y) => {
                for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
                    const nx = x + dx, ny = y + dy;
                    if (nx >= 0 && nx < w && ny >= 0 && ny < h && grid[ny][nx] === 2) return true;
                }
                return false;
            };
            let skPos = null;
            const edgeSpots = [];
            for (let yy = shopRoom.y; yy < shopRoom.y + shopRoom.h; yy++) {
                for (let xx = shopRoom.x; xx < shopRoom.x + shopRoom.w; xx++) {
                    if (grid[yy][xx] === 1 && !isAdjCorridor(xx, yy)) {
                        edgeSpots.push({ x: xx, y: yy });
                    }
                }
            }
            for (const cand of edgeSpots) {
                const blk = new Set([`${cand.x},${cand.y}`]);
                if (this.isReachable(grid, px, py, sx, sy, blk)) {
                    skPos = cand; break;
                }
            }
            if (!skPos) skPos = { x: shopRoom.x + 1, y: shopRoom.y + 1 };

            usedMob.add(`${skPos.x},${skPos.y}`);
            monsters.push(makeEnemy("shopkeeper", skPos.x, skPos.y));
            for (let k = 0; k < 4; k++) {
                const pos = randTileInRoom(shopRoom, usedItem, true);
                if (pos && !(pos.x === skPos.x && pos.y === skPos.y)) {
                    usedItem.add(`${pos.x},${pos.y}`);
                    const item = Engine.rollRandomItem(floor, true);
                    item.forSale = true;
                    item.salePrice = item.price;
                    groundItems.push({ x: pos.x, y: pos.y, item });
                }
            }
        }

        if (floor % 5 === 0) {
            const bp = randTileInRoom(endRoom, usedMob);
            if (bp) {
                usedMob.add(`${bp.x},${bp.y}`);
                monsters.push(makeEnemy("raijin", bp.x, bp.y));
            }
        }

        const baseMobCount = 4 + Math.min(6, Math.floor(floor * 0.85));
        for (let i = 0; i < baseMobCount; i++) {
            const rm = rooms[1 + Math.floor(Math.random() * (rooms.length - 1))];
            if (rm.isShop) continue;
            const pos = randTileInRoom(rm, usedMob);
            if (!pos) continue;
            usedMob.add(`${pos.x},${pos.y}`);
            monsters.push(makeEnemy(pickMobKey(), pos.x, pos.y));
        }

        if (mhRoom) {
            for (let i = 0; i < 5; i++) {
                const pos = randTileInRoom(mhRoom, usedMob);
                if (pos) {
                    usedMob.add(`${pos.x},${pos.y}`);
                    monsters.push(makeEnemy(pickMobKey(), pos.x, pos.y, 1.08));
                }
            }
            for (let i = 0; i < 4; i++) {
                const pos = randTileInRoom(mhRoom, usedItem);
                if (pos) {
                    usedItem.add(`${pos.x},${pos.y}`);
                    groundItems.push({ x: pos.x, y: pos.y, item: Engine.rollRandomItem(floor + 1, false) });
                }
            }
        }

        const itemCount = 5 + Math.floor(Math.random() * 3);
        for (let i = 0; i < itemCount; i++) {
            const rm = rooms[Math.floor(Math.random() * rooms.length)];
            if (rm.isShop) continue;
            const pos = randTileInRoom(rm, usedItem);
            if (!pos) continue;
            usedItem.add(`${pos.x},${pos.y}`);
            groundItems.push({ x: pos.x, y: pos.y, item: Engine.rollRandomItem(floor, false) });
        }

        const chestCount = mutationId === "goldrush" ? 5 : 2;
        for (let i = 0; i < chestCount; i++) {
            const rm = rooms[Math.floor(Math.random() * rooms.length)];
            if (rm.isShop) continue;
            const pos = randTileInRoom(rm, usedItem);
            if (!pos) continue;
            usedItem.add(`${pos.x},${pos.y}`);
            chests.push({ x: pos.x, y: pos.y, gold: (60 + floor * 35) * (mutationId === "goldrush" ? 3 : 1) });
        }

        const trapCount = mutationId === "minefield" ? 14 : (3 + Math.min(5, floor));
        for (let i = 0; i < trapCount; i++) {
            const rm = rooms[Math.floor(Math.random() * rooms.length)];
            if (rm.isShop) continue;
            const pos = randTileInRoom(rm, usedTrap);
            if (!pos) continue;
            usedTrap.add(`${pos.x},${pos.y}`);
            const def = mutationId === "minefield"
                ? TRAP_DEFS[0]
                : TRAP_DEFS[Math.floor(Math.random() * TRAP_DEFS.length)];
            traps.push({
                id: Math.random().toString(36).slice(2, 8),
                x: pos.x, y: pos.y, type: def.id, name: def.name,
                visible: mutationId === "minefield" || Math.random() < 0.45,
                friendly: false
            });
        }

        return {
            grid, roomGrid, rooms, px, py, sx, sy,
            monsters, groundItems, traps, chests,
            shopRoomId: shopRoom ? shopRoom.id : -1,
            mhRoomId: mhRoom ? mhRoom.id : -1,
            mhTriggered: false
        };
    }
};
