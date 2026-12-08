/* Last Contract: Ultimate Edition campaign. 100 generated floors (15 to 114).
   Loaded BEFORE game.js. Every floor has its own seed, layout, theme and enemy mix. */
(function () {
  'use strict';

  function rng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const FLOORS = ',.;~';
  const isF = ch => typeof ch === 'string' && ch.length === 1 && FLOORS.indexOf(ch) >= 0;
  const ri = (r, n) => Math.floor(r() * n);
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /* ---------- grid helpers ---------- */
  function grid(W, H) { return Array.from({ length: H }, () => Array(W).fill('#')); }
  function rect(g, x, y, w, h, ch) {
    const H = g.length, W = g[0].length;
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++)
      if (j > 0 && i > 0 && j < H - 1 && i < W - 1) g[j][i] = ch;
  }
  function hline(g, x1, x2, y, wd, ch) { const a = Math.min(x1, x2), b = Math.max(x1, x2); rect(g, a, y, b - a + 1, wd, ch); }
  function vline(g, y1, y2, x, wd, ch) { const a = Math.min(y1, y2), b = Math.max(y1, y2); rect(g, x, a, wd, b - a + 1, ch); }
  function corridor(g, ax, ay, bx, by, wd, ch, r) {
    if (r() < 0.5) { hline(g, ax, bx, ay, wd, ch); vline(g, ay, by, bx, wd, ch); }
    else { vline(g, ay, by, ax, wd, ch); hline(g, ax, bx, by, wd, ch); }
  }
  function overlaps(list, x, y, w, h, pad) {
    return list.some(o => x <= o.x + o.w + pad && x + w + pad >= o.x && y <= o.y + o.h + pad && y + h + pad >= o.y);
  }

  /* ---------- layouts ---------- */
  function lRooms(g, W, H, r, F) {
    const rooms = [];
    for (let t = 0; t < 80 && rooms.length < 10; t++) {
      const w = 4 + ri(r, 6), h = 3 + ri(r, 4), x = 1 + ri(r, W - w - 2), y = 1 + ri(r, H - h - 2);
      if (overlaps(rooms, x, y, w, h, 0)) continue;
      rooms.push({ x, y, w, h });
    }
    rooms.forEach(o => rect(g, o.x, o.y, o.w, o.h, F));
    rooms.sort((a, b) => (a.x + a.y) - (b.x + b.y));
    const c = o => [o.x + (o.w >> 1), o.y + (o.h >> 1)];
    for (let i = 1; i < rooms.length; i++) { const [ax, ay] = c(rooms[i - 1]), [bx, by] = c(rooms[i]); corridor(g, ax, ay, bx, by, r() < 0.5 ? 1 : 2, F, r); }
    if (rooms.length > 3) { const [ax, ay] = c(rooms[0]), [bx, by] = c(rooms[rooms.length - 1]); corridor(g, ax, ay, bx, by, 1, F, r); }
  }
  function lArena(g, W, H, r, F) {
    rect(g, 1, 1, W - 2, H - 2, F);
    const n = Math.round(W * H / 55);
    for (let i = 0; i < n; i++) {
      const w = 1 + ri(r, 2), h = 1 + ri(r, 3), x = 3 + ri(r, W - w - 6), y = 3 + ri(r, H - h - 6);
      rect(g, x, y, w, h, '#');
    }
  }
  function lWare(g, W, H, r, F) {
    rect(g, 1, 1, W - 2, H - 2, F);
    for (let x = 4; x < W - 4; x += 4 + ri(r, 2)) {
      const g1 = 2 + ri(r, H - 6), g2 = 2 + ri(r, H - 6);
      for (let y = 2; y < H - 2; y++) {
        if (Math.abs(y - g1) <= 1 || Math.abs(y - g2) <= 1) continue;
        g[y][x] = r() < 0.75 ? 'c' : '#';
      }
    }
  }
  function lMaze(g, W, H, r, F) {
    const cw = Math.floor((W - 1) / 3), ch = Math.floor((H - 1) / 3);
    const seen = new Uint8Array(cw * ch), st = [[0, 0]];
    const cell = (cx, cy) => rect(g, 1 + cx * 3, 1 + cy * 3, 2, 2, F);
    seen[0] = 1; cell(0, 0);
    while (st.length) {
      const [cx, cy] = st[st.length - 1];
      const nb = DIRS.map(([dx, dy]) => [cx + dx, cy + dy, dx, dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < cw && y < ch && !seen[y * cw + x]);
      if (!nb.length) { st.pop(); continue; }
      const [nx, ny, dx] = nb[ri(r, nb.length)];
      seen[ny * cw + nx] = 1; cell(nx, ny);
      if (dx) rect(g, 1 + Math.min(cx, nx) * 3 + 2, 1 + cy * 3, 1, 2, F);
      else rect(g, 1 + cx * 3, 1 + Math.min(cy, ny) * 3 + 2, 2, 1, F);
      st.push([nx, ny]);
    }
    for (let i = 0; i < Math.round(cw * ch * 0.18); i++) {
      const cx = ri(r, Math.max(1, cw - 1)), cy = ri(r, Math.max(1, ch - 1));
      if (r() < 0.5) rect(g, 1 + cx * 3 + 2, 1 + cy * 3, 1, 2, F); else rect(g, 1 + cx * 3, 1 + cy * 3 + 2, 2, 1, F);
    }
    for (let i = 0; i < 3; i++) { const cx = ri(r, Math.max(1, cw - 2)), cy = ri(r, Math.max(1, ch - 2)); rect(g, 1 + cx * 3, 1 + cy * 3, 5, 5, F); }
  }
  function lIslands(g, W, H, r, F) {
    rect(g, 1, 1, W - 2, H - 2, 'w');
    const is = [];
    for (let t = 0; t < 70 && is.length < 8; t++) {
      const w = 5 + ri(r, 6), h = 4 + ri(r, 4), x = 2 + ri(r, W - w - 4), y = 2 + ri(r, H - h - 4);
      if (overlaps(is, x, y, w, h, 1)) continue;
      is.push({ x, y, w, h });
    }
    is.forEach(o => rect(g, o.x, o.y, o.w, o.h, F));
    is.sort((a, b) => a.x - b.x);
    for (let i = 1; i < is.length; i++) {
      const a = is[i - 1], b = is[i];
      corridor(g, a.x + (a.w >> 1), a.y + (a.h >> 1), b.x + (b.w >> 1), b.y + (b.h >> 1), 2, F, r);
    }
  }
  function lHalls(g, W, H, r, F) {
    const my = (H >> 1) - 1, mx = (W >> 1) - 1;
    rect(g, 1, my, W - 2, 3, F); rect(g, mx, 1, 3, H - 2, F);
    for (let t = 0; t < 40; t++) {
      const w = 4 + ri(r, 5), h = 3 + ri(r, 3), x = 1 + ri(r, W - w - 2), y = 1 + ri(r, H - h - 2);
      let clash = false;
      for (let j = y - 1; j <= y + h && !clash; j++) for (let i = x - 1; i <= x + w; i++) if (g[j] && isF(g[j][i])) { clash = true; break; }
      if (clash) continue;
      rect(g, x, y, w, h, F);
      const cx = x + (w >> 1), cy = y + (h >> 1);
      if (r() < 0.5) vline(g, cy, my + 1, cx, 1, F); else hline(g, cx, mx + 1, cy, 1, F);
    }
  }
  function lFort(g, W, H, r, F) {
    rect(g, 1, 1, W - 2, H - 2, F);
    const x0 = Math.round(W * 0.3), x1 = Math.round(W * 0.7), y0 = Math.round(H * 0.28), y1 = Math.round(H * 0.72);
    for (let x = x0; x <= x1; x++) { g[y0][x] = '#'; g[y1][x] = '#'; }
    for (let y = y0; y <= y1; y++) { g[y][x0] = '#'; g[y][x1] = '#'; }
    const gx = (x0 + x1) >> 1, gy = (y0 + y1) >> 1;
    [[gx, y0], [gx + 1, y0], [gx, y1], [gx + 1, y1], [x0, gy], [x0, gy + 1], [x1, gy], [x1, gy + 1]]
      .forEach(([x, y], i) => { if (i < 2 || r() < 0.85) g[y][x] = F; });
    for (let i = 0; i < 7; i++) {
      const x = 2 + ri(r, W - 6), y = 2 + ri(r, H - 5);
      if (x >= x0 - 2 && x <= x1 + 1 && y >= y0 - 2 && y <= y1 + 1) continue;
      rect(g, x, y, 2, 2, '#');
    }
  }
  const LAYOUTS = [
    { fn: lRooms, hint: 'Tight rooms and blind corners. Check every doorway.' },
    { fn: lArena, hint: 'A wide open floor with little cover. Keep moving.' },
    { fn: lWare, hint: 'Long aisles of crates. Watch the sightlines.' },
    { fn: lMaze, hint: 'A maze of narrow passages. Listen before you turn a corner.' },
    { fn: lIslands, hint: 'Platforms joined by narrow walkways. There is nowhere to hide on a bridge.' },
    { fn: lHalls, hint: 'Main halls feed into side rooms. Watch your flanks.' },
    { fn: lFort, hint: 'A fortified core behind open ground. Find a gate and break in.' }
  ];

  function pickW(list, r) {
    let tot = 0; for (const it of list) tot += it[1];
    let x = r() * tot;
    for (const it of list) { if ((x -= it[1]) < 0) return it[0]; }
    return list[0][0];
  }

  /* ---------- map builder ---------- */
  function build(spec, r, layout) {
    const W = 34 + ri(r, 10), H = 16 + ri(r, 5);
    const g = grid(W, H), F = spec.floor;
    LAYOUTS[layout].fn(g, W, H, r, F);
    for (let i = 0; i < 3; i++) {
      const w = 4 + ri(r, 8), h = 3 + ri(r, 5), x = 1 + ri(r, W - w - 2), y = 1 + ri(r, H - h - 2);
      for (let j = y; j < y + h; j++) for (let k = x; k < x + w; k++) if (g[j][k] === F) g[j][k] = spec.alt;
    }
    let floorN = 0; for (const row of g) for (const c of row) if (isF(c)) floorN++;
    const open = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!isF(g[y + dy][x + dx])) return false; return true; };
    for (let n = Math.round(floorN / 30), t = 0; n > 0 && t < 500; t++) {
      const x = 1 + ri(r, W - 2), y = 1 + ri(r, H - 2);
      if (open(x, y)) { g[y][x] = 'c'; n--; }
    }
    const corners = [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]];
    const [cx, cy] = corners[ri(r, 4)];
    let sx = -1, sy = -1, best = 1e9;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (isF(g[y][x])) {
      const d = Math.abs(x - cx) + Math.abs(y - cy); if (d < best) { best = d; sx = x; sy = y; }
    }
    if (sx < 0) return null;
    const dist = new Int32Array(W * H).fill(-1), q = [sy * W + sx]; dist[q[0]] = 0;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, ni = ny * W + nx;
        if (dist[ni] < 0 && isF(g[ny][nx])) { dist[ni] = dist[i] + 1; q.push(ni); }
      }
    }
    if (q.length < 140) return null;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (isF(g[y][x]) && dist[y * W + x] < 0) g[y][x] = '#';
    const tiles = q.map(i => ({ x: i % W, y: (i / W) | 0, d: dist[i] }));
    const maxD = tiles[tiles.length - 1].d;
    const used = new Set();
    const key = t => t.y * W + t.x;
    const take = pred => {
      const c = tiles.filter(t => !used.has(key(t)) && pred(t));
      if (!c.length) return null;
      const t = c[ri(r, c.length)]; used.add(key(t)); return t;
    };
    const put = (t, ch) => { if (t) g[t.y][t.x] = ch; return t; };
    g[sy][sx] = 'P'; used.add(sy * W + sx);
    const ex = tiles[tiles.length - 1]; g[ex.y][ex.x] = 'E'; used.add(key(ex));

    if (spec.boss) {
      const bt = take(t => t.d >= maxD * 0.6 && Math.max(Math.abs(t.x - ex.x), Math.abs(t.y - ex.y)) >= 3) || take(t => t.d >= maxD * 0.4) || take(() => true);
      put(bt, 'B');
      if (bt && spec.boss.kind === 'chairman') for (let k = 0; k < 2; k++) put(take(t => Math.abs(t.x - bt.x) <= 3 && Math.abs(t.y - bt.y) <= 3), 'q');
    }
    const minD = Math.max(6, Math.min(9, Math.floor(maxD * 0.3)));
    for (let k = 0; k < spec.enemies; k++) put(take(t => t.d >= minD), pickW(spec.weights, r));
    if (spec.survive || spec.boss) {
      const sp = [];
      for (let k = 0; k < (spec.survive ? 6 : 3); k++) {
        const t = take(t => t.d >= Math.max(8, maxD * 0.35) && sp.every(s => Math.abs(s.x - t.x) + Math.abs(s.y - t.y) > 6));
        if (!t) break; sp.push(t); put(t, 'S');
      }
      if (spec.survive && sp.length < 2) return null;
    }
    for (let k = 0; k < spec.alarms; k++) put(take(t => t.d >= 5 && DIRS.some(([dx, dy]) => g[t.y + dy][t.x + dx] === '#')), 'A');
    for (let k = 0; k < spec.ammo; k++) put(take(t => t.d >= 3), 'a');
    for (let k = 0; k < spec.med; k++) put(take(t => t.d >= 3), 'm');
    for (let k = 0; k < spec.vest; k++) put(take(t => t.d >= 3), 'v');
    for (let k = 0; k < spec.nade; k++) put(take(t => t.d >= 3), 'n');
    for (let k = 0; k < spec.barrels; k++) put(take(t => t.d >= 4), 'x');
    const lights = 5 + ri(r, 4);
    for (let k = 0; k < lights; k++) put(take(() => true), 'LTY'[k % 3]);
    return { map: g.map(row => row.join('')), area: q.length };
  }
  function generate(spec) {
    for (let a = 0; a < 8; a++) {
      const res = build(spec, rng(spec.seed + a * 7919), a < 6 ? spec.layout : 1);
      if (res) return res;
    }
    return build(Object.assign({}, spec, { survive: false }), rng(spec.seed), 1);
  }

  /* ---------- themes ---------- */
  const themes = {
    blacksite:  { floor: ';', top: '#252a35', face: '#10141d', edge: '#536079', trim: '#ff2e88', dark: 0.88, music: 'drone', rain: false, voidT: 'water' },
    reactor:    { floor: '~', top: '#26383a', face: '#0e1b1d', edge: '#4b8581', trim: '#2de2d0', dark: 0.86, music: 'drone', rain: false, voidT: 'water' },
    deadcity:   { floor: ';', top: '#30303b', face: '#15151d', edge: '#66677c', trim: '#ff2e88', dark: 0.88, music: 'rain', rain: true, voidT: 'drop' },
    embassy:    { floor: ',', top: '#39302d', face: '#1d1717', edge: '#88705c', trim: '#f2c14e', dark: 0.83, music: 'drone', rain: false, voidT: 'water' },
    blackmarket:{ floor: '~', top: '#351e35', face: '#1a1020', edge: '#80527e', trim: '#2de2d0', dark: 0.86, music: 'club', rain: false, voidT: 'water' },
    harbor:     { floor: ';', top: '#22303a', face: '#0f171d', edge: '#4f6b7d', trim: '#2de2d0', dark: 0.87, music: 'rain', rain: true, voidT: 'water' },
    cathedral:  { floor: ',', top: '#2e2a33', face: '#151219', edge: '#6f6378', trim: '#f2c14e', dark: 0.88, music: 'drone', rain: false, voidT: 'drop' },
    lab:        { floor: ',', top: '#2a3a3c', face: '#121c1d', edge: '#5f9a98', trim: '#2de2d0', dark: 0.84, music: 'drone', rain: false, voidT: 'water' },
    mall:       { floor: '~', top: '#3a2a3e', face: '#1b131e', edge: '#8a5f90', trim: '#ff2e88', dark: 0.83, music: 'club', rain: false, voidT: 'drop' },
    prison:     { floor: ';', top: '#2d2f33', face: '#141518', edge: '#62666e', trim: '#f2c14e', dark: 0.88, music: 'drone', rain: false, voidT: 'water' },
    airport:    { floor: ',', top: '#28303d', face: '#11151c', edge: '#6c7a92', trim: '#9fb3e6', dark: 0.82, music: 'drone', rain: false, voidT: 'drop' },
    refinery:   { floor: ';', top: '#3a2e22', face: '#1c150f', edge: '#7f6545', trim: '#ff9a3c', dark: 0.87, music: 'drone', rain: false, voidT: 'water' },
    garden:     { floor: '.', top: '#25352a', face: '#101a13', edge: '#5a8a62', trim: '#f2c14e', dark: 0.85, music: 'rain', rain: true, voidT: 'water' },
    server:     { floor: '~', top: '#1c2436', face: '#0b0f18', edge: '#4b5f8f', trim: '#2de2d0', dark: 0.9, music: 'drone', rain: false, voidT: 'drop' },
    metro:      { floor: ';', top: '#2a3330', face: '#121815', edge: '#557066', trim: '#ff2e88', dark: 0.86, music: 'train', rain: false, voidT: 'tracks' }
  };
  const BASEFLOOR = { club: ',', street: ';', docks: ';', warehouse: ';', office: '~', roof: ';', subway: ';', gallery: ',', penthouse: '~', casino: '~', hospital: ',', yard: ';', tower: ',', vault: ',' };

  const weightsFor = t => [['g', 6 - 2 * t], ['k', 3], ['u', 1 + 3 * t], ['h', 0.8 + 2.5 * t], ['q', 0.5 + 2 * t], ['s', 0.6 + 1.4 * t], ['o', 0.6 + 1.5 * t]];

  /* ---------- level assembly ---------- */
  const levels = [];
  function addLevel(o) {
    const t = Math.min(1, o.k / 99);
    const th = themes[o.theme] ? themes[o.theme].floor : (BASEFLOOR[o.theme] || ';');
    const r = rng(9001 + o.f * 131);
    const alt = FLOORS[(FLOORS.indexOf(th) + 1 + ri(r, 3)) % 4];
    const survive = o.type === 'survive';
    const bossSpec = (o.type === 'boss' || o.type === 'mini') ? o.bossDef : null;
    const n = Math.min(22, 9 + Math.floor(o.k / 7));
    const spec = {
      seed: 1000 + o.f * 977, layout: o.layout, floor: th, alt, survive, boss: bossSpec,
      enemies: survive ? Math.ceil(n * 0.5) : bossSpec ? Math.ceil(n * 0.7) : n,
      weights: weightsFor(t), alarms: survive ? 0 : 1 + ri(r, 3), ammo: 2 + Math.floor(n / 8),
      med: Math.max(1, 3 - Math.floor(t * 2.5)), vest: 1, nade: 1 + ri(r, 2), barrels: 3 + ri(r, 5)
    };
    const gen = generate(spec);
    const obj = survive ? { type: 'survive', time: 70 + Math.min(50, Math.round(o.k * 0.6)), wave: Math.max(6, 10 - Math.floor(o.k / 20)) }
      : bossSpec ? { type: 'target' } : { type: 'clear' };
    const par = Math.round((survive ? obj.time + 40 : 90 + spec.enemies * 9 + gen.area / 10 + (bossSpec ? 60 : 0)) / 5) * 5;
    const level = {
      act: o.act, name: o.name, theme: o.theme, par, obj, brief: o.brief + ' ' + LAYOUTS[o.layout].hint, map: gen.map,
      hpMul: +(o.f <= 24 ? 1 + (o.f - 15) * 0.01 : 1.1 + (o.f - 25) * 0.011).toFixed(3),
      dmgMul: +(o.f <= 24 ? 1 : 1 + (o.f - 25) * 0.005).toFixed(3)
    };
    if (o.mod) level.mod = o.mod;
    if (bossSpec) level.boss = { name: bossSpec.name, hp: bossSpec.hp, kind: bossSpec.kind, grenades: bossSpec.kind === 'boss' || bossSpec.kind === 'chairman', line: bossSpec.line };
    levels.push(level);
  }

  /* Acts V and VI (floors 15 to 24), now with generated maps */
  const OLD = [
    [4, 'Blacksite', 'blacksite', 'Clear the blacksite and recover the erased personnel file.', 'clear'],
    [4, 'The Interrogation', 'office', 'Reach the informant before the extraction team closes in.', 'survive'],
    [4, 'Cold Storage', 'warehouse', 'A private weapons lab is hiding behind the cold-storage wing.', 'clear'],
    [4, 'The Reactor', 'reactor', 'Disable the security team guarding the reactor control room.', 'clear'],
    [4, 'Project Zero', 'blacksite', 'The Warden was built to erase witnesses. End the program.', 'boss', 'The Warden', 78, 'boss', 'He was built to erase witnesses.'],
    [5, 'Dead City', 'deadcity', 'A city-wide lockdown has turned every street into a kill zone.', 'survive'],
    [5, 'The Embassy', 'embassy', 'The diplomatic quarter is a fortress. Get through it.', 'clear'],
    [5, 'The Black Market', 'blackmarket', 'Destroy the weapons exchange and cut off the final supply line.', 'clear'],
    [5, 'The Last Stand', 'tower', 'The Architect has sent every remaining crew to stop you.', 'boss', 'The Auditor', 92, 'marksman', 'He has checked every account in the city. Yours is overdue.'],
    [5, 'Final Contract', 'penthouse', 'One last floor. One last name. Close the contract.', 'boss', 'The Architect', 125, 'chairman', 'He designed the network. He will not let you take it apart.']
  ];
  OLD.forEach((d, i) => addLevel({
    act: d[0], name: d[1], theme: d[2], brief: d[3], type: d[4], k: i, f: 15 + i, layout: (i * 3 + 1) % 7,
    bossDef: d[4] === 'boss' ? { name: d[5], hp: d[6], kind: d[7], line: d[8] } : null
  }));

  /* Acts VII to XVI (floors 25 to 114) */
  const NEW_ACTS = [
    { name: 'Act VII: Cold Harbor', themes: ['harbor', 'docks'],
      floors: ['Salt Gate', 'Container Rows', 'The Fish Market', 'Dry Dock Nine', 'Fog Line', 'Crane Yard', 'The Ice House', 'Tidewater Tunnels', "The Harbormaster's Ship"],
      mini: ['The Bookkeeper', 'marksman', 'He never misses a payment, or a shot.'], boss: ['The Harbormaster', 'boss', 'Half the bodies in the bay went in on his orders.'] },
    { name: 'Act VIII: Glass Cathedral', themes: ['cathedral', 'gallery'],
      floors: ['The Nave', 'Bell Tower Stairs', 'The Reliquary', 'Choir Loft', 'Stained Glass Hall', 'The Crypt', 'Cloister Garden', 'The Organ Chamber', "The Bishop's Altar"],
      mini: ['The Deacon', 'butcher', 'He hears confessions with a cleaver.'], boss: ['The Bishop', 'marksman', 'He blesses every contract from the bell tower.'] },
    { name: 'Act IX: The Clean Room', themes: ['lab', 'hospital'],
      floors: ['Triage', 'Quarantine Wing', 'The Pharmacy', 'Cold Lab', 'Operating Theater', 'Specimen Vault', 'Isolation Ward', 'Decon Corridor', "Doctor Vane's Clinic"],
      mini: ['The Orderly', 'boss', 'He keeps the patients quiet. Permanently.'], boss: ['Doctor Vane', 'chairman', 'She keeps the crews alive. Her guards keep her alive.'] },
    { name: 'Act X: Neon Mall', themes: ['mall', 'casino', 'club'],
      floors: ['Food Court', 'Escalator Run', 'The Cinema', 'Arcade Floor', 'Fashion Row', 'Loading Docks', 'The Atrium', 'Rooftop Parking', "The Showrunner's Stage"],
      mini: ['The Bouncer', 'butcher', 'Nobody gets past the velvet rope.'], boss: ['The Showrunner', 'boss', 'He wants a big finish. Give him one.'] },
    { name: 'Act XI: Iron Block', themes: ['prison', 'warehouse'],
      floors: ['Intake', 'Cellblock A', 'The Yard', 'Solitary', 'Guard Tower Walk', 'The Laundry', 'The Mess Hall', 'Cellblock B', 'Block C'],
      mini: ['The Trustee', 'boss', 'A prisoner who runs the prison.'], boss: ['The Warden of Block C', 'chairman', 'He never walks the yard without his shields.'] },
    { name: 'Act XII: Departures', themes: ['airport', 'office'],
      floors: ['Check-in Hall', 'Security Lanes', 'Baggage Claim', 'Duty Free', 'Gate 31', 'The Tarmac', 'Control Tower', 'Cargo Hangar', 'The Private Jet'],
      mini: ['The Customs Man', 'chairman', 'Everything that leaves the city passes his desk.'], boss: ['The Pilot', 'marksman', 'He never takes off without checking his sights.'] },
    { name: 'Act XIII: The Refinery', themes: ['refinery', 'yard'],
      floors: ['Pipe Alley', 'Pump Station', 'The Flare Stack', 'Tank Farm', 'The Catwalks', 'The Furnace', 'Cooling Towers', 'Fuel Depot', "The Foreman's Office"],
      mini: ['The Welder', 'boss', 'Sparks, fuel and grenades. A bad combination.'], boss: ['The Foreman', 'butcher', 'He runs the furnace and he runs straight at you.'] },
    { name: 'Act XIV: Hanging Gardens', themes: ['garden', 'street'],
      floors: ['Rain Terrace', 'The Hedge Maze', 'The Glasshouse', 'Koi Ponds', 'The Orchard', 'Stone Bridge', 'Root Cellar', 'The Pavilion', "The Gardener's Grove"],
      mini: ['The Groundskeeper', 'butcher', 'He trims the hedges and anyone who trespasses.'], boss: ['The Gardener', 'chairman', 'Quiet, patient and surrounded by guards.'] },
    { name: 'Act XV: Dead Server', themes: ['server', 'tower'], dark: true,
      floors: ['Cable Vault', 'Cold Aisle', 'The Network Floor', 'Backup Generators', 'Tape Archive', 'Fiber Trench', 'The Cooling Plant', 'Core Rack', "The Sysop's Chair"],
      mini: ['The Admin', 'chairman', 'Root access to every lock in the building.'], boss: ['The Sysop', 'marksman', 'He watches every camera. He sees you coming.'] },
    { name: 'Act XVI: The Last Line', themes: ['metro', 'penthouse', 'vault'],
      floors: ['Platform Zero', 'The Switchyard', 'Signal Box', 'Night Express', 'Ghost Station', 'The Tunnels', 'Maintenance Depot', 'Armored Carriage', 'End of the Line'],
      mini: ['The Conductor', 'marksman', 'He keeps the trains on time and the tracks clear.'], boss: ['The Founder', 'chairman', 'He wrote the first contract. He means to write the last.'] }
  ];
  const TYPES = ['clear', 'clear', 'mini', 'clear', 'survive', 'clear', 'clear', 'clear', 'boss'];
  const CLEAR = [
    'Every gun on this floor is paid for by {boss}. Clear them all.',
    'Nobody leaves this floor alive. Not them, and not their message to {boss}.',
    'A crew loyal to {boss} is dug in here. Take them apart one room at a time.',
    'They know your face now. Make them regret it.',
    'Quiet entry, loud exit. Clear everyone, then move up.'
  ];
  const SURVIVE = [
    'The exit is sealed. Hold out until the doors open.',
    '{boss} is sending wave after wave. Stay alive until the way out opens.',
    'You are boxed in. Survive the timer, then run for the exit.'
  ];
  NEW_ACTS.forEach((A, a) => {
    A.floors.forEach((name, j) => {
      const k = 10 + a * 9 + j, f = 15 + k, type = TYPES[j];
      let mod = null;
      if (a >= 1 && (type === 'clear' || type === 'survive')) {
        const mr = rng(f * 53 + 7)();
        if (A.dark && j % 2 === 1) mod = 'dark';
        else if (mr < 0.3) mod = ['fast', 'powder', a >= 4 ? 'dark' : 'fast'][Math.floor(mr * 10) % 3];
      }
      let bossDef = null, brief;
      if (type === 'mini') { bossDef = { name: A.mini[0], kind: A.mini[1], line: A.mini[2], hp: Math.round(55 + k * 0.9) }; brief = A.mini[0] + ' guards this floor for ' + A.boss[0] + '. Take him down.'; }
      else if (type === 'boss') { bossDef = { name: A.boss[0], kind: A.boss[1], line: A.boss[2], hp: Math.round(90 + k * 1.5 + (a === 9 ? 40 : 0)) }; brief = A.boss[0] + '. The last name in this act. End it here.'; }
      else if (type === 'survive') brief = SURVIVE[k % SURVIVE.length].replace('{boss}', A.boss[0]);
      else brief = CLEAR[k % CLEAR.length].replace('{boss}', A.boss[0]);
      addLevel({ act: 6 + a, name, theme: A.themes[j % A.themes.length], brief, type, k, f, layout: (k * 5 + a * 2 + j) % 7, bossDef, mod });
    });
  });

  const acts = ['Act V: The Ghost Protocol', 'Act VI: The Final Judgment'].concat(NEW_ACTS.map(a => a.name));
  const story = {
    act4: { k: 'Act V: The Ghost Protocol', lines: ['The Chairman was only the public face.', 'A classified program erased the people who signed the contracts.', 'The Warden is waiting inside the blacksite.', 'Find the source code. End the program.'] },
    act5: { k: 'Act VI: The Final Judgment', lines: ['The city is sealed. Every exit is watched.', 'The remaining crews have been paid in advance.', 'The Auditor knows what happened to the old network.', 'The Architect is the last name on the list.'] },
    act6: { k: acts[2], lines: ['The Architect kept a second ledger.', 'It lists partners nobody has ever seen.', 'The first name runs the cold harbor at the edge of the city.', 'The contract is not closed yet.'] },
    act7: { k: acts[3], lines: ['The Bishop blesses every contract before it is paid.', 'His church never closes and never sleeps.', 'Snipers watch from the windows.', 'Confession is over.'] },
    act8: { k: acts[4], lines: ['Doctor Vane patches up the crews you leave behind.', 'Every crew from here on has been treated by her.', 'They hit harder and fall slower.', 'Shut down the clinic.'] },
    act9: { k: acts[5], lines: ['The Showrunner turned the mall into a kill house.', 'Every hallway is a stage. Every shop is an ambush.', 'He wants an audience.', 'Give him a finale.'] },
    act10: { k: acts[6], lines: ['The partners keep their debtors in a private prison.', 'The Warden of Block C runs it with dogs and shields.', 'Some of the prisoners know the next name.', 'Open the cells.'] },
    act11: { k: acts[7], lines: ['The Pilot flies the money out every night.', 'The terminal is full of guards in borrowed uniforms.', 'No flights leave tonight.', 'Not one.'] },
    act12: { k: acts[8], lines: ['The Foreman melts down the evidence.', 'Fire, steel and fuel everywhere you look.', 'Watch the barrels.', 'Watch your back.'] },
    act13: { k: acts[9], lines: ['The Gardener grows the partners money in quiet places.', 'His gardens are beautiful and full of guns.', 'The rain hides your footsteps.', 'It hides theirs too.'] },
    act14: { k: acts[10], lines: ['The Sysop holds every record the partners ever kept.', 'Kill the power and the records die with it.', 'The lights will go out on some floors.', 'Learn to work in the dark.'] },
    act15: { k: acts[11], lines: ['One name left. The Founder.', 'The man who wrote the first contract.', 'Every crew still breathing stands between you and him.', 'Finish what they started.'] }
  };
  const ending = { k: 'Epilogue', lines: ['The last train stops. The Founder does not get off.', 'Every ledger is ash. Every partner is gone.', 'The city wakes up owing nothing to anyone.', 'You walk home. This time, nobody follows.'] };

  window.LCExpansion = { acts, themes, levels, story, ending };
})();
