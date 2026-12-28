// ==========================================
// 1. ÉTAT DU JOUEUR & SAUVEGARDE
// ==========================================
const SAVE_KEY = 'slime_tactics_arena_v1';
let state = loadState();
let selectedRuneSlimeUid = null;
let currentFilter = 'all';
let isSummoning = false;

function defaultState() {
  const starterIds = ['molosse_wind', 'recrue_fire', 'crapaud_water', 'barde_light', 'tortue_water'];
  const starters = starterIds.map((id, i) => ({
    uid: 'u_' + (i + 1),
    id,
    level: 1,
    stars: getSlimeData(id).stars,
    skillLvl: 0,
    awakened: false,
    runes: [null, null, null, null]
  }));

  return {
    gold: 650,
    boosters: 10,     // 10 Vélins Classiques offerts dès la 1ère partie
    ldBoosters: 1,    // + 1 Vélin Noir & Blanc offert
    essences: { fire: 0, water: 0, wind: 0, light: 0, dark: 0 },
    dungeonProgress: {
      giant: 1, dragon: 1,
      hall_fire: 1, hall_water: 1, hall_wind: 1, hall_light: 1, hall_dark: 1
    },
    nextUid: 20,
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
  const idNum = (typeof state !== 'undefined' && state) ? ++state.nextRuneId : Math.random().toString(36).slice(2, 7);
  return { rid: 'r_' + idNum, set, mainStat, val };
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);

    // Sécurité pour compléter les champs manquants d'une ancienne sauvegarde
    parsed.essences = Object.assign({ fire: 0, water: 0, wind: 0, light: 0, dark: 0 }, parsed.essences || {});
    parsed.dungeonProgress = Object.assign(
      { giant: 1, dragon: 1, hall_fire: 1, hall_water: 1, hall_wind: 1, hall_light: 1, hall_dark: 1 },
      parsed.dungeonProgress || {}
    );
    if (typeof parsed.ldBoosters !== 'number') parsed.ldBoosters = 1;
    if (!Array.isArray(parsed.runes)) parsed.runes = [];
    (parsed.collection || []).forEach(c => {
      if (!Array.isArray(c.runes)) c.runes = [null, null, null, null];
      if (typeof c.skillLvl !== 'number') c.skillLvl = 0;
      if (typeof c.awakened !== 'boolean') c.awakened = false;
    });
    return parsed;
  } catch {
    return defaultState();
  }
}

function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  updateHeader();
}

function getSlimeData(id) {
  return SLIME_DB.find(s => s.id === id) || SLIME_DB[0];
}

function getActiveSets(inst) {
  const counts = {};
  (inst.runes || []).forEach(r => {
    if (r) counts[r.set] = (counts[r.set] || 0) + 1;
  });
  const active = [];
  Object.entries(counts).forEach(([setId, count]) => {
    const req = RUNE_SETS[setId].req;
    for (let i = 0; i < Math.floor(count / req); i++) active.push(setId);
  });
  return active;
}

function getUnitStats(inst) {
  const base = getSlimeData(inst.id);
  const mult = (1 + (inst.level - 1) * 0.08) * (1 + (inst.stars - base.stars) * 0.18);

  let hp = Math.round(base.hp * mult);
  let atk = Math.round(base.atk * mult);
  let def = Math.round(base.def * mult);
  let spd = Math.round(base.spd + (inst.stars - base.stars) * 3);

  // Bonus d'Éveil
  if (inst.awakened) {
    hp = Math.round(hp * 1.15);
    atk = Math.round(atk * 1.15);
    def = Math.round(def * 1.15);
    spd += 8;
  }

  // Bonus plats des Runes
  (inst.runes || []).forEach(r => {
    if (!r) return;
    if (r.mainStat === 'hp') hp += r.val;
    if (r.mainStat === 'atk') atk += r.val;
    if (r.mainStat === 'def') def += r.val;
    if (r.mainStat === 'spd') spd += r.val;
  });

  // Bonus de Sets
  const sets = getActiveSets(inst);
  sets.forEach(s => {
    if (s === 'energy') hp = Math.round(hp * 1.25);
    if (s === 'fatal') atk = Math.round(atk * 1.25);
    if (s === 'swift') spd = Math.round(spd * 1.20);
  });

  return { hp, atk, def, spd, sets };
}

// ==========================================
// 2. VISUEL GEMME / LOSANGE (ASSETS + FALLBACK SVG)
// ==========================================
function renderGemVisual(unitData, awakened = false, extraClass = '') {
  const url = (typeof getAssetUrl === 'function') ? getAssetUrl(unitData.id, awakened) : null;
  const col = ELEMENTS[unitData.elem]?.color || '#6c5ce7';

  const svg = `
    <svg style="${url ? 'display:none;' : ''}" width="80%" height="80%" viewBox="0 0 92 92" xmlns="http://www.w3.org/2000/svg">
      <path d="M16,66 C16,38 28,24 46,24 C64,24 76,38 76,66 C76,76 64,79 46,79 C28,79 16,76 16,66 Z" fill="${col}"/>
      <circle cx="35" cy="54" r="5" fill="#111"/>
      <circle cx="57" cy="54" r="5" fill="#111"/>
      <path d="M40,63 Q46,68 52,63" stroke="#111" stroke-width="2.5" fill="none"/>
    </svg>`;

  const imgTag = url
    ? `<img src="${url}" alt="${unitData.name}" onerror="this.style.display='none';this.nextElementSibling.style.display='block';" />`
    : '';

  return `
    <div class="gem-frame ${awakened ? 'awakened-aura' : ''} ${extraClass}">
      <div class="gem-inner">${imgTag}${svg}</div>
    </div>`;
}

// ==========================================
// 3. NAVIGATION, DECK, LEVEL UP, SKILL-UP & ÉVEIL
// ==========================================
function switchTab(name) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  const idx = { deck: 0, runes: 1, booster: 2, battle: 3 }[name];
  document.querySelectorAll('nav button')[idx].classList.add('active');

  if (name === 'deck') renderDeckAndCollection();
  if (name === 'runes') renderRunesTab();
  if (name === 'battle') updateDungeonUI();
}

function setFilter(elem) {
  currentFilter = elem;
  renderDeckAndCollection();
}

function updateHeader() {
  document.getElementById('res-gold').textContent = state.gold;
  document.getElementById('res-boosters').textContent = state.boosters;
  document.getElementById('res-ld').textContent = state.ldBoosters || 0;
  document.getElementById('res-runes').textContent = state.runes.length;
}

function findSkillUpFood(inst) {
  const fam = getSlimeData(inst.id).family;
  return state.collection.find(c =>
    c.uid !== inst.uid &&
    !state.deck.includes(c.uid) &&
    getSlimeData(c.id).family === fam
  );
}

function skillUpUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || (inst.skillLvl || 0) >= 5) return;
  const food = findSkillUpFood(inst);
  if (!food) return alert('Aucun doublon de la même famille disponible hors deck !');

  // Récupère les runes du doublon avant de le consommer
  (food.runes || []).forEach(r => { if (r) state.runes.push(r); });
  state.collection = state.collection.filter(c => c.uid !== food.uid);
  inst.skillLvl = (inst.skillLvl || 0) + 1;
  saveState();
  renderDeckAndCollection();
}

function awakenUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || inst.awakened) return;
  const data = getSlimeData(inst.id);
  const cost = AWAKEN_COST[data.stars] || 15;
  if ((state.essences[data.elem] || 0) < cost) {
    return alert(`Il te faut ${cost} Essences ${ELEMENTS[data.elem].name}. Farme le Hall correspondant !`);
  }
  state.essences[data.elem] -= cost;
  inst.awakened = true;
  saveState();
  renderDeckAndCollection();
}

function renderDeckAndCollection() {
  // Nettoie d'éventuels slots invalides
  state.deck = state.deck.filter(uid => state.collection.some(c => c.uid === uid));

  document.getElementById('deck-count').textContent = state.deck.length;
  document.getElementById('col-count').textContent = state.collection.length;

  document.getElementById('essences-bar').innerHTML = Object.entries(ELEMENTS).map(([k, el]) =>
    `<div class="ess-pill" style="color:${el.color};">✨ ${el.name} : ${state.essences[k] || 0}</div>`
  ).join('');

  const slotsEl = document.getElementById('deck-slots');
  slotsEl.innerHTML = '';
  for (let i = 0; i < 5; i++) {
    const inst = state.collection.find(c => c.uid === state.deck[i]);
    if (inst) {
      const data = getSlimeData(inst.id);
      slotsEl.innerHTML += `
        <div class="deck-slot filled" onclick="toggleDeck('${inst.uid}')">
          <div style="width:58px;height:58px;">${renderGemVisual(data, inst.awakened)}</div>
          <div style="font-weight:800; margin-top:4px; font-size:0.76rem;">${data.name}</div>
          <div style="font-size:0.72rem;" class="${inst.awakened ? 'stars-awakened' : ''}">
            Nv.${inst.level} • ${'★'.repeat(inst.stars)}
          </div>
        </div>`;
    } else {
      slotsEl.innerHTML += `<div class="deck-slot">Slot ${i + 1}<br><span class="muted-sm">Vide</span></div>`;
    }
  }

  const grid = document.getElementById('collection-grid');
  const filtered = state.collection.filter(inst => currentFilter === 'all' || getSlimeData(inst.id).elem === currentFilter);
  const sorted = [...filtered].sort((a, b) =>
    b.stars - a.stars || (b.awakened ? 1 : 0) - (a.awakened ? 1 : 0) || b.level - a.level
  );

  grid.innerHTML = sorted.map(inst => {
    const data = getSlimeData(inst.id);
    const st = getUnitStats(inst);
    const inDeck = state.deck.includes(inst.uid);
    const lvlCost = inst.level * 40;
    const evolveCost = inst.stars * 200;
    const skLvl = inst.skillLvl || 0;
    const hasFood = skLvl < 5 && !!findSkillUpFood(inst);
    const awCost = AWAKEN_COST[data.stars] || 15;
    const canAwaken = !inst.awakened && (state.essences[data.elem] || 0) >= awCost;

    return `
      <div class="card r${data.stars} ${inDeck ? 'in-deck' : ''} ${inst.awakened ? 'awakened' : ''}">
        <span class="card-elem" style="background:${ELEMENTS[data.elem].color};">${ELEMENTS[data.elem].name}</span>
        <span class="card-stars ${inst.awakened ? 'stars-awakened' : ''}">${'★'.repeat(inst.stars)}</span>
        <div class="card-visual">${renderGemVisual(data, inst.awakened)}</div>
        <div class="card-name">${data.name}</div>
        <div class="card-role">${data.role} • Nv.${inst.level} • Skill +${skLvl}/5</div>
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
          ${!inst.awakened ? `
            <button class="btn btn-sm" style="background:#9b59b6;" onclick="awakenUnit('${inst.uid}')" ${!canAwaken ? 'disabled' : ''}>
              ✨ Éveil (${awCost})
            </button>` : ''}
          ${hasFood ? `
            <button class="btn btn-sm" style="background:#8e44ad;" onclick="skillUpUnit('${inst.uid}')">
              ⚡ Skill-Up
            </button>` : ''}
        </div>
      </div>`;
  }).join('');
}

function toggleDeck(uid) {
  if (state.deck.includes(uid)) {
    state.deck = state.deck.filter(id => id !== uid);
  } else {
    if (state.deck.length >= 5) return alert('Deck plein (5/5) !');
    state.deck.push(uid);
  }
  saveState();
  renderDeckAndCollection();
}

function levelUp(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst) return;
  const cost = inst.level * 40;
  if (state.gold < cost) return;
  state.gold -= cost;
  inst.level++;
  saveState();
  renderDeckAndCollection();
}

function evolveUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst) return;
  const cost = inst.stars * 200;
  if (inst.stars >= 6 || state.gold < cost) return;
  state.gold -= cost;
  inst.stars++;
  saveState();
  renderDeckAndCollection();
}

// ==========================================
// 4. SYSTÈME DE RUNES
// ==========================================
function renderRunesTab() {
  if (!selectedRuneSlimeUid && state.collection.length > 0) {
    selectedRuneSlimeUid = state.collection[0].uid;
  }

  document.getElementById('rune-slime-list').innerHTML = state.collection.map(inst => {
    const data = getSlimeData(inst.id);
    const sel = inst.uid === selectedRuneSlimeUid ? 'selected' : '';
    return `
      <div class="rune-slime-item ${sel}" onclick="selectRuneSlime('${inst.uid}')">
        <div style="width:44px;height:44px;flex-shrink:0;">${renderGemVisual(data, inst.awakened)}</div>
        <div>
          <div style="font-weight:700; font-size:0.84rem;">${data.name}</div>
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

  document.getElementById('rune-slots').innerHTML = (inst.runes || [null, null, null, null]).map((r, i) => {
    if (!r) return `<div class="rune-slot">Slot ${i + 1}<br><span class="muted-sm">Vide</span></div>`;
    const rs = RUNE_SETS[r.set];
    return `
      <div class="rune-slot equipped" onclick="unequipRune(${i})">
        <div style="color:${rs.color};font-weight:800;">${rs.name}</div>
        <div style="font-weight:700;">+${r.val} ${r.mainStat.toUpperCase()}</div>
        <div class="muted-sm">(Retirer)</div>
      </div>`;
  }).join('');

  const invEl = document.getElementById('rune-inventory');
  invEl.innerHTML = state.runes.length === 0
    ? '<div class="muted-sm">Aucune rune en stock. Farme Géant ou Dragon !</div>'
    : state.runes.map(r => {
        const rs = RUNE_SETS[r.set];
        return `
          <div class="rune-card" onclick="equipRune('${r.rid}')">
            <div style="color:${rs.color};font-weight:800;">💎 ${rs.name}</div>
            <div style="font-weight:700;margin:3px 0;">+${r.val} ${r.mainStat.toUpperCase()}</div>
            <div class="muted-sm">${rs.desc}</div>
          </div>`;
      }).join('');
}

function selectRuneSlime(uid) {
  selectedRuneSlimeUid = uid;
  renderRunesTab();
}

function equipRune(rid) {
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst) return;
  if (!Array.isArray(inst.runes)) inst.runes = [null, null, null, null];
  const emptyIdx = inst.runes.findIndex(r => r === null);
  if (emptyIdx === -1) return alert('Les 4 slots sont pleins ! Retire une rune d’abord.');

  const rIdx = state.runes.findIndex(r => r.rid === rid);
  if (rIdx === -1) return;
  inst.runes[emptyIdx] = state.runes.splice(rIdx, 1)[0];
  saveState();
  renderRunesTab();
}

function unequipRune(slotIdx) {
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst || !inst.runes || !inst.runes[slotIdx]) return;
  state.runes.push(inst.runes[slotIdx]);
  inst.runes[slotIdx] = null;
  saveState();
  renderRunesTab();
}

// ==========================================
// 5. INVOCATIONS (1/200 5★, 1/10 4★, L&D & ÉTINCELLES)
// ==========================================
function buyBooster(type) {
  const cost = type === 'ld' ? 600 : 150;
  if (state.gold < cost) return alert(`Pas assez de Gelée (${cost} requis) !`);
  state.gold -= cost;
  if (type === 'ld') state.ldBoosters = (state.ldBoosters || 0) + 1;
  else state.boosters++;
  saveState();
}

function rollRarity() {
  const r = Math.random();
  if (r < 0.005) return 5; // 1 / 200 (0.5%)
  if (r < 0.105) return 4; // 1 / 10  (10%)
  return 3;                // 89.5%
}

function spawnSparks(el, color, count = 20) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  for (let i = 0; i < count; i++) {
    const s = document.createElement('div');
    s.className = 'spark';
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 140;
    s.style.left = cx + 'px';
    s.style.top = cy + 'px';
    s.style.background = color;
    s.style.boxShadow = `0 0 10px ${color}`;
    s.style.setProperty('--tx', Math.cos(angle) * dist + 'px');
    s.style.setProperty('--ty', Math.sin(angle) * dist + 'px');
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
}

function openBooster(type, count) {
  if (isSummoning) return;
  const isLD = type === 'ld';
  const stock = isLD ? (state.ldBoosters || 0) : state.boosters;
  if (stock < count) return alert(`Pas assez de Vélins ${isLD ? 'Noir & Blanc' : 'Classiques'} !`);

  if (isLD) state.ldBoosters -= count;
  else state.boosters -= count;
  saveState();

  const pulls = [];
  for (let i = 0; i < count; i++) {
    const rarity = rollRarity();
    const elemFilter = isLD ? ['light', 'dark'] : ['fire', 'water', 'wind'];
    let pool = SLIME_DB.filter(s => elemFilter.includes(s.elem) && s.stars === rarity);
    if (pool.length === 0) pool = SLIME_DB.filter(s => elemFilter.includes(s.elem));
    const pulled = pool[Math.floor(Math.random() * pool.length)];

    pulls.push(pulled);
    state.collection.push({
      uid: 'u_' + (++state.nextUid),
      id: pulled.id,
      level: 1,
      stars: pulled.stars,
      skillLvl: 0,
      awakened: false,
      runes: [null, null, null, null]
    });
  }

  const maxStars = Math.max(...pulls.map(p => p.stars));
  const packEl = document.getElementById(isLD ? 'pack-ld' : 'pack-classic');
  const msgEl = document.getElementById('summon-msg');
  const resultsEl = document.getElementById('pull-results');

  isSummoning = true;
  resultsEl.innerHTML = '';
  packEl.classList.remove('shake', 'lightning-4', 'lightning-5');
  void packEl.offsetWidth;

  let delay = 550;
  let sparkInterval = null;

  if (maxStars === 5) {
    delay = 2800;
    packEl.classList.add('lightning-5');
    msgEl.textContent = '⚡✨ ÉCLAIR DORÉ ! UN 5★ NATIF ARRIVE... ✨⚡';
    sparkInterval = setInterval(() => spawnSparks(packEl, '#f1c40f', 16), 280);
  } else if (maxStars === 4) {
    delay = 2100;
    packEl.classList.add('lightning-4');
    msgEl.textContent = '⚡ ÉTINCELLE ! UNE CARTE 4★... ⚡';
    sparkInterval = setInterval(() => spawnSparks(packEl, '#d980fa', 12), 320);
  } else {
    packEl.classList.add('shake');
    msgEl.textContent = 'Ouverture...';
  }

  setTimeout(() => {
    clearInterval(sparkInterval);
    packEl.classList.remove('shake', 'lightning-4', 'lightning-5');
    if (maxStars >= 4) spawnSparks(packEl, maxStars === 5 ? '#ffeaa7' : '#d980fa', 35);
    msgEl.textContent = maxStars === 5
      ? '🌟 INCROYABLE ! 5★ NATIF OBTENU ! 🌟'
      : maxStars === 4 ? '✨ Superbe 4★ obtenu !' : '';

    resultsEl.innerHTML = pulls.map(pulled => `
      <div class="card r${pulled.stars}" style="width:175px;">
        <span class="card-elem" style="background:${ELEMENTS[pulled.elem].color};">${ELEMENTS[pulled.elem].name}</span>
        <span class="card-stars">${'★'.repeat(pulled.stars)}</span>
        <div class="card-visual">${renderGemVisual(pulled, false)}</div>
        <div class="card-name">${pulled.name}</div>
        <div class="card-role">${pulled.role}</div>
        ${pulled.stars === 5 ? '<div style="color:var(--gold);font-weight:900;font-size:0.8rem;">✨ 5★ NATIF ! ✨</div>' : ''}
      </div>`).join('');

    saveState();
    isSummoning = false;
  }, delay);
}

// ==========================================
// 6. ARÈNE 3 VAGUES ANIMÉE + LOOP
// ==========================================
const STATUS_INFO = {
  defBreak: { label: 'BRK DEF', type: 'debuff' },
  stun:     { label: 'STUN',    type: 'debuff' },
  atkUp:    { label: 'ATK+',    type: 'buff' },
  spdUp:    { label: 'SPD+',    type: 'buff' },
  immunity: { label: 'IMMUN',   type: 'buff' }
};

let loopState = { active: false, current: 0, total: 0, wins: 0, gold: 0, loot: 0 };
let battle = {
  active: false, dungeonId: 'giant', floor: 1, wave: 1,
  allies: [], enemies: [],
  turnUnit: null, targetId: null,
  auto: false, speed: 1, timer: null
};

function updateDungeonUI() {
  const dId = document.getElementById('dungeon-select')?.value || 'giant';
  const maxFloor = state.dungeonProgress[dId] || 1;
  const floorSel = document.getElementById('floor-select');
  if (!floorSel) return;

  const prev = parseInt(floorSel.value, 10) || maxFloor;
  floorSel.innerHTML = '';
  for (let f = 1; f <= maxFloor; f++) {
    floorSel.innerHTML += `<option value="${f}" ${f === Math.min(prev, maxFloor) ? 'selected' : ''}>Étage B${f}</option>`;
  }
  document.getElementById('dungeon-info').textContent = DUNGEONS[dId].desc;
  document.getElementById('arena-stage').className = `arena-stage theme-${DUNGEONS[dId].elem}`;
}

function makeAllyUnit(inst, idx) {
  const data = getSlimeData(inst.id);
  const st = getUnitStats(inst);
  const u = {
    bid: `ally_${idx}`, side: 'ally', name: data.name, elem: data.elem, data,
    awakened: !!inst.awakened, skillLvl: inst.skillLvl || 0, isBoss: false,
    maxHp: st.hp, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd,
    sets: st.sets || [], hitCounter: 0,
    atb: Math.random() * 12, cds: [0, 0, 0], statuses: {}
  };
  if (data.passive.id === 'tailwind') u.atb += 15;
  if (data.passive.id === 'bubble_shield') u.statuses.immunity = 1;
  return u;
}

function makeEnemyUnit(tpl, idx, scale, floor) {
  return {
    bid: `enemy_${idx}`, side: 'enemy', name: tpl.name, elem: tpl.elem, data: tpl,
    awakened: false, skillLvl: 0, isBoss: !!tpl.isBoss,
    maxHp: Math.round(tpl.hp * scale), hp: Math.round(tpl.hp * scale),
    atk: Math.round(tpl.atk * scale), def: Math.round(tpl.def * scale),
    spd: Math.round(tpl.spd + floor * 2),
    sets: [], hitCounter: 0,
    atb: Math.random() * 10, cds: [0, 0, 0], statuses: {}
  };
}

function spawnFloatText(bid, text, cls = 'ft-dmg') {
  const el = document.getElementById('fighter_' + bid);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = `float-txt ${cls}`;
  div.textContent = text;
  div.style.left = (r.left + r.width / 2 + (Math.random() * 24 - 12)) + 'px';
  div.style.top = (r.top + 16) + 'px';
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 980);
}

function triggerFighterAnim(bid, cls) {
  const el = document.getElementById('fighter_' + bid);
  if (!el) return;
  el.classList.remove('anim-lunge-right', 'anim-lunge-left', 'anim-hit');
  void el.offsetWidth;
  el.classList.add(cls);
}

function startBattle(loopCount = 1) {
  state.deck = state.deck.filter(uid => state.collection.some(c => c.uid === uid));
  if (state.deck.length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');

  if (loopCount > 1) {
    loopState = { active: true, current: 1, total: loopCount, wins: 0, gold: 0, loot: 0 };
    battle.auto = true;
    document.getElementById('btn-auto').textContent = '🤖 Auto : ON';
    document.getElementById('btn-stop-loop').style.display = 'inline-block';
  } else if (!loopState.active) {
    document.getElementById('loop-banner').style.display = 'none';
    document.getElementById('btn-stop-loop').style.display = 'none';
  }
  updateLoopBanner();
  launchSingleFight();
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
  b.textContent = `🔁 REPEAT BATTLE : Combat ${loopState.current}/${loopState.total} • Victoires : ${loopState.wins} • Butin : +${loopState.gold}🟡, +${loopState.loot} drops`;
}

function loadWave(waveNum) {
  const d = DUNGEONS[battle.dungeonId];
  const scale = 1 + (battle.floor - 1) * 0.28;
  battle.wave = waveNum;

  let templates = [];
  if (waveNum === 1) templates = d.wave1;
  else if (waveNum === 2) templates = d.wave2;
  else templates = [d.crystals[0], d.boss, d.crystals[1]];

  battle.enemies = templates.map((tpl, i) => makeEnemyUnit(tpl, i, scale, battle.floor));
  battle.targetId = (waveNum === 3) ? 'enemy_1' : 'enemy_0';

  battle.allies.forEach(a => {
    if (a.hp > 0) a.atb = Math.min(40, a.atb + 15);
  });

  document.getElementById('wave-badge').textContent = waveNum === 3 ? 'VAGUE 3/3 — BOSS !' : `VAGUE ${waveNum}/3`;
  logMsg(waveNum === 3 ? `🔥 VAGUE 3/3 : ${d.boss.name} apparaît !` : `⚔️ Vague ${waveNum}/3 — Ennemis en vue !`);
  renderArena();
}

function launchSingleFight() {
  clearTimeout(battle.timer);
  const dungeonId = document.getElementById('dungeon-select').value;
  const floor = parseInt(document.getElementById('floor-select').value, 10) || 1;
  const allies = state.deck.map((uid, i) => makeAllyUnit(state.collection.find(c => c.uid === uid), i));

  battle = {
    active: true, dungeonId, floor, wave: 1,
    allies, enemies: [],
    turnUnit: null, targetId: null,
    auto: battle.auto, speed: battle.speed, timer: null
  };

  document.getElementById('arena-stage').className = `arena-stage theme-${DUNGEONS[dungeonId].elem}`;
  document.getElementById('battle-log').innerHTML = '';
  logMsg(`🏰 ${DUNGEONS[dungeonId].name} — Étage B${floor} !`);
  loadWave(1);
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
  if (battle.active && battle.auto && battle.turnUnit && battle.turnUnit.side === 'ally') {
    runAI(battle.turnUnit);
  }
}

function toggleSpeed() {
  battle.speed = battle.speed === 1 ? 2 : 1;
  document.getElementById('btn-speed').textContent = `⏩ Vitesse : x${battle.speed}`;
}

function nextTurn(forcedActor = null) {
  if (!battle.active) return;
  const aliveAllies = battle.allies.filter(u => u.hp > 0);
  const aliveEnemies = battle.enemies.filter(u => u.hp > 0);

  if (aliveAllies.length === 0) return endBattle(false);
  if (aliveEnemies.length === 0) {
    if (battle.wave < 3) {
      document.getElementById('battle-status').textContent = `✅ Vague ${battle.wave} nettoyée ! Avancée...`;
      battle.timer = setTimeout(() => { loadWave(battle.wave + 1); nextTurn(); }, 800 / battle.speed);
      return;
    }
    return endBattle(true);
  }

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

  // Passif début de tour : Aura Vitale / Royale
  if (actor.data.passive.id === 'royal_aura') {
    const team = actor.side === 'ally' ? aliveAllies : aliveEnemies;
    const lowest = [...team].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (lowest && lowest.hp < lowest.maxHp) {
      const heal = Math.round(lowest.maxHp * 0.12);
      lowest.hp = Math.min(lowest.maxHp, lowest.hp + heal);
      spawnFloatText(lowest.bid, `+${heal}`, 'ft-heal');
    }
  }

  if (!aliveEnemies.some(e => e.bid === battle.targetId)) {
    battle.targetId = aliveEnemies[0].bid;
  }
  renderArena();

  if (actor.statuses.stun) {
    spawnFloatText(actor.bid, 'STUN!', 'ft-info');
    logMsg(`💫 ${actor.name} est étourdi !`);
    tickStatuses(actor);
    battle.timer = setTimeout(() => nextTurn(), 520 / battle.speed);
    return;
  }

  if (actor.side === 'enemy' || battle.auto) {
    battle.timer = setTimeout(() => runAI(actor), 420 / battle.speed);
  } else {
    document.getElementById('battle-status').textContent = `Tour de ${actor.name} !`;
  }
}

function runAI(actor) {
  if (!battle.active || battle.turnUnit !== actor) return;
  let skillIdx = actor.cds[2] === 0 ? 2 : actor.cds[1] === 0 ? 1 : 0;
  const opponents = (actor.side === 'ally' ? battle.enemies : battle.allies).filter(u => u.hp > 0);
  const boss = actor.side === 'ally' ? battle.enemies.find(e => e.isBoss && e.hp > 0) : null;
  const target = boss || opponents.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
  executeSkill(actor, skillIdx, target);
}

function playerCast(skillIdx) {
  const actor = battle.turnUnit;
  if (!battle.active || !actor || actor.side !== 'ally' || actor.cds[skillIdx] > 0) return;
  const target = battle.enemies.find(e => e.bid === battle.targetId && e.hp > 0)
    || battle.enemies.find(e => e.hp > 0);
  executeSkill(actor, skillIdx, target);
}

function executeSkill(actor, skillIdx, target) {
  const skill = actor.data.skills[skillIdx];
  const skillPowerMult = 1 + (actor.skillLvl || 0) * 0.10;
  actor.cds[skillIdx] = Math.max(0, skill.cd - (skillIdx === 2 && actor.skillLvl >= 5 ? 1 : 0));

  const allies = (actor.side === 'ally' ? battle.allies : battle.enemies).filter(u => u.hp > 0);
  const enemies = (actor.side === 'ally' ? battle.enemies : battle.allies).filter(u => u.hp > 0);
  logMsg(`▶ ${actor.name} lance [${skill.name}]`);

  triggerFighterAnim(actor.bid, actor.side === 'ally' ? 'anim-lunge-right' : 'anim-lunge-left');

  if (skill.type === 'allies') {
    allies.forEach(a => {
      if (skill.cleanse) {
        Object.keys(a.statuses).forEach(k => { if (STATUS_INFO[k].type === 'debuff') delete a.statuses[k]; });
      }
      if (skill.healPct) {
        const heal = Math.round(a.maxHp * skill.healPct * skillPowerMult);
        a.hp = Math.min(a.maxHp, a.hp + heal);
        spawnFloatText(a.bid, `+${heal}`, 'ft-heal');
      }
      if (skill.atbBoost) {
        a.atb = Math.min(100, a.atb + skill.atbBoost);
        spawnFloatText(a.bid, '+ATB', 'ft-info');
      }
      if (skill.buff) a.statuses[skill.buff.id] = skill.buff.dur;
    });
  } else {
    const targets = skill.type === 'aoe' ? enemies : [target];
    if (skill.teamBuff) {
      allies.forEach(a => a.statuses[skill.teamBuff.id] = skill.teamBuff.dur);
    }

    targets.forEach(t => {
      if (!t || t.hp <= 0) return;

      if (skill.strip) {
        Object.keys(t.statuses).forEach(k => { if (STATUS_INFO[k].type === 'buff') delete t.statuses[k]; });
      }

      let atkVal = actor.atk * (actor.statuses.atkUp ? 1.5 : 1.0);
      if (actor.data.passive.id === 'solar_burn' && actor.hp > actor.maxHp * 0.5) atkVal *= 1.15;

      const defVal = t.def * (t.statuses.defBreak ? 0.3 : 1.0);
      let elemMult = ELEMENTS[actor.elem].beats === t.elem ? 1.2 : (ELEMENTS[t.elem].beats === actor.elem ? 0.85 : 1.0);
      let bonus = skillPowerMult;

      if (actor.data.passive.id === 'molten' && t.statuses.defBreak) bonus += 0.20;
      let isCrit = false;
      if (actor.data.passive.id === 'blade_focus' && Math.random() < 0.25) {
        bonus += 0.50;
        isCrit = true;
      }

      let rawDmg = (atkVal * skill.mult * elemMult * bonus) * (150 / (150 + defVal));
      if (t.data.passive.id === 'stone_skin') rawDmg *= 0.82;

      const finalDmg = Math.max(15, Math.round(rawDmg * (0.92 + Math.random() * 0.16)));
      t.hp = Math.max(0, t.hp - finalDmg);
      triggerFighterAnim(t.bid, 'anim-hit');
      spawnFloatText(t.bid, isCrit ? `CRIT -${finalDmg}` : `-${finalDmg}`, isCrit ? 'ft-crit' : 'ft-dmg');
      logMsg(`   💥 ${t.name} -${finalDmg} PV${isCrit ? ' (CRIT!)' : ''}${t.hp === 0 ? ' ☠️' : ''}`);

      // Contre-attaque du Géant tous les 5 coups
      if (t.hp > 0 && t.data.passive.id === 'giant_counter') {
        t.hitCounter = (t.hitCounter || 0) + 1;
        if (t.hitCounter >= 5) {
          t.hitCounter = 0;
          logMsg(`   🗿 [CONTRE-ATTAQUE] ${t.name} frappe toute ton équipe !`);
          battle.allies.filter(a => a.hp > 0).forEach(a => {
            const cDmg = Math.max(20, Math.round(t.atk * 0.85 * (150 / (150 + a.def))));
            a.hp = Math.max(0, a.hp - cDmg);
            spawnFloatText(a.bid, `-${cDmg}`, 'ft-dmg');
          });
        }
      }

      // Passif Moisson (+50% ATB sur K.O.)
      if (t.hp === 0 && actor.data.passive.id === 'reaper') {
        actor.atb = Math.min(100, actor.atb + 50);
        spawnFloatText(actor.bid, '+50% ATB', 'ft-info');
      }

      if (t.hp > 0) {
        if (t.data.passive.id === 'shadow_step') t.atb = Math.min(100, t.atb + 15);
        if (skill.atbDrain) t.atb = Math.max(0, t.atb - skill.atbDrain);

        if (skill.debuff) {
          const chance = skill.debuff.chance + (actor.data.passive.id === 'corrosive' ? 0.15 : 0);
          if (Math.random() < chance && !t.statuses.immunity) {
            t.statuses[skill.debuff.id] = skill.debuff.dur;
            spawnFloatText(t.bid, STATUS_INFO[skill.debuff.id].label, 'ft-info');
          }
        }
        if (actor.sets.includes('despair') && !t.statuses.immunity && Math.random() < 0.25) {
          t.statuses.stun = 1;
          spawnFloatText(t.bid, 'DÉSESPOIR!', 'ft-info');
        }
      }
    });
  }

  tickStatuses(actor);

  setTimeout(() => {
    renderArena();
    if (actor.hp > 0 && actor.sets.includes('violent') && Math.random() < 0.22) {
      spawnFloatText(actor.bid, 'VIOLENT!', 'ft-crit');
      logMsg(`   🔥 [VIOLENT] ${actor.name} rejoue immédiatement !`);
      battle.timer = setTimeout(() => nextTurn(actor), 450 / battle.speed);
      return;
    }
    battle.timer = setTimeout(() => nextTurn(), 420 / battle.speed);
  }, 260 / battle.speed);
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
    const d = DUNGEONS[battle.dungeonId];
    const goldGain = 85 + battle.floor * 35;
    state.gold += goldGain;

    if (battle.floor === state.dungeonProgress[battle.dungeonId] && battle.floor < 10) {
      state.dungeonProgress[battle.dungeonId]++;
      updateDungeonUI();
    }

    let lootMsg = '';
    let lootCount = 0;

    if (d.essenceDrop) {
      const qty = 2 + Math.floor(battle.floor * 0.9);
      state.essences[d.essenceDrop] = (state.essences[d.essenceDrop] || 0) + qty;
      lootMsg = ` +${qty} Essences ${ELEMENTS[d.essenceDrop].name} ✨`;
      lootCount = qty;
    } else if (Math.random() < (0.72 + battle.floor * 0.03)) {
      const dropSet = d.drops[Math.floor(Math.random() * d.drops.length)];
      const r = createRune(dropSet);
      r.val = Math.round(r.val * (1 + (battle.floor - 1) * 0.12));
      state.runes.push(r);
      lootMsg = ` + Rune ${RUNE_SETS[r.set].name} (+${r.val} ${r.mainStat.toUpperCase()}) 💎`;
      lootCount = 1;
    }

    if (loopState.active) {
      loopState.wins++;
      loopState.gold += goldGain;
      loopState.loot += lootCount;
    }
    document.getElementById('battle-status').textContent = `🏆 VICTOIRE ! +${goldGain}🟡${lootMsg}`;
  } else {
    document.getElementById('battle-status').textContent = `💀 DÉFAITE... Améliore tes Slimes, tes Runes ou éveille-les !`;
  }

  saveState();
  renderArena();

  if (loopState.active) {
    updateLoopBanner();
    if (loopState.current < loopState.total) {
      loopState.current++;
      battle.timer = setTimeout(() => { updateLoopBanner(); launchSingleFight(); }, 1100 / battle.speed);
    } else {
      loopState.active = false;
      document.getElementById('btn-stop-loop').style.display = 'none';
      document.getElementById('loop-banner').textContent =
        `✅ LOOP TERMINÉE (${loopState.wins}/${loopState.total} victoires) — Total : +${loopState.gold}🟡 et +${loopState.loot} drops !`;
    }
  }
}

function selectTarget(bid) {
  battle.targetId = bid;
  renderArena();
}

function renderArena() {
  const buildFighter = (u, isEnemy) => {
    const hpPct = Math.max(0, Math.round((u.hp / u.maxHp) * 100));
    const atbPct = Math.min(100, Math.round(u.atb));
    const isTurn = battle.turnUnit && battle.turnUnit.bid === u.bid;
    const isTarget = isEnemy && battle.targetId === u.bid && u.hp > 0;
    const badges = Object.entries(u.statuses).map(([k, dur]) =>
      `<span class="badge b-${STATUS_INFO[k].type}">${STATUS_INFO[k].label} (${dur})</span>`
    ).join('');

    return `
      <div id="fighter_${u.bid}" class="fighter ${isEnemy ? 'enemy' : ''} ${u.isBoss ? 'boss-unit' : ''} ${isTurn ? 'active-turn' : ''} ${isTarget ? 'targeted' : ''} ${u.hp <= 0 ? 'dead' : ''}"
           ${isEnemy ? `onclick="selectTarget('${u.bid}')"` : ''}>
        <div class="fighter-avatar">${renderGemVisual(u.data, u.awakened)}</div>
        <div class="fighter-name" style="color:${ELEMENTS[u.elem]?.color || '#fff'};">${u.name}</div>
        <div class="fighter-hp-txt">${u.hp}/${u.maxHp}</div>
        <div class="bar-bg"><div class="hp-fill" style="width:${hpPct}%"></div></div>
        <div class="bar-bg" style="height:5px;"><div class="atb-fill" style="width:${atbPct}%"></div></div>
        <div class="status-list">${badges}</div>
      </div>`;
  };

  document.getElementById('allies-stage').innerHTML = battle.allies.map(u => buildFighter(u, false)).join('');
  document.getElementById('enemies-stage').innerHTML = battle.enemies.map(u => buildFighter(u, true)).join('');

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

  titleEl.textContent = `Sorts de ${actor.name} (Skill +${actor.skillLvl})`;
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
updateDungeonUI();
