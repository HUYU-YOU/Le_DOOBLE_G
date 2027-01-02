// ==========================================
// 1. ANIMATION PARAMÈTRES (HUB FUSLIME / SLIME CLICKER)
// ==========================================
const animFrames = ['../img/settings1.png', '../img/settings2.png', '../img/settings3.png', '../img/settings5.png'];
let hoverInterval = null;
let currentFrame = 0;

function startSettingsAnim() {
  const img = document.getElementById('settings-btn-img');
  if (hoverInterval || !img) return;
  currentFrame = 0;
  img.src = animFrames[currentFrame];
  hoverInterval = setInterval(() => {
    currentFrame = (currentFrame + 1) % animFrames.length;
    img.src = animFrames[currentFrame];
  }, 100);
}

function stopSettingsAnim() {
  clearInterval(hoverInterval);
  hoverInterval = null;
  const img = document.getElementById('settings-btn-img');
  if (img && !img.src.includes('settings4.png')) img.src = '../img/setting.png';
}

function clickSettingsAnim() {
  clearInterval(hoverInterval);
  hoverInterval = null;
  const img = document.getElementById('settings-btn-img');
  if (img) img.src = '../img/settings4.png';
  toggleSettings();
  setTimeout(() => {
    if (img) img.src = '../img/setting.png';
  }, 300);
}

function toggleSettings() {
  const modal = document.getElementById('settings-modal');
  modal.classList.toggle('show');
  if (modal.classList.contains('show')) updateSettingsUI();
}

// ==========================================
// 2. PARAMÈTRES UTILISATEUR & WEB AUDIO API
// ==========================================
let userSettings = { sound: true, floatingText: true };
try {
  const savedSettings = localStorage.getItem('slimeTacticsSettings');
  if (savedSettings) userSettings = { ...userSettings, ...JSON.parse(savedSettings) };
} catch {}

function saveSettings() {
  try { localStorage.setItem('slimeTacticsSettings', JSON.stringify(userSettings)); } catch {}
}

function toggleSoundSetting() {
  userSettings.sound = !userSettings.sound;
  saveSettings();
  updateSettingsUI();
  if (userSettings.sound) playSound('click');
}

function toggleFloatSetting() {
  userSettings.floatingText = !userSettings.floatingText;
  saveSettings();
  updateSettingsUI();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
  else document.exitFullscreen().catch(() => {});
}
document.addEventListener('fullscreenchange', updateSettingsUI);

function updateSettingsUI() {
  const btnSound = document.getElementById('btn-toggle-sound');
  const btnFloat = document.getElementById('btn-toggle-float');
  const btnFs = document.getElementById('btn-toggle-fs');
  const statsEl = document.getElementById('settings-stats');

  if (btnSound) {
    btnSound.classList.toggle('active', userSettings.sound);
    btnSound.innerText = userSettings.sound ? 'Activé' : 'Désactivé';
  }
  if (btnFloat) {
    btnFloat.classList.toggle('active', userSettings.floatingText);
    btnFloat.innerText = userSettings.floatingText ? 'Activé' : 'Désactivé';
  }
  if (btnFs) {
    const isFs = !!document.fullscreenElement;
    btnFs.classList.toggle('active', isFs);
    btnFs.innerText = isFs ? 'Activé' : 'Désactivé';
  }
  if (statsEl && state) {
    const ownedCount = getSlidexOwnedCount();
    statsEl.innerText = `Invocations : ${state.totalSummons || 0} • Victoires : ${state.totalWins || 0} • Slidex : ${ownedCount}/${SLIME_DB.length}`;
  }
}

let audioCtx = null;
try {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) audioCtx = new AC();
} catch {}

// Un seul bruitage à la fois, par priorité (victoire, invocation, critique > soin, coup, récompense > clic).
// Un son plus prioritaire encore en cours n'est pas coupé ; sinon le nouveau remplace l'ancien, en fondu (sans clic).
const SFX_PRIORITE = { win: 3, summon5: 3, summon4: 3, crit: 3, reward: 2, heal: 2, hit: 2, click: 1 };
let sfxSortie = null, sfxPrio = 0, sfxFin = 0;
function playSound(type) {
  if (!userSettings.sound || !audioCtx) return;
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    const prio = SFX_PRIORITE[type] || 1;
    if (sfxFin > now && prio < sfxPrio) return; // un son plus prioritaire est encore en cours
    if (sfxSortie) { // le nouveau son remplace l'ancien : fondu rapide, puis déconnexion
      const vieux = sfxSortie;
      vieux.gain.setTargetAtTime(0.0001, now, 0.01);
      setTimeout(() => vieux.disconnect(), 80);
    }
    const sortie = audioCtx.createGain();
    sortie.connect(audioCtx.destination);
    sfxSortie = sortie; sfxPrio = prio; sfxFin = now;
    const tone = (f1, f2, dur, oscType = 'sine', vol = 0.07, delay = 0) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = oscType;
      osc.connect(gain);
      gain.connect(sortie);
      sfxFin = Math.max(sfxFin, now + delay + dur);
      osc.frequency.setValueAtTime(f1, now + delay);
      osc.frequency.exponentialRampToValueAtTime(f2, now + delay + dur);
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(vol, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    };

    if (type === 'click') tone(420, 560, 0.06, 'sine', 0.05);
    else if (type === 'hit') tone(220, 120, 0.09, 'triangle', 0.06);
    else if (type === 'crit') { tone(560, 980, 0.12, 'triangle', 0.09); tone(820, 1260, 0.12, 'sine', 0.06, 0.04); }
    else if (type === 'heal') tone(440, 680, 0.16, 'sine', 0.06);
    else if (type === 'summon4') { tone(523, 659, 0.15, 'triangle', 0.09, 0); tone(784, 1046, 0.24, 'triangle', 0.09, 0.1); }
    else if (type === 'summon5' || type === 'win') {
      tone(523, 523, 0.11, 'triangle', 0.09, 0);
      tone(659, 659, 0.11, 'triangle', 0.09, 0.09);
      tone(784, 1046, 0.26, 'triangle', 0.11, 0.18);
    } else if (type === 'reward') { tone(600, 900, 0.1, 'sine', 0.07, 0); tone(900, 1200, 0.16, 'triangle', 0.08, 0.07); }
  } catch {}
}

function showToast(icon, title, text) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<div style="font-size:2rem;">${icon}</div><div><h4>${title}</h4><p>${text}</p></div>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4800);
}

// ==========================================
// 3. ÉTAT DU JOUEUR & SAUVEGARDE
// ==========================================
const MODE_DIFF_MULT = {
  story:   { normal: 1.6, hard: 3.3, hell: 9.5 },
  dungeon: 3.0,
  tower:   3.0
};
const BOSS_ROOM_MULT = {
  story:   { normal: 1.8, hard: 3.5, hell: 10 },
  dungeon: 3.0,
  tower:   3.0
};
const ENEMY_SPD_MULT = {
  normal: 1.15,
  hard:   2.55,
  hell:   3.35
};
const AUTO_DIFF_MULT = 2.; // Malus lourd si le combat démarre en Auto
// Tous les soins du combat (compétences, Aura Vitale, régénération, vol de vie), ennemis comme alliés : ×0,9 (−10 %).
const SOIN_MULT = 0.9;
let state = null;
let selectedRuneSlimeUid = null;
let runeListOpen = true; // liste des slimes de l'onglet Runes : dépliée ou repliée
let currentFilter = 'all';
let currentSlidexFilter = 'all';
let currentStoryDiff = 'normal';
let isSummoning = false;
let activeTab = 'story';

function makeId(prefix) {
  return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
}

function createRune(forceSet = null, forceStat = null, forceVal = null, rar = 'commune') {
  const sets = Object.keys(RUNE_SETS);
  const set = forceSet || sets[Math.floor(Math.random() * sets.length)];
  const stats = ['hp', 'atk', 'def', 'spd'];
  const mainStat = forceStat || stats[Math.floor(Math.random() * stats.length)];
  const R = RUNE_RARITY[rar] || RUNE_RARITY.commune;
  const baseVals = { hp: 115, atk: 17, def: 15, spd: 7 };
  const val = forceVal || Math.round(baseVals[mainStat] * (0.88 + Math.random() * 0.45) * R.mainMult);
  return { rid: makeId('r'), set, mainStat, val, lvl: 0, rar: RUNE_RARITY[rar] ? rar : 'commune', subs: rollRuneSubs(mainStat, R.subs) };
}
// Sous-stats : n stats distinctes, jamais celle du stat principal.
function rollRuneSubs(mainStat, n) {
  const pool = Object.keys(RUNE_SUBS).filter(k => k !== mainStat);
  const subs = [];
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    const d = RUNE_SUBS[k];
    subs.push({ k, v: d.min + Math.floor(Math.random() * (d.max - d.min + 1)) });
  }
  return subs;
}
// Rareté d'un drop : plus l'étage est haut, plus les raretés hautes deviennent probables.
function rollRuneRarity(floor = 1) {
  const f = Math.max(0, floor - 1);
  const w = { commune: Math.max(15, 70 - 5 * f), rare: 22 + 3 * f, epique: 7 + 2 * f, legendaire: 1 + 0.5 * f };
  let x = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const k of Object.keys(w)) { x -= w[k]; if (x < 0) return k; }
  return 'commune';
}
// Anciennes runes (d'avant les raretés) : commune, sans sous-stat, niveau 0 si absent.
function normaliseRune(r) {
  if (typeof r.lvl !== 'number') r.lvl = 0;
  if (!RUNE_RARITY[r.rar]) r.rar = 'commune';
  if (!Array.isArray(r.subs)) r.subs = [];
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
    boosters: 10,      // 10 Vélins Mystiques offerts au démarrage
    fireScrolls: 0,
    waterScrolls: 0,
    windScrolls: 0,
    ldBoosters: 1,     // + 1 Vélin Noir & Blanc offert
    legendScrolls: 0,
    ldPieces: 0,
    legendPieces: 0,
    royalJelly: 1,     // 1 Gelée Royale offerte
    xpPotion: 2,       // 2 Potions d'XP offertes
    pouss: { petite: { fire: 0, water: 0, wind: 0, light: 0, dark: 0 }, grosse: { fire: 0, water: 0, wind: 0, light: 0, dark: 0 } }, // Poussières d'étoile par élément (Halls)
    pity5: 0,
    achatsPartie: 0,   // achats à la boutique dans cette partie : un seul, ensuite la boutique ferme
    totalSummons: 0,
    totalWins: 0,
    maxRuneLvl: 0,
    towerMaxCleared: 0,
    essences: { fire: 0, water: 0, wind: 0, light: 0, dark: 0 },
    storyCleared: {},
    missionsClaimed: {},
    slidexClaimed: {},
    slidexOwned: [...starterIds],
    dungeonProgress: {
      giant: 1, dragon: 1,
      hall_fire: 1, hall_water: 1, hall_wind: 1, hall_light: 1, hall_dark: 1
    },
    runeFirstClears: {},
    dungeonFloor10Cleared: {},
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
  const num = (v, fb = 0) => Number.isFinite(v) ? v : fb;
  s.gold = num(s.gold, 800);
  s.boosters = num(s.boosters, 10);
  s.fireScrolls = num(s.fireScrolls, 0);
  s.waterScrolls = num(s.waterScrolls, 0);
  s.windScrolls = num(s.windScrolls, 0);
  s.ldBoosters = num(s.ldBoosters, 1);
  s.legendScrolls = num(s.legendScrolls, 0);
  s.ldPieces = num(s.ldPieces, 0);
  s.legendPieces = num(s.legendPieces, 0);
  s.royalJelly = num(s.royalJelly, 1);
  s.xpPotion = num(s.xpPotion, 2);
  // Poussières d'étoile par élément (petite / grosse). Les anciennes poussières, sans élément, sont réparties à parts égales.
  const ELEMS_POUSS = ['fire', 'water', 'wind', 'light', 'dark'];
  const parElem = (src, legacy) => Object.fromEntries(ELEMS_POUSS.map(k => [k, num((src || {})[k], 0) + legacy]));
  const partP = Number.isFinite(s.dust) ? Math.floor(s.dust / ELEMS_POUSS.length) : 0;
  const partG = Number.isFinite(s.dustGrosse) ? Math.floor(s.dustGrosse / ELEMS_POUSS.length) : 0;
  s.pouss = { petite: parElem((s.pouss || {}).petite, partP), grosse: parElem((s.pouss || {}).grosse, partG) };
  delete s.dust;
  delete s.dustGrosse;
  s.pity5 = num(s.pity5, 0);
  s.achatsPartie = num(s.achatsPartie, 0);
  s.totalSummons = num(s.totalSummons, 0);
  s.totalWins = num(s.totalWins, 0);
  s.maxRuneLvl = num(s.maxRuneLvl, 0);
  s.towerMaxCleared = num(s.towerMaxCleared, 0);
  s.essences = Object.assign({ fire: 0, water: 0, wind: 0, light: 0, dark: 0 }, s.essences || {});
  s.storyCleared = s.storyCleared || {};
  s.missionsClaimed = s.missionsClaimed || {};
  s.slidexClaimed = s.slidexClaimed || {};
  s.dungeonProgress = Object.assign(
    { giant: 1, dragon: 1, hall_fire: 1, hall_water: 1, hall_wind: 1, hall_light: 1, hall_dark: 1 },
    s.dungeonProgress || {}
  );
  // Étages de donjon de runes déjà franchis (la 1re victoire d'un étage donne une rune garantie).
  // Migration : dans une ancienne sauvegarde, les étages déjà débloqués comptent comme franchis.
  if (!s.runeFirstClears || typeof s.runeFirstClears !== 'object') {
    s.runeFirstClears = {};
    ['giant', 'dragon'].forEach(d => {
      for (let f = 1; f < (s.dungeonProgress[d] || 1); f++) s.runeFirstClears[`${d}_${f}`] = true;
    });
  }
  // Donjons franchis à l'étage B10 (Halls, Géant, Dragon) : mission « Maître des Donjons ».
  // Migration : le Géant et le Dragon déjà franchis à B10 (runeFirstClears) sont repris. Les Halls ne gardaient pas de trace.
  s.dungeonFloor10Cleared = Object.assign({}, s.dungeonFloor10Cleared || {});
  ['giant', 'dragon'].forEach(d => {
    if (s.runeFirstClears[`${d}_10`]) s.dungeonFloor10Cleared[d] = true;
  });
  if (!Array.isArray(s.runes)) s.runes = [];
  s.runes.forEach(normaliseRune);

  const ownedSet = new Set(Array.isArray(s.slidexOwned) ? s.slidexOwned : []);
  s.collection.forEach(c => {
    if (!Array.isArray(c.runes)) c.runes = [null, null, null, null];
    c.runes.forEach(r => { if (r) normaliseRune(r); });
    if (typeof c.skillLvl !== 'number') c.skillLvl = 0;
    if (typeof c.awakened !== 'boolean') c.awakened = false;
    if (typeof c.xp !== 'number') c.xp = 0;
    if (c.id) ownedSet.add(c.id);
  });
  s.slidexOwned = Array.from(ownedSet);
  s.deck = (s.deck || []).filter(uid => s.collection.some(c => c.uid === uid));
  if (s.deck.length === 0) s.deck = s.collection.slice(0, 5).map(c => c.uid);
  return s;
}

const SAVE_KEY = 'slime_tactics_v5_save';

function loadState() {
  try {
    const data = window.SlimeSave
      ? window.SlimeSave.load()
      : JSON.parse(localStorage.getItem(SAVE_KEY));
    if (data) return sanitizeState(data);
  } catch (e) {
    console.error('Erreur de chargement :', e);
  }
  return defaultState();
}

function saveState() {
  if (!state) return;

  let savedViaHelper = false;
  if (window.SlimeSave && typeof window.SlimeSave.save === 'function') {
    try {
      savedViaHelper = !!window.SlimeSave.save(state);
    } catch (e) {
      console.warn('Erreur SlimeSave:', e);
    }
  }

  if (!savedViaHelper) {
    try {
      const payload = JSON.stringify(state);
      localStorage.setItem(SAVE_KEY, payload);
      localStorage.setItem(SAVE_KEY + '_backup', payload);
      try {
        window.name = 'SLIME_TACTICS_SAVE_V5:' + payload;
      } catch (_) {}
      const badge = document.getElementById('save-indicator');
      if (badge) {
        badge.textContent = '✓ Sauvegardé';
        badge.style.opacity = '1';
      }
    } catch (e) {
      console.warn('Erreur sauvegarde:', e);
    }
  }

  if (typeof updateHeader === 'function') {
    updateHeader();
  }
}

function manualSave() {
  saveState();
  playSound('click');
  showToast('💾', 'Sauvegardé', 'Ta partie a bien été enregistrée.');
}

function exportSaveCode() {
  saveState();
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  const box = document.getElementById('save-code-box');
  box.value = code;
  box.select();
  navigator.clipboard?.writeText(code).catch(() => {});
  showToast('📤', 'Export réussi', 'Code copié dans le presse-papiers.');
}

function importSaveCode() {
  const code = document.getElementById('save-code-box').value.trim();
  if (!code) return alert('Colle un code de sauvegarde d’abord.');
  try {
    const decoded = JSON.parse(decodeURIComponent(escape(atob(code))));
    state = sanitizeState(decoded);
    saveState();
    toggleSettings();
    refreshCurrentUI();
    showToast('📥', 'Import réussi', 'Sauvegarde restaurée !');
  } catch { alert('Code de sauvegarde invalide.'); }
}

function resetSaveConfirm() {
  if (!confirm('Recommencer une nouvelle partie à zéro (10 Vélins Mystiques + 1 L&D offerts) ?')) return;
  if (window.SlimeSave && typeof window.SlimeSave.clearAll === 'function') {
    window.SlimeSave.clearAll();
  }
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_KEY + '_backup');
  } catch (_) {}
  state = defaultState();
  selectedRuneSlimeUid = null;
  saveState();
  toggleSettings();
  refreshCurrentUI();
  showToast('🧪', 'Nouvelle partie', '10 Vélins Mystiques et 1 L&D t’attendent !');
}

window.addEventListener('beforeunload', () => { if (state) saveState(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state) saveState(); });

function getSlimeData(id) { return SLIME_DB.find(s => s.id === id) || SLIME_DB[0]; }
function xpNeededFor(lvl) { return lvl * 100; }
// Niveau max d'un slime, selon ses étoiles actuelles (voir SLIME_LEVEL_CAP_PAR_ETOILE dans data.js).
function getSlimeLevelCap(inst) {
  const etoiles = inst.stars || getSlimeData(inst.id).stars;
  return SLIME_LEVEL_CAP_PAR_ETOILE[etoiles] || SLIME_LEVEL_CAP;
}
// Ajoute de l'XP sans dépasser le niveau max : l'XP gagnée au niveau max est perdue.
function addSlimeXp(inst, amount) {
  const cap = getSlimeLevelCap(inst);
  if (inst.level >= cap) { inst.xp = 0; return 0; }
  inst.xp = (inst.xp || 0) + amount;
  let ups = 0;
  while (inst.level < cap && inst.xp >= xpNeededFor(inst.level)) {
    inst.xp -= xpNeededFor(inst.level);
    inst.level++;
    ups++;
  }
  if (inst.level >= cap) inst.xp = 0;
  return ups;
}

function registerSlidexOwned(id) {
  if (!state.slidexOwned.includes(id)) {
    state.slidexOwned.push(id);
    return true;
  }
  return false;
}
function getSlidexOwnedCount() { return (state.slidexOwned || []).length; }

function grantRewardBundle(rew) {
  const chips = [];
  if (!rew) return chips;
  if (rew.gold) { state.gold += rew.gold; chips.push(`🟡 +${rew.gold}`); }
  if (rew.boosters) { state.boosters += rew.boosters; chips.push(`🎴 +${rew.boosters} Mystique`); }
  if (rew.fireScrolls) { state.fireScrolls += rew.fireScrolls; chips.push(`🔥 +${rew.fireScrolls} Feu`); }
  if (rew.waterScrolls) { state.waterScrolls += rew.waterScrolls; chips.push(`💧 +${rew.waterScrolls} Eau`); }
  if (rew.windScrolls) { state.windScrolls += rew.windScrolls; chips.push(`🍃 +${rew.windScrolls} Vent`); }
  if (rew.ldBoosters) { state.ldBoosters += rew.ldBoosters; chips.push(`☯️ +${rew.ldBoosters} L&D`); }
  if (rew.legendScrolls) { state.legendScrolls += rew.legendScrolls; chips.push(`🌟 +${rew.legendScrolls} Légendaire`); }
  if (rew.ldPieces) { state.ldPieces += rew.ldPieces; chips.push(`☯️ +${rew.ldPieces} frag. L&D`); }
  if (rew.legendPieces) { state.legendPieces += rew.legendPieces; chips.push(`🌟 +${rew.legendPieces} frag. Lég.`); }
  if (rew.royalJelly) { state.royalJelly += rew.royalJelly; chips.push(`👑 +${rew.royalJelly} Gelée Royale`); }
  if (rew.xpPotion) { state.xpPotion += rew.xpPotion; chips.push(`🧪 +${rew.xpPotion} Potion XP`); }
  return chips;
}

function formatRewardLabel(rew) {
  const parts = [];
  if (rew.gold) parts.push(`🟡+${rew.gold}`);
  if (rew.boosters) parts.push(`🎴+${rew.boosters}`);
  if (rew.fireScrolls) parts.push(`🔥+${rew.fireScrolls}`);
  if (rew.waterScrolls) parts.push(`💧+${rew.waterScrolls}`);
  if (rew.windScrolls) parts.push(`🍃+${rew.windScrolls}`);
  if (rew.ldBoosters) parts.push(`☯️+${rew.ldBoosters}`);
  if (rew.legendScrolls) parts.push(`🌟+${rew.legendScrolls}`);
  if (rew.ldPieces) parts.push(`☯️${rew.ldPieces}f`);
  if (rew.legendPieces) parts.push(`🌟${rew.legendPieces}f`);
  if (rew.royalJelly) parts.push(`👑+${rew.royalJelly}`);
  if (rew.xpPotion) parts.push(`🧪+${rew.xpPotion}`);
  return parts.join(' • ');
}

function getActiveSets(inst) {
  const counts = {};
  (inst.runes || []).forEach(r => { if (r) counts[r.set] = (counts[r.set] || 0) + 1; });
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

  let crit = 0;
  (inst.runes || []).forEach(r => {
    if (!r) return;
    if (r.mainStat === 'hp') hp += r.val;
    if (r.mainStat === 'atk') atk += r.val;
    if (r.mainStat === 'def') def += r.val;
    if (r.mainStat === 'spd') spd += r.val;
    (r.subs || []).forEach(s => {
      if (s.k === 'hp') hp += s.v;
      else if (s.k === 'atk') atk += s.v;
      else if (s.k === 'def') def += s.v;
      else if (s.k === 'spd') spd += s.v;
      else if (s.k === 'crit') crit += s.v;
    });
  });

  const sets = getActiveSets(inst);
  sets.forEach(s => {
    if (s === 'energy') hp = Math.round(hp * 1.25);
    if (s === 'fatal') atk = Math.round(atk * 1.25);
    if (s === 'swift') spd = Math.round(spd * 1.20);
    if (s === 'gardien') def = Math.round(def * 1.25);
  });
  const lifesteal = sets.includes('vampire') ? 0.12 : 0;
  return { hp, atk, def, spd, sets, crit, lifesteal };
}

// ==========================================
// 4. VISUEL GEMME (assets/ -> RACINE -> SVG)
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
// 5. NAVIGATION, BADGES & HEADER
// ==========================================
function switchTab(name) {
  activeTab = name;
  playSound('click');
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.getElementById('tab-' + name).classList.add('active');
  refreshCurrentUI();
}

function refreshCurrentUI() {
  updateHeader();
  if (activeTab === 'story') renderStoryTab();
  if (activeTab === 'dungeons') renderDungeonsTab();
  if (activeTab === 'tower') renderTowerTab();
  if (activeTab === 'booster') renderAltarInfo();
  if (activeTab === 'inventory') renderInventoryTab();
  if (activeTab === 'slidex') renderSlidexTab();
  if (activeTab === 'deck') renderDeckAndCollection();
  if (activeTab === 'runes') renderRunesTab();
}

function getClaimableMissionsCount() {
  return MISSIONS_DEF.filter(m => !state.missionsClaimed[m.id] && m.progress(state) >= m.target).length;
}
function getClaimableSlidexCount() {
  const pct = (getSlidexOwnedCount() / SLIME_DB.length) * 100;
  return SLIDEX_MILESTONES.filter(ms => !state.slidexClaimed[ms.id] && pct >= ms.pct).length;
}

function updateHeader() {
  if (!state) return;
  document.getElementById('res-gold').textContent = state.gold;
  document.getElementById('res-boosters').textContent = state.boosters;
  document.getElementById('res-ld').textContent = state.ldBoosters;
  document.getElementById('res-legend').textContent = state.legendScrolls;
  document.getElementById('res-runes').textContent = state.runes.length;

  const totalScrolls = state.boosters + state.fireScrolls + state.waterScrolls + state.windScrolls + state.ldBoosters + state.legendScrolls;
  const summonBadge = document.getElementById('nav-summon-badge');
  if (summonBadge) {
    summonBadge.style.display = totalScrolls > 0 ? 'inline-block' : 'none';
    summonBadge.textContent = totalScrolls;
  }

  const mCount = getClaimableMissionsCount();
  const invBadge = document.getElementById('nav-inv-badge');
  if (invBadge) {
    invBadge.style.display = mCount > 0 ? 'inline-block' : 'none';
    invBadge.textContent = mCount;
  }

  const sCount = getClaimableSlidexCount();
  const slidexBadge = document.getElementById('nav-slidex-badge');
  if (slidexBadge) {
    slidexBadge.style.display = sCount > 0 ? 'inline-block' : 'none';
    slidexBadge.textContent = sCount;
  }

  Object.values(SCROLL_TYPES).forEach(st => {
    const el = document.getElementById('stock-' + st.id);
    if (el) el.textContent = state[st.stateKey] || 0;
  });
  // x10 de l'autel : affiché seulement quand le stock permet 10 ouvertures
  Object.values(SCROLL_TYPES).forEach(st => {
    const b10 = document.getElementById('x10-' + st.id);
    if (b10) b10.style.display = (state[st.stateKey] || 0) >= 10 ? '' : 'none';
  });
}

// ==========================================
// 6. MODE HISTOIRE (NORMAL / DIFFICILE / ENFER + scrollBonus)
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
  return !!state.storyCleared[`${prevDiff}_${CAMPAIGN_ZONES[0].id}_3`];
}

function getStoryFirstReward(stage, diff) {
  const dCfg = STORY_DIFFS[diff];
  const base = stage.firstReward;
  // Noir & Blanc : seulement aux boss marqués ldBoss (chapitres 4 et 5). Ailleurs, le bonus de boss
  // de difficulté devient un Vélin Mystique.
  const bonusBoss = stage.isBossStage ? dCfg.bossLD : 0;
  const out = {
    gold: Math.round((base.gold || 150) * dCfg.goldMult),
    boosters: (base.boosters || 0) + (dCfg.scrollBonus || 0) - 1 + (stage.ldBoss ? 0 : bonusBoss),
    fireScrolls: base.fireScrolls || 0,
    waterScrolls: base.waterScrolls || 0,
    windScrolls: base.windScrolls || 0,
    ldBoosters: (base.ldBoosters || 0) + (stage.ldBoss ? bonusBoss : 0),
    legendScrolls: (base.legendScrolls || 0) + (stage.isBossStage ? dCfg.bossLegend : 0),
    ldPieces: base.ldPieces || 0,
    legendPieces: base.legendPieces || 0,
    royalJelly: base.royalJelly || 0,
    xpPotion: base.xpPotion || 0
  };
  if (out.boosters < 1) out.boosters = 1;
  return out;
}

function renderStoryTab() {
  const totalStages = CAMPAIGN_ZONES.reduce((acc, z) => acc + z.stages.length, 0) * 3;
  const clearedTotal = Object.keys(state.storyCleared || {}).length;
  const pEl = document.getElementById('story-progress-txt');
  if (pEl) pEl.textContent = `• Progression : ${clearedTotal}/${totalStages}`;

  const container = document.getElementById('story-zones');
  container.innerHTML = CAMPAIGN_ZONES.map((zone, zIdx) => {
    const stagesHtml = zone.stages.map((st, sIdx) => {
      const key = `${currentStoryDiff}_${zone.id}_${st.id}`;
      const cleared = !!state.storyCleared[key];
      const unlocked = isStageUnlocked(currentStoryDiff, zIdx, sIdx);
      const lastWave = st.waves[st.waves.length - 1];
      const bossUnit = lastWave[lastWave.length > 1 ? 1 : 0];
      const rew = getStoryFirstReward(st, currentStoryDiff);
      const autoOk = !!(state.storyAutoCleared || {})[key];
      const boucles = !unlocked ? '' : autoOk
        ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
             <button class="btn btn-sm btn-glass" onclick="lancerBoucleHistoire('${zone.id}', '${currentStoryDiff}', ${sIdx}, 5)">🔁 Boucle ×5</button>
             <button class="btn btn-sm btn-glass" onclick="lancerBoucleHistoire('${zone.id}', '${currentStoryDiff}', ${sIdx}, 10)">🔁 Boucle ×10</button>
           </div>`
        : '<div class="muted-sm" style="margin-top:6px;">🔒 Boucles ×5 / ×10 : gagne ce niveau une fois en Auto</div>';

      return `
        <div class="stage-card ${cleared ? 'cleared' : ''} ${!unlocked ? 'locked' : ''}">
          <div class="stage-avatar">${renderGemVisual(bossUnit, false)}</div>
          <div class="stage-body">
            <div class="stage-name">${st.name}</div>
            ${cleared
              ? `<div class="cleared-tag">✅ Terminé • Rejouable (XP & Gelée)</div>`
              : `<div class="stage-reward">1ère victoire : ${formatRewardLabel(rew)}</div>`
            }
            <button class="btn btn-sm ${st.isBossStage ? 'btn-gold' : 'btn-green'}" style="margin-top:6px;"
                    onclick="startCampaignStage('${zone.id}', '${currentStoryDiff}', ${sIdx})" ${!unlocked ? 'disabled' : ''}>
              ${unlocked ? '⚔️ Combattre' : '🔒 Verrouillé'}
            </button>
            ${boucles}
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
// 7. DONJONS DE BOSS & 5 HALLS D'ÉVEIL
// ==========================================
// Récompense de l'étage B10 de chaque donjon : la mission « B10 » correspondante (Voie de l'Invocateur, dans Sac / Runes)
const MISSIONS_B10 = { hall_fire: 'm_hall_fire_10', hall_water: 'm_hall_water_10', hall_wind: 'm_hall_wind_10', hall_light: 'm_hall_light_10', hall_dark: 'm_hall_dark_10', giant: 'm_giant_10', dragon: 'm_dragon_10' };
function recompenseB10Html(d) {
  const id = MISSIONS_B10[d.id];
  const m = id && MISSIONS_DEF.find(x => x.id === id);
  if (!m) return '';
  let statut = '';
  if (state.missionsClaimed[id]) statut = ' · ✅ Vélin reçu';
  else if (m.progress(state) >= m.target) statut = ' · 🎁 À récupérer dans Sac / Runes';
  return `Étage B10 : 🌟 1 Vélin Légendaire${statut}`;
}

function renderDungeonsTab() {

  const buildCard = (d) => {
    const maxFloor = state.dungeonProgress[d.id] || 1;
    let opts = '';
    for (let f = 1; f <= maxFloor; f++) {
      opts += `<option value="${f}" ${f === maxFloor ? 'selected' : ''}>Étage B${f}</option>`;
    }
    return `
      <div class="dungeon-card">
        <div class="dungeon-card-top${classeSkinCarte(d)}">
          <div class="dungeon-boss-pic">${renderGemVisual(d.boss, false)}</div>
          <div>
            <div style="font-weight:900; font-size:1.02rem; color:${ELEMENTS[d.elem].color};">${d.name}</div>
            <div class="muted-sm" style="margin-top:3px;">${d.desc}</div>
            <div class="muted-sm" style="margin-top:3px;">Débloqué : <b style="color:var(--gold);">B${maxFloor}/10</b></div>
            <div class="muted-sm" style="margin-top:3px;">${recompenseB10Html(d)}</div>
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
// 8. TOUR DE L'ÉPREUVE (50 ÉTAGES)
// ==========================================
const TOUR_ELEM_NAME = { fire: 'Feu', water: 'Eau', wind: 'Vent', light: 'Lumière', dark: 'Ténèbres' };
// PV en milliers (4200 → « 4,2 k ») et force relative à l'étage 1 (« ×1,6 »).
function fmtPV(n) { return n >= 1000 ? `${(n / 1000).toFixed(1).replace('.', ',')} k` : String(n); }
function fmtForce(pv, base) { return `×${(pv / base).toFixed(1).replace('.', ',')}`; }
const TOUR_ELEM_COLOR = { fire: '#ff6b6b', water: '#5cc8ff', wind: '#5ef08a', light: '#ffe07a', dark: '#d08cff' };

// Étage hors boss : case avec le monstre de l'étage, bordure à la couleur de l'élément de l'arène.
function tourCellHtml(f, cleared, nextFloor) {
  const cfg = getTowerFloorConfig(f);
  const mob = cfg.waves[0][0];
  const url = getAssetUrl(mob.id);
  const etat = f <= cleared ? 'done' : (f === nextFloor ? 'current' : 'locked');
  return `
    <button type="button" class="tb-cell ${etat}" style="--ec:${TOUR_ELEM_COLOR[cfg.elem]}"
            onclick="startTowerFloor(${f})" ${etat === 'locked' ? 'disabled' : ''}
            title="Étage ${f} · ${TOUR_ELEM_NAME[cfg.elem]} · ${mob.name} · ${fmtPV(cfg.pv)} PV (${fmtForce(cfg.mult, multTour(1))})" aria-label="Étage ${f}">
      ${url ? `<img src="${url}" alt="" loading="lazy">` : ''}
      <span class="tb-pv">${fmtPV(cfg.pv)}</span>
      <span class="tb-num">${f}</span>
      ${etat === 'done' ? '<span class="tb-check">✓</span>' : ''}
    </button>`;
}

// Boss de fin de bande (10, 20, 30, 40, 50) avec sa vraie skin.
function tourBossHtml(boss, cleared, nextFloor) {
  const data = TOWER_BOSSES[boss];
  const url = getAssetUrl(data.id);
  const etat = boss <= cleared ? 'done' : (boss === nextFloor ? 'current' : 'locked');
  return `
    <button type="button" class="tb-boss ${etat}" style="--ec:${TOUR_ELEM_COLOR[data.elem]}"
            onclick="startTowerFloor(${boss})" ${etat === 'locked' ? 'disabled' : ''}
            title="Étage ${boss} · ${data.name} · ${fmtPV(getTowerFloorConfig(boss).pv)} PV" aria-label="Boss étage ${boss} : ${data.name}">
      <span class="tb-skull" aria-hidden="true">💀</span>
      ${url ? `<img src="${url}" alt="" loading="lazy">` : ''}
      <span class="tb-pv">${fmtPV(getTowerFloorConfig(boss).pv)}</span>
      <span class="tb-num">${boss}</span>
      ${etat === 'done' ? '<span class="tb-check">✓</span>' : ''}
    </button>`;
}

function renderTowerTab() {
  const cleared = state.towerMaxCleared || 0;
  const maxFloor = TOWER_SOMMET.floor;
  const nextFloor = Math.min(maxFloor, cleared + 1);
  const sommetDebloque = cleared >= 50;
  const sommetFait = cleared >= maxFloor;

  document.getElementById('tower-progress-txt').textContent = `Étage : ${Math.min(cleared, 50)} / 50`;
  const nextMilestone = Object.keys(TOWER_MILESTONES).map(Number).find(f => f > cleared);
  document.getElementById('tower-next-milestone').textContent = nextMilestone
    ? `Prochain palier (Étage ${nextMilestone}) : ${TOWER_MILESTONES[nextMilestone].label}`
    : (sommetFait ? '👑 Tour et sommet terminés !' : '⬆️ Sommet : étage 51 à conquérir');

  const startBtn = document.getElementById('btn-tower-start');
  startBtn.textContent = sommetFait ? '🔁 Refaire le sommet' : sommetDebloque ? '👑 Monter au sommet (étage 51)' : `⚔️ Lancer l’étage ${nextFloor}`;

  // 5 bandes de 10 étages : 9 cases + le boss en bout de bande
  let html = '';
  for (let b = 0; b < 5; b++) {
    const start = b * 10 + 1;
    const boss = start + 9;
    const bandeFaite = cleared >= boss;
    const bandeEnCours = nextFloor >= start && nextFloor <= boss && !sommetFait;
    const elem = getTowerFloorConfig(start).elem;
    const cells = [];
    for (let f = start; f < boss; f++) cells.push(tourCellHtml(f, cleared, nextFloor));
    const r1 = TOWER_MILESTONES[start + 4];
    const r2 = TOWER_MILESTONES[boss];
    const statut = bandeFaite ? '✅ Terminé' : bandeEnCours ? '▶ En cours' : '🔒 À venir';
    html += `
      <article class="tb-band tb-el-${elem} ${bandeFaite ? 'is-done' : ''} ${bandeEnCours ? 'is-current' : ''}">
        <div class="tb-label-col">
          <div class="tb-range">
            <span>Étages</span>
            <strong>${start} – ${boss}</strong>
            <small>${TOWER_BOSSES[boss].name} · ${statut}</small>
          </div>
          <div class="tb-rewards">
            <div class="tb-reward"><b>${start + 4}</b><span>${r1.label}</span></div>
            <div class="tb-reward"><b>${boss}</b><span>${r2.label}</span></div>
          </div>
        </div>
        <div class="tb-cells">${cells.join('')}</div>
        ${tourBossHtml(boss, cleared, nextFloor)}
      </article>`;
  }

  // Le Sommet (étage 51) : les 5 boss ensemble
  const bossDuSommet = Object.values(TOWER_BOSSES).map(t => `<img src="${getAssetUrl(t.id)}" alt="${t.name}" title="${t.name}" loading="lazy">`).join('');
  html += `
    <article class="tb-summit ${sommetFait ? 'is-done' : ''} ${sommetDebloque && !sommetFait ? 'is-current' : ''}">
      <div class="tb-summit-info">
        <span class="tb-range"><span>Étage</span><strong>${maxFloor}</strong></span>
        <h3>👑 Le Sommet</h3>
        <p>Les 5 gardiens de la tour combattent ensemble. Il faut tous les abattre.</p>
        <span class="tb-status">${sommetFait ? '✅ Conquis' : sommetDebloque ? '⬆️ Débloqué' : '🔒 Verrouillé'}</span>
      </div>
      <div class="tb-summit-bosses">${bossDuSommet}</div>
      <button type="button" class="btn btn-gold tb-summit-btn" onclick="lancerSommet()" ${sommetDebloque ? '' : 'disabled'}>
        👑 ${sommetFait ? 'Refaire le sommet' : 'Affronter le sommet'}
      </button>
    </article>`;
  document.getElementById('tower-tiers').innerHTML = html;
}

function startCurrentTowerFloor() {
  const nextFloor = Math.min(TOWER_SOMMET.floor, (state.towerMaxCleared || 0) + 1);
  if (nextFloor === TOWER_SOMMET.floor) return lancerSommet();
  startTowerFloor(nextFloor);
}

// ==========================================
// 9. INVENTAIRE, FRAGMENTS & MISSIONS
// ==========================================
function craftFragments(recipeKey) {
  const r = FRAGMENT_RECIPES[recipeKey];
  if (!r || (state[recipeKey] || 0) < r.req) return;
  state[recipeKey] -= r.req;
  state[r.resultKey] = (state[r.resultKey] || 0) + 1;
  playSound('reward');
  showToast(r.icon, 'Fusion réussie !', `Tu obtiens ${r.resultLabel} !`);
  saveState();
  renderInventoryTab();
}

function claimMission(id) {
  if (state.missionsClaimed[id]) return;
  const m = MISSIONS_DEF.find(x => x.id === id);
  if (!m || m.progress(state) < m.target) return;
  state.missionsClaimed[id] = true;
  const chips = grantRewardBundle(m.reward);
  playSound('reward');
  showToast('🎯', m.title, chips.join(' • '));
  saveState();
  renderInventoryTab();
}

function renderInventoryTab() {
  document.getElementById('inv-scrolls-grid').innerHTML = Object.values(SCROLL_TYPES).map(st => {
    const qty = state[st.stateKey] || 0;
    return `
      <div class="inv-card ${qty > 0 ? 'highlight' : ''}">
        <div class="inv-icon">${st.icon}</div>
        <div class="inv-name">${st.name}</div>
        <div class="inv-count">x${qty}</div>
        <div class="inv-desc">${st.desc}</div>
        <div class="btn-row" style="margin-top:6px;">
          <button class="btn btn-sm btn-gold" onclick="switchTab('booster'); openBooster('${st.id}', 1);" ${qty < 1 ? 'disabled' : ''}>Ouvrir x1</button>
          ${qty >= 10 ? `<button class="btn btn-sm btn-gold" onclick="switchTab('booster'); openBooster('${st.id}', 10);">x10</button>` : ''}
        </div>
      </div>`;
  }).join('');

  const itemsHtml = [
    ...Object.entries(FRAGMENT_RECIPES).map(([key, r]) => {
      const qty = state[key] || 0;
      const canCraft = qty >= r.req;
      return `
        <div class="inv-card ${canCraft ? 'highlight' : ''}">
          <div class="inv-icon">${r.icon}</div>
          <div class="inv-name">${r.name}</div>
          <div class="inv-count">${qty} / ${r.req}</div>
          <div class="inv-desc">Fusionne en ${r.resultLabel}.</div>
          <button class="btn btn-sm ${canCraft ? 'btn-gold' : 'btn-glass'}" onclick="craftFragments('${key}')" ${!canCraft ? 'disabled' : ''}>
            🔨 Fusionner
          </button>
        </div>`;
    }),
    `
      <div class="inv-card ${state.royalJelly > 0 ? 'highlight' : ''}">
        <div class="inv-icon">👑</div>
        <div class="inv-name">Gelée Royale</div>
        <div class="inv-count">x${state.royalJelly}</div>
        <div class="inv-desc">+1 Skill-Up sur n'importe quel Slime (onglet Slimes & Deck).</div>
        <button class="btn btn-sm btn-royal" onclick="switchTab('deck')">Utiliser</button>
      </div>`,
    `
      <div class="inv-card ${state.xpPotion > 0 ? 'highlight' : ''}">
        <div class="inv-icon">🧪</div>
        <div class="inv-name">Potion d'XP</div>
        <div class="inv-count">x${state.xpPotion}</div>
        <div class="inv-desc">+500 XP instantanément sur un Slime (onglet Slimes & Deck).</div>
        <button class="btn btn-sm btn-xp" onclick="switchTab('deck')">Utiliser</button>
      </div>`,
    ...Object.entries(ELEMENTS).map(([k, el]) => `
      <div class="inv-card">
        <div class="inv-icon">✨</div>
        <div class="inv-name" style="color:${el.color};">Essence ${el.name}</div>
        <div class="inv-count">${state.essences[k] || 0}</div>
        <div class="inv-desc">Sert à éveiller tes Slimes ${el.name}.<br><span class="muted-sm">💫 ${state.pouss.petite[k] || 0} · 🌠 ${state.pouss.grosse[k] || 0} pour monter en étoile</span></div>
        <button class="btn btn-sm btn-glass" onclick="switchTab('dungeons')">Farmer</button>
      </div>`)
  ].join('');
  document.getElementById('inv-items-grid').innerHTML = itemsHtml;

  const sortedMissions = [...MISSIONS_DEF].sort((a, b) => {
    const aC = !!state.missionsClaimed[a.id];
    const bC = !!state.missionsClaimed[b.id];
    const aR = !aC && a.progress(state) >= a.target;
    const bR = !bC && b.progress(state) >= b.target;
    if (aR !== bR) return aR ? -1 : 1;
    if (aC !== bC) return aC ? 1 : -1;
    return 0;
  });

  document.getElementById('missions-list').innerHTML = sortedMissions.map(m => {
    const cur = Math.min(m.target, m.progress(state));
    const pct = Math.min(100, Math.round((cur / m.target) * 100));
    const claimed = !!state.missionsClaimed[m.id];
    const ready = !claimed && cur >= m.target;
    return `
      <div class="mission-card ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''}">
        <div style="font-size:2rem;">${m.icon}</div>
        <div class="mission-info">
          <div class="mission-title">${m.title}</div>
          <div class="muted-sm" style="font-size:0.76rem; margin-bottom:4px;">${m.desc}</div>
          <div class="mission-reward">Récompense : ${formatRewardLabel(m.reward)}</div>
          <div class="mission-bar"><div class="mission-bar-fill" style="width:${pct}%"></div></div>
          <div class="mission-progress-txt">${cur} / ${m.target}</div>
        </div>
        ${claimed
          ? '<span class="cleared-tag">✅ Reçu</span>'
          : `<button class="btn btn-sm ${ready ? 'btn-gold' : 'btn-glass'}" onclick="claimMission('${m.id}')" ${!ready ? 'disabled' : ''}>${ready ? 'Récupérer' : 'En cours'}</button>`
        }
      </div>`;
  }).join('');
}

// ==========================================
// 10. SLIDEX (BESTIAIRE DES 113 SLIMES)
// ==========================================
function setSlidexFilter(f) {
  currentSlidexFilter = f;
  renderSlidexTab();
}

function claimSlidexMilestone(id) {
  if (state.slidexClaimed[id]) return;
  const ms = SLIDEX_MILESTONES.find(x => x.id === id);
  const pct = (getSlidexOwnedCount() / SLIME_DB.length) * 100;
  if (!ms || pct < ms.pct) return;
  state.slidexClaimed[id] = true;
  const chips = grantRewardBundle(ms.reward);
  playSound('reward');
  showToast('📖', ms.title, chips.join(' • '));
  saveState();
  renderSlidexTab();
}

function renderSlidexTab() {
  const ownedSet = new Set(state.slidexOwned || []);
  const ownedCount = ownedSet.size;
  const total = SLIME_DB.length;
  const pct = Math.round((ownedCount / total) * 100);

  document.getElementById('slidex-bar-fill').style.width = `${pct}%`;
  document.getElementById('slidex-count').textContent = `${ownedCount} / ${total} (${pct}%)`;

  document.getElementById('slidex-milestones').innerHTML = SLIDEX_MILESTONES.map(ms => {
    const claimed = !!state.slidexClaimed[ms.id];
    const ready = !claimed && pct >= ms.pct;
    return `
      <div class="milestone-card ${ready ? 'ready' : ''} ${claimed ? 'claimed' : ''}">
        <div style="font-weight:900; color:var(--gold);">${ms.title}</div>
        <div class="inv-desc">${formatRewardLabel(ms.reward)}</div>
        ${claimed
          ? '<span class="cleared-tag">✅ Récupéré</span>'
          : `<button class="btn btn-sm ${ready ? 'btn-gold' : 'btn-glass'}" onclick="claimSlidexMilestone('${ms.id}')" ${!ready ? 'disabled' : ''}>${ready ? 'Récupérer' : `${ms.pct}% requis`}</button>`
        }
      </div>`;
  }).join('');

  const list = SLIME_DB.filter(s => {
    const has = ownedSet.has(s.id);
    if (currentSlidexFilter === 'owned') return has;
    if (currentSlidexFilter === 'missing') return !has;
    if (ELEMENTS[currentSlidexFilter]) return s.elem === currentSlidexFilter;
    return true;
  }).sort((a, b) => b.stars - a.stars || a.elem.localeCompare(b.elem));

  document.getElementById('slidex-grid').innerHTML = list.map(s => {
    const has = ownedSet.has(s.id);
    return `
      <div class="slidex-card r${s.stars} ${has ? '' : 'missing'}">
        <span class="card-elem" style="background:${ELEMENTS[s.elem].color};">${ELEMENTS[s.elem].name}</span>
        <span class="card-stars">${'★'.repeat(s.stars)}</span>
        <div class="slidex-avatar">${renderGemVisual(s, false)}</div>
        <div class="slidex-name">${has ? s.name : '???'}</div>
        <div class="slidex-meta">${has ? s.role : 'Non découvert'}</div>
      </div>`;
  }).join('');
}

// ==========================================
// 11. AUTEL D'INVOCATION (6 TYPES DE VÉLINS)
// ==========================================
function renderAltarInfo() {
  updateHeader();
  const rem = Math.max(1, 200 - (state.pity5 || 0));
  const el = document.getElementById('pity-info');
  if (el) el.textContent = `🌟 Compteur 5★ garanti (Mystique / Élém. / L&D) : dans ${rem} invocations`;
}

function buyBooster(type) {
  const cfg = SCROLL_TYPES[type];
  if (!cfg || !cfg.cost) return;
  if (state.gold < cfg.cost) return alert(`Pas assez d'or (${cfg.cost} 🟡 requis) !`);
  state.gold -= cfg.cost;
  state[cfg.stateKey] = (state[cfg.stateKey] || 0) + 1;
  playSound('click');
  saveState();
  renderAltarInfo();
}

function rollRarityFor(cfg) {
  if (cfg.usesPity) {
    state.pity5 = (state.pity5 || 0) + 1;
    if (state.pity5 >= 200) { state.pity5 = 0; return 5; }
  }
  const r = Math.random();
  if (r < cfg.rates.r5) {
    if (cfg.usesPity) state.pity5 = 0;
    return 5;
  }
  if (r < cfg.rates.r5 + cfg.rates.r4) return 4;
  return cfg.minStars || 3;
}

function spawnSparks(el, color, count = 20) {
  if (!el) return;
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
  const cfg = SCROLL_TYPES[type];
  if (!cfg) return;
  const stock = state[cfg.stateKey] || 0;
  if (stock < count) return alert(`Pas assez de ${cfg.name} !`);

  state[cfg.stateKey] -= count;
  const pulls = [];
  const newEntries = new Set();

  for (let i = 0; i < count; i++) {
    const rarity = rollRarityFor(cfg);
    let pool = SLIME_DB.filter(s => cfg.elems.includes(s.elem) && s.stars === rarity);
    if (pool.length === 0) pool = SLIME_DB.filter(s => cfg.elems.includes(s.elem));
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
    state.totalSummons = (state.totalSummons || 0) + 1;
    if (registerSlidexOwned(pulled.id)) newEntries.add(pulled.id);
  }

  saveState();
  renderAltarInfo();

  const maxStars = Math.max(...pulls.map(p => p.stars));
  const packEl = document.getElementById('pack-' + type) || document.getElementById('pack-classic');
  const msgEl = document.getElementById('summon-msg');
  const resultsEl = document.getElementById('pull-results');

  isSummoning = true;
  resultsEl.innerHTML = '';
  packEl.classList.remove('shake', 'lightning-4', 'lightning-5');
  void packEl.offsetWidth;

  let delay = 520;
  let sparkInterval = null;
  if (maxStars === 5) {
    delay = 2700;
    packEl.classList.add('lightning-5');
    msgEl.textContent = '⚡✨ ÉCLAIR DORÉ ! UN 5★ NATIF ARRIVE... ✨⚡';
    sparkInterval = setInterval(() => spawnSparks(packEl, '#fbbf24', 18), 260);
  } else if (maxStars === 4) {
    delay = 2000;
    packEl.classList.add('lightning-4');
    msgEl.textContent = '⚡ ÉTINCELLE VIOLETTE ! UNE CARTE 4★... ⚡';
    sparkInterval = setInterval(() => spawnSparks(packEl, '#e879f9', 14), 300);
  } else {
    packEl.classList.add('shake');
    msgEl.textContent = `Ouverture : ${cfg.name}...`;
  }

  setTimeout(() => {
    clearInterval(sparkInterval);
    packEl.classList.remove('shake', 'lightning-4', 'lightning-5');
    if (maxStars === 5) { triggerScreenFlash('flash-gold'); spawnSparks(packEl, '#fef08a', 42); playSound('summon5'); }
    else if (maxStars === 4) { triggerScreenFlash('flash-purple'); spawnSparks(packEl, '#e879f9', 30); playSound('summon4'); }
    else playSound('click');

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
        ${newEntries.has(pulled.id) ? '<div style="color:#4ade80;font-weight:900;font-size:0.74rem;">📖 NOUVEAU SLIDEX !</div>' : ''}
        ${pulled.stars === 5 ? '<div style="color:var(--gold);font-weight:900;font-size:0.8rem;">✨ 5★ NATIF ! ✨</div>' : ''}
      </div>`).join('');

    isSummoning = false;
  }, delay);
}

// ==========================================
// 12. DECK, COLLECTION, SKILL-UP, ROYALE & POTION XP
// ==========================================
function setFilter(elem) { currentFilter = elem; renderDeckAndCollection(); }

function findSkillUpFood(inst) {
  const fam = getSlimeData(inst.id).family;
  return state.collection.find(c => c.uid !== inst.uid && !state.deck.includes(c.uid) && getSlimeData(c.id).family === fam);
}

function skillUpUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || inst.skillLvl >= 5) return;
  const food = findSkillUpFood(inst);
  if (!food) return alert('Aucun doublon de la même famille disponible hors deck !');
  (food.runes || []).forEach(r => { if (r) state.runes.push(r); });
  state.collection = state.collection.filter(c => c.uid !== food.uid);
  inst.skillLvl++;
  playSound('reward');
  saveState();
  renderDeckAndCollection();
}

function useRoyalJelly(uid) {
  if ((state.royalJelly || 0) < 1) return;
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || inst.skillLvl >= 5) return;
  state.royalJelly--;
  inst.skillLvl++;
  playSound('summon4');
  showToast('👑', 'Gelée Royale', `${getSlimeData(inst.id).name} passe Skill +${inst.skillLvl}/5 !`);
  saveState();
  renderDeckAndCollection();
}

function useXpPotion(uid) {
  if ((state.xpPotion || 0) < 1) return;
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst) return;
  if (inst.level >= getSlimeLevelCap(inst)) return showToast('⚠️', 'Niveau max', 'Passe ce slime en étoile pour gagner des niveaux');
  state.xpPotion--;
  const ups = addSlimeXp(inst, 500);
  playSound('heal');
  showToast('🧪', 'Potion d’XP', `${getSlimeData(inst.id).name} gagne +500 XP${ups ? ` (+${ups} niv.)` : ''} !`);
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
  const fin = () => showToast('✨', 'Éveil réussi !', `${data.name} rayonne d'une aura violette !`);
  if (window.playEveilFx) playEveilFx(data, fin); // animation plein écran (eveil_fx.js), puis le toast
  else { triggerScreenFlash('flash-purple'); playSound('summon4'); fin(); }
}

function toggleDeck(uid) {
  if (state.deck.includes(uid)) state.deck = state.deck.filter(id => id !== uid);
  else {
    if (state.deck.length >= 5) return alert('Équipe complète (5/5) ! Retire un Slime d’abord.');
    state.deck.push(uid);
  }
  playSound('click');
  saveState();
  renderDeckAndCollection();
}

function levelUp(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst) return;
  if (inst.level >= getSlimeLevelCap(inst)) return; // niveau max : il faut passer en étoile
  const cost = inst.level * 40;
  if (state.gold < cost) return;
  state.gold -= cost;
  inst.level++;
  inst.xp = 0;
  playSound('click');
  saveState();
  renderDeckAndCollection();
}

// Chaque Hall d'Éveil donne la poussière de son élément : petite (1 à 4 par victoire selon l'étage)
// et grosse (à partir de l'étage 3, 40 % de chance par victoire).
const ELEM_EMOJI = { fire: '🔥', wind: '🍃', water: '💧', light: '🌕', dark: '🌑' };
function grantHallDust(d, floor) {
  if (!d || d.category !== 'hall') return { elem: null, petite: 0, grosse: 0 };
  const petite = 1 + Math.floor(floor / 3);
  const grosse = floor >= 3 && Math.random() < 0.4 ? 1 : 0;
  state.pouss.petite[d.elem] = (state.pouss.petite[d.elem] || 0) + petite;
  state.pouss.grosse[d.elem] = (state.pouss.grosse[d.elem] || 0) + grosse;
  return { elem: d.elem, petite, grosse };
}

// Montée d'étoile (après le niveau max) : or + poussières de l'élément du slime, et Gelée Royale dès le 4★.
// 3→4 = petites, 4→5 = mélange + 1 Gelée, 5→6 = grosses (très cher).
function starUpCost(inst) {
  const elem = getSlimeData(inst.id).elem;
  if (inst.stars >= 5) return { elem, gold: 10000, royal: 6, petite: 0, grosse: 12 };
  if (inst.stars === 4) return { elem, gold: 1600, royal: 1, petite: 6, grosse: 4 };
  return { elem, gold: 1200, royal: 0, petite: 10, grosse: 0 };
}

// Le slime a-t-il assez de poussières de son élément ?
function poussieresOk(cost) {
  return (state.pouss.petite[cost.elem] || 0) >= cost.petite && (state.pouss.grosse[cost.elem] || 0) >= cost.grosse;
}

function evolveUnit(uid) {
  const inst = state.collection.find(c => c.uid === uid);
  if (!inst || inst.stars >= 6) return;
  if (inst.level < getSlimeLevelCap(inst)) return; // il faut le niveau max avant l'étoile
  const cost = starUpCost(inst);
  if (state.gold < cost.gold || (state.royalJelly || 0) < cost.royal || !poussieresOk(cost)) return;
  state.gold -= cost.gold;
  state.royalJelly = (state.royalJelly || 0) - cost.royal;
  state.pouss.petite[cost.elem] -= cost.petite;
  state.pouss.grosse[cost.elem] -= cost.grosse;
  inst.stars++;
  inst.xp = 0;
  playSound('reward');
  saveState();
  renderDeckAndCollection();
}

function renderDeckAndCollection() {
  state.deck = state.deck.filter(uid => state.collection.some(c => c.uid === uid));
  document.getElementById('deck-count').textContent = state.deck.length;
  document.getElementById('col-count').textContent = state.collection.length;
  document.getElementById('deck-consumables-mini').textContent = `👑 ${state.royalJelly || 0} • 🧪 ${state.xpPotion || 0}`;

  let totalPower = 0;
  state.deck.forEach(uid => {
    const inst = state.collection.find(c => c.uid === uid);
    if (inst) {
      const st = getUnitStats(inst);
      totalPower += Math.round(st.hp * 0.2 + st.atk * 2.5 + st.def * 2 + st.spd * 3);
    }
  });
  document.getElementById('deck-power').textContent = totalPower;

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
  const sorted = [...filtered].sort((a, b) => b.stars - a.stars || (b.awakened ? 1 : 0) - (a.awakened ? 1 : 0) || b.level - a.level);

  // Une seule carte par espèce : l'exemplaire en équipe s'il y en a un, sinon le plus fort.
  // Le badge ×N (extension2.js) compte tous les exemplaires de l'espèce.
  const parEspece = new Map();
  sorted.forEach(inst => {
    const deja = parEspece.get(inst.id);
    if (!deja || (!state.deck.includes(deja.uid) && state.deck.includes(inst.uid))) parEspece.set(inst.id, inst);
  });

  document.getElementById('collection-grid').innerHTML = [...parEspece.values()].map(inst => {
    const data = getSlimeData(inst.id);
    const st = getUnitStats(inst);
    const inDeck = state.deck.includes(inst.uid);
    const lvlCost = inst.level * 40;
    const lvlCap = getSlimeLevelCap(inst);
    const auMax = inst.level >= lvlCap;
    const evolveCost = starUpCost(inst);
    const canEvolve = auMax && state.gold >= evolveCost.gold && (state.royalJelly || 0) >= evolveCost.royal && poussieresOk(evolveCost);
    const hasFood = inst.skillLvl < 5 && !!findSkillUpFood(inst);
    const awCost = AWAKEN_COST[data.stars] || 15;
    const canAwaken = !inst.awakened && (state.essences[data.elem] || 0) >= awCost;
    const xpPct = Math.min(100, Math.round(((inst.xp || 0) / xpNeededFor(inst.level)) * 100));

    return `
      <div class="card equipe-card elem-${data.elem} r${data.stars} ${inDeck ? 'in-deck' : ''} ${inst.awakened ? 'awakened' : ''}">
        <span class="card-elem" style="background:${ELEMENTS[data.elem].color};">${ELEMENTS[data.elem].name}</span>
        <span class="card-stars ${inst.awakened ? 'stars-awakened' : ''}">${'★'.repeat(inst.stars)}</span>
        <div class="card-visual">${renderGemVisual(data, inst.awakened)}</div>
        <div class="card-name">${data.name}</div>
        <div class="card-role">${data.role} • Nv.${inst.level}/${lvlCap} • Skill +${inst.skillLvl}/5</div>
        <div class="xp-mini-bar" title="XP: ${inst.xp || 0}/${xpNeededFor(inst.level)}"><div class="xp-mini-fill" style="width:${xpPct}%"></div></div>
        <div class="card-passive"><b>Passif :</b> ${data.passive.desc}</div>
        ${sortsHtml(data)}
        <div class="card-stats">
          <div>❤️ ${st.hp}</div><div>⚔️ ${st.atk}</div>
          <div>🛡️ ${st.def}</div><div>⚡ ${st.spd}</div>
        </div>
        <div class="card-actions">
          <button class="btn btn-sm ${inDeck ? 'btn-red' : 'btn-green'}" onclick="toggleDeck('${inst.uid}')">${inDeck ? 'Retirer' : '+ Deck'}</button>
          <button class="btn btn-sm" onclick="levelUp('${inst.uid}')" ${auMax || state.gold < lvlCost ? 'disabled' : ''}>${auMax ? 'Niv. max' : `+Nv (${lvlCost}🟡)`}</button>
          ${inst.stars < 6 ? `<button class="btn btn-sm btn-gold" onclick="evolveUnit('${inst.uid}')" title="${auMax ? 'Monter en étoile' : `Niveau max requis (Nv.${lvlCap})`}" ${canEvolve ? '' : 'disabled'}>+★ (${evolveCost.gold}🟡${evolveCost.royal ? ' + ' + evolveCost.royal + '👑' : ''}${evolveCost.petite ? ' + ' + evolveCost.petite + '💫' : ''}${evolveCost.grosse ? ' + ' + evolveCost.grosse + '🌠' : ''} ${ELEM_EMOJI[evolveCost.elem]})</button>` : ''}
          ${!inst.awakened ? `<button class="btn btn-sm" style="background:#9333ea;" onclick="awakenUnit('${inst.uid}')" ${!canAwaken ? 'disabled' : ''}>✨ Éveil (${awCost})</button>` : ''}
          ${hasFood ? `<button class="btn btn-sm" style="background:#7e22ce;" onclick="skillUpUnit('${inst.uid}')">⚡ Skill-Up</button>` : ''}
          ${inst.skillLvl < 5 && state.royalJelly > 0 ? `<button class="btn btn-sm btn-royal" onclick="useRoyalJelly('${inst.uid}')" title="Gelée Royale (+1 Skill)">👑</button>` : ''}
          ${state.xpPotion > 0 ? `<button class="btn btn-sm btn-xp" onclick="useXpPotion('${inst.uid}')" title="Potion d'XP (+500 XP)">🧪</button>` : ''}
        </div>
      </div>`;
  }).join('');
}

// ==========================================
// 13. RUNES (+0 À +12)
// ==========================================
function getRuneUpgradeCost(r) { return 40 + (r.lvl || 0) * 30; }
// Affichage d'une rune : cadre et libellé selon sa rareté (fixée au drop), icône selon son set.
const RUNE_ICON_SVG = {
  swift:   '<path d="M5 5 L12 12 L5 19 M12 5 L19 12 L12 19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  fatal:   '<path d="M12 2 L14.6 9.4 L22 12 L14.6 14.6 L12 22 L9.4 14.6 L2 12 L9.4 9.4 Z" fill="currentColor"/>',
  energy:  '<path d="M13.5 2 L4 13.5 H11 L10 22 L20 10 H13 Z" fill="currentColor"/>',
  gardien: '<path d="M12 2 L20 5 V11 C20 16 16.5 20 12 22 C7.5 20 4 16 4 11 V5 Z" fill="currentColor"/>',
  violent: '<path d="M12 3 A9 9 0 1 1 3 12 M12 7.5 A4.5 4.5 0 1 1 7.5 12" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  despair: '<path d="M2 12 C6 5.5 18 5.5 22 12 C18 18.5 6 18.5 2 12 Z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
  vampire: '<path d="M12 2 C12 2 5 10 5 15 A7 7 0 0 0 19 15 C19 10 12 2 12 2 Z" fill="currentColor"/>'
};
function runeIconSvg(setId, color, size = 26) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" style="color:${color}" aria-hidden="true">${RUNE_ICON_SVG[setId] || ''}</svg>`;
}
function runeRarClass(r) { return 'rar-' + (RUNE_RARITY[r.rar] ? r.rar : 'commune'); }
function runeRarHtml(r) {
  const R = RUNE_RARITY[r.rar] || RUNE_RARITY.commune;
  return `<div class="rune-rar">${'★'.repeat(R.stars)} ${R.name}</div>`;
}
function runeSubsHtml(r) {
  if (!r.subs || !r.subs.length) return '';
  return `<div class="rune-subs">${r.subs.map(s => `<span class="rune-sub">+${s.v}${RUNE_SUBS[s.k].pct ? '%' : ''} ${RUNE_SUBS[s.k].label}</span>`).join('')}</div>`;
}
function runeSigilHtml(r) {
  const aura = r.rar === 'legendaire' ? '<img class="rune-aura" src="assets/MAJ/rune_circle.png" alt="">' : '';
  return `<div class="rune-sigil">${aura}${runeIconSvg(r.set, RUNE_SETS[r.set].color, 26)}</div>`;
}
// Or déjà investi dans une rune : somme des coûts payés de +0 jusqu'au niveau actuel.
function getRuneInvested(r) {
  const l = (r && r.lvl) || 0;
  let total = 0;
  for (let i = 0; i < l; i++) total += 40 + i * 30;
  return total;
}
// Revente : prix de la rareté (45 🟡 pour une commune) + 50 % de l'or investi.
function getRuneSellValue(r) { return (RUNE_RARITY[r.rar] || RUNE_RARITY.commune).sell + Math.floor(getRuneInvested(r) * 0.5); }
// Progression des sets : « Ressort 2/2 ✔ • Dard 1/2 » (✔ = set actif).
function getSetProgress(inst) {
  const counts = {};
  (inst.runes || []).forEach(r => { if (r) counts[r.set] = (counts[r.set] || 0) + 1; });
  const parts = Object.keys(counts).map(id => {
    const rs = RUNE_SETS[id];
    const n = counts[id];
    return `<span style="color:${rs.color};font-weight:800;">${rs.name} ${Math.min(n, rs.req)}/${rs.req}${n >= rs.req ? ' ✔' : ''}</span>`;
  });
  return parts.length ? parts.join(' • ') : 'aucune rune équipée';
}

function upgradeRuneObj(r) {
  if (!r || (r.lvl || 0) >= MAX_RUNE_LEVEL) return false;
  const cost = getRuneUpgradeCost(r);
  if (state.gold < cost) { alert(`Pas assez d'or (${cost} 🟡 requis).`); return false; }
  state.gold -= cost;
  r.lvl = (r.lvl || 0) + 1;
  const bonus = { hp: 28, atk: 4, def: 4, spd: 1 }[r.mainStat] || 3;
  r.val += bonus;
  if (r.lvl > (state.maxRuneLvl || 0)) state.maxRuneLvl = r.lvl;
  playSound('reward');
  saveState();
  renderRunesTab();
  return true;
}

function upgradeEquippedRune(slotIdx, ev) {
  if (ev) ev.stopPropagation();
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst || !inst.runes[slotIdx]) return;
  upgradeRuneObj(inst.runes[slotIdx]);
}
function upgradeInventoryRune(rid) {
  const r = state.runes.find(x => x.rid === rid);
  upgradeRuneObj(r);
}

// 13b. ORDRE DE L'ONGLET RUNES
// Slimes : l'équipe (state.deck) d'abord, puis ceux qui ont déjà de l'XP, puis niveau et XP décroissants.
function aDejaDeLXP(inst) { return (inst.xp || 0) > 0 || (inst.level || 1) > 1; }
function getRuneSlimeOrder() {
  const equipe = new Set(state.deck || []);
  return [...state.collection].sort((a, b) =>
    (equipe.has(b.uid) - equipe.has(a.uid)) ||
    (aDejaDeLXP(b) - aDejaDeLXP(a)) ||
    ((b.level || 1) - (a.level || 1)) ||
    ((b.xp || 0) - (a.xp || 0)) ||
    getSlimeData(a.id).name.localeCompare(getSlimeData(b.id).name, 'fr')
  );
}
// Tri : rareté, puis niveau, puis valeur (les meilleures d'abord).
function compareRunes(a, b) {
  const rang = r => RUNE_RARITY_RANK[r.rar] || 0;
  return (rang(b) - rang(a)) || ((b.lvl || 0) - (a.lvl || 0)) || ((b.val || 0) - (a.val || 0));
}
// Inventaire : les meilleures runes d'abord. state.runes n'est pas modifié.
function getRuneInventoryOrder() {
  return [...state.runes].sort(compareRunes);
}

function renderRunesTab() {
  const ordre = getRuneSlimeOrder();
  if (!state.collection.some(c => c.uid === selectedRuneSlimeUid) && ordre.length > 0) selectedRuneSlimeUid = ordre[0].uid;
  // Liste déroulante : repliée après le choix d'un slime, le titre affiche alors le slime choisi
  const choisi = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  const replie = !runeListOpen && !!choisi;
  document.getElementById('rune-pick-panel').classList.toggle('collapsed', replie);
  document.getElementById('rune-pick-label').textContent = replie ? `Slime : ${getSlimeData(choisi.id).name} • Nv.${choisi.level}` : '1. Choisis un Slime';

  document.getElementById('rune-slime-list').innerHTML = ordre.map(inst => {
    const data = getSlimeData(inst.id);
    const dansEquipe = (state.deck || []).includes(inst.uid);
    const xpPct = Math.min(100, Math.round(((inst.xp || 0) / xpNeededFor(inst.level)) * 100));
    return `
      <div class="rune-slime-item ${inst.uid === selectedRuneSlimeUid ? 'selected' : ''}" onclick="selectRuneSlime('${inst.uid}')">
        <div style="width:44px;height:44px;flex-shrink:0;">${renderGemVisual(data, inst.awakened)}</div>
        <div style="min-width:0;flex:1;">
          <div style="font-weight:800; font-size:0.84rem;">${data.name}${dansEquipe ? ' <span class="rune-tag-equipe">⚔ Équipe</span>' : ''}</div>
          <div class="muted-sm">Nv.${inst.level} • ${(inst.runes || []).filter(Boolean).length}/4 Runes</div>
          <div class="xp-mini-bar" title="XP ${inst.xp || 0}/${xpNeededFor(inst.level)}"><div class="xp-mini-fill" style="width:${xpPct}%"></div></div>
        </div>
      </div>`;
  }).join('');

  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst) return;
  const data = getSlimeData(inst.id);
  document.getElementById('rune-selected-title').textContent = `Runes de ${data.name}`;
  document.getElementById('rune-active-sets').innerHTML =
    `<div>Sets : ${getSetProgress(inst)}</div>` +
    `<button class="btn btn-sm btn-green" style="margin-top:6px;" onclick="equipBestRunes()">⚡ Équiper les meilleures</button>`;

  document.getElementById('rune-slots').innerHTML = (inst.runes || [null, null, null, null]).map((r, i) => {
    if (!r) return `<div class="rune-slot">Slot ${i + 1}<br><span class="muted-sm">Vide</span></div>`;
    const rs = RUNE_SETS[r.set];
    const lvl = r.lvl || 0;
    const cost = getRuneUpgradeCost(r);
    return `
      <div class="rune-slot equipped ${runeRarClass(r)}" onclick="unequipRune(${i})">
        <div class="flex-between" style="width:100%; justify-content:center; gap:6px;">
          <span style="color:${rs.color};font-weight:900;">${rs.name}</span>
          <span class="rune-lvl-badge">+${lvl}</span>
        </div>
        ${runeSigilHtml(r)}
        <div style="font-weight:800;">+${r.val} ${r.mainStat.toUpperCase()}</div>
        ${runeSubsHtml(r)}
        ${runeRarHtml(r)}
        ${lvl < MAX_RUNE_LEVEL
          ? `<button class="btn btn-sm btn-gold" style="margin-top:4px;padding:3px 8px;font-size:0.7rem;" onclick="upgradeEquippedRune(${i}, event)">🔨 +1 (${cost}🟡)</button>`
          : '<span style="color:#4ade80;font-size:0.7rem;font-weight:900;">MAX</span>'
        }
      </div>`;
  }).join('');

  const invEl = document.getElementById('rune-inventory');
  invEl.innerHTML = state.runes.length === 0
    ? '<div class="muted-sm">Aucune rune en stock. Farme le Géant ou le Dragon !</div>'
    : getRuneInventoryOrder().map(r => {
        const rs = RUNE_SETS[r.set];
        const lvl = r.lvl || 0;
        const cost = getRuneUpgradeCost(r);
        const revente = getRuneSellValue(r);
        return `
          <div class="rune-card ${runeRarClass(r)}">
            <div>
              <div class="flex-between">
                <span style="color:${rs.color};font-weight:900;">💎 ${rs.name}</span>
                <span class="rune-lvl-badge">+${lvl}</span>
              </div>
              ${runeSigilHtml(r)}
              <div style="font-weight:800;margin:3px 0;">+${r.val} ${r.mainStat.toUpperCase()}</div>
              ${runeSubsHtml(r)}
              ${runeRarHtml(r)}
              <div class="muted-sm" style="font-size:0.72rem;">${rs.desc}</div>
            </div>
            <div class="btn-row" style="justify-content:space-between;">
              <button class="btn btn-sm btn-green" onclick="equipRune('${r.rid}')">Équiper</button>
              ${lvl < MAX_RUNE_LEVEL ? `<button class="btn btn-sm btn-gold" onclick="upgradeInventoryRune('${r.rid}')" title="Améliorer (${cost}🟡)">🔨</button>` : ''}
              <button class="btn btn-sm btn-glass" onclick="sellRune('${r.rid}')" title="Revente : ${revente}🟡">+${revente}🟡</button>
            </div>
          </div>`;
      }).join('');
}

function selectRuneSlime(uid) { selectedRuneSlimeUid = uid; runeListOpen = false; renderRunesTab(); }
function toggleRuneList() { runeListOpen = !runeListOpen; renderRunesTab(); }
function equipRune(rid) {
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst) return;
  if (!Array.isArray(inst.runes)) inst.runes = [null, null, null, null];
  const emptyIdx = inst.runes.findIndex(r => r === null);
  if (emptyIdx === -1) return alert('Les 4 slots sont pleins !');
  const rIdx = state.runes.findIndex(r => r.rid === rid);
  if (rIdx === -1) return;
  inst.runes[emptyIdx] = state.runes.splice(rIdx, 1)[0];
  playSound('click');
  saveState(); renderRunesTab();
}
// Équipe les 4 meilleures runes du slime sélectionné (rareté, niveau, puis valeur). Le reste retourne en stock.
function equipBestRunes() {
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst) return;
  const pool = [...state.runes, ...(inst.runes || []).filter(Boolean)].sort(compareRunes);
  inst.runes = [0, 1, 2, 3].map(i => pool[i] || null);
  state.runes = pool.slice(4);
  playSound('click');
  saveState(); renderRunesTab();
}
function unequipRune(slotIdx) {
  const inst = state.collection.find(c => c.uid === selectedRuneSlimeUid);
  if (!inst || !inst.runes || !inst.runes[slotIdx]) return;
  state.runes.push(inst.runes[slotIdx]);
  inst.runes[slotIdx] = null;
  playSound('click');
  saveState(); renderRunesTab();
}
function sellRune(rid) {
  const rIdx = state.runes.findIndex(r => r.rid === rid);
  if (rIdx === -1) return;
  const r = state.runes[rIdx];
  const val = getRuneSellValue(r);
  if ((r.lvl || 0) >= 5 && !confirm(`Vendre la rune +${r.lvl} pour ${val}🟡 ? (50 % de l'or investi est rendu)`)) return;
  state.runes.splice(rIdx, 1);
  state.gold += val;
  playSound('click');
  saveState(); renderRunesTab();
}

// ==========================================
// 14. MOTEUR DE COMBAT (HISTOIRE / DONJONS / TOUR)
// ==========================================
// Venin : dégâts sur la durée en % des PV max, par pile, à chaque tour de l'unité empoisonnée (3 piles max).
const VENIN_PAR_PILE = 0.04;
const VENIN_PILES_MAX = 3;

// Statuts des combattants : icon = emoji affiché sur le badge, nom = texte au survol, label = texte court (textes flottants)
const STATUS_INFO = {
  noHeal:   { icon: '🚫', nom: 'Anti-soin',       label: 'ANTI-SOIN', type: 'debuff' },
  silence:  { icon: '🤐', nom: 'Silence',         label: 'SILENCE',   type: 'debuff' },
  defBreak: { icon: '🔨', nom: 'Défense brisée',  label: 'BRK DEF',   type: 'debuff' },
  defDown:  { icon: '🔻', nom: 'Défense réduite', label: 'DEF-',      type: 'debuff' },
  stun:     { icon: '💫', nom: 'Étourdi',         label: 'STUN',      type: 'debuff' },
  burn:     { icon: '🔥', nom: 'Brûlure',         label: 'BRÛLURE',   type: 'debuff' },
  venin:    { icon: '☠️', nom: 'Venin',           label: 'VENIN',     type: 'debuff' },
  atkUp:    { icon: '⚔️', nom: 'Attaque +',       label: 'ATK+',      type: 'buff' },
  defUp:    { icon: '🧱', nom: 'Défense +',       label: 'DEF+',      type: 'buff' },
  spdUp:    { icon: '⚡', nom: 'Vitesse +',       label: 'SPD+',      type: 'buff' },
  immunity: { icon: '🔒', nom: 'Immunité',        label: 'IMMUN',     type: 'buff' },
  regen:    { icon: '💚', nom: 'Régénération',    label: 'RÉGÉN.',    type: 'buff' },
  taunt:    { icon: '🎯', nom: 'Provocation',     label: 'PROVOC.',   type: 'buff' },
  guard:    { icon: '🛡️', nom: 'Garde',           label: 'GARDE',     type: 'buff' }
};
// Badge d'un statut sur un combattant : l'emoji se voit, le nom complet apparaît au survol
function badgeStatut(k, dur, u) {
  const info = STATUS_INFO[k];
  const piles = k === 'venin' && u.venomStacks > 1 ? ' ×' + u.venomStacks : '';
  return `<span class="badge b-${info.type}" title="${info.nom}">${info.icon}${piles} (${dur})</span>`;
}

let loopState = { active: false, current: 0, total: 0, wins: 0, gold: 0, loot: 0 };
let battle = {
  active: false, mode: 'dungeon',
  dungeonId: 'giant', floor: 1,
  zoneId: null, diff: 'normal', stageIdx: 0,
  towerFloor: 1,
  waves: [], waveIdx: 0,
  allies: [], enemies: [],
  turnUnit: null, targetId: null,
  auto: false, speed: 1, timer: null
};

function getDeckInstances() {
  return state.deck.map(uid => state.collection.find(c => c.uid === uid)).filter(Boolean);
}

function makeAllyUnit(inst, idx) {
  const data = getSlimeData(inst.id);
  const st = getUnitStats(inst);
  const u = {
    bid: `ally_${idx}`, uid: inst.uid, side: 'ally', name: data.name, elem: data.elem, data,
    awakened: !!inst.awakened, skillLvl: inst.skillLvl || 0, isBoss: false,
    maxHp: st.hp, hp: st.hp, atk: st.atk, def: st.def, spd: st.spd,
    sets: st.sets || [], hitCounter: 0, atb: Math.random() * 12, cds: [0, 0, 0], statuses: {},
    critRate: (st.crit || 0) / 100, lifesteal: st.lifesteal || 0
  };
  if (data.passive.id === 'tailwind') u.atb += 15;
  if (data.passive.id === 'bubble_shield') u.statuses.immunity = 1;
  return u;
}

function makeEnemyUnit(tpl, idx, scale, spdBonus = 0, isBossRoom = false) {
  const mode = battle.mode || 'dungeon';
  const diff = battle.diff || 'normal';
  const modeMult = mode === 'story'
    ? (MODE_DIFF_MULT.story[diff] ?? 1.0)
    : (MODE_DIFF_MULT[mode] ?? 1.0);
  const bossMult = isBossRoom
    ? (mode === 'story' ? (BOSS_ROOM_MULT.story[diff] ?? 1.0) : (BOSS_ROOM_MULT[mode] ?? 1.0))
    : 1.0;
  const autoMult = battle.auto ? AUTO_DIFF_MULT : 1.0;
  const finalScale = scale * modeMult * bossMult * autoMult;
  const spdMult = ENEMY_SPD_MULT[diff] ?? 1.0;

  return {
    bid: `enemy_${idx}`, side: 'enemy', name: tpl.name, elem: tpl.elem, data: tpl,
    awakened: false, skillLvl: 0, isBoss: !!tpl.isBoss,
    maxHp: Math.round(tpl.hp * finalScale), hp: Math.round(tpl.hp * finalScale),
    atk: Math.round(tpl.atk * finalScale), def: Math.round(tpl.def * finalScale),
    spd: Math.round((tpl.spd + spdBonus) * spdMult),
    sets: [], hitCounter: 0, atb: Math.random() * 10, cds: [0, 0, 0], statuses: tpl.passive?.id === 'rune_guard' ? { guard: 1 } : {}
  };
}

// Multiplicateur de PV du mode en cours (Histoire selon sa difficulté, Tour, Donjon…), sans le malus Auto.
// À appeler une fois `battle` remplacé : il lit le mode et la difficulté du combat en cours.
function multPVMode() {
  const mode = battle.mode || 'dungeon';
  const diff = battle.diff || 'normal';
  return mode === 'story' ? (MODE_DIFF_MULT.story[diff] ?? 1.0) : (MODE_DIFF_MULT[mode] ?? 1.0);
}

// Échelle des monstres d'un étage Tour ou Hall : multiplicateur de la courbe, moins le ×3 du mode (réajouté par makeEnemyUnit).
function echelleMultiplicateur(mult) { return mult / multPVMode(); }

// Skin du fond de combat : Halls (par élément), donjons Géant et Dragon ; les étages et boss de la Tour ont les leurs
function skinDeDonjon(d) {
  if (d.category === 'hall') return 'hall';
  return ['giant', 'dragon'].includes(d.id) ? d.id : '';
}
// Classe du bandeau de carte : skin-hall-<élément> pour les Halls, skin-giant ou skin-dragon sinon
function classeSkinCarte(d) {
  const s = skinDeDonjon(d);
  return s ? ` skin-${s}${d.category === 'hall' ? '-' + d.elem : ''}` : '';
}
function openBattleOverlay(themeElem, title, skin = '') {
  document.getElementById('battle-overlay').style.display = 'flex';
  document.getElementById('arena-stage').className = `arena-stage theme-${themeElem}${skin ? ' skin-' + skin : ''}`;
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
  if (getDeckInstances().length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');
  loopState.active = false;
  document.getElementById('loop-banner').style.display = 'none';
  document.getElementById('btn-stop-loop').style.display = 'none';
  lancerNiveauHistoire(zoneId, diff, stageIdx);
}

// Crée le combat d'un niveau histoire. Ne touche pas à la boucle : sert aussi aux relances de boucle.
function lancerNiveauHistoire(zoneId, diff, stageIdx) {
  const deckInsts = getDeckInstances();
  if (deckInsts.length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');

  const zone = CAMPAIGN_ZONES.find(z => z.id === zoneId);
  const stage = zone.stages[stageIdx];
  const scale = stage.scale * STORY_DIFFS[diff].mult;
  const spdBonus = diff === 'hell' ? 12 : diff === 'hard' ? 6 : 0;

  clearTimeout(battle.timer);
  const { auto, speed } = battle;
  // Le nouveau combat existe avant ses monstres : ils lisent son mode et sa difficulté, pas ceux du combat précédent.
  battle = {
    active: true, mode: 'story', zoneId, diff, stageIdx, towerFloor: 1, waves: [],
    waveIdx: 0, allies: deckInsts.map((inst, i) => makeAllyUnit(inst, i)),
    enemies: [], turnUnit: null, targetId: null, auto, speed, timer: null
  };
  battle.waves = stage.waves.map(w => w.map((tpl, i) => makeEnemyUnit(tpl, i, scale, spdBonus)));

  openBattleOverlay(zone.elem, `${stage.name} (${STORY_DIFFS[diff].label})`);
  loadCurrentWave();
  nextTurn();
}

// Boucle histoire ×5 / ×10 : débloquée après une victoire de ce niveau en Auto. Comme les donjons, la boucle passe en Auto.
function lancerBoucleHistoire(zoneId, diff, stageIdx, n) {
  const zone = CAMPAIGN_ZONES.find(z => z.id === zoneId);
  const key = `${diff}_${zone.id}_${zone.stages[stageIdx].id}`;
  if (!(state.storyAutoCleared || {})[key]) return alert('Gagne ce niveau une fois en mode Auto pour débloquer les boucles.');
  if (getDeckInstances().length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');
  clearTimeout(battle.timer);
  loopState = { active: true, current: 1, total: n, wins: 0, gold: 0, loot: 0 };
  battle.auto = true;
  document.getElementById('btn-auto').textContent = '🤖 Auto : ON';
  document.getElementById('btn-stop-loop').style.display = 'inline-block';
  lancerNiveauHistoire(zoneId, diff, stageIdx);
  updateLoopBanner();
}

function startTowerFloor(floor) {
  const deckInsts = getDeckInstances();
  if (deckInsts.length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');
  loopState.active = false;
  document.getElementById('loop-banner').style.display = 'none';
  document.getElementById('btn-stop-loop').style.display = 'none';

  const cfg = getTowerFloorConfig(floor);
  clearTimeout(battle.timer);
  const { auto, speed } = battle;
  battle = {
    active: true, mode: 'tower', diff: 'normal', towerFloor: cfg.floor, waves: [],
    waveIdx: 0, allies: deckInsts.map((inst, i) => makeAllyUnit(inst, i)),
    enemies: [], turnUnit: null, targetId: null, auto, speed, timer: null
  };
  const scale = echelleMultiplicateur(cfg.mult);
  battle.waves = cfg.waves.map(w => w.map((tpl, i) => makeEnemyUnit(tpl, i, scale, cfg.spdBonus)));

  openBattleOverlay(cfg.elem, `🗼 Tour de l'Épreuve — Étage ${cfg.floor}${cfg.summit ? ' — SOMMET' : cfg.isBoss ? ' (BOSS)' : ''}`, cfg.summit ? 'tour-sommet' : cfg.isBoss ? 'tour-boss' : 'tour');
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

// Échelle des ennemis par étage de donjon. Étages 1 et 2 allégés (60 % et 80 %).
function echelleDonjon(floor) {
  const allege = { 1: 0.6, 2: 0.8 }[floor] ?? 1;
  return (1 + (floor - 1) * 0.28) * allege;
}

function launchDungeonFight(dungeonId, floor) {
  clearTimeout(battle.timer);
  const deckInsts = getDeckInstances();
  const d = DUNGEONS[dungeonId];
  const { auto, speed } = battle;
  battle = {
    active: true, mode: 'dungeon', diff: 'normal', dungeonId, floor, towerFloor: 1, waves: [],
    waveIdx: 0, allies: deckInsts.map((inst, i) => makeAllyUnit(inst, i)),
    enemies: [], turnUnit: null, targetId: null, auto, speed, timer: null
  };
  // Halls : multiplicateur exponentiel de la courbe des Halls. Donjons de runes : échelle d'origine, inchangée.
  const scale = d.category === 'hall' ? echelleMultiplicateur(multHall(floor)) : echelleDonjon(floor);
  battle.waves = [
    d.wave1.map((t, i) => makeEnemyUnit(t, i, scale * 0.85, floor * 2)),
    d.wave2.map((t, i) => makeEnemyUnit(t, i, scale * 0.95, floor * 2)),
    [d.crystals[0], d.boss, d.crystals[1]].map((t, i) => makeEnemyUnit(t, i, scale, floor * 2))
  ];

  openBattleOverlay(d.elem, `${d.name} — Étage B${floor}`, skinDeDonjon(d));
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
  // Passif Dard d’Ouverture : chaque allié vivant qui le porte empoisonne les ennemis vivants au début de la vague.
  const empoisonneurs = battle.allies.filter(a => a.hp > 0 && a.data.passive.id === 'ouverture_venimeuse').length;
  for (let i = 0; i < empoisonneurs; i++) battle.enemies.forEach(e => { if (e.hp > 0 && !e.statuses.immunity) appliquerStatut(e, 'venin', 3); });
  if (empoisonneurs) logMsg(`☠️ Dard d’Ouverture : ennemis empoisonnés (${empoisonneurs} pile${empoisonneurs > 1 ? 's' : ''})`);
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
  statutFocusAuto();
  if (battle.active && battle.auto && battle.turnUnit && battle.turnUnit.side === 'ally') runAI(battle.turnUnit);
}

function toggleSpeed() {
  battle.speed = battle.speed === 1 ? 2 : battle.speed === 2 ? 3 : 1;
  document.getElementById('btn-speed').textContent = `⏩ x${battle.speed}`;
}

function spawnFloatText(bid, text, cls = 'ft-dmg') {
  if (!userSettings.floatingText) return;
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
      battle.timer = setTimeout(() => { loadCurrentWave(); nextTurn(); }, 720 / battle.speed);
      return;
    }
    return endBattle(true);
  }

  let actor = forcedActor;
  if (!actor) {
    const allAlive = [...aliveAllies, ...aliveEnemies];
    let ready = allAlive.filter(u => u.atb >= 100);
    while (ready.length === 0) {
      allAlive.forEach(u => { u.atb += Math.max(1, u.spd * (u.statuses.spdUp ? 1.3 : 1)) * 0.08; });
      ready = allAlive.filter(u => u.atb >= 100);
    }
    ready.sort((a, b) => b.atb - a.atb);
    actor = ready[0];
    actor.atb = 0;
  }

  battle.turnUnit = actor;
  actor.cds = actor.cds.map(c => Math.max(0, c - 1));

  if (actor.data.passive.id === 'royal_aura') {
    const team = (actor.side === 'ally' ? aliveAllies : aliveEnemies).filter(u => !u.statuses.noHeal); // anti-soin : pas de soin
    const lowest = [...team].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (lowest && lowest.hp < lowest.maxHp) {
      const heal = Math.round(lowest.maxHp * 0.12 * SOIN_MULT);
      lowest.hp = Math.min(lowest.maxHp, lowest.hp + heal);
      spawnFloatText(lowest.bid, `+${heal}`, 'ft-heal');
    }
  }

  if (!aliveEnemies.some(e => e.bid === battle.targetId)) battle.targetId = aliveEnemies[0].bid;
  if (battle.focusId && !aliveEnemies.some(e => e.bid === battle.focusId)) battle.focusId = null; // l'ennemi focus est tombé
  renderArena();

  if (startOfTurnEffects(actor)) {
    battle.timer = setTimeout(() => nextTurn(), 460 / battle.speed);
    return;
  }

  if (actor.statuses.stun) {
    spawnFloatText(actor.bid, 'STUN!', 'ft-info');
    logMsg(`💫 ${actor.name} est étourdi !`);
    tickStatuses(actor);
    battle.timer = setTimeout(() => nextTurn(), 460 / battle.speed);
    return;
  }

  if (battle.auto && actor.side === 'ally') statutFocusAuto();
  if (actor.side === 'enemy' || battle.auto) {
    battle.timer = setTimeout(() => runAI(actor), 390 / battle.speed);
  } else {
    document.getElementById('battle-status').textContent = `⚔️ C'est au tour de ${actor.name} !`;
  }
}

// Début de tour : brûlure (dégâts) puis régénération (soins). Renvoie true si l'unité meurt de brûlure.
function startOfTurnEffects(unit) {
  if (unit.statuses.burn) {
    const dmg = Math.max(1, Math.round(unit.maxHp * 0.05));
    unit.hp = Math.max(0, unit.hp - dmg);
    spawnFloatText(unit.bid, `🔥 -${dmg}`, 'ft-dmg');
    logMsg(`   🔥 ${unit.name} subit la brûlure -${dmg}${unit.hp === 0 ? ' ☠️' : ''}`);
  }
  if (unit.statuses.venin) {
    const piles = unit.venomStacks || 1;
    const dV = Math.max(1, Math.round(unit.maxHp * VENIN_PAR_PILE * piles));
    unit.hp = Math.max(0, unit.hp - dV);
    spawnFloatText(unit.bid, `☠️ -${dV}`, 'ft-dmg');
    logMsg(`   ☠️ ${unit.name} subit le venin (${piles} pile${piles > 1 ? 's' : ''}) -${dV}${unit.hp === 0 ? ' ☠️' : ''}`);
  }
  if (unit.hp > 0 && unit.statuses.regen && !soinBloque(unit)) {
    const heal = Math.max(1, Math.round(unit.maxHp * 0.05 * SOIN_MULT));
    unit.hp = Math.min(unit.maxHp, unit.hp + heal);
    spawnFloatText(unit.bid, `+${heal}`, 'ft-heal');
  }
  renderArena();
  return unit.hp <= 0;
}

// Choix de la compétence : S3, puis S2, puis S1 (les compétences en recharge sont ignorées).
// Une Résurrection n'est jouée qu'une fois par combat, et seulement si un allié est tombé.
// Une compétence de soin, de bonus ou de nettoyage n'est lancée que si elle sert à quelque chose (sinon l'unité attaque).
function competenceUtile(actor, skill) {
  const side = actor.side === 'ally' ? battle.allies : battle.enemies;
  const vivants = side.filter(u => u.hp > 0);
  if (skill.type === 'taunt') return !actor.statuses.taunt;
  if (skill.type === 'self') return !!skill.buff && !actor.statuses[skill.buff.id];
  if (skill.type === 'shieldLow') return vivants.some(u => !(u.shield > 0));
  if (skill.type !== 'allies' && skill.type !== 'healLow') return true; // attaques : toujours utiles
  const soigne = !!skill.healPct || !!skill.hpPct || skill.type === 'healLow';
  if (soigne && vivants.some(u => u.hp < u.maxHp)) return true;
  const bonus = [skill.buff, skill.teamBuff].filter(Boolean).map(b => b.id);
  if (bonus.some(id => vivants.some(u => !u.statuses[id]))) return true;
  if (skill.atbBoost) return true;
  if (skill.cleanse && vivants.some(u => Object.keys(u.statuses).some(k => STATUS_INFO[k]?.type === 'debuff'))) return true;
  return false;
}

function pickSkillIdx(actor) {
  if (actor.statuses.silence) return 0; // Silence : attaque de base seulement
  const side = actor.side === 'ally' ? battle.allies : battle.enemies;
  for (const i of [2, 1, 0]) {
    if (actor.cds[i] > 0) continue;
    if (actor.data.skills[i].type === 'revive' && (actor.reviveUsed || !side.some(u => u.hp <= 0))) continue;
    if (i > 0 && !competenceUtile(actor, actor.data.skills[i])) continue; // soin ou bonus inutile ici : on passe
    return i;
  }
  return 0;
}

function runAI(actor) {
  if (!battle.active || battle.turnUnit !== actor) return;
  const skillIdx = pickSkillIdx(actor);
  const skill = actor.data.skills[skillIdx];
  const opponents = (actor.side === 'ally' ? battle.enemies : battle.allies).filter(u => u.hp > 0);
  const taunter = actor.side === 'ally' ? battle.enemies.find(e => e.hp > 0 && e.statuses.taunt) : null;
  const boss = actor.side === 'ally' ? battle.enemies.find(e => e.isBoss && e.hp > 0) : null;
  // Focus du joueur (mode Auto) : les alliés visent cet ennemi, sauf provocation ou cible aléatoire
  const focused = actor.side === 'ally' && battle.auto ? opponents.find(u => u.bid === battle.focusId) : null;
  let target;
  if (taunter) target = taunter;
  else if (focused && !skill.targetRandom) target = focused;
  else if (skill.targetRandom) target = opponents[Math.floor(Math.random() * opponents.length)];
  else if (actor.data.passive.id === 'hunter_eye') target = [...opponents].sort((a, b) => a.hp - b.hp)[0];
  else target = boss || [...opponents].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
  executeSkill(actor, skillIdx, target);
}

function playerCast(skillIdx) {
  const actor = battle.turnUnit;
  if (!battle.active || !actor || actor.side !== 'ally' || actor.cds[skillIdx] > 0) return;
  if (actor.statuses.silence && skillIdx !== 0) { spawnFloatText(actor.bid, 'SILENCE', 'ft-info'); return; } // Silence : attaque de base seulement
  const taunter = battle.enemies.find(e => e.hp > 0 && e.statuses.taunt);
  const target = taunter || battle.enemies.find(e => e.bid === battle.targetId && e.hp > 0) || battle.enemies.find(e => e.hp > 0);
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

  // Attaquants (DPS, exécuteurs, nukers, critiques) : l'attaque de base rend 10 % d'ATB.
  if (skillIdx === 0 && actor.side === 'ally' && actor.data.attaquant) actor.atb = Math.min(100, actor.atb + 10);
  triggerFighterAnim(actor.bid, actor.side === 'ally' ? 'anim-lunge-right' : 'anim-lunge-left');
  // Bonus d'équipe (ex. DEF équipe +50 %) : appliqué à toute compétence, soins compris.
  if (skill.teamBuff) allies.forEach(a => { a.statuses[skill.teamBuff.id] = skill.teamBuff.dur; });

  if (skill.type === 'allies') {
    playSound('heal');
    const vieLanceur = actor.hp; // soin « selon sa vie » : lu une fois, avant de soigner les alliés (le lanceur en fait partie)
    allies.forEach(a => {
      if (skill.cleanse) Object.keys(a.statuses).forEach(k => { if (STATUS_INFO[k]?.type === 'debuff') delete a.statuses[k]; });
      if ((skill.healPct || skill.hpPct) && !soinBloque(a)) {
        const heal = Math.round((skill.hpPct ? vieLanceur * skill.hpPct : a.maxHp * skill.healPct) * skillPowerMult * SOIN_MULT);
        a.hp = Math.min(a.maxHp, a.hp + heal);
        spawnFloatText(a.bid, `+${heal}`, 'ft-heal');
      }
      if (skill.atbBoost) { a.atb = Math.min(100, a.atb + skill.atbBoost); spawnFloatText(a.bid, '+ATB', 'ft-info'); }
      if (skill.buff) a.statuses[skill.buff.id] = skill.buff.dur;
    });
  } else if (skill.type === 'healLow') {
    const low = [...allies].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (low) {
      if (skill.cleanse) Object.keys(low.statuses).forEach(k => { if (STATUS_INFO[k]?.type === 'debuff') delete low.statuses[k]; });
      if (!soinBloque(low)) {
        const heal = Math.round((skill.hpPct ? actor.hp * skill.hpPct : low.maxHp * skill.healPct) * skillPowerMult * SOIN_MULT);
        low.hp = Math.min(low.maxHp, low.hp + heal);
        playSound('heal');
        spawnFloatText(low.bid, `+${heal}`, 'ft-heal');
        logMsg(`   💚 ${low.name} +${heal}`);
      }
    }
  } else if (skill.type === 'shieldLow') {
    const low = [...allies].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (low) {
      const amount = Math.round(low.maxHp * skill.shieldPct * skillPowerMult);
      low.shield = (low.shield || 0) + amount;
      spawnFloatText(low.bid, `🛡️ +${amount}`, 'ft-info');
      logMsg(`   🛡️ ${low.name} reçoit un bouclier (${amount})`);
    }
  } else if (skill.type === 'revive') {
    actor.reviveUsed = true;
    const corpse = (actor.side === 'ally' ? battle.allies : battle.enemies).find(u => u.hp <= 0);
    if (corpse) {
      corpse.hp = Math.max(1, Math.round(corpse.maxHp * skill.revivePct));
      corpse.statuses = {};
      corpse.atb = 0;
      spawnFloatText(corpse.bid, 'RÉSURRECTION', 'ft-heal');
      logMsg(`   ✨ ${actor.name} relève ${corpse.name} !`);
    }
  } else if (skill.type === 'taunt') {
    actor.statuses.taunt = skill.dur;
    spawnFloatText(actor.bid, 'PROVOCATION', 'ft-info');
    logMsg(`   📣 ${actor.name} attire les coups !`);
  } else if (skill.type === 'self') {
    if (skill.buff) actor.statuses[skill.buff.id] = skill.buff.dur;
    if (skill.atbBoost) actor.atb = Math.min(100, actor.atb + skill.atbBoost);
    spawnFloatText(actor.bid, 'RENFORCÉ', 'ft-info');
    logMsg(`   🔰 ${actor.name} se renforce`);
  } else {
    const targets = skill.type === 'aoe' ? enemies : [target];

    targets.forEach(t => {
      if (!t || t.hp <= 0) return;
      if (t.data.passive.id === 'mist_dodge' && Math.random() < 0.15) {
        spawnFloatText(t.bid, 'ESQUIVE', 'ft-info');
        logMsg(`   💨 ${t.name} esquive !`);
        return;
      }
      if (skill.strip) Object.keys(t.statuses).forEach(k => { if (STATUS_INFO[k]?.type === 'buff') delete t.statuses[k]; });

      // defScale : les dégâts suivent la DÉFENSE du lanceur au lieu de son ATK (bruisers, tanks)
      let atkVal = skill.defScale ? actor.def * skill.defScale * (actor.statuses.defUp ? 1.5 : 1.0) : actor.atk * (actor.statuses.atkUp ? 1.5 : 1.0);
      if (actor.data.passive.id === 'solar_burn' && actor.hp > actor.maxHp * 0.5) atkVal *= 1.15;
      if (actor.data.passive.id === 'broken_wrath' && actor.hp < actor.maxHp * 0.5) atkVal *= 1.4;

      const defVal = t.def * (t.statuses.defBreak ? 0.3 : t.statuses.defDown ? 0.6 : 1.0) * (t.statuses.defUp ? 1.5 : 1.0) * (1 - (skill.pierce || 0));
      const elemMult = ELEMENTS[actor.elem].beats === t.elem ? 1.2 : (ELEMENTS[t.elem].beats === actor.elem ? 0.85 : 1.0);
      let bonus = skillPowerMult;
      if (skill.vsDebuffed && Object.keys(t.statuses).some(k => STATUS_INFO[k]?.type === 'debuff')) bonus *= skill.vsDebuffed;
      if (skill.vsLow && t.hp < t.maxHp * skill.vsLow.below) bonus *= skill.vsLow.mult;
      if (actor.data.passive.id === 'molten' && t.statuses.defBreak) bonus += 0.20;
      let isCrit = false;
      if (actor.data.passive.id === 'blade_focus' && Math.random() < 0.25) { bonus += 0.50; isCrit = true; }
      if (!isCrit && actor.critRate && Math.random() < actor.critRate) { bonus += 0.50; isCrit = true; }

      let rawDmg = (atkVal * (skill.mult ?? 1) * elemMult * bonus) * (150 / (150 + defVal));
      if (t.data.passive.id === 'stone_skin') rawDmg *= 0.82;
      if (t.statuses.guard) rawDmg *= 0.65;

      let finalDmg = Math.max(15, Math.round(rawDmg * (0.92 + Math.random() * 0.16)));
      if (t.shield > 0) {
        const absorbed = Math.min(t.shield, finalDmg);
        t.shield -= absorbed;
        finalDmg -= absorbed;
      }
      t.hp = Math.max(0, t.hp - finalDmg);
      triggerFighterAnim(t.bid, 'anim-hit');
      playSound(isCrit ? 'crit' : 'hit');
      if (finalDmg > 0) {
        spawnFloatText(t.bid, isCrit ? `CRIT -${finalDmg}` : `-${finalDmg}`, isCrit ? 'ft-crit' : 'ft-dmg');
        logMsg(`   💥 ${t.name} -${finalDmg}${isCrit ? ' CRIT' : ''}${t.hp === 0 ? ' ☠️' : ''}`);
      } else {
        spawnFloatText(t.bid, '🛡️ BLOQUÉ', 'ft-info');
        logMsg(`   🛡️ ${t.name} bloque l'attaque`);
      }
      const lsRate = Math.max(skill.lifesteal || 0, actor.lifesteal || 0);
      if (lsRate && finalDmg > 0 && actor.hp > 0 && !soinBloque(actor)) {
        const vol = Math.max(1, Math.round(finalDmg * lsRate * SOIN_MULT));
        actor.hp = Math.min(actor.maxHp, actor.hp + vol);
        spawnFloatText(actor.bid, `+${vol}`, 'ft-heal');
      }
      if (t.data.passive.id === 'quartz_reflect' && finalDmg > 0 && actor.hp > 0) {
        const back = Math.max(1, Math.round(finalDmg * 0.10));
        actor.hp = Math.max(0, actor.hp - back);
        spawnFloatText(actor.bid, `↩ -${back}`, 'ft-dmg');
        logMsg(`   ✨ ${t.name} renvoie ${back} dégâts à ${actor.name}`);
      }

      if (t.data.passive.id === 'peau_toxique' && finalDmg > 0 && actor.hp > 0 && !actor.statuses.immunity) {
        appliquerStatut(actor, 'venin', 3); // 3 : le tick de fin d'action de l'attaquant retire un tour
        spawnFloatText(actor.bid, 'VENIN', 'ft-info');
        logMsg(`   ☠️ ${actor.name} est empoisonné par ${t.name}`);
      }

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
            appliquerStatut(t, skill.debuff.id, skill.debuff.dur, skill.debuff.piles || 1);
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

  // Attaquants : après leur 3e sort, ATK+ pendant 2 tours (dur 3 : le décompte de fin d'action en retire un).
  if (skillIdx === 2 && actor.side === 'ally' && actor.data.attaquant) actor.statuses.atkUp = 3;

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
    battle.timer = setTimeout(() => nextTurn(), 380 / battle.speed);
  }, 230 / battle.speed);
}

// Anti-soin : une unité sous ANTI-SOIN ne reçoit plus aucun soin (affiche ANTI-SOIN). Renvoie true si le soin est bloqué.
function soinBloque(u) {
  if (!u.statuses.noHeal) return false;
  spawnFloatText(u.bid, 'ANTI-SOIN', 'ft-info');
  return true;
}

// Applique un statut. Le VENIN s'empile (3 piles max) et rafraîchit sa durée ; les autres statuts sont simplement posés.
function appliquerStatut(u, id, dur, piles = 1) {
  if (id !== 'venin') { u.statuses[id] = dur; return; }
  const actuelles = u.statuses.venin ? (u.venomStacks || 1) : 0;
  u.venomStacks = Math.min(VENIN_PILES_MAX, actuelles + piles);
  u.statuses.venin = dur;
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
    lvlUps += addSlimeXp(inst, xpAmount);
  });
  return lvlUps;
}

function endBattle(win) {
  battle.active = false;
  battle.turnUnit = null;
  let chips = [];
  let goldGain = 0;
  let lootCount = 0;

  if (win) {
    state.totalWins = (state.totalWins || 0) + 1;
    playSound('win');

    if (battle.mode === 'story') {
      const zone = CAMPAIGN_ZONES.find(z => z.id === battle.zoneId);
      const stage = zone.stages[battle.stageIdx];
      const key = `${battle.diff}_${zone.id}_${stage.id}`;
      const isFirst = !state.storyCleared[key];
      const dCfg = STORY_DIFFS[battle.diff];
      state.storyAutoCleared = state.storyAutoCleared || {};
      if (battle.auto && !state.storyAutoCleared[key]) {
        state.storyAutoCleared[key] = true;
        chips.push('🔁 Boucles ×5 et ×10 débloquées !');
      }

      goldGain = Math.round(70 * stage.scale * dCfg.goldMult);
      state.gold += goldGain;
      chips.push(`🟡 +${goldGain} Gelée`);

      const xpGain = Math.round(45 * stage.scale * dCfg.goldMult);
      const ups = grantBattleXP(xpGain);
      chips.push(`⭐ +${xpGain} XP${ups ? ` (${ups} Level Up !)` : ''}`);

      if (isFirst) {
        state.storyCleared[key] = true;
        const rew = getStoryFirstReward(stage, battle.diff);
        chips = chips.concat(grantRewardBundle(rew).map(c => c + ' (1ère vic.)'));
      } else if (Math.random() < 0.02) { // Vélins en répétition : 2 % par victoire (avant : 4 %, 5 %, 11 %, 22 %)
        state.boosters++;
        chips.push('🎴 +1 Vélin Mystique (Drop !)');
      }
    } else if (battle.mode === 'tower') {
      const cfg = getTowerFloorConfig(battle.towerFloor);
      const isFirst = cfg.floor > (state.towerMaxCleared || 0);
      goldGain = cfg.gold;
      state.gold += goldGain;
      chips.push(`🟡 +${goldGain} Gelée`);

      const ups = grantBattleXP(cfg.xp);
      chips.push(`⭐ +${cfg.xp} XP${ups ? ` (${ups} Level Up !)` : ''}`);

      if (isFirst) {
        state.towerMaxCleared = cfg.floor;
        if (cfg.milestone) chips = chips.concat(grantRewardBundle(cfg.milestone.reward).map(c => c + ' (Palier !)'));
        else if (cfg.summit) chips = chips.concat(grantRewardBundle(TOWER_SOMMET.reward).map(c => c + ' (Sommet !)'));
        else if (cfg.floor % 2 === 0) { state.ldPieces += 3; chips.push('☯️ +3 frag. L&D'); }
        else { state.legendPieces += 4; chips.push('🌟 +4 frag. Lég.'); }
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

      // Étage B10 franchi (Halls, Géant, Dragon) : alimente la mission « Maître des Donjons ».
      if (battle.floor >= 10) {
        state.dungeonFloor10Cleared = state.dungeonFloor10Cleared || {};
        state.dungeonFloor10Cleared[battle.dungeonId] = true;
      }

      if (d.essenceDrop) {
        // Essences d'éveil : ESSENCE_DROP_CHANCE par victoire (avant : à chaque victoire).
        if (Math.random() < ESSENCE_DROP_CHANCE) {
          const qty = 2 + Math.floor(battle.floor * 0.95);
          state.essences[d.essenceDrop] = (state.essences[d.essenceDrop] || 0) + qty;
          lootCount = qty;
          chips.push(`✨ +${qty} essence ${ELEMENTS[d.essenceDrop].name}`);
        }
      } else {
        // Donjon de runes : RUNE_DROP_CHANCE par victoire ; la 1re victoire de chaque étage donne toujours une rune.
        const etageKey = `${battle.dungeonId}_${battle.floor}`;
        state.runeFirstClears = state.runeFirstClears || {};
        const premiereFois = !state.runeFirstClears[etageKey];
        state.runeFirstClears[etageKey] = true;
        if (premiereFois || Math.random() < RUNE_DROP_CHANCE) {
          const dropSet = d.drops[Math.floor(Math.random() * d.drops.length)];
          const rar = rollRuneRarity(battle.floor);
          const r = createRune(dropSet, null, null, rar);
          const echelle = 1 + (battle.floor - 1) * 0.12;
          r.val = Math.round(r.val * echelle);
          r.subs.forEach(s => { if (!RUNE_SUBS[s.k].pct) s.v = Math.round(s.v * echelle); });
          state.runes.push(r);
          const subsTxt = r.subs.map(s => `+${s.v}${RUNE_SUBS[s.k].pct ? '%' : ''} ${RUNE_SUBS[s.k].label}`).join(' • ');
          chips.push(`💎 ${RUNE_RARITY[rar].name} ${RUNE_SETS[r.set].name} (+${r.val} ${r.mainStat.toUpperCase()}${subsTxt ? ' • ' + subsTxt : ''})`);
          lootCount = 1;
        }
      }

      grantHallDust(d, battle.floor);

      // Petit bonus de fragments en donjon élevé
      if (Math.random() < 0.25) {
        if (Math.random() < 0.5) { state.ldPieces += 2; chips.push('☯️ +2 frag. L&D'); }
        else { state.legendPieces += 3; chips.push('🌟 +3 frag. Lég.'); }
      }
    }

    if (loopState.active) { loopState.wins++; loopState.gold += goldGain; loopState.loot += lootCount; }
  }

  saveState();
  renderArena();

  if (loopState.active && battle.mode !== 'survie') { // la boucle survie est gérée dans extension.js
    updateLoopBanner();
    if (loopState.current < loopState.total) {
      loopState.current++;
      // La relance reprend le même type de combat : niveau histoire ou étage de donjon
      const relance = battle.mode === 'story'
        ? () => lancerNiveauHistoire(battle.zoneId, battle.diff, battle.stageIdx)
        : () => launchDungeonFight(battle.dungeonId, battle.floor);
      battle.timer = setTimeout(() => { updateLoopBanner(); relance(); }, 1000 / battle.speed);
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
    : '<span class="reward-chip">Astuce : Ouvre tes Vélins, améliore tes Runes ou utilise une Potion d’XP !</span>';

  let actionsHtml = '';
  if (battle.mode === 'story') {
    actionsHtml += `<button class="btn btn-gold" onclick="startCampaignStage('${battle.zoneId}', '${battle.diff}', ${battle.stageIdx})">🔁 Rejouer</button>`;
    const zone = CAMPAIGN_ZONES.find(z => z.id === battle.zoneId);
    if (win && battle.stageIdx < zone.stages.length - 1) {
      actionsHtml += `<button class="btn btn-green" onclick="startCampaignStage('${battle.zoneId}', '${battle.diff}', ${battle.stageIdx + 1})">➡️ Niveau suivant</button>`;
    }
  } else if (battle.mode === 'tower') {
    actionsHtml += `<button class="btn btn-gold" onclick="startTowerFloor(${battle.towerFloor})">🔁 Rejouer</button>`;
    if (win && battle.towerFloor === 50) {
      actionsHtml += `<button class="btn btn-green" onclick="lancerSommet()">⬆️ Monter au sommet (étage 51)</button>`;
    } else if (win && battle.towerFloor < 50) {
      actionsHtml += `<button class="btn btn-green" onclick="startTowerFloor(${battle.towerFloor + 1})">⬆️ Étage ${battle.towerFloor + 1}</button>`;
    }
  } else {
    actionsHtml += `<button class="btn btn-gold" onclick="launchDungeonFight('${battle.dungeonId}', ${battle.floor})">🔁 Rejouer B${battle.floor}</button>`;
  }
  actionsHtml += `<button class="btn btn-glass" onclick="exitBattle()">🗺️ Retour</button>`;
  document.getElementById('result-actions').innerHTML = actionsHtml;
  box.style.display = 'block';
}

// Sélection : en manuel, la cible = le focus. En Auto, toucher un ennemi le focus (re-toucher relâche).
function selectTarget(bid) {
  battle.targetId = bid;
  battle.focusId = battle.auto ? (battle.focusId === bid ? null : bid) : bid;
  statutFocusAuto();
  renderArena();
}

// Ligne de statut en mode Auto : nomme l'ennemi focus, ou dit comment en choisir un
function statutFocusAuto() {
  const el = document.getElementById('battle-status');
  if (!el) return;
  if (!battle.auto) {
    if (el.textContent.startsWith('🤖')) {
      el.textContent = battle.turnUnit && battle.turnUnit.side === 'ally' ? `⚔️ C'est au tour de ${battle.turnUnit.name} !` : '';
    }
    return;
  }
  const f = (battle.enemies || []).find(e => e.bid === battle.focusId && e.hp > 0);
  el.textContent = f
    ? `🤖 Auto · 🎯 Focus : ${f.name} (re-touche pour relâcher)`
    : '🤖 Auto · touche un ennemi pour le focus';
}

// Code couleur des cases de compétence : type d'effet principal (affiché sur la case et dans la légende)
const SKILL_KINDS = {
  attack: { icon: '⚔️', label: 'DÉGÂTS', legende: 'Dégâts, 1 cible' },
  aoe:    { icon: '💥', label: 'ZONE', legende: 'Dégâts de zone' },
  heal:   { icon: '💚', label: 'SOIN', legende: 'Soin' },
  shield: { icon: '🛡️', label: 'BOUCLIER', legende: 'Bouclier' },
  buff:   { icon: '✨', label: 'BONUS', legende: 'Bonus alliés' },
  debuff: { icon: '⬇️', label: 'MALUS', legende: 'Malus ennemis' },
  taunt:  { icon: '🎯', label: 'PROVOC.', legende: 'Provocation' },
  revive: { icon: '✚', label: 'RÉVEIL', legende: 'Résurrection' },
};
function skillKind(s) {
  if (s.type === 'revive') return 'revive';
  if (s.type === 'taunt') return 'taunt';
  if (s.type === 'shieldLow') return 'shield';
  if (s.type === 'healLow' || s.healPct > 0 || s.hpPct > 0) return 'heal';
  if (s.mult > 0) return s.type === 'aoe' ? 'aoe' : 'attack';
  if (s.debuff) return 'debuff';
  return 'buff';
}

// Sorts d'un slime (équipe et invocation) : detail = description complète, sinon nom et type seulement.
// Même source que le combat (s.name, s.desc, skillKind) : les textes ne peuvent pas diverger.
function sortsHtml(data, detail = true) {
  const lignes = data.skills.map((s, idx) => {
    const kind = skillKind(s);
    const info = SKILL_KINDS[kind];
    const malus = (kind === 'attack' || kind === 'aoe') && s.debuff ? ' + MALUS' : '';
    return `
      <div class="sort-row" data-kind="${kind}">
        <div class="sort-titre"><span class="sort-ico">${info.icon}</span><span>S${idx + 1} • ${s.name}</span><span class="sort-tag">${info.label}${malus}</span></div>
        ${detail ? `<div class="sort-desc">${s.desc}</div>` : ''}
      </div>`;
  }).join('');
  return `<div class="card-sorts" onclick="event.stopPropagation()">${lignes}</div>`;
}

function renderArena() {
  // Un boss vivant fait rétrécir ses sbires (les ennemis qui combattent avec lui)
  const bossVivant = battle.enemies.some(e => e.isBoss && e.hp > 0);
  const buildFighter = (u, isEnemy) => {
    const sbire = isEnemy && !u.isBoss && bossVivant;
    const hpPct = Math.max(0, Math.round((u.hp / u.maxHp) * 100));
    const atbPct = Math.min(100, Math.round(u.atb));
    const isTurn = battle.turnUnit && battle.turnUnit.bid === u.bid;
    const isTarget = isEnemy && (battle.auto ? battle.focusId : battle.targetId) === u.bid && u.hp > 0;
    const shieldBadge = u.shield > 0 ? `<span class="badge b-buff">🛡️ ${u.shield}</span>` : '';
    const badges = shieldBadge + Object.entries(u.statuses).map(([k, dur]) => badgeStatut(k, dur, u)).join('');

    return `
      <div id="fighter_${u.bid}" class="fighter ${isEnemy ? 'enemy' : ''} ${u.isBoss ? 'boss-unit' : ''} ${sbire ? 'escort-unit' : ''} ${isTurn ? 'active-turn' : ''} ${isTarget ? 'targeted' : ''} ${u.hp <= 0 ? 'dead' : ''}">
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

  // Focus en Auto (ou cible en manuel) : l'appui sur une carte ennemie la désigne. L'écouteur est sur le conteneur,
  // qui ne se redessine pas : le geste n'est plus perdu quand l'arène est redessinée pendant l'appui (Safari compris).
  const zoneEnnemis = document.getElementById('enemies-stage');
  if (!zoneEnnemis.dataset.cibleOk) {
    zoneEnnemis.dataset.cibleOk = '1';
    zoneEnnemis.addEventListener('pointerdown', e => {
      const carte = e.target.closest('.fighter.enemy');
      if (!carte || carte.classList.contains('dead') || !battle.active) return;
      selectTarget(carte.id.replace('fighter_', ''));
    });
  }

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
  const cases = actor.data.skills.map((s, idx) => {
    const kind = skillKind(s);
    const info = SKILL_KINDS[kind];
    const malus = (kind === 'attack' || kind === 'aoe') && s.debuff ? ' + MALUS' : '';
    return `
    <button class="skill-btn" data-kind="${kind}" onclick="playerCast(${idx})" ${actor.cds[idx] > 0 ? 'disabled' : ''}>
      <div class="skill-title">
        <span>S${idx + 1} • ${s.name}</span>
        <span>${actor.cds[idx] > 0 ? '⏳ ' + actor.cds[idx] + 't' : 'Prêt'}</span>
      </div>
      <span class="skill-tag">${info.icon} ${info.label}${malus}</span>
      <div class="skill-desc">${s.desc}</div>
    </button>`;
  }).join('');
  const legende = Object.entries(SKILL_KINDS).map(([k, v]) => `<span data-kind="${k}">${v.icon} ${v.legende}</span>`).join('');
  skillsGrid.innerHTML = cases + `<div class="skill-legend">${legende}</div>`;
}

// ==========================================
// 15. INITIALISATION
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  state = loadState();
  saveState();
  updateSettingsUI();
  renderStoryTab();
});
