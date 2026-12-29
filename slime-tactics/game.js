// ==========================================
// 1. UTILITAIRES, ÉTAT & SAUVEGARDE
// ==========================================
const SAVE_KEY = 'slime_tactics_v4_save';
let state = null;
let selectedRuneSlimeUid = null;
let currentFilter = 'all';
let currentStoryDiff = 'normal';
let isSummoning = false;
let activeTab = 'story';

function makeId(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
}

function createRune(forceSet = null, forceStat = null, forceVal = null) {
  const sets = Object.keys(RUNE_SETS);
  const set = forceSet || sets[Math.floor(Math.random() * sets.length)];
  const stats = ['hp', 'atk', 'def', 'spd'];
  const mainStat = forceStat || stats[Math.floor(Math.random() * stats.length)];
  const baseVals = { hp: 115, atk: 17, def: 15, spd: 7 };
  const val = forceVal || Math.round(baseVals[mainStat] * (0.88 + Math.random() * 0.45));
  return { rid: makeId('r'), set, mainStat, val };
}

function defaultState() {
  const starterIds = ['molosse_wind', 'recrue_fire', 'crapaud_water', 'barde_light', 'tortue_water'];
  const starters = starterIds.map((id, i) => ({
    uid: 'u_start_' + (i + 1),
    id,
    level: 1,
    xp: 0,
    stars: getSlimeData(id).stars,
    skillLvl: 0,
    awakened: false,
    runes: [null, null, null, null]
  }));

  return {
    gold: 800,
    boosters: 10,     // 10 Vélins Mystiques offerts au démarrage
    ldBoosters: 1,    // + 1 Vélin Noir & Blanc offert
    pity5: 0,
    essences: { fire: 0, water: 0, wind: 0, light: 0, dark: 0 },
    storyCleared: {},
    dungeonProgress: {
      giant: 1, dragon: 1,
      hall_fire: 1, hall_water: 1, hall_wind: 1, hall_light: 1, hall_dark: 1
    },
    collection: starters,
    deck: starters.map(s => s.uid),
    runes: [
      createRune('swift', 'spd', 8),
      createRune('swift', 'hp', 130),
      createRune('fatal', 'atk', 18),
      createRune('fatal', 'atk', 16)
    ]
  };
}

function sanitizeState(s) {
  if (!s || !Array.isArray(s.collection) || s.collection.length === 0) return defaultState();
  s.gold = Number.isFinite(s.gold) ? s.gold : 800;
  s.boosters = Number.isFinite(s.boosters) ? s.boosters : 10;
  s.ldBoosters = Number.isFinite(s.ldBoosters) ? s.ldBoosters : 1;
  s.pity5 = Number.isFinite(s.pity5) ? s.pity5 : 0;
  s.essences = Object.assign({ fire: 0, water: 0, wind: 0, light: 0, dark: 0 }, s.essences || {});
  s.storyCleared = s.storyCleared || {};
  s.dungeonProgress = Object.assign(
    { giant: 1, dragon: 1, hall_fire: 1, hall_water: 1, hall_wind: 1, hall_light: 1, hall_dark: 1 },
    s.dungeonProgress || {}
  );
  if (!Array.isArray(s.runes)) s.runes = [];
  s.collection.forEach(c => {
    if (!Array.isArray(c.runes)) c.runes = [null, null, null, null];
    if (typeof c.skillLvl !== 'number') c.skillLvl = 0;
    if (typeof c.awakened !== 'boolean') c.awakened = false;
    if (typeof c.xp !== 'number') c.xp = 0;
  });
  s.deck = (s.deck || []).filter(uid => s.collection.some(c => c.uid === uid));
  if (s.deck.length === 0) s.deck = s.collection.slice(0, 5).map(c => c.uid);
  return s;
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : defaultState();
  } catch {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    const badge = document.getElementById('save-indicator');
    if (badge) {
      badge.textContent = '✓ Sauvegardé';
      badge.style.opacity = '1';
    }
  } catch (e) {
    console.warn('Erreur sauvegarde:', e);
  }
  updateHeader();
}

function openSaveModal() {
  document.getElementById('save-modal').style.display = 'flex';
  document.getElementById('save-code-box').value = '';
}
function closeSaveModal() {
  document.getElementById('save-modal').style.display = 'none';
}

function exportSaveCode() {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  const box = document.getElementById('save-code-box');
  box.value = code;
  box.select();
  navigator.clipboard?.writeText(code).catch(() => {});
  alert('Code de sauvegarde copié ! Garde-le précieusement.');
}

function importSaveCode() {
  const code = document.getElementById('save-code-box').value.trim();
  if (!code) return alert('Colle un code de sauvegarde d’abord.');
  try {
    const decoded = JSON.parse(decodeURIComponent(escape(atob(code))));
    state = sanitizeState(decoded);
    saveState();
    closeSaveModal();
    refreshCurrentUI();
    alert('Sauvegarde restaurée avec succès !');
  } catch {
    alert('Code de sauvegarde invalide.');
  }
}

function resetSaveConfirm() {
  if (!confirm('Recommencer une nouvelle partie à zéro (avec tes 10 Vélins + 1 L&D offerts) ?')) return;
  localStorage.removeItem(SAVE_KEY);
  state = defaultState();
  selectedRuneSlimeUid = null;
  saveState();
  closeSaveModal();
  refreshCurrentUI();
}

function getSlimeData(id) {
  return SLIME_DB.find(s => s.id === id) || SLIME_DB[0];
}
function xpNeededFor(lvl) {
  return lvl * 100;
}

function getActiveSets(inst) {
  const counts = {};
  (inst.runes || []).forEach(r => {
    if (r) counts[r.set] = (counts[r.set] || 0) + 1;
  });
  const active = [];
  Object.entries(counts).forEach(([setId, count]) => {
    for (let i = 0; i < Math.floor(count / RUNE_SETS[setId].req); i++) active.push(setId);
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

  if (inst.awakened) {
    hp = Math.round(hp * 1.15);
    atk = Math.round(atk * 1.15);
    def = Math.round(def * 1.15);
    spd += 8;
  }

  (inst.runes || []).forEach(r => {
    if (!r) return;
    if (r.mainStat === 'hp') hp += r.val;
    if (r.mainStat === 'atk') atk += r.val;
    if (r.mainStat === 'def') def += r.val;
    if (r.mainStat === 'spd') spd += r.val;
  });

  const sets = getActiveSets(inst);
  sets.forEach(s => {
    if (s === 'energy') hp = Math.round(hp * 1.25);
    if (s === 'fatal') atk = Math.round(atk * 1.25);
    if (s === 'swift') spd = Math.round(spd * 1.20);
  });
  return { hp, atk, def, spd, sets };
}

// ==========================================
// 2. VISUEL GEMME (assets/ -> RACINE -> SVG)
// ==========================================
function renderGemVisual(unitData, awakened = false, extraClass = '') {
  const url = (typeof getAssetUrl === 'function') ? getAssetUrl(unitData.id, awakened) : null;
  const rootUrl = url ? url.replace(/^assets\//, '').replace(/'/g, "\\'") : null;
  const col = ELEMENTS[unitData.elem]?.color || '#7c5cff';

  const svg = `
    <svg style="${url ? 'display:none;' : ''}" width="80%" height="80%" viewBox="0 0 92 92" xmlns="http://www.w3.org/2000/svg">
      <path d="M16,66 C16,38 28,24 46,24 C64,24 76,38 76,66 C76,76 64,79 46,79 C28,79 16,76 16,66 Z" fill="${col}"/>
      <circle cx="35" cy="54" r="5" fill="#111"/><circle cx="57" cy="54" r="5" fill="#111"/>
      <path d="M40,63 Q46,68 52,63" stroke="#111" stroke-width="2.5" fill="none"/>
    </svg>`;

  const onErr = `if(!this.dataset.rt){this.dataset.rt='1';this.src='${rootUrl}';}else{this.style.display='none';this.nextElementSibling.style.display='block';}`;
  const imgTag = url ? `<img src="${url}" alt="${unitData.name}" onerror="${onErr}" />` : '';

  return `
    <div class="gem-frame ${awakened ? 'awakened-aura' : ''} ${extraClass}">
      <div class="gem-inner">${imgTag}${svg}</div>
    </div>`;
}

// ==========================================
// 3. NAVIGATION & HEADER
// ==========================================
function switchTab(name) {
  activeTab = name;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.getElementById('tab-' + name).classList.add('active');
  refreshCurrentUI();
}

function refreshCurrentUI() {
  updateHeader();
  if (activeTab === 'story') renderStoryTab();
  if (activeTab === 'dungeons') renderDungeonsTab();
  if (activeTab === 'booster') renderAltarInfo();
  if (activeTab === 'deck') renderDeckAndCollection();
  if (activeTab === 'runes') renderRunesTab();
}

function updateHeader() {
  document.getElementById('res-gold').textContent = state.gold;
  document.getElementById('res-boosters').textContent = state.boosters;
  document.getElementById('res-ld').textContent = state.ldBoosters;
  document.getElementById('res-runes').textContent = state.runes.length;

  const totalScrolls = state.boosters + state.ldBoosters;
  const badge = document.getElementById('nav-summon-badge');
  if (badge) {
    badge.style.display = totalScrolls > 0 ? 'inline-block' : 'none';
    badge.textContent = totalScrolls;
  }
  const sc = document.getElementById('stock-classic');
  const sld = document.getElementById('stock-ld');
  if (sc) sc.textContent = state.boosters;
  if (sld) sld.textContent = state.ldBoosters;
}

// ==========================================
// 4. MODE HISTOIRE (NORMAL / DIFFICILE / ENFER)
// ==========================================
function setStoryDiff(diff) {
  currentStoryDiff = diff;
  ['normal', 'hard', 'hell'].forEach(d => {
    document.getElementById('diff-' + d).classList.toggle('active', d === diff);
  });
  renderStoryTab();
}

function isStageUnlocked(diff, zIdx, sIdx) {
  if (diff === 'normal' && zIdx === 0 && sIdx === 0) return true;
  if (sIdx > 0) {
    const prevKey = `${diff}_${CAMPAIGN_ZONES[zIdx].id}_${CAMPAIGN_ZONES[zIdx].stages[sIdx - 1].id}`;
    return !!state.storyCleared[prevKey];
  }
  if (zIdx > 0) {
    const prevZone = CAMPAIGN_ZONES[zIdx - 1];
    return !!state.storyCleared[`${diff}_${prevZone.id}_3`];
  }
  const prevDiff = diff === 'hard' ? 'normal' : 'hard';
  return !!state.storyCleared[`${prevDiff}_z1_3`];
}

function getStoryFirstReward(stage, diff) {
  const dCfg = STORY_DIFFS[diff];
  const base = stage.firstReward;
  return {
    gold: Math.round((base.gold || 150) * dCfg.goldMult),
    boosters: (base.boosters || 1) + (diff === 'hell' ? 1 : 0),
    ldBoosters: (base.ldBoosters || 0) + (stage.isBossStage ? dCfg.bossLD : 0)
  };
}

function renderStoryTab() {
  const container = document.getElementById('story-zones');
  container.innerHTML = CAMPAIGN_ZONES.map((zone, zIdx) => {
    const stagesHtml = zone.stages.map((st, sIdx) => {
      const key = `${currentStoryDiff}_${zone.id}_${st.id}`;
      const cleared = !!state.storyCleared[key];
      const unlocked = isStageUnlocked(currentStoryDiff, zIdx, sIdx);
      const lastWave = st.waves[st.waves.length - 1];
      const bossUnit = lastWave[lastWave.length > 1 ? 1 : 0];
      const rew = getStoryFirstReward(st, currentStoryDiff);

      const rewParts = [];
      if (rew.boosters) rewParts.push(`🎴 +${rew.boosters}`);
      if (rew.ldBoosters) rewParts.push(`☯️ +${rew.ldBoosters} L&D`);
      rewParts.push(`🟡 +${rew.gold}`);

      return `
        <div class="stage-card ${cleared ? 'cleared' : ''} ${!unlocked ? 'locked' : ''}">
          <div class="stage-avatar">${renderGemVisual(bossUnit, false)}</div>
          <div class="stage-body">
            <div class="stage-name">${st.name}</div>
            ${cleared
              ? `<div class="cleared-tag">✅ Terminé • Rejouable (XP & Gelée)</div>`
              : `<div class="stage-reward">1ère victoire : ${rewParts.join(' • ')}</div>`
            }
            <button class="btn btn-sm ${st.isBossStage ? 'btn-gold' : 'btn-green'}" style="margin-top:6px;"
                    onclick="startCampaignStage('${zone.id}', '${currentStoryDiff}', ${sIdx})" ${!unlocked ? 'disabled' : ''}>
              ${unlocked ? '⚔️ Combattre' : '🔒 Verrouillé'}
            </button>
          </div>
        </div>`;
    }).join('');

    return `
      <div class="zone-card zone-theme-${zone.elem}">
        <div class="zone-header">
          <div>
            <div class="zone-title">${zone.name}</div>
            <div class="muted-sm">${zone.desc}</div>
          </div>
          <span class="badge" style="background:${ELEMENTS[zone.elem].color}; color:#111; font-size:0.75rem; padding:4px 10px;">
            ${STORY_DIFFS[currentStoryDiff].label.toUpperCase()}
          </span>
        </div>
        <div class="stages-row">${stagesHtml}</div>
      </div>`;
  }).join('');
}

// ==========================================
// 5. DONJONS DE BOSS & 5 HALLS D'ÉVEIL
// ==========================================
function renderDungeonsTab() {
  document.getElementById('dungeon-essences-mini').innerHTML = Object.entries(ELEMENTS).map(([k, el]) =>
    `<div class="ess-pill" style="color:${el.color};">✨ ${el.name} : ${state.essences[k] || 0}</div>`
  ).join('');

  const buildCard = (d) => {
    const maxFloor = state.dungeonProgress[d.id] || 1;
    let opts = '';
    for (let f = 1; f <= maxFloor; f++) {
      opts += `<option value="${f}" ${f === maxFloor ? 'selected' : ''}>Étage B${f}</option>`;
    }
    return `
      <div class="dungeon-card">
        <div class="dungeon-card-top">
          <div class="dungeon-boss-pic">${renderGemVisual(d.boss, false)}</div>
          <div>
            <div style="font-weight:900; font-size:1.02rem; color:${ELEMENTS[d.elem].color};">${d.name}</div>
            <div class="muted-sm" style="margin-top:3px;">${d.desc}</div>
            <div class="muted-sm" style="margin-top:3px;">Débloqué jusqu'à : <b style="color:var(--gold);">B${maxFloor}/10</b></div>
          </div>
        </div>
        <div class="dungeon-controls">
          <select id="floor_${d.id}" class="floor-select">${opts}</select>
          <button class="btn btn-sm btn-green" onclick="startDungeonBattle('${d.id}', 1)">⚔️ x1</button>
          <button class="btn btn-sm btn-gold" onclick="startDungeonBattle('${d.id}', 5)">🔁 Loop x5</button>
          <button class="btn btn-sm btn-gold" onclick="startDungeonBattle('${d.id}', 10)">🔁 Loop x10</button>
        </div>
      </div>`;
  };

  const allDungeons = Object.values(DUNGEONS);
  document.getElementById('rune-dungeons-grid').innerHTML = allDungeons.filter(d => d.category === 'rune').map(buildCard).join('');
  document.getElementById('hall-dungeons-grid').innerHTML = allDungeons.filter(d => d.category === 'hall').map(buildCard).join('');
}

// ==========================================
// 6. AUTEL D'INVOCATION (1/200 5★, 1/10 4★, PITY & FX)
// ==========================================
function renderAltarInfo() {
  updateHeader();
  const rem = Math.max(1, 200 - (state.pity5 || 0));
  const el = document.getElementById('pity-info');
  if (el) el.textContent = `🌟 Compteur 5★ garanti : dans ${rem} invocations`;
}

function buyBooster(type) {
  const cost = type === 'ld' ? 600 : 150;
  if (state.gold < cost) return alert(`Pas assez de Gelée (${cost} 🟡 requis) !`);
  state.gold -= cost;
  if (type === 'ld') state.ldBoosters++;
  else state.boosters++;
  saveState();
  renderAltarInfo();
}

function rollRarity() {
  state.pity5 = (state.pity5 || 0) + 1;
  if (state.pity5 >= 200) { state.pity5 = 0; return 5; }
  const r = Math.random();
  if (r < 0.005) { state.pity5 = 0; return 5; } // 0.5%
  if (r < 0.105) return 4;                      // 10%
  return 3;                                     // 89.5%
}

function spawnSparks(el, color, count = 20) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('div');
    s.className = 'spark';
    const angle = Math.random() * Math.PI * 2;
    const dist = 65 + Math.random() * 155;
    s.style.left = cx + 'px';
    s.style.top = cy + 'px';
    s.style.background = color;
    s.style.boxShadow = `0 0 12px ${color}`;
    s.style.setProperty('--tx', Math.cos(angle) * dist + 'px');
    s.style.setProperty('--ty', Math.sin(angle) * dist + 'px');
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 900);
  }
}

function triggerScreenFlash(cls) {
  const fl = document.getElementById('flash-screen');
  if (!fl) return;
  fl.className = 'flash-screen';
  void fl.offsetWidth;
  fl.classList.add(cls);
}

function openBooster(type, count) {
  if (isSummoning) return;
  const isLD = type === 'ld';
  const stock = isLD ? state.ldBoosters : state.boosters;
  if (stock < count) return alert(`Pas assez de Vélins ${isLD ? 'Noir & Blanc' : 'Mystiques'} !`);

  if (isLD) state.ldBoosters -= count;
  else state.boosters -= count;

  const pulls = [];
  for (let i = 0; i < count; i++) {
    const rarity = rollRarity();
    const elemFilter = isLD ? ['light', 'dark'] : ['fire', 'water', 'wind'];
    let pool = SLIME_DB.filter(s => elemFilter.includes(s.elem) && s.stars === rarity);
    if (pool.length === 0) pool = SLIME_DB.filter(s => elemFilter.includes(s.elem));
    const pulled = pool[Math.floor(Math.random() * pool.length)];
    pulls.push(pulled);
    state.collection.push({
      uid: makeId('u'),
      id: pulled.id,
      level: 1,
      xp: 0,
      stars: pulled.stars,
      skillLvl: 0,
      awakened: false,
      runes: [null, null, null, null]
    });
  }
  saveState();
  renderAltarInfo();

  const maxStars = Math.max(...pulls.map(p => p.stars));
  const packEl = document.getElementById(isLD ? 'pack-ld' : 'pack-classic');
  const msgEl = document.getElementById('summon-msg');
  const resultsEl = document.getElementById('pull-results');

  isSummoning = true;
  resultsEl.innerHTML = '';
  packEl.classList.remove('shake', 'lightning-4', 'lightning-5');
  void packEl.offsetWidth;

  let delay = 520;
  let sparkInterval = null;
  if (maxStars === 5) {
    delay = 2800;
    packEl.classList.add('lightning-5');
    msgEl.textContent = '⚡✨ ÉCLAIR DORÉ ! UN 5★ NATIF ARRIVE... ✨⚡';
    sparkInterval = setInterval(() => spawnSparks(packEl, '#fbbf24', 18), 260);
  } else if (maxStars === 4) {
    delay = 2100;
    packEl.classList.add('lightning-4');
    msgEl.textContent = '⚡ ÉTINCELLE VIOLETTE ! UNE CARTE 4★... ⚡';
    sparkInterval = setInterval(() => spawnSparks(packEl, '#e879f9', 14), 300);
  } else {
    packEl.classList.add('shake');
    msgEl.textContent = 'Ouverture du Vélin...';
  }

  setTimeout(() => {
    clearInterval(sparkInterval);
    packEl.classList.remove('shake', 'lightning-4', 'lightning-5');
    if (maxStars === 5) {
      triggerScreenFlash('flash-gold');
      spawnSparks(packEl, '#fef08a', 42);
    } else if (maxStars === 4) {
      triggerScreenFlash('flash-purple');
      spawnSparks(packEl, '#e879f9', 30);
    }

    msgEl.textContent = maxStars === 5
      ? '🌟 INCROYABLE ! 5★ NATIF OBTENU ! 🌟'
      : maxStars === 4 ? '✨ Superbe 4★ obtenu !' : 'Nouveau Slime ajouté à ta collection !';

    resultsEl.innerHTML = pulls.map(pulled => `
      <div class="card r${pulled.stars}" style="width:180px;">
        <span class="card-elem" style="background:${ELEMENTS[pulled.elem].color};">${ELEMENTS[pulled.elem].name}</span>
        <span class="card-stars">${'★'.repeat(pulled.stars)}</span>
        <div class="card-visual">${renderGemVisual(pulled, false)}</div>
        <div class="card-name">${pulled.name}</div>
        <div class="card-role">${pulled.role}</div>
        ${pulled.stars === 5 ? '<div style="color:var(--gold);font-weight:900;font-size:0.8rem;">✨ 5★ NATIF ! ✨</div>' : ''}
      </div>`).join('');

    isSummoning = false;
  }, delay);
}

// ==========================================
// 7. DECK, COLLECTION, SKILL-UP & ÉVEIL
// ==========================================
function setFilter(elem) {
  currentFilter = elem;
  renderDeckAndCollection();
}

function findSkillUpFood(inst) {
  const fam = getSlimeData(inst.id).family;
  return state.collection.find(c =>
    c.uid !== inst.uid && !state.deck.includes(c.uid) && getSlimeData(c.id).family === fam
  );
}

function skillUpUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || inst.skillLvl >= 5) return;
  const food = findSkillUpFood(inst);
  if (!food) return alert('Aucun doublon de la même famille disponible hors deck !');
  (food.runes || []).forEach(r => { if (r) state.runes.push(r); });
  state.collection = state.collection.filter(c => c.uid !== food.uid);
  inst.skillLvl++;
  saveState();
  renderDeckAndCollection();
}

function awakenUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || inst.awakened) return;
  const data = getSlimeData(inst.id);
  const cost = AWAKEN_COST[data.stars] || 15;
  if ((state.essences[data.elem] || 0) < cost) {
    return alert(`Il te faut ${cost} Essences ${ELEMENTS[data.elem].name}. Farme le Hall correspondant dans Donjons & Éveil !`);
  }
  state.essences[data.elem] -= cost;
  inst.awakened = true;
  triggerScreenFlash('flash-purple');
  saveState();
  renderDeckAndCollection();
}

function toggleDeck(uid) {
  if (state.deck.includes(uid)) {
    state.deck = state.deck.filter(id => id !== uid);
  } else {
    if (state.deck.length >= 5) return alert('Équipe complète (5/5) ! Retire un Slime d’abord.');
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
  inst.xp = 0;
  saveState();
  renderDeckAndCollection();
}

function evolveUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || inst.stars >= 6) return;
  const cost = inst.stars * 200;
  if (state.gold < cost) return;
  state.gold -= cost;
  inst.stars++;
  saveState();
  renderDeckAndCollection();
}

function renderDeckAndCollection() {
  state.deck = state.deck.filter(uid => state.collection.some(c => c.uid === uid));
  document.getElementById('deck-count').textContent = state.deck.length;
  document.getElementById('col-count').textContent = state.collection.length;

  let totalPower = 0;
  state.deck.forEach(uid => {
    const inst = state.collection.find(c => c.uid === uid);
    if (inst) {
      const st = getUnitStats(inst);
      totalPower += Math.round(st.hp * 0.2 + st.atk * 2.5 + st.def * 2 + st.spd * 3);
    }
  });
  document.getElementById('deck-power').textContent = totalPower;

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
          <div style="width:60px;height:60px;">${renderGemVisual(data, inst.awakened)}</div>
          <div style="font-weight:900; margin-top:4px; font-size:0.76rem;">${data.name}</div>
          <div style="font-size:0.72rem;" class="${inst.awakened ? 'stars-awakened' : ''}">Nv.${inst.level} • ${'★'.repeat(inst.stars)}</div>
        </div>`;
    } else {
      slotsEl.innerHTML += `<div class="deck-slot">Slot ${i + 1}<br><span class="muted-sm">Vide</span></div>`;
    }
  }

  const filtered = state.collection.filter(inst => currentFilter === 'all' || getSlimeData(inst.id).elem === currentFilter);
  const sorted = [...filtered].sort((a, b) =>
    b.stars - a.stars || (b.awakened ? 1 : 0) - (a.awakened ? 1 : 0) || b.level - a.level
  );

  document.getElementById('collection-grid').innerHTML = sorted.map(inst => {
    const data = getSlimeData(inst.id);
    const st = getUnitStats(inst);
    const inDeck = state.deck.includes(inst.uid);
    const lvlCost = inst.level * 40;
    const evolveCost = inst.stars * 200;
    const hasFood = inst.skillLvl < 5 && !!findSkillUpFood(inst);
    const awCost = AWAKEN_COST[data.stars] || 15;
    const canAwaken = !inst.awakened && (state.essences[data.elem] || 0) >= awCost;
    const xpPct = Math.min(100, Math.round(((inst.xp || 0) / xpNeededFor(inst.level)) * 100));

    return `
      <div class="card r${data.stars} ${inDeck ? 'in-deck' : ''} ${inst.awakened ? 'awakened' : ''}">
        <span class="card-elem" style="background:${ELEMENTS[data.elem].color};">${ELEMENTS[data.elem].name}</span>
        <span class="card-stars ${inst.awakened ? 'stars-awakened' : ''}">${'★'.repeat(inst.stars)}</span>
        <div class="card-visual">${renderGemVisual(data, inst.awakened)}</div>
        <div class="card-name">${data.name}</div>
        <div class="card-role">${data.role} • Nv.${inst.level} • Skill +${inst.skillLvl}/5</div>
        <div class="xp-mini-bar" title="XP: ${inst.xp || 0}/${xpNeededFor(inst.level)}"><div class="xp-mini-fill" style="width:${xpPct}%"></div></div>
        <div class="card-passive"><b>Passif :</b> ${data.passive.desc}</div>
        <div class="card-stats">
          <div>❤️ ${st.hp}</div><div>⚔️ ${st.atk}</div>
          <div>🛡️ ${st.def}</div><div>⚡ ${st.spd}</div>
        </div>
        <div class="card-actions">
          <button class="btn btn-sm ${inDeck ? 'btn-red' : 'btn-green'}" onclick="toggleDeck('${inst.uid}')">${inDeck ? 'Retirer' : '+ Deck'}</button>
          <button class="btn btn-sm" onclick="levelUp('${inst.uid}')" ${state.gold < lvlCost ? 'disabled' : ''}>+Nv (${lvlCost}🟡)</button>
          ${inst.stars < 6 ? `<button class="btn btn-sm btn-gold" onclick="evolveUnit('${inst.uid}')" ${state.gold < evolveCost ? 'disabled' : ''}>+★ (${evolveCost}🟡)</button>` : ''}
          ${!inst.awakened ? `<button class="btn btn-sm" style="background:#9333ea;" onclick="awakenUnit('${inst.uid}')" ${!canAwaken ? 'disabled' : ''}>✨ Éveil (${awCost})</button>` : ''}
          ${hasFood ? `<button class="btn btn-sm" style="background:#7e22ce;" onclick="skillUpUnit('${inst.uid}')">⚡ Skill-Up</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

// ==========================================
// 8. SYSTÈME DE RUNES (ÉQUIPER / RETIRER / VENDRE)
// ==========================================
function renderRunesTab() {
  if (!selectedRuneSlimeUid && state.collection.length > 0) {
    selectedRuneSlimeUid = state.collection[0].uid;
  }

  document.getElementById('rune-slime-list').innerHTML = state.collection.map(inst => {
    const data = getSlimeData(inst.id);
    return `
      <div class="rune-slime-item ${inst.uid === selectedRuneSlimeUid ? 'selected' : ''}" onclick="selectRuneSlime('${inst.uid}')">
        <div style="width:44px;height:44px;flex-shrink:0;">${renderGemVisual(data, inst.awakened)}</div>
        <div>
          <div style="font-weight:800; font-size:0.84rem;">${data.name}</div>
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
        <div style="color:${rs.color};font-weight:900;">${rs.name}</div>
        <div style="font-weight:800;">+${r.val} ${r.mainStat.toUpperCase()}</div>
        <div class="muted-sm">(Cliquer pour retirer)</div>
      </div>`;
  }).join('');

  const invEl = document.getElementById('rune-inventory');
  invEl.innerHTML = state.runes.length === 0
    ? '<div class="muted-sm">Aucune rune en stock. Farme le Géant ou le Dragon !</div>'
    : state.runes.map(r => {
        const rs = RUNE_SETS[r.set];
        return `
          <div class="rune-card">
            <div>
              <div style="color:${rs.color};font-weight:900;">💎 ${rs.name}</div>
              <div style="font-weight:800;margin:3px 0;">+${r.val} ${r.mainStat.toUpperCase()}</div>
              <div class="muted-sm" style="font-size:0.72rem;">${rs.desc}</div>
            </div>
            <div class="btn-row" style="justify-content:space-between;">
              <button class="btn btn-sm btn-green" onclick="equipRune('${r.rid}')">Équiper</button>
              <button class="btn btn-sm btn-glass" onclick="sellRune('${r.rid}')">+45🟡</button>
            </div>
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
  if (emptyIdx === -1) return alert('Les 4 slots sont pleins !');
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
function sellRune(rid) {
  const rIdx = state.runes.findIndex(r => r.rid === rid);
  if (rIdx === -1) return;
  state.runes.splice(rIdx, 1);
  state.gold += 45;
  saveState();
  renderRunesTab();
}

// ==========================================
// 9. MOTEUR DE COMBAT (CAMPAGNE + DONJONS)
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
  active: false, mode: 'dungeon',
  dungeonId: 'giant', floor: 1,
  zoneId: null, diff: 'normal', stageIdx: 0,
  waves: [], waveIdx: 0,
  allies: [], enemies: [],
  turnUnit: null, targetId: null,
  auto: false, speed: 1, timer: null
};

function getDeckInstances() {
  return state.deck
    .map(uid => state.collection.find(c => c.uid === uid))
    .filter(Boolean);
}

function makeAllyUnit(inst, idx) {
  const data = getSlimeData(inst.id);
  const st = getUnitStats(inst);
  const u = {
    bid: `ally_${idx}`, uid: inst.uid, side: 'ally', name: data.name, elem: data.elem, data,
    awakened: !!inst.awakened, skillLvl: inst.skillLvl || 0, isBoss: false,
    maxHp: st.hp, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd,
    sets: st.sets || [], hitCounter: 0, atb: Math.random() * 12, cds: [0, 0, 0], statuses: {}
  };
  if (data.passive.id === 'tailwind') u.atb += 15;
  if (data.passive.id === 'bubble_shield') u.statuses.immunity = 1;
  return u;
}

function makeEnemyUnit(tpl, idx, scale, spdBonus = 0) {
  return {
    bid: `enemy_${idx}`, side: 'enemy', name: tpl.name, elem: tpl.elem, data: tpl,
    awakened: false, skillLvl: 0, isBoss: !!tpl.isBoss,
    maxHp: Math.round(tpl.hp * scale), hp: Math.round(tpl.hp * scale),
    atk: Math.round(tpl.atk * scale), def: Math.round(tpl.def * scale),
    spd: Math.round(tpl.spd + spdBonus),
    sets: [], hitCounter: 0, atb: Math.random() * 10, cds: [0, 0, 0], statuses: {}
  };
}

function openBattleOverlay(themeElem, title) {
  document.getElementById('battle-overlay').style.display = 'flex';
  document.getElementById('arena-stage').className = `arena-stage theme-${themeElem}`;
  document.getElementById('battle-title').textContent = title;
  document.getElementById('battle-result-box').style.display = 'none';
  document.getElementById('battle-log').innerHTML = '';
}

function exitBattle() {
  clearTimeout(battle.timer);
  battle.active = false;
  loopState.active = false;
  document.getElementById('battle-overlay').style.display = 'none';
  document.getElementById('btn-stop-loop').style.display = 'none';
  refreshCurrentUI();
}

function startCampaignStage(zoneId, diff, stageIdx) {
  const deckInsts = getDeckInstances();
  if (deckInsts.length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');

  loopState.active = false;
  document.getElementById('loop-banner').style.display = 'none';
  document.getElementById('btn-stop-loop').style.display = 'none';

  const zone = CAMPAIGN_ZONES.find(z => z.id === zoneId);
  const stage = zone.stages[stageIdx];
  const scale = stage.scale * STORY_DIFFS[diff].mult;
  const spdBonus = diff === 'hell' ? 12 : diff === 'hard' ? 6 : 0;

  clearTimeout(battle.timer);
  battle = {
    active: true, mode: 'story', zoneId, diff, stageIdx,
    waves: stage.waves.map(w => w.map((tpl, i) => makeEnemyUnit(tpl, i, scale, spdBonus))),
    waveIdx: 0,
    allies: deckInsts.map((inst, i) => makeAllyUnit(inst, i)),
    enemies: [], turnUnit: null, targetId: null,
    auto: battle.auto, speed: battle.speed, timer: null
  };

  openBattleOverlay(zone.elem, `${stage.name} (${STORY_DIFFS[diff].label})`);
  loadCurrentWave();
  nextTurn();
}

function startDungeonBattle(dungeonId, loopCount = 1) {
  const deckInsts = getDeckInstances();
  if (deckInsts.length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');
  const floorEl = document.getElementById('floor_' + dungeonId);
  const floor = floorEl ? (parseInt(floorEl.value, 10) || 1) : 1;

  if (loopCount > 1) {
    loopState = { active: true, current: 1, total: loopCount, wins: 0, gold: 0, loot: 0 };
    battle.auto = true;
    document.getElementById('btn-auto').textContent = '🤖 Auto : ON';
    document.getElementById('btn-stop-loop').style.display = 'inline-block';
  } else {
    loopState.active = false;
    document.getElementById('loop-banner').style.display = 'none';
    document.getElementById('btn-stop-loop').style.display = 'none';
  }

  launchDungeonFight(dungeonId, floor);
}

function launchDungeonFight(dungeonId, floor) {
  clearTimeout(battle.timer);
  const deckInsts = getDeckInstances();
  const d = DUNGEONS[dungeonId];
  const scale = 1 + (floor - 1) * 0.28;

  const w1 = d.wave1.map((t, i) => makeEnemyUnit(t, i, scale * 0.85, floor * 2));
  const w2 = d.wave2.map((t, i) => makeEnemyUnit(t, i, scale * 0.95, floor * 2));
  const w3 = [d.crystals[0], d.boss, d.crystals[1]].map((t, i) => makeEnemyUnit(t, i, scale, floor * 2));

  battle = {
    active: true, mode: 'dungeon', dungeonId, floor,
    waves: [w1, w2, w3], waveIdx: 0,
    allies: deckInsts.map((inst, i) => makeAllyUnit(inst, i)),
    enemies: [], turnUnit: null, targetId: null,
    auto: battle.auto, speed: battle.speed, timer: null
  };

  openBattleOverlay(d.elem, `${d.name} — Étage B${floor}`);
  updateLoopBanner();
  loadCurrentWave();
  nextTurn();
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

function loadCurrentWave() {
  battle.enemies = battle.waves[battle.waveIdx];
  const boss = battle.enemies.find(e => e.isBoss);
  battle.targetId = boss ? boss.bid : battle.enemies[0].bid;
  battle.allies.forEach(a => { if (a.hp > 0) a.atb = Math.min(45, a.atb + 15); });

  const total = battle.waves.length;
  const isFinal = battle.waveIdx === total - 1;
  document.getElementById('wave-badge').textContent = isFinal ? `VAGUE ${total}/${total} — BOSS` : `VAGUE ${battle.waveIdx + 1}/${total}`;
  logMsg(isFinal ? '🔥 Vague finale ! En garde !' : `⚔️ Vague ${battle.waveIdx + 1}/${total}`);
  renderArena();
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
  battle.speed = battle.speed === 1 ? 2 : battle.speed === 2 ? 3 : 1;
  document.getElementById('btn-speed').textContent = `⏩ x${battle.speed}`;
}

function spawnFloatText(bid, text, cls = 'ft-dmg') {
  const el = document.getElementById('fighter_' + bid);
  if (!el) return;
  const r = el.getBoundingClientRect();
  const div = document.createElement('div');
  div.className = `float-txt ${cls}`;
  div.textContent = text;
  div.style.left = (r.left + r.width / 2 + (Math.random() * 24 - 12)) + 'px';
  div.style.top = (r.top + 14) + 'px';
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 960);
}

function triggerFighterAnim(bid, cls) {
  const el = document.getElementById('fighter_' + bid);
  if (!el) return;
  el.classList.remove('anim-lunge-right', 'anim-lunge-left', 'anim-hit');
  void el.offsetWidth;
  el.classList.add(cls);
}

function nextTurn(forcedActor = null) {
  if (!battle.active) return;
  const aliveAllies = battle.allies.filter(u => u.hp > 0);
  const aliveEnemies = battle.enemies.filter(u => u.hp > 0);

  if (aliveAllies.length === 0) return endBattle(false);
  if (aliveEnemies.length === 0) {
    if (battle.waveIdx < battle.waves.length - 1) {
      document.getElementById('battle-status').textContent = '✅ Vague nettoyée ! Avancée...';
      battle.waveIdx++;
      battle.timer = setTimeout(() => { loadCurrentWave(); nextTurn(); }, 750 / battle.speed);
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
        u.atb += Math.max(1, u.spd * (u.statuses.spdUp ? 1.3 : 1)) * 0.08;
      });
      ready = allAlive.filter(u => u.atb >= 100);
    }
    ready.sort((a, b) => b.atb - a.atb);
    actor = ready[0];
    actor.atb = 0;
  }

  battle.turnUnit = actor;
  actor.cds = actor.cds.map(c => Math.max(0, c - 1));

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
    battle.timer = setTimeout(() => nextTurn(), 480 / battle.speed);
    return;
  }

  if (actor.side === 'enemy' || battle.auto) {
    battle.timer = setTimeout(() => runAI(actor), 400 / battle.speed);
  } else {
    document.getElementById('battle-status').textContent = `⚔️ C'est au tour de ${actor.name} !`;
  }
}

function runAI(actor) {
  if (!battle.active || battle.turnUnit !== actor) return;
  const skillIdx = actor.cds[2] === 0 ? 2 : actor.cds[1] === 0 ? 1 : 0;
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
  if (!battle.active) return;
  const skill = actor.data.skills[skillIdx];
  const skillPowerMult = 1 + (actor.skillLvl || 0) * 0.10;
  actor.cds[skillIdx] = Math.max(0, skill.cd - (skillIdx === 2 && actor.skillLvl >= 5 ? 1 : 0));

  const allies = (actor.side === 'ally' ? battle.allies : battle.enemies).filter(u => u.hp > 0);
  const enemies = (actor.side === 'ally' ? battle.enemies : battle.allies).filter(u => u.hp > 0);
  logMsg(`▶ ${actor.name} : [${skill.name}]`);

  triggerFighterAnim(actor.bid, actor.side === 'ally' ? 'anim-lunge-right' : 'anim-lunge-left');

  if (skill.type === 'allies') {
    allies.forEach(a => {
      if (skill.cleanse) {
        Object.keys(a.statuses).forEach(k => {
          if (STATUS_INFO[k]?.type === 'debuff') delete a.statuses[k];
        });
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
    if (skill.teamBuff) allies.forEach(a => { a.statuses[skill.teamBuff.id] = skill.teamBuff.dur; });

    targets.forEach(t => {
      if (!t || t.hp <= 0) return;
      if (skill.strip) {
        Object.keys(t.statuses).forEach(k => {
          if (STATUS_INFO[k]?.type === 'buff') delete t.statuses[k];
        });
      }

      let atkVal = actor.atk * (actor.statuses.atkUp ? 1.5 : 1.0);
      if (actor.data.passive.id === 'solar_burn' && actor.hp > actor.maxHp * 0.5) atkVal *= 1.15;

      const defVal = t.def * (t.statuses.defBreak ? 0.3 : 1.0);
      const elemMult = ELEMENTS[actor.elem].beats === t.elem ? 1.2 : (ELEMENTS[t.elem].beats === actor.elem ? 0.85 : 1.0);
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
      logMsg(`   💥 ${t.name} -${finalDmg}${isCrit ? ' CRIT' : ''}${t.hp === 0 ? ' ☠️' : ''}`);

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

  battle.timer = setTimeout(() => {
    if (!battle.active) return;
    renderArena();
    if (actor.hp > 0 && actor.sets.includes('violent') && Math.random() < 0.22) {
      spawnFloatText(actor.bid, 'VIOLENT!', 'ft-crit');
      logMsg(`   🔥 [VIOLENT] ${actor.name} rejoue !`);
      battle.timer = setTimeout(() => nextTurn(actor), 420 / battle.speed);
      return;
    }
    battle.timer = setTimeout(() => nextTurn(), 390 / battle.speed);
  }, 240 / battle.speed);
}

function tickStatuses(unit) {
  Object.keys(unit.statuses).forEach(k => {
    unit.statuses[k]--;
    if (unit.statuses[k] <= 0) delete unit.statuses[k];
  });
}

function grantBattleXP(xpAmount) {
  let lvlUps = 0;
  battle.allies.forEach(u => {
    const inst = state.collection.find(c => c.uid === u.uid);
    if (!inst) return;
    inst.xp = (inst.xp || 0) + xpAmount;
    while (inst.xp >= xpNeededFor(inst.level)) {
      inst.xp -= xpNeededFor(inst.level);
      inst.level++;
      lvlUps++;
    }
  });
  return lvlUps;
}

function endBattle(win) {
  battle.active = false;
  battle.turnUnit = null;
  const chips = [];
  let goldGain = 0;
  let lootCount = 0;

  if (win) {
    if (battle.mode === 'story') {
      const zone = CAMPAIGN_ZONES.find(z => z.id === battle.zoneId);
      const stage = zone.stages[battle.stageIdx];
      const key = `${battle.diff}_${zone.id}_${stage.id}`;
      const isFirst = !state.storyCleared[key];
      const dCfg = STORY_DIFFS[battle.diff];

      goldGain = Math.round(70 * stage.scale * dCfg.goldMult);
      state.gold += goldGain;
      chips.push(`🟡 +${goldGain} Gelée`);

      const xpGain = Math.round(45 * stage.scale * dCfg.goldMult);
      const ups = grantBattleXP(xpGain);
      chips.push(`⭐ +${xpGain} XP${ups ? ` (${ups} Level Up !)` : ''}`);

      if (isFirst) {
        state.storyCleared[key] = true;
        const rew = getStoryFirstReward(stage, battle.diff);
        state.gold += rew.gold;
        if (rew.boosters) {
          state.boosters += rew.boosters;
          chips.push(`🎴 +${rew.boosters} Vélin (1ère victoire !)`);
        }
        if (rew.ldBoosters) {
          state.ldBoosters += rew.ldBoosters;
          chips.push(`☯️ +${rew.ldBoosters} L&D (1ère victoire !)`);
        }
        chips.push(`🎁 Bonus +${rew.gold}🟡`);
      } else if (Math.random() < 0.20) {
        state.boosters++;
        chips.push('🎴 +1 Vélin (Drop chanceux !)');
      }
    } else {
      const d = DUNGEONS[battle.dungeonId];
      goldGain = 85 + battle.floor * 35;
      state.gold += goldGain;
      chips.push(`🟡 +${goldGain} Gelée`);

      const xpGain = 35 + battle.floor * 15;
      const ups = grantBattleXP(xpGain);
      chips.push(`⭐ +${xpGain} XP${ups ? ` (${ups} Level Up !)` : ''}`);

      if (battle.floor === (state.dungeonProgress[battle.dungeonId] || 1) && battle.floor < 10) {
        state.dungeonProgress[battle.dungeonId]++;
        chips.push(`🔓 Étage B${battle.floor + 1} débloqué !`);
      }

      if (d.essenceDrop) {
        const qty = 2 + Math.floor(battle.floor * 0.95);
        state.essences[d.essenceDrop] = (state.essences[d.essenceDrop] || 0) + qty;
        chips.push(`✨ +${qty} Essences ${ELEMENTS[d.essenceDrop].name}`);
        lootCount = qty;
      } else if (Math.random() < (0.75 + battle.floor * 0.025)) {
        const dropSet = d.drops[Math.floor(Math.random() * d.drops.length)];
        const r = createRune(dropSet);
        r.val = Math.round(r.val * (1 + (battle.floor - 1) * 0.12));
        state.runes.push(r);
        chips.push(`💎 Rune ${RUNE_SETS[r.set].name} (+${r.val} ${r.mainStat.toUpperCase()})`);
        lootCount = 1;
      }
    }

    if (loopState.active) {
      loopState.wins++;
      loopState.gold += goldGain;
      loopState.loot += lootCount;
    }
  }

  saveState();
  renderArena();

  if (loopState.active) {
    updateLoopBanner();
    if (loopState.current < loopState.total) {
      loopState.current++;
      battle.timer = setTimeout(() => {
        updateLoopBanner();
        launchDungeonFight(battle.dungeonId, battle.floor);
      }, 1050 / battle.speed);
      return;
    }
    loopState.active = false;
    document.getElementById('btn-stop-loop').style.display = 'none';
    document.getElementById('loop-banner').textContent =
      `✅ LOOP TERMINÉE (${loopState.wins}/${loopState.total} victoires) — Total : +${loopState.gold}🟡 et +${loopState.loot} drops !`;
  }

  const box = document.getElementById('battle-result-box');
  document.getElementById('result-title').textContent = win ? '🏆 VICTOIRE !' : '💀 DÉFAITE';
  document.getElementById('result-rewards').innerHTML = win
    ? chips.map(c => `<span class="reward-chip">${c}</span>`).join('')
    : '<span class="reward-chip">Astuce : Ouvre tes Vélins, équipe des Runes ou monte tes Slimes de niveau !</span>';

  let actionsHtml = '';
  if (battle.mode === 'story') {
    actionsHtml += `<button class="btn btn-gold" onclick="startCampaignStage('${battle.zoneId}', '${battle.diff}', ${battle.stageIdx})">🔁 Rejouer</button>`;
    const zone = CAMPAIGN_ZONES.find(z => z.id === battle.zoneId);
    if (win && battle.stageIdx < zone.stages.length - 1) {
      actionsHtml += `<button class="btn btn-green" onclick="startCampaignStage('${battle.zoneId}', '${battle.diff}', ${battle.stageIdx + 1})">➡️ Niveau suivant</button>`;
    }
  } else {
    actionsHtml += `<button class="btn btn-gold" onclick="launchDungeonFight('${battle.dungeonId}', ${battle.floor})">🔁 Rejouer B${battle.floor}</button>`;
  }
  actionsHtml += `<button class="btn btn-glass" onclick="exitBattle()">🗺️ Retour</button>`;
  document.getElementById('result-actions').innerHTML = actionsHtml;
  box.style.display = 'block';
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
    titleEl.textContent = battle.active ? `Tour ennemi : ${actor?.name || '...'}` : 'Combat terminé';
    passiveEl.textContent = '';
    skillsGrid.innerHTML = '';
    return;
  }

  titleEl.textContent = `${actor.name} (Skill +${actor.skillLvl})`;
  passiveEl.textContent = `Passif : ${actor.data.passive.desc}`;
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

// ==========================================
// 10. INITIALISATION
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  state = loadState();
  saveState();
  renderStoryTab();
});
