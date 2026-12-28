// ==========================================
// 1. ÉTAT DU JOUEUR & SAUVEGARDE
// ==========================================
let state = loadState();
let selectedRuneSlimeUid = null;

function defaultState() {
  const starters = ['zephyr', 'acide', 'volcan', 'bulle', 'granit'].map((id, i) => ({
    uid: 'u_' + (i + 1),
    id,
    level: 1,
    stars: getSlimeData(id).stars,
    runes: [null, null, null, null] // 4 slots de runes
  }));
  return {
    gold: 450,
    boosters: 5,
    pvmStage: 1,
    arenaPts: 1000,
    nextUid: 10,
    nextRuneId: 1,
    collection: starters,
    deck: starters.map(s => s.uid),
    runes: [
      createRune('swift', 'spd', 8),
      createRune('swift', 'hp', 120),
      createRune('fatal', 'atk', 18),
      createRune('fatal', 'atk', 15)
    ]
  };
}

function createRune(forceSet = null, forceStat = null, forceVal = null) {
  const sets = Object.keys(RUNE_SETS);
  const set = forceSet || sets[Math.floor(Math.random() * sets.length)];
  const stats = ['hp', 'atk', 'def', 'spd'];
  const mainStat = forceStat || stats[Math.floor(Math.random() * stats.length)];
  const baseVals = { hp: 110, atk: 16, def: 15, spd: 7 };
  const val = forceVal || Math.round(baseVals[mainStat] * (0.85 + Math.random() * 0.5));
  return { rid: 'r_' + (state ? ++state.nextRuneId : Math.random().toString(36).slice(2, 7)), set, mainStat, val };
}

function loadState() {
  try {
    const raw = localStorage.getItem('slime_tactics_save_v2');
    return raw ? JSON.parse(raw) : defaultState();
  } catch { return defaultState(); }
}

function saveState() {
  localStorage.setItem('slime_tactics_save_v2', JSON.stringify(state));
  updateHeader();
}

function getSlimeData(id) { return SLIME_DB.find(s => s.id === id); }

// Calcul des stats finales (Niveau + Étoiles + Runes + Bonus de Sets)
function getActiveSets(inst) {
  const counts = {};
  (inst.runes || []).forEach(r => { if (r) counts[r.set] = (counts[r.set] || 0) + 1; });
  const active = [];
  Object.entries(counts).forEach(([setId, count]) => {
    const req = RUNE_SETS[setId].req;
    const times = Math.floor(count / req);
    for (let i = 0; i < times; i++) active.push(setId);
  });
  return active;
}

function getUnitStats(inst) {
  const base = getSlimeData(inst.id);
  const lvlMult = 1 + (inst.level - 1) * 0.08;
  const starMult = 1 + (inst.stars - base.stars) * 0.18;
  const mult = lvlMult * starMult;

  let hp = Math.round(base.hp * mult);
  let atk = Math.round(base.atk * mult);
  let def = Math.round(base.def * mult);
  let spd = Math.round(base.spd + (inst.stars - base.stars) * 3);

  // Stats plates des runes
  (inst.runes || []).forEach(r => {
    if (!r) return;
    if (r.mainStat === 'hp') hp += r.val;
    if (r.mainStat === 'atk') atk += r.val;
    if (r.mainStat === 'def') def += r.val;
    if (r.mainStat === 'spd') spd += r.val;
  });

  // Bonus de sets
  const sets = getActiveSets(inst);
  sets.forEach(s => {
    if (s === 'energy') hp = Math.round(hp * 1.25);
    if (s === 'fatal') atk = Math.round(atk * 1.25);
    if (s === 'swift') spd = Math.round(spd * 1.20);
  });

  return { hp, atk, def, spd, sets };
}

// ==========================================
// 2. VISUEL SLIME (PRÊT POUR TES ASSETS)
// ==========================================
// Quand tu ajouteras assets/zephyr.png etc., tu pourras juste remplacer par <img src="assets/${slime.id}.png" ...>
function renderSlimeVisual(slime, size = 80) {
  const col = ELEMENTS[slime.elem].color;
  const crown = slime.stars === 5
    ? `<polygon points="32,26 38,14 46,22 54,14 60,26" fill="#feca57" stroke="#d35400" stroke-width="2"/>`
    : slime.stars === 4 ? `<circle cx="46" cy="18" r="5" fill="#fff" opacity="0.85"/>` : '';

  return `
  <svg width="${size}" height="${size}" viewBox="0 0 92 92" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="46" cy="80" rx="30" ry="7" fill="rgba(0,0,0,0.35)"/>
    <path d="M16,66 C16,38 28,24 46,24 C64,24 76,38 76,66 C76,76 64,79 46,79 C28,79 16,76 16,66 Z"
          fill="${col}" stroke="rgba(255,255,255,0.45)" stroke-width="3"/>
    <ellipse cx="33" cy="40" rx="8" ry="4" transform="rotate(-25 33 40)" fill="rgba(255,255,255,0.45)"/>
    <circle cx="35" cy="54" r="5" fill="#111"/>
    <circle cx="57" cy="54" r="5" fill="#111"/>
    <circle cx="33.5" cy="52.5" r="1.8" fill="#fff"/>
    <circle cx="55.5" cy="52.5" r="1.8" fill="#fff"/>
    <path d="M40,63 Q46,68 52,63" stroke="#111" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${crown}
  </svg>`;
}

// ==========================================
// 3. NAVIGATION, DECK & COLLECTION
// ==========================================
function switchTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  const idx = { deck: 0, runes: 1, booster: 2, battle: 3 }[name];
  document.querySelectorAll('nav button')[idx].classList.add('active');
  if (name === 'deck') renderDeckAndCollection();
  if (name === 'runes') renderRunesTab();
}

function updateHeader() {
  document.getElementById('res-gold').textContent = state.gold;
  document.getElementById('res-boosters').textContent = state.boosters;
  document.getElementById('res-runes').textContent = state.runes.length;
  document.getElementById('res-pvm').textContent = state.pvmStage;
  document.getElementById('res-arena').textContent = state.arenaPts;
}

function renderDeckAndCollection() {
  document.getElementById('deck-count').textContent = state.deck.length;
  const slotsEl = document.getElementById('deck-slots');
  slotsEl.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const inst = state.collection.find(c => c.uid === state.deck[i]);
    if (inst) {
      const data = getSlimeData(inst.id);
      slotsEl.innerHTML += `
        <div class="deck-slot filled" onclick="toggleDeck('${inst.uid}')">
          ${renderSlimeVisual(data, 52)}
          <div style="font-weight:800; margin-top:4px;">${data.name}</div>
          <div style="font-size:0.74rem; color:var(--gold);">Nv.${inst.level} • ${'★'.repeat(inst.stars)}</div>
        </div>`;
    } else {
      slotsEl.innerHTML += `<div class="deck-slot">Slot ${i + 1}<br><span class="muted-sm">Vide</span></div>`;
    }
  }

  const grid = document.getElementById('collection-grid');
  grid.innerHTML = '';
  const sorted = [...state.collection].sort((a, b) => b.stars - a.stars || b.level - a.level);

  sorted.forEach(inst => {
    const data = getSlimeData(inst.id);
    const st = getUnitStats(inst);
    const inDeck = state.deck.includes(inst.uid);
    const lvlCost = inst.level * 40;
    const evolveCost = inst.stars * 200;

    grid.innerHTML += `
      <div class="card r${data.stars} ${inDeck ? 'in-deck' : ''}">
        <span class="card-elem" style="background:${ELEMENTS[data.elem].color};">${ELEMENTS[data.elem].name}</span>
        <span class="card-stars">${'★'.repeat(inst.stars)}</span>
        <div class="card-svg">${renderSlimeVisual(data, 80)}</div>
        <div class="card-name">${data.name}</div>
        <div class="card-role">${data.role} • Nv.${inst.level}</div>
        <div class="card-passive"><b>Passif :</b> ${data.passive.desc}</div>
        <div class="card-stats">
          <div>❤️ ${st.hp}</div><div>⚔️ ${st.atk}</div>
          <div>🛡️ ${st.def}</div><div>⚡ ${st.spd}</div>
        </div>
        <div class="card-actions">
          <button class="btn btn-sm ${inDeck ? 'btn-red' : 'btn-green'}" onclick="toggleDeck('${inst.uid}')">
            ${inDeck ? 'Retirer' : '+ Deck'}
          </button>
          <button class="btn btn-sm" onclick="levelUp('${inst.uid}')" ${state.gold < lvlCost ? 'disabled' : ''}>
            +Nv (${lvlCost}🟡)
          </button>
          ${inst.stars < 6 ? `
            <button class="btn btn-sm btn-gold" onclick="evolveUnit('${inst.uid}')" ${state.gold < evolveCost ? 'disabled' : ''}>
              +★ (${evolveCost}🟡)
            </button>` : ''}
        </div>
      </div>`;
  });
}

function toggleDeck(uid) {
  if (state.deck.includes(uid)) state.deck = state.deck.filter(id => id !== uid);
  else {
    if (state.deck.length >= 5) return alert('Deck plein (5/5) !');
    state.deck.push(uid);
  }
  saveState();
  renderDeckAndCollection();
}

function levelUp(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  const cost = inst.level * 40;
  if (state.gold < cost) return;
  state.gold -= cost;
  inst.level++;
  saveState();
  renderDeckAndCollection();
}

function evolveUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  const cost = inst.stars * 200;
  if (inst.stars >= 6 || state.gold < cost) return;
  state.gold -= cost;
  inst.stars++;
  saveState();
  renderDeckAndCollection();
}

// ==========================================
// 4. SYSTÈME DE RUNES (ÉQUIPER / DÉSÉQUIPER)
// ==========================================
function renderRunesTab() {
  if (!selectedRuneSlimeUid && state.collection.length > 0) {
    selectedRuneSlimeUid = state.collection[0].uid;
  }

  const listEl = document.getElementById('rune-slime-list');
  listEl.innerHTML = state.collection.map(inst => {
    const data = getSlimeData(inst.id);
    const sel = inst.uid === selectedRuneSlimeUid ? 'selected' : '';
    return `
      <div class="rune-slime-item ${sel}" onclick="selectRuneSlime('${inst.uid}')">
        ${renderSlimeVisual(data, 40)}
        <div>
          <div style="font-weight:700; font-size:0.86rem;">${data.name}</div>
          <div class="muted-sm">Nv.${inst.level} • ${(inst.runes || []).filter(Boolean).length}/4 Runes</div>
        </div>
      </div>`;
  }).join('');

  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst) return;
  const data = getSlimeData(inst.id);
  const sets = getActiveSets(inst);

  document.getElementById('rune-selected-title').textContent = `Runes de ${data.name}`;
  document.getElementById('rune-active-sets').textContent = sets.length
    ? 'Sets actifs : ' + sets.map(s => RUNE_SETS[s].name).join(', ')
    : 'Aucun set actif';

  // 4 slots
  document.getElementById('rune-slots').innerHTML = (inst.runes || [null, null, null, null]).map((r, i) => {
    if (!r) return `<div class="rune-slot">Slot ${i + 1}<br><span class="muted-sm">Vide</span></div>`;
    const rs = RUNE_SETS[r.set];
    return `
      <div class="rune-slot equipped" onclick="unequipRune(${i})" title="Cliquer pour retirer">
        <div style="color:${rs.color}; font-weight:800;">${rs.name}</div>
        <div style="font-weight:700;">+${r.val} ${r.mainStat.toUpperCase()}</div>
        <div class="muted-sm">(Retirer)</div>
      </div>`;
  }).join('');

  // Inventaire
  const invEl = document.getElementById('rune-inventory');
  if (state.runes.length === 0) {
    invEl.innerHTML = '<div class="muted-sm">Aucune rune en stock. Lance des Donjons PvM pour en farmer !</div>';
  } else {
    invEl.innerHTML = state.runes.map(r => {
      const rs = RUNE_SETS[r.set];
      return `
        <div class="rune-card" onclick="equipRune('${r.rid}')">
          <div style="color:${rs.color}; font-weight:800;">💎 ${rs.name}</div>
          <div style="font-weight:700; margin:3px 0;">+${r.val} ${r.mainStat.toUpperCase()}</div>
          <div class="muted-sm">${rs.desc}</div>
        </div>`;
    }).join('');
  }
}

function selectRuneSlime(uid) {
  selectedRuneSlimeUid = uid;
  renderRunesTab();
}

function equipRune(rid) {
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst) return;
  if (!inst.runes) inst.runes = [null, null, null, null];
  const emptyIdx = inst.runes.findIndex(r => r === null);
  if (emptyIdx === -1) return alert('Les 4 slots de runes sont pleins ! Retire une rune d’abord.');

  const rIdx = state.runes.findIndex(r => r.rid === rid);
  if (rIdx === -1) return;
  inst.runes[emptyIdx] = state.runes.splice(rIdx, 1)[0];
  saveState();
  renderRunesTab();
}

function unequipRune(slotIdx) {
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst || !inst.runes[slotIdx]) return;
  state.runes.push(inst.runes[slotIdx]);
  inst.runes[slotIdx] = null;
  saveState();
  renderRunesTab();
}

// ==========================================
// 5. BOOSTERS (GACHA)
// ==========================================
function buyBooster() {
  if (state.gold < 150) return alert('Pas assez de Gelée (150 requis) !');
  state.gold -= 150;
  state.boosters++;
  saveState();
}

function openBoosters(count) {
  if (state.boosters < count) return alert('Pas assez de Boosters !');
  state.boosters -= count;

  const pack = document.getElementById('booster-pack');
  pack.classList.remove('shake');
  void pack.offsetWidth;
  pack.classList.add('shake');

  const resultsEl = document.getElementById('pull-results');
  resultsEl.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const r = Math.random();
    const rarity = r < 0.05 ? 5 : r < 0.28 ? 4 : 3;
    const pool = SLIME_DB.filter(s => s.stars === rarity);
    const pulled = pool[Math.floor(Math.random() * pool.length)];

    state.collection.push({
      uid: 'u_' + (++state.nextUid),
      id: pulled.id, level: 1, stars: pulled.stars,
      runes: [null, null, null, null]
    });

    resultsEl.innerHTML += `
      <div class="card r${pulled.stars}" style="width:180px;">
        <span class="card-elem" style="background:${ELEMENTS[pulled.elem].color};">${ELEMENTS[pulled.elem].name}</span>
        <span class="card-stars">${'★'.repeat(pulled.stars)}</span>
        <div class="card-svg">${renderSlimeVisual(pulled, 76)}</div>
        <div class="card-name">${pulled.name}</div>
        <div class="card-role">${pulled.role}</div>
        ${pulled.stars === 5 ? '<div style="color:var(--gold);font-weight:900;font-size:0.8rem;">✨ 5★ NATIF ! ✨</div>' : ''}
      </div>`;
  }
  saveState();
}

// ==========================================
// 6. COMBAT 5v5, PASSIFS, RUNES & LOOP
// ==========================================
const STATUS_INFO = {
  defBreak: { label: 'BRK DEF', type: 'debuff' },
  stun:     { label: 'STUN',    type: 'debuff' },
  atkUp:    { label: 'ATK+',    type: 'buff' },
  spdUp:    { label: 'SPD+',    type: 'buff' },
  immunity: { label: 'IMMUN',   type: 'buff' }
};

let loopState = { active: false, current: 0, total: 0, wins: 0, gold: 0, runes: 0 };

let battle = {
  active: false, mode: 'pvm',
  allies: [], enemies: [],
  turnUnit: null, targetId: null,
  auto: false, speed: 1, timer: null
};

function makeBattleUnit(inst, side, idx) {
  const data = getSlimeData(inst.id);
  const st = getUnitStats(inst);
  const u = {
    bid: `${side}_${idx}`, side, name: data.name, elem: data.elem, data,
    maxHp: st.hp, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd,
    sets: st.sets || [],
    atb: Math.random() * 12,
    cds: [0, 0, 0],
    statuses: {}
  };
  // Passifs de début de combat
  if (data.passive.id === 'tailwind') u.atb += 15;
  if (data.passive.id === 'bubble_shield') u.statuses.immunity = 1;
  return u;
}

function startBattle(mode, loopCount = 1) {
  if (state.deck.length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');

  if (loopCount > 1) {
    loopState = { active: true, current: 1, total: loopCount, wins: 0, gold: 0, runes: 0 };
    battle.auto = true;
    document.getElementById('btn-auto').textContent = '🤖 Auto : ON';
    document.getElementById('btn-stop-loop').style.display = 'inline-block';
  } else if (!loopState.active) {
    document.getElementById('loop-banner').style.display = 'none';
    document.getElementById('btn-stop-loop').style.display = 'none';
  }

  updateLoopBanner();
  launchSingleFight(mode);
}

function stopLoop() {
  loopState.active = false;
  document.getElementById('btn-stop-loop').style.display = 'none';
  document.getElementById('loop-banner').textContent = '⏹️ Loop arrêtée à la fin de ce combat.';
}

function updateLoopBanner() {
  const b = document.getElementById('loop-banner');
  if (!loopState.active) return;
  b.style.display = 'block';
  b.textContent = `🔁 REPEAT BATTLE : Combat ${loopState.current}/${loopState.total} • Victoires : ${loopState.wins} • Butin : +${loopState.gold}🟡, +${loopState.runes}💎`;
}

function launchSingleFight(mode) {
  clearTimeout(battle.timer);
  const allies = state.deck.map((uid, i) => makeBattleUnit(state.collection.find(c => c.uid === uid), 'ally', i));
  const enemyLvl = mode === 'pvm' ? state.pvmStage * 2 : Math.max(2, Math.floor((state.arenaPts - 900) / 40));

  const enemies = [];
  for (let i = 0; i < 5; i++) {
    const tpl = SLIME_DB[Math.floor(Math.random() * SLIME_DB.length)];
    enemies.push(makeBattleUnit({ id: tpl.id, level: enemyLvl, stars: tpl.stars, runes: [] }, 'enemy', i));
  }

  battle = {
    active: true, mode, allies, enemies,
    turnUnit: null, targetId: enemies[0].bid,
    auto: battle.auto, speed: battle.speed, timer: null
  };

  document.getElementById('battle-log').innerHTML = '';
  logMsg(`⚔️ Combat ${mode === 'pvm' ? 'Donjon Étage ' + state.pvmStage : 'Arène PvP'} lancé !`);
  renderBattle();
  nextTurn();
}

function logMsg(txt) {
  const box = document.getElementById('battle-log');
  const div = document.createElement('div');
  div.className = 'log-entry';
  div.textContent = txt;
  box.prepend(div);
}

function toggleAuto() {
  battle.auto = !battle.auto;
  document.getElementById('btn-auto').textContent = `🤖 Auto : ${battle.auto ? 'ON' : 'OFF'}`;
  if (battle.active && battle.auto && battle.turnUnit && battle.turnUnit.side === 'ally') runAI(battle.turnUnit);
}

function toggleSpeed() {
  battle.speed = battle.speed === 1 ? 2 : 1;
  document.getElementById('btn-speed').textContent = `⏩ Vitesse : x${battle.speed}`;
}

function nextTurn(forcedActor = null) {
  if (!battle.active) return;
  const aliveAllies = battle.allies.filter(u => u.hp > 0);
  const aliveEnemies = battle.enemies.filter(u => u.hp > 0);
  if (aliveEnemies.length === 0) return endBattle(true);
  if (aliveAllies.length === 0) return endBattle(false);

  let actor = forcedActor;
  if (!actor) {
    const allAlive = [...aliveAllies, ...aliveEnemies];
    let ready = allAlive.filter(u => u.atb >= 100);
    while (ready.length === 0) {
      allAlive.forEach(u => {
        u.atb += (u.spd * (u.statuses.spdUp ? 1.3 : 1)) * 0.08;
      });
      ready = allAlive.filter(u => u.atb >= 100);
    }
    ready.sort((a, b) => b.atb - a.atb);
    actor = ready[0];
    actor.atb = 0;
  }

  battle.turnUnit = actor;
  actor.cds = actor.cds.map(c => Math.max(0, c - 1));

  // Passif début de tour : Aura Royale (Gelée Royale)
  if (actor.data.passive.id === 'royal_aura') {
    const team = (actor.side === 'ally' ? aliveAllies : aliveEnemies);
    const lowest = [...team].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (lowest && lowest.hp < lowest.maxHp) {
      const heal = Math.round(lowest.maxHp * 0.12);
      lowest.hp = Math.min(lowest.maxHp, lowest.hp + heal);
      logMsg(`✨ [Passif] ${actor.name} soigne ${lowest.name} (+${heal} PV)`);
    }
  }

  if (!aliveEnemies.some(e => e.bid === battle.targetId)) battle.targetId = aliveEnemies[0].bid;
  renderBattle();

  if (actor.statuses.stun) {
    logMsg(`💫 ${actor.name} est étourdi !`);
    tickStatuses(actor);
    battle.timer = setTimeout(() => nextTurn(), 550 / battle.speed);
    return;
  }

  if (actor.side === 'enemy' || battle.auto) {
    battle.timer = setTimeout(() => runAI(actor), 450 / battle.speed);
  } else {
    document.getElementById('battle-status').textContent = `Tour de ${actor.name} !`;
  }
}

function runAI(actor) {
  if (!battle.active || battle.turnUnit !== actor) return;
  let skillIdx = actor.cds[2] === 0 ? 2 : actor.cds[1] === 0 ? 1 : 0;
  const opponents = (actor.side === 'ally' ? battle.enemies : battle.allies).filter(u => u.hp > 0);
  const target = opponents.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
  executeSkill(actor, skillIdx, target);
}

function playerCast(skillIdx) {
  const actor = battle.turnUnit;
  if (!battle.active || !actor || actor.side !== 'ally' || actor.cds[skillIdx] > 0) return;
  const target = battle.enemies.find(e => e.bid === battle.targetId && e.hp > 0) || battle.enemies.find(e => e.hp > 0);
  executeSkill(actor, skillIdx, target);
}

function executeSkill(actor, skillIdx, target) {
  const skill = actor.data.skills[skillIdx];
  actor.cds[skillIdx] = skill.cd;

  const allies = (actor.side === 'ally' ? battle.allies : battle.enemies).filter(u => u.hp > 0);
  const enemies = (actor.side === 'ally' ? battle.enemies : battle.allies).filter(u => u.hp > 0);
  logMsg(`▶ ${actor.name} lance [${skill.name}]`);

  if (skill.type === 'allies') {
    allies.forEach(a => {
      if (skill.cleanse) Object.keys(a.statuses).forEach(k => { if (STATUS_INFO[k].type === 'debuff') delete a.statuses[k]; });
      if (skill.healPct) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * skill.healPct));
      if (skill.atbBoost) a.atb = Math.min(100, a.atb + skill.atbBoost);
      if (skill.buff) a.statuses[skill.buff.id] = skill.buff.dur;
    });
  } else {
    const targets = skill.type === 'aoe' ? enemies : [target];
    if (skill.teamBuff) allies.forEach(a => a.statuses[skill.teamBuff.id] = skill.teamBuff.dur);

    targets.forEach(t => {
      if (!t || t.hp <= 0) return;
      if (skill.strip) Object.keys(t.statuses).forEach(k => { if (STATUS_INFO[k].type === 'buff') delete t.statuses[k]; });

      let atkVal = actor.atk * (actor.statuses.atkUp ? 1.5 : 1.0);
      if (actor.data.passive.id === 'solar_burn' && actor.hp > actor.maxHp * 0.5) atkVal *= 1.15;

      const defVal = t.def * (t.statuses.defBreak ? 0.3 : 1.0);
      let elemMult = ELEMENTS[actor.elem].beats === t.elem ? 1.2 : (ELEMENTS[t.elem].beats === actor.elem ? 0.85 : 1.0);
      let bonus = 1.0;

      // Passifs offensifs
      if (actor.data.passive.id === 'molten' && t.statuses.defBreak) bonus += 0.20;
      let isCrit = false;
      if (actor.data.passive.id === 'blade_focus' && Math.random() < 0.25) { bonus += 0.50; isCrit = true; }

      let rawDmg = (atkVal * skill.mult * elemMult * bonus) * (150 / (150 + defVal));
      // Passif défensif : Peau de Pierre
      if (t.data.passive.id === 'stone_skin') rawDmg *= 0.80;

      const finalDmg = Math.max(15, Math.round(rawDmg * (0.92 + Math.random() * 0.16)));
      t.hp = Math.max(0, t.hp - finalDmg);
      logMsg(`   💥 ${t.name} -${finalDmg} PV${isCrit ? ' (CRIT!)' : ''}${t.hp === 0 ? ' ☠️' : ''}`);

      if (t.hp === 0 && actor.data.passive.id === 'reaper') {
        actor.atb = Math.min(100, actor.atb + 50);
        logMsg(`   ⚡ [Passif] ${actor.name} gagne +50% ATB !`);
      }

      if (t.hp > 0) {
        if (t.data.passive.id === 'shadow_step') t.atb = Math.min(100, t.atb + 15);
        if (skill.atbDrain) t.atb = Math.max(0, t.atb - skill.atbDrain);

        // Debuff du sort (+ Passif Corrosif)
        if (skill.debuff) {
          const chance = skill.debuff.chance + (actor.data.passive.id === 'corrosive' ? 0.15 : 0);
          if (Math.random() < chance && !t.statuses.immunity) {
            t.statuses[skill.debuff.id] = skill.debuff.dur;
            logMsg(`   🔻 ${t.name} reçoit ${STATUS_INFO[skill.debuff.id].label}`);
          }
        }
        // Set Rune Désespoir (25% Stun)
        if (actor.sets.includes('despair') && !t.statuses.immunity && Math.random() < 0.25) {
          t.statuses.stun = 1;
          logMsg(`   💎 [Désespoir] ${t.name} est étourdi !`);
        }
      }
    });
  }

  tickStatuses(actor);
  renderBattle();

  // Set Rune Violent (22% rejouer un tour !)
  if (actor.hp > 0 && actor.sets.includes('violent') && Math.random() < 0.22) {
    logMsg(`   🔥 [VIOLENT] ${actor.name} obtient un tour supplémentaire !`);
    battle.timer = setTimeout(() => nextTurn(actor), 550 / battle.speed);
    return;
  }

  battle.timer = setTimeout(() => nextTurn(), 550 / battle.speed);
}

function tickStatuses(unit) {
  Object.keys(unit.statuses).forEach(k => {
    unit.statuses[k]--;
    if (unit.statuses[k] <= 0) delete unit.statuses[k];
  });
}

function endBattle(win) {
  battle.active = false;
  battle.turnUnit = null;

  if (win) {
    const goldGain = battle.mode === 'pvm' ? 75 + state.pvmStage * 20 : 120;
    state.gold += goldGain;

    let runeDropped = false;
    if (battle.mode === 'pvm') {
      state.pvmStage++;
      if (Math.random() < 0.65) { // 65% de chance de drop une Rune en Donjon
        state.runes.push(createRune());
        runeDropped = true;
      }
    } else {
      state.arenaPts += 25;
    }

    if (loopState.active) {
      loopState.wins++;
      loopState.gold += goldGain;
      if (runeDropped) loopState.runes++;
    }

    document.getElementById('battle-status').textContent =
      `🏆 VICTOIRE ! +${goldGain}🟡${runeDropped ? ' +1 Rune 💎' : ''}`;
  } else {
    if (battle.mode === 'pvp') state.arenaPts = Math.max(800, state.arenaPts - 10);
    document.getElementById('battle-status').textContent = `💀 DÉFAITE...`;
  }

  saveState();
  renderBattle();

  // Gestion de la Loop (Repeat Battle)
  if (loopState.active) {
    updateLoopBanner();
    if (loopState.current < loopState.total) {
      loopState.current++;
      battle.timer = setTimeout(() => {
        updateLoopBanner();
        launchSingleFight(battle.mode);
      }, 1200 / battle.speed);
    } else {
      loopState.active = false;
      document.getElementById('btn-stop-loop').style.display = 'none';
      document.getElementById('loop-banner').textContent =
        `✅ LOOP TERMINÉE (${loopState.wins}/${loopState.total} victoires) — Total : +${loopState.gold}🟡 et +${loopState.runes}💎 !`;
    }
  }
}

function selectTarget(bid) { battle.targetId = bid; renderBattle(); }

function renderBattle() {
  const renderList = (units, containerId, isEnemy) => {
    const el = document.getElementById(containerId);
    el.innerHTML = units.map(u => {
      const hpPct = Math.max(0, Math.round((u.hp / u.maxHp) * 100));
      const atbPct = Math.min(100, Math.round(u.atb));
      const isTurn = battle.turnUnit && battle.turnUnit.bid === u.bid;
      const isTarget = isEnemy && battle.targetId === u.bid && u.hp > 0;
      const badges = Object.entries(u.statuses).map(([k, dur]) =>
        `<span class="badge b-${STATUS_INFO[k].type}">${STATUS_INFO[k].label} (${dur})</span>`
      ).join('');
      return `
        <div class="unit-row ${isEnemy ? 'enemy' : ''} ${isTurn ? 'active-turn' : ''} ${isTarget ? 'targeted' : ''} ${u.hp <= 0 ? 'dead' : ''}"
             ${isEnemy ? `onclick="selectTarget('${u.bid}')"` : ''}>
          <div class="unit-svg">${renderSlimeVisual(u.data, 48)}</div>
          <div class="unit-info">
            <div class="unit-top"><span>${u.name}</span><span>${u.hp}/${u.maxHp}</span></div>
            <div class="bar-bg"><div class="hp-fill" style="width:${hpPct}%"></div></div>
            <div class="bar-bg" style="height:5px;"><div class="atb-fill" style="width:${atbPct}%"></div></div>
            <div class="status-list">${badges}</div>
          </div>
        </div>`;
    }).join('');
  };

  renderList(battle.allies, 'allies-list', false);
  renderList(battle.enemies, 'enemies-list', true);

  const actor = battle.turnUnit;
  const skillsGrid = document.getElementById('skills-grid');
  const titleEl = document.getElementById('active-unit-title');
  const passiveEl = document.getElementById('active-unit-passive');

  if (!battle.active || !actor || actor.side !== 'ally') {
    titleEl.textContent = battle.active ? `Tour ennemi : ${actor?.name || '...'}` : 'Combat inactif';
    passiveEl.textContent = '';
    skillsGrid.innerHTML = '';
    return;
  }

  titleEl.textContent = `Sorts de ${actor.name} (${ELEMENTS[actor.elem].name})`;
  passiveEl.textContent = `Passif (${actor.data.passive.name}) : ${actor.data.passive.desc}`;
  skillsGrid.innerHTML = actor.data.skills.map((s, idx) => `
    <button class="skill-btn" onclick="playerCast(${idx})" ${actor.cds[idx] > 0 ? 'disabled' : ''}>
      <div class="skill-title">
        <span>S${idx + 1} • ${s.name}</span>
        <span>${actor.cds[idx] > 0 ? '⏳ ' + actor.cds[idx] + 't' : 'Prêt'}</span>
      </div>
      <div class="skill-desc">${s.desc}</div>
    </button>
  `).join('');
}

// INIT
updateHeader();
renderDeckAndCollection();
