/* Last Contract: Ultimate Upgrade. Load AFTER game.js. No edits to game.js are needed.
   Hooks character upgrades, floor scaling, floor modifiers and mobile fixes into the engine. */
(function () {
  'use strict';
  if (typeof LEVELS === 'undefined' || typeof loadLevel !== 'function') return;
  const PR = () => window.LCProgression || {};
  const num = (f, d) => { try { const v = f(); return typeof v === 'number' && isFinite(v) ? v : d; } catch (e) { return d; } };

  /* Mobile and layout fixes */
  const css = document.createElement('style');
  css.textContent = 'body.touch #lcProgressHud{display:none}' +
    '@media (max-height:500px){#menu .sub{font-size:14px;margin:10px 0 14px}#menu .title{font-size:56px}.directory{max-height:56vh}}' +
    '#lcProgression .lc-panel{padding-bottom:calc(22px + env(safe-area-inset-bottom,0px))}';
  document.head.append(css);

  /* Story cards, boss intro lines and ending for the new acts */
  LEVELS.forEach((L, i) => {
    if (i > 0 && LEVELS[i - 1].act !== L.act && !ACT_START[i] && STORY['act' + L.act]) ACT_START[i] = 'act' + L.act;
    if (L.boss && L.boss.line && !BOSS_LINES[L.boss.name]) BOSS_LINES[L.boss.name] = L.boss.line;
  });
  if (window.LCExpansion && window.LCExpansion.ending) STORY.end = window.LCExpansion.ending;

  /* Menu text */
  const sub = document.querySelector('#menu .sub');
  if (sub) sub.textContent = 'You walked away from the work years ago. Tonight they came to your door anyway. ' + LEVELS.length + ' floors across ' + ACTS.length + ' acts stand between you and the people who signed your contract.';
  const wb = Array.from(document.querySelectorAll('#ctrlList b')).find(b => b.textContent === '1 2 3 4');
  if (wb) { wb.textContent = '1-9 / Wheel'; if (wb.nextElementSibling) wb.nextElementSibling.textContent = 'Switch weapons'; }

  /* Floor scaling + character upgrades at floor start */
  const _load = loadLevel;
  loadLevel = function (i, loadout) {
    _load(i, loadout);
    if (!P) return;
    const L = i === 'endless' ? null : LEVELS[i];
    if (L && L.hpMul && L.hpMul !== 1) for (const e of enemies) if (!e.isBoss) { e.hp *= L.hpMul; e.maxhp = e.hp; }
    if (MOD !== 'oneshot') { const ab = num(() => PR().armorBonus(), 0); if (ab) P.armor = Math.min(100, Math.max(P.armor, 25 + ab)); }
    const gb = num(() => PR().grenadeBonus(), 0);
    if (gb) { const base = 2 + upg('gear', 'nades') + gb; P.frags = Math.max(P.frags, base); P.flashes = Math.max(P.flashes, base); }
    if (levelStartSnapshot) { levelStartSnapshot.armor = P.armor; levelStartSnapshot.frags = P.frags; levelStartSnapshot.flashes = P.flashes; }
  };
  const _spawn = spawnEnemy;
  spawnEnemy = function (type, x, y, hunt) {
    const e = _spawn(type, x, y, hunt);
    const m = mode === 'campaign' && LV && LV.hpMul;
    if (e && m && m !== 1 && !e.isBoss) { e.hp *= m; e.maxhp = e.hp; }
    return e;
  };
  let lastHurt = 0;
  const _hurt = hurtPlayer;
  hurtPlayer = function (d, a) {
    let m = num(() => PR().damageTakenMul(), 1);
    if (mode === 'campaign' && LV && LV.dmgMul) m *= LV.dmgMul;
    lastHurt = performance.now();
    return _hurt(d * m, a);
  };
  const _reload = reloadTime;
  reloadTime = function () { return _reload() * num(() => PR().reloadMul(), 1); };
  const _move = moveInput;
  moveInput = function () { const m = _move(), k = num(() => PR().moveMul(), 1); return { x: m.x * k, y: m.y * k }; };
  const _roll = tryRoll;
  tryRoll = function () {
    const before = P ? P.rollCD : 0; _roll();
    if (P && P.rollCD > 0 && P.rollCD !== before) P.rollCD *= num(() => PR().rollMul(), 1);
  };

  /* Keep reinforcement counts sane on late floors (protects phone performance) */
  const capIdx = fn => function () {
    const keep = levelIdx; levelIdx = Math.min(levelIdx, 18);
    try { return fn.apply(this, arguments); } finally { levelIdx = keep; }
  };
  spawnWave = capIdx(spawnWave);
  raiseAlarm = capIdx(raiseAlarm);

  /* Floor modifiers + threat info on the intro card */
  const _intro = openIntro;
  openIntro = function (i, loadout) {
    _intro(i, loadout);
    const L = LEVELS[clamp(i | 0, 0, LEVELS.length - 1)];
    if (!L) return;
    if (L.mod) {
      MOD = L.mod;
      const m = MODS.find(x => x.id === L.mod);
      if (m) $('introBrief').textContent = L.brief + ' Floor modifier: ' + m.name + '. ' + m.desc;
    }
    if (L.hpMul && L.hpMul > 1.04) {
      const li = document.createElement('li'); li.innerHTML = '<span class="st">!</span><span></span>';
      li.lastChild.textContent = 'Threat: enemies have ' + Math.round(L.hpMul * 100) + '% health and deal ' + Math.round((L.dmgMul || 1) * 100) + '% damage';
      $('introGoals').appendChild(li);
    }
  };
  const _obj = objectiveText;
  objectiveText = function () {
    const t = _obj();
    if (mode === 'campaign' && MOD) { const m = MODS.find(x => x.id === MOD); if (m) return t + ' · ' + m.name; }
    return t;
  };

  /* Per-frame upgrades: focus saving and regeneration */
  let lastT = performance.now();
  const _hud = updateHUD;
  updateHUD = function () {
    _hud();
    const now = performance.now(), dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (state !== 'play' || !P || !P.alive) return;
    const fs = num(() => PR().focusSave(), 0);
    if (fs > 0 && P.focus > 0.01 && (keys.ShiftLeft || keys.ShiftRight || keys.KeyQ || touch.focus)) P.focus = Math.min(1, P.focus + dt * 0.2 * fs);
    const rg = num(() => PR().regenRank(), 0);
    if (rg > 0 && now - lastHurt > 4000) { const cap = maxHp() * (0.45 + 0.15 * rg); if (P.hp < cap) P.hp = Math.min(cap, P.hp + dt * (1.2 + 1.3 * rg)); }
  };

  /* Floor directory: jump to your current floor (useful with 114 floors) */
  const _dir = renderDirectory;
  renderDirectory = function () {
    _dir();
    const btns = document.querySelectorAll('#directory .floor');
    const b = btns[Math.min(save.unlocked, btns.length - 1)];
    if (b) setTimeout(() => b.scrollIntoView({ block: 'center' }), 60);
  };

  /* Keep the phone screen awake while playing */
  let wake = null;
  function keepAwake() {
    try {
      if (navigator.wakeLock && !wake) navigator.wakeLock.request('screen').then(l => { wake = l; l.addEventListener('release', () => { wake = null; }); }).catch(() => {});
    } catch (e) {}
  }
  window.addEventListener('pointerdown', () => { if (state === 'play') keepAwake(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state === 'play') keepAwake(); });
})();
