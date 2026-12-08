/* Last Contract: player progression and character upgrades.
   Stored separately so the campaign save is untouched. Load BEFORE game.js. */
(function () {
  'use strict';
  const KEY = 'lastContract.progression.v1';
  const SKILLS = {
    vitality: { name: 'Vitality', desc: '+12 max health per rank.', max: 8, group: 'Body' },
    plating: { name: 'Plating', desc: 'Start every floor with +15 armor per rank.', max: 5, group: 'Body' },
    resolve: { name: 'Resolve', desc: 'Take 5% less damage per rank.', max: 6, group: 'Body' },
    regen: { name: 'Field dressing', desc: 'Heal slowly after 4 seconds without being hit. More ranks heal faster and higher.', max: 3, group: 'Body' },
    damage: { name: 'Deadeye', desc: '+6% weapon damage per rank.', max: 8, group: 'Gunplay' },
    crit: { name: 'Executioner', desc: '+4% chance per rank for a shot to deal double damage.', max: 5, group: 'Gunplay' },
    hands: { name: 'Quick hands', desc: 'Reload 7% faster per rank.', max: 5, group: 'Gunplay' },
    grenadier: { name: 'Grenadier', desc: '+1 frag and +1 flashbang at the start of each floor per rank.', max: 3, group: 'Gunplay' },
    agility: { name: 'Fleet foot', desc: 'Move 5% faster per rank.', max: 5, group: 'Movement' },
    reflex: { name: 'Reflexes', desc: 'Roll recharges 10% faster per rank.', max: 4, group: 'Movement' },
    mind: { name: 'Clear mind', desc: 'Focus drains 10% slower per rank.', max: 5, group: 'Movement' },
    salvage: { name: 'Scavenger', desc: '+10% cash earned per rank.', max: 5, group: 'Economy' }
  };
  const GROUPS = ['Body', 'Gunplay', 'Movement', 'Economy'];

  function blank() { const s = {}; Object.keys(SKILLS).forEach(k => { s[k] = 0; }); return { xp: 0, level: 1, points: 0, bought: 0, skills: s }; }
  function load() {
    const d = blank();
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      d.xp = Math.max(0, +saved.xp || 0); d.level = Math.max(1, +saved.level || 1);
      d.points = Math.max(0, +saved.points || 0); d.bought = Math.max(0, +saved.bought || 0);
      Object.keys(SKILLS).forEach(k => { d.skills[k] = Math.min(SKILLS[k].max, Math.max(0, +((saved.skills || {})[k]) || 0)); });
    } catch (e) {}
    return d;
  }
  let data = load(), lastCrit = 0;
  const rank = id => data.skills[id] || 0;
  function store() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} render(); }
  const nextXP = () => 140 + (data.level - 1) * 65;

  function toast(kicker, title) {
    const el = document.createElement('div'); el.className = 'lc-toast';
    const s = document.createElement('small'); s.textContent = kicker;
    const b = document.createElement('b'); b.textContent = title;
    el.append(s, b); document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); }, 2600);
  }
  function award(amount) {
    const before = data.level; data.xp += Math.max(0, Math.round(amount));
    while (data.xp >= nextXP()) { data.xp -= nextXP(); data.level++; data.points++; }
    store();
    if (data.level > before) toast('LEVEL UP', 'Level ' + data.level + ' · ' + data.points + ' skill point' + (data.points === 1 ? '' : 's') + ' to spend');
    return data.level - before;
  }
  function gameSave() { try { return typeof save !== 'undefined' ? save : null; } catch (e) { return null; } }
  const pointCost = () => 2000 + 1500 * data.bought;
  function buyPoint() {
    const s = gameSave(); if (!s) return;
    const c = pointCost(); if ((s.cash || 0) < c) return;
    s.cash -= c; data.bought++; data.points++;
    try { if (typeof persist === 'function') persist(); } catch (e) {}
    store();
  }
  function spend(id) { const sk = SKILLS[id]; if (!sk || data.points < 1 || rank(id) >= sk.max) return; data.points--; data.skills[id]++; store(); }
  function respec() { let back = 0; Object.keys(data.skills).forEach(k => { back += data.skills[k]; data.skills[k] = 0; }); data.points += back; store(); }

  function open() { const el = document.getElementById('lcProgression'); if (el) { el.classList.add('open'); render(); } }
  function close() { const el = document.getElementById('lcProgression'); if (el) el.classList.remove('open'); }
  function render() {
    const hud = document.getElementById('lcProgressHud');
    if (hud) hud.textContent = 'LV ' + data.level + ' · ' + data.xp + '/' + nextXP() + ' XP';
    const modal = document.getElementById('lcProgression');
    if (!modal || !modal.classList.contains('open')) return;
    const s = gameSave(), cash = s ? (s.cash || 0) : 0, cost = pointCost();
    document.getElementById('lcProgressInfo').textContent = 'Level ' + data.level + ' · ' + data.points + ' skill point' + (data.points === 1 ? '' : 's') + ' · Cash $' + cash.toLocaleString('en-US');
    const buy = document.getElementById('lcBuyPoint');
    buy.textContent = 'Buy a point ($' + cost.toLocaleString('en-US') + ')'; buy.disabled = cash < cost;
    const list = document.getElementById('lcSkillList'); list.innerHTML = '';
    GROUPS.forEach(gname => {
      const h = document.createElement('div'); h.className = 'lc-group'; h.textContent = gname; list.append(h);
      Object.keys(SKILLS).filter(id => SKILLS[id].group === gname).forEach(id => {
        const sk = SKILLS[id], rk = rank(id);
        const row = document.createElement('div'); row.className = 'lc-skill';
        const copy = document.createElement('div');
        const b = document.createElement('b'); b.textContent = sk.name + ' ';
        const sp = document.createElement('span'); sp.textContent = rk + '/' + sk.max; b.append(sp);
        const sm = document.createElement('small'); sm.textContent = sk.desc; copy.append(b, sm);
        const btn = document.createElement('button'); btn.textContent = rk >= sk.max ? 'MAX' : 'Upgrade';
        btn.disabled = data.points < 1 || rk >= sk.max; btn.addEventListener('click', () => spend(id));
        row.append(copy, btn); list.append(row);
      });
    });
  }
  function mount() {
    const css = document.createElement('style');
    css.textContent = '.lc-group{margin:18px 0 2px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#f2c14e}.lc-shop{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px}.lc-shop button{padding:9px 12px;font-size:13px}';
    document.head.append(css);
    const addBtn = (sel, id) => {
      const box = document.querySelector(sel);
      if (box && !document.getElementById(id)) { const b = document.createElement('button'); b.id = id; b.className = 'ghost'; b.textContent = 'Skill tree'; b.addEventListener('click', open); box.append(b); }
    };
    addBtn('#menu .menugrid', 'lcSkillTreeBtn'); addBtn('#between .btns', 'lcSkillBetween'); addBtn('#pause .btns', 'lcSkillPause');
    const hud = document.getElementById('hud');
    if (hud && !document.getElementById('lcProgressHud')) { const p = document.createElement('div'); p.id = 'lcProgressHud'; hud.append(p); }
    if (!document.getElementById('lcProgression')) {
      const modal = document.createElement('div'); modal.id = 'lcProgression';
      modal.innerHTML = '<section class="lc-panel"><div class="lc-kicker">Operator development</div><h2>Skill Tree</h2><p id="lcProgressInfo"></p>' +
        '<div class="lc-shop"><button id="lcBuyPoint"></button><button id="lcRespec" class="ghost">Reset skills</button></div>' +
        '<div id="lcSkillList"></div><button id="lcSkillClose" class="ghost">Done</button></section>';
      document.body.append(modal);
      modal.addEventListener('click', e => { if (e.target === modal) close(); });
      modal.querySelector('#lcSkillClose').addEventListener('click', close);
      modal.querySelector('#lcBuyPoint').addEventListener('click', buyPoint);
      modal.querySelector('#lcRespec').addEventListener('click', () => { if (confirm('Reset all skills and get your points back?')) respec(); });
    }
    render();
  }

  window.LCProgression = {
    award,
    onKill(e, how) { award(e && e.isBoss ? 150 : how === 'takedown' ? 30 : 20); },
    onFloorClear() { let f = 0; try { f = levelIdx | 0; } catch (e) {} award(90 + f * 3); },
    damageMultiplier() { let m = 1 + rank('damage') * 0.06; if (Math.random() < rank('crit') * 0.04) { m *= 2; lastCrit = performance.now(); } return m; },
    healthBonus() { return rank('vitality') * 12; },
    cashMultiplier() { return 1 + rank('salvage') * 0.1; },
    armorBonus() { return rank('plating') * 15; },
    damageTakenMul() { return 1 - rank('resolve') * 0.05; },
    reloadMul() { return 1 - rank('hands') * 0.07; },
    moveMul() { return 1 + rank('agility') * 0.05; },
    rollMul() { return 1 - rank('reflex') * 0.1; },
    focusSave() { return rank('mind') * 0.1; },
    regenRank() { return rank('regen'); },
    grenadeBonus() { return rank('grenadier'); },
    lastCrit() { return lastCrit; },
    snapshot() { return JSON.parse(JSON.stringify(data)); },
    open, close, render
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true }); else mount();
})();
