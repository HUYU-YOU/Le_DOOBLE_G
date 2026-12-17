// ==========================================
// ANIMATION DU BOUTON SETTINGS (STYLE FUSLIME)
// ==========================================
const settingsBtnImg = document.getElementById('settings-btn-img');
const animFrames = ['../img/settings1.png', '../img/settings2.png', '../img/settings3.png', '../img/settings5.png'];
let hoverInterval = null;
let currentFrame = 0;

function startSettingsAnim() {
    if (hoverInterval || !settingsBtnImg) return;
    currentFrame = 0;
    settingsBtnImg.src = animFrames[currentFrame];
    hoverInterval = setInterval(() => {
        currentFrame = (currentFrame + 1) % animFrames.length;
        settingsBtnImg.src = animFrames[currentFrame];
    }, 100);
}

function stopSettingsAnim() {
    clearInterval(hoverInterval);
    hoverInterval = null;
    if (settingsBtnImg && !settingsBtnImg.src.includes('settings4.png')) {
        settingsBtnImg.src = '../img/setting.png';
    }
}

function clickSettingsAnim() {
    clearInterval(hoverInterval);
    hoverInterval = null;
    if (settingsBtnImg) settingsBtnImg.src = '../img/settings4.png';
    toggleSettings();
    setTimeout(() => {
        if (settingsBtnImg) settingsBtnImg.src = '../img/setting.png';
    }, 300);
}

function toggleSettings() {
    const modal = document.getElementById('settings-modal');
    modal.classList.toggle('show');
    if (modal.classList.contains('show')) updateSettingsUI();
}

// ==========================================
// PARAMÈTRES & AUDIO SYNTHÉTISÉ
// ==========================================
let userSettings = {
    sound: true,
    floatingText: true
};

try {
    const savedSettings = localStorage.getItem('slimeClickerSettings');
    if (savedSettings) userSettings = { ...userSettings, ...JSON.parse(savedSettings) };
} catch (e) {}

function saveSettings() {
    try { localStorage.setItem('slimeClickerSettings', JSON.stringify(userSettings)); } catch (e) {}
}

function toggleSoundSetting() {
    userSettings.sound = !userSettings.sound;
    saveSettings();
    updateSettingsUI();
    if (userSettings.sound) playSound('buy');
}

function toggleFloatSetting() {
    userSettings.floatingText = !userSettings.floatingText;
    saveSettings();
    updateSettingsUI();
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen().catch(() => {});
    }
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
    if (statsEl) {
        statsEl.innerText = `Clics totaux : ${formatNum(game.totalClicks)} • Slimes totaux : ${formatNum(game.totalSlimes)}`;
    }
}

let audioCtx;
try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
} catch (e) {}

function playSound(type) {
    if (!userSettings.sound || !audioCtx) return;
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;

        const playTone = (freqStart, freqEnd, duration, oscType = 'sine', vol = 0.08, delay = 0) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = oscType;
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.setValueAtTime(freqStart, now + delay);
            osc.frequency.exponentialRampToValueAtTime(freqEnd, now + delay + duration);
            gain.gain.setValueAtTime(0.001, now + delay);
            gain.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
            osc.start(now + delay);
            osc.stop(now + delay + duration);
        };

        if (type === 'click') {
            const base = 360 + Math.random() * 140;
            playTone(base, base * 1.45, 0.08, 'sine', 0.07);
        } else if (type === 'crit') {
            playTone(620, 1100, 0.12, 'triangle', 0.11);
            playTone(880, 1320, 0.14, 'sine', 0.08, 0.04);
        } else if (type === 'buy') {
            playTone(520, 780, 0.11, 'sine', 0.08);
        } else if (type === 'upgrade') {
            playTone(523, 659, 0.12, 'triangle', 0.09, 0);
            playTone(659, 1046, 0.18, 'triangle', 0.09, 0.08);
        } else if (type === 'achievement' || type === 'golden' || type === 'asgad') {
            playTone(523, 523, 0.12, 'triangle', 0.1, 0);
            playTone(659, 659, 0.12, 'triangle', 0.1, 0.09);
            playTone(784, 1046, 0.25, 'triangle', 0.11, 0.18);
        }
    } catch (e) {}
}

// ==========================================
// FOND JOUR / NUIT
// ==========================================
function updateBackground() {
    const ptTime = new Date().toLocaleString("en-US", { timeZone: "Europe/Lisbon" });
    const hour = new Date(ptTime).getHours();
    const body = document.body;
    if (hour >= 8 && hour < 19) body.style.backgroundImage = "url('img/backday.png')";
    else body.style.backgroundImage = "url('img/backnight.png')";
    body.style.backgroundSize = "cover";
    body.style.backgroundPosition = "center";
    body.style.backgroundAttachment = "fixed";
}
updateBackground();
setInterval(updateBackground, 60000);

// ==========================================
// ÉTAT DU JEU & DONNÉES
// ==========================================
let game = {
    slimes: 0,
    totalSlimes: 0,
    clickPower: 1,
    cristaux: 0,
    totalClicks: 0,
    upgradesBought: [],
    achievUnlocked: [],
    lastSaveTime: Date.now()
};

let goldenMultiplier = 1;
let goldenTimerRemaining = 0;
let goldenTimeout;
let buyAmount = 1;

const buildings = [
    { id: 'b1', name: "Clic Musclé", desc: "Améliore votre clic", baseCost: 15, sps: 0, clickBonus: 1, count: 0, icon: "👆" },
    { id: 'b2', name: "Bébé Slime", desc: "Produit un peu de gelée", baseCost: 100, sps: 1, clickBonus: 0, count: 0, icon: "💧" },
    { id: 'b3', name: "Slime Ouvrier", desc: "Un bosseur acharné", baseCost: 1100, sps: 8, clickBonus: 0, count: 0, icon: "👷" },
    { id: 'b4', name: "Ferme à Slimes", desc: "L'agriculture visqueuse", baseCost: 12000, sps: 47, clickBonus: 0, count: 0, icon: "🚜" },
    { id: 'b5', name: "Usine de Gelée", desc: "Production industrielle", baseCost: 130000, sps: 260, clickBonus: 0, count: 0, icon: "🏭" },
    { id: 'b6', name: "Labo Slime", desc: "Expériences douteuses", baseCost: 1400000, sps: 1400, clickBonus: 0, count: 0, icon: "🧪" },
    { id: 'b7', name: "Mine de Slime", desc: "Extraction profonde", baseCost: 20000000, sps: 7800, clickBonus: 0, count: 0, icon: "⛏️" },
    { id: 'b8', name: "Roi Slime", desc: "Règne sur la gelée", baseCost: 330000000, sps: 44000, clickBonus: 0, count: 0, icon: "👑" },
    { id: 'b9', name: "Mégacorporation", desc: "Monopole mondial", baseCost: 5100000000, sps: 260000, clickBonus: 0, count: 0, icon: "🏢" },
    { id: 'b10', name: "Slime Mutant Alpha", desc: "Une bête redoutable", baseCost: 75000000000, sps: 1600000, clickBonus: 0, count: 0, icon: "🦖" },
    { id: 'b11', name: "Dragon Slime", desc: "Crache de la gelée pure", baseCost: 1000000000000, sps: 10000000, clickBonus: 0, count: 0, icon: "🐉" },
    { id: 'b12', name: "Dieu Slime", desc: "L'entité suprême", baseCost: 14000000000000, sps: 65000000, clickBonus: 0, count: 0, icon: "👁️" },
    { id: 'b13', name: "Faille Quantique", desc: "Déchire l'espace", baseCost: 170000000000000, sps: 430000000, clickBonus: 0, count: 0, icon: "🌌" },
    { id: 'b14', name: "Planète Slime", desc: "Un monde englouti", baseCost: 2100000000000000, sps: 2900000000, clickBonus: 0, count: 0, icon: "🪐" },
    { id: 'b15', name: "L'Omnivers", desc: "Tout est slime", baseCost: 26000000000000000, sps: 21000000000, clickBonus: 0, count: 0, icon: "🎇" },
    { id: 'b16', name: "Déesse Asgad", desc: "Clique plus vite que la lumière", baseCost: 330000000000000000, sps: 160000000000, clickBonus: 0, count: 0, icon: "👸" }
];

const upgradesDef = [
    { id: 'u1', name: "Doigt Élastique", desc: "Clic x2", cost: 500, target: 'b1', mult: 2, icon: "🦾" },
    { id: 'u2', name: "Biberon de Gelée", desc: "Bébés Slimes x2", cost: 1000, target: 'b2', mult: 2, icon: "🍼" },
    { id: 'u_asgad1', name: "Bénédiction d'Asgad", desc: "Clic x3 (Grâce Divine)", cost: 2500, target: 'b1', mult: 3, icon: "👑" },
    { id: 'u3', name: "Casque de Chantier", desc: "Ouvriers x2", cost: 11000, target: 'b3', mult: 2, icon: "👷‍♂️" },
    { id: 'u4', name: "Souris Ergonomique", desc: "Clic x2", cost: 50000, target: 'b1', mult: 2, icon: "🖱️" },
    { id: 'u5', name: "Engrais Vert", desc: "Fermes x2", cost: 120000, target: 'b4', mult: 2, icon: "🌱" },
    { id: 'u_asgad2', name: "Aura de la Déesse Asgad", desc: "Toute production x2", cost: 1000000, target: 'all', mult: 2, icon: "✨" },
    { id: 'u6', name: "Chaîne de Montage", desc: "Usines x2", cost: 1300000, target: 'b5', mult: 2, icon: "⚙️" },
    { id: 'u7', name: "Clic Quantique", desc: "Clic x2", cost: 5000000, target: 'b1', mult: 2, icon: "🌌" },
    { id: 'u8', name: "Bécher Renforcé", desc: "Labos x2", cost: 14000000, target: 'b6', mult: 2, icon: "🧫" },
    { id: 'u9', name: "Foreuse Géante", desc: "Mines x2", cost: 200000000, target: 'b7', mult: 2, icon: "🪛" },
    { id: 'u10', name: "Couronne d'Or", desc: "Rois x2", cost: 3300000000, target: 'b8', mult: 2, icon: "👑" },
    { id: 'u11', name: "Paradis Fiscal", desc: "Mégacorporations x2", cost: 51000000000, target: 'b9', mult: 2, icon: "📈" },
    { id: 'u12', name: "ADN Instable", desc: "Mutants x2", cost: 750000000000, target: 'b10', mult: 2, icon: "🧬" },
    { id: 'u13', name: "Souffle de Gelée", desc: "Dragons x2", cost: 10000000000000, target: 'b11', mult: 2, icon: "🔥" },
    { id: 'u14', name: "Relique Céleste", desc: "Dieux Slimes x2", cost: 140000000000000, target: 'b12', mult: 2, icon: "⚡" },
    { id: 'u15', name: "Trou de Ver Visqueux", desc: "Failles Quantiques x2", cost: 1700000000000000, target: 'b13', mult: 2, icon: "🌀" },
    { id: 'u16', name: "Gravité Gélatineuse", desc: "Planètes Slimes x2", cost: 21000000000000000, target: 'b14', mult: 2, icon: "☄️" },
    { id: 'u17', name: "Big Bang Visqueux", desc: "L'Omnivers x2", cost: 260000000000000000, target: 'b15', mult: 2, icon: "💥" },
    { id: 'u_asgad3', name: "Trône de la Déesse Asgad", desc: "Déesse Asgad x2", cost: 3300000000000000000, target: 'b16', mult: 2, icon: "🔱" }
];

const achievementsDef = [
    { id: 'a1', name: "Premier Sang", desc: "Générer 100 Slimes", icon: "🩸", req: () => game.totalSlimes >= 100 },
    { id: 'a2', name: "Capitaliste", desc: "Générer 1 Million de Slimes", icon: "💰", req: () => game.totalSlimes >= 1000000 },
    { id: 'a3', name: "Milliardaire", desc: "Générer 1 Milliard de Slimes", icon: "💎", req: () => game.totalSlimes >= 1000000000 },
    { id: 'a4', name: "Pouponnière", desc: "Acheter 50 Bébés Slimes", icon: "💧", req: () => buildings.find(b => b.id === 'b2').count >= 50 },
    { id: 'a5', name: "Syndicat", desc: "Acheter 100 bâtiments", icon: "🏗️", req: () => buildings.reduce((sum, b) => sum + b.count, 0) >= 100 },
    { id: 'a6', name: "Scientifique Fou", desc: "Acheter 5 améliorations", icon: "🧪", req: () => game.upgradesBought.length >= 5 },
    { id: 'a7', name: "Coup de Chance", desc: "Cliquer sur un Slime Doré", icon: "🌟", req: () => false },
    { id: 'a8', name: "L'Éveil", desc: "Faire une Ascension", icon: "🌌", req: () => game.cristaux > 0 },
    { id: 'a9', name: "Maître de l'Univers", desc: "Atteindre 1 Octillion de Slimes", icon: "🪐", req: () => game.totalSlimes >= 1e27 },
    { id: 'a10', name: "Disciple d'Asgad", desc: "Cliquer 250 fois sur le Slime", icon: "👆", req: () => game.totalClicks >= 250 },
    { id: 'a11', name: "Culte de la Déesse", desc: "Obtenir la Bénédiction d'Asgad", icon: "👑", req: () => game.upgradesBought.includes('u_asgad1') },
    { id: 'a12', name: "Secret de la Déesse Asgad", desc: "Invoquer l'hommage caché à Asgad", icon: "✨", req: () => false }
];

const newsLines = [
    "Flash Info : L'odeur de gelée envahit les rues...",
    "Rumeur : Les slimes mutent plus vite que prévu.",
    "Économie : Le cours du Slime explose à la bourse de Wall Street !",
    "Science : Les Slimes produiraient une énergie infinie.",
    "Scandale : Le Roi Slime aurait dévoré une ville entière.",
    "Alerte : Ne touchez pas aux slimes radioactifs !",
    "Légende : On raconte que la Déesse Asgad n'a jamais relâché le bouton gauche de sa souris...",
    "Culte : Des millions de Slimes prient désormais la Déesse Asgad.",
    "Record : Les scientifiques s'inclinent devant le score légendaire de la Déesse Asgad !"
];

// ==========================================
// FORMATAGE
// ==========================================
function formatNum(num) {
    if (num < 1000000) return Math.floor(num).toLocaleString('fr-FR');
    const suffixes = ["", "k", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "Ud", "Dd", "Td", "Qad", "Qid", "Sxd", "Spd", "Ocd", "Nod", "Vg"];
    const tier = Math.floor(Math.log10(num) / 3);
    if (tier >= suffixes.length) return num.toExponential(2).replace('.', ',');
    const scale = Math.pow(10, tier * 3);
    const scaled = num / scale;
    return scaled.toFixed(2).replace('.', ',') + " " + suffixes[tier];
}

function formatSPS(num) {
    if (num > 0 && num < 10 && !Number.isInteger(num)) {
        return num.toFixed(1).replace('.', ',');
    }
    return formatNum(num);
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

// ==========================================
// SAUVEGARDE / CHARGEMENT / EXPORT-IMPORT
// ==========================================
function loadGame() {
    const savedGame = localStorage.getItem('slimeClickerSave');
    if (savedGame) {
        try {
            const parsed = JSON.parse(savedGame);
            game.slimes = parsed.slimes || 0;
            game.totalSlimes = parsed.totalSlimes || 0;
            game.clickPower = parsed.clickPower || 1;
            game.cristaux = parsed.cristaux || 0;
            game.totalClicks = parsed.totalClicks || 0;
            game.upgradesBought = parsed.upgradesBought || [];
            game.achievUnlocked = parsed.achievUnlocked || [];

            if (parsed.buildings) {
                parsed.buildings.forEach((savedB, index) => {
                    // Compatible avec les anciennes sauvegardes (index) et les nouvelles (id)
                    const target = savedB.id ? buildings.find(b => b.id === savedB.id) : buildings[index];
                    if (target) target.count = savedB.count || 0;
                });
            }

            if (game.cristaux > 0) document.getElementById('crystals-display').style.display = 'block';

            if (parsed.lastSaveTime) {
                const secondsOffline = (Date.now() - parsed.lastSaveTime) / 1000;
                if (secondsOffline > 60) {
                    const offlineGains = getSPS() * secondsOffline;
                    if (offlineGains > 0) {
                        game.slimes += offlineGains;
                        game.totalSlimes += offlineGains;
                        document.getElementById('afk-amount').innerText = formatNum(offlineGains);
                        document.getElementById('afk-modal').style.display = 'flex';
                    }
                }
            }
        } catch (e) {
            console.error("Erreur lors du chargement de la sauvegarde :", e);
        }
    }
}

function buildSaveObject() {
    game.lastSaveTime = Date.now();
    return {
        slimes: game.slimes,
        totalSlimes: game.totalSlimes,
        clickPower: game.clickPower,
        cristaux: game.cristaux,
        totalClicks: game.totalClicks,
        upgradesBought: game.upgradesBought,
        achievUnlocked: game.achievUnlocked,
        lastSaveTime: game.lastSaveTime,
        buildings: buildings.map(b => ({ id: b.id, count: b.count }))
    };
}

function saveGame() {
    try {
        localStorage.setItem('slimeClickerSave', JSON.stringify(buildSaveObject()));
    } catch (e) {}
}

function manualSave() {
    saveGame();
    playSound('buy');
    showToast("💾", "Sauvegardé", "Votre partie a été enregistrée.");
}

function exportSave() {
    saveGame();
    const raw = JSON.stringify(buildSaveObject());
    const encoded = btoa(unescape(encodeURIComponent(raw)));
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(encoded)
            .then(() => showToast("📤", "Export réussi", "Code copié dans le presse-papiers !"))
            .catch(() => prompt("Copiez votre code de sauvegarde :", encoded));
    } else {
        prompt("Copiez votre code de sauvegarde :", encoded);
    }
}

function importSave() {
    const code = prompt("Collez votre code de sauvegarde ici :");
    if (!code) return;
    try {
        const decoded = decodeURIComponent(escape(atob(code.trim())));
        const parsed = JSON.parse(decoded);
        if (typeof parsed.slimes !== 'number') throw new Error("Format invalide");
        localStorage.setItem('slimeClickerSave', JSON.stringify(parsed));
        location.reload();
    } catch (e) {
        alert("Code de sauvegarde invalide !");
    }
}

function hardReset() {
    if (confirm("⚠️ ATTENTION ! Voulez-vous vraiment TOUT effacer ? Vous perdrez vos Slimes, vos bâtiments, et MÊME VOS CRISTAUX QUANTIQUES. C'est un retour à zéro complet.")) {
        if (confirm("Es-tu vraiment, vraiment sûr ? Il n'y aura aucun retour en arrière !")) {
            localStorage.removeItem('slimeClickerSave');
            location.reload();
        }
    }
}

// Sauvegarde automatique en quittant la page ou en changeant d'onglet
window.addEventListener('beforeunload', saveGame);
document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveGame();
});

// ==========================================
// CALCULS DE PRODUCTION
// ==========================================
function getBuildingMultiplier(b_id) {
    let m = 1;
    upgradesDef.forEach(u => {
        if (u.target === b_id && game.upgradesBought.includes(u.id)) m *= u.mult;
    });
    return m;
}

function getGlobalUpgradeMultiplier() {
    let m = 1;
    upgradesDef.forEach(u => {
        if (u.target === 'all' && game.upgradesBought.includes(u.id)) m *= u.mult;
    });
    return m;
}

function getBaseSPS() {
    let total = 0;
    buildings.forEach(b => {
        if (b.id !== 'b1') total += b.sps * b.count * getBuildingMultiplier(b.id);
    });
    return total;
}

function getBaseClick() {
    let power = 1;
    buildings.forEach(b => {
        if (b.id === 'b1') power += b.clickBonus * b.count * getBuildingMultiplier(b.id);
    });
    return power;
}

function getSPS() {
    return getBaseSPS() * getGlobalUpgradeMultiplier() * goldenMultiplier * (1 + (game.cristaux * 0.01));
}

function getClickPower() {
    return getBaseClick() * getGlobalUpgradeMultiplier() * goldenMultiplier * (1 + (game.cristaux * 0.01));
}

function getBatchCost(building, amount) {
    let cost = 0;
    for (let i = 0; i < amount; i++) cost += Math.floor(building.baseCost * Math.pow(1.15, building.count + i));
    return cost;
}

function getCrystalsToGain() {
    if (game.totalSlimes < 1000000) return 0;
    let totalLifetimeCrystals = Math.floor(Math.pow(game.totalSlimes / 1000000, 0.5));
    let toGain = totalLifetimeCrystals - game.cristaux;
    return toGain > 0 ? toGain : 0;
}

function doPrestige() {
    const toGain = getCrystalsToGain();
    if (toGain <= 0) return;
    if (confirm(`Muter ?\nVous perdrez vos Slimes et Bâtiments, mais gagnerez ${toGain} Cristaux (+${toGain}% bonus permanent).`)) {
        game.cristaux += toGain;
        game.slimes = 0;
        game.upgradesBought = [];
        buildings.forEach(b => b.count = 0);
        document.getElementById('crystals-display').style.display = 'block';
        playSound('achievement');
        saveGame();
        renderShop();
        renderUpgrades();
        updateUI();
        switchTab('dresseurs');
        checkAchievements();
    }
}

// ==========================================
// SLIME DORÉ & EASTER EGG DÉESSE ASGAD
// ==========================================
function scheduleGoldenSlime() {
    setTimeout(spawnGoldenSlime, (Math.random() * 180000) + 180000);
}

function spawnGoldenSlime() {
    if (goldenMultiplier > 1) { scheduleGoldenSlime(); return; }
    const gs = document.getElementById('golden-slime');
    gs.style.left = (10 + Math.random() * 70) + 'vw';
    gs.style.top = (10 + Math.random() * 70) + 'vh';
    gs.style.display = 'block';
    goldenTimeout = setTimeout(() => {
        gs.style.display = 'none';
        scheduleGoldenSlime();
    }, 8000);
}

function activateGoldenBuff(e, customText = "PRODUCTION X2 !!") {
    const gs = document.getElementById('golden-slime');
    gs.style.display = 'none';
    clearTimeout(goldenTimeout);
    goldenMultiplier = 2;
    goldenTimerRemaining = 60;
    document.getElementById('golden-buff-ui').style.display = 'block';
    updateUI();
    playSound('golden');

    const x = (e && e.clientX) ? e.clientX : window.innerWidth / 2;
    const y = (e && e.clientY) ? e.clientY : window.innerHeight / 2;
    spawnFloatingText(x, y, customText, "var(--slime-gold)");

    if (customText === "PRODUCTION X2 !!") unlockAchievement('a7');
    scheduleGoldenSlime();
}
scheduleGoldenSlime();

// Easter Egg secret : taper "asgad" au clavier ou cliquer 7 fois sur le titre "Slime Clicker"
let secretBuffer = "";
let titleClickCount = 0;
let titleClickTimer = null;

function triggerAsgadBlessing() {
    const alreadyUnlocked = game.achievUnlocked.includes('a12');
    playSound('asgad');
    unlockAchievement('a12');
    activateGoldenBuff(null, "👑 GRÂCE D'ASGAD X2 !!");
    if (!alreadyUnlocked) {
        const gift = Math.max(500, Math.floor(getSPS() * 60));
        game.slimes += gift;
        game.totalSlimes += gift;
        showToast("👑", "La Déesse Asgad vous sourit !", `+${formatNum(gift)} Slimes & Production x2 !`);
    } else {
        showToast("✨", "Bénédiction d'Asgad", "Production x2 renouvelée par la Déesse !");
    }
    updateUI();
}

document.addEventListener('keydown', (e) => {
    if (e.key.length === 1) {
        secretBuffer = (secretBuffer + e.key.toLowerCase()).slice(-5);
        if (secretBuffer === "asgad") {
            secretBuffer = "";
            triggerAsgadBlessing();
        }
    }
});

const gameTitleEl = document.getElementById('game-title');
if (gameTitleEl) {
    gameTitleEl.addEventListener('click', () => {
        titleClickCount++;
        clearTimeout(titleClickTimer);
        titleClickTimer = setTimeout(() => { titleClickCount = 0; }, 2000);
        if (titleClickCount >= 7) {
            titleClickCount = 0;
            triggerAsgadBlessing();
        }
    });
}

// ==========================================
// CLICS SUR LE SLIME
// ==========================================
const slimeImg = document.getElementById('slime-image');

function spawnFloatingText(x, y, text, color) {
    if (!userSettings.floatingText) return;
    const el = document.createElement('div');
    el.className = 'floating-number';
    el.innerText = text;
    el.style.color = color;
    el.style.left = `${x - 30}px`;
    el.style.top = `${y - 30}px`;
    el.style.transform = `translateX(${(Math.random() - 0.5) * 60}px)`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 800);
}

function handleSlimePress(e) {
    if (e.cancelable) e.preventDefault();
    slimeImg.style.transform = 'scale(0.9, 0.85) translateY(20px)';
    slimeImg.style.transition = 'transform 0.05s';

    const isCrit = Math.random() < 0.05;
    const basePower = getClickPower();
    const power = isCrit ? basePower * 5 : basePower;

    game.slimes += power;
    game.totalSlimes += power;
    game.totalClicks++;
    playSound(isCrit ? 'crit' : 'click');
    updateUI();
    checkAchievements();

    let x = (e.touches && e.touches.length > 0) ? e.touches[0].clientX : e.clientX;
    let y = (e.touches && e.touches.length > 0) ? e.touches[0].clientY : e.clientY;
    spawnFloatingText(
        x,
        y,
        isCrit ? `CRIT +${formatNum(power)} !` : `+${formatNum(power)}`,
        isCrit ? "var(--slime-gold)" : "var(--slime-green)"
    );
}

function handleSlimeRelease() {
    slimeImg.style.transform = '';
    slimeImg.style.transition = 'transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
}

slimeImg.addEventListener('mousedown', handleSlimePress);
slimeImg.addEventListener('mouseup', handleSlimeRelease);
slimeImg.addEventListener('mouseleave', handleSlimeRelease);
slimeImg.addEventListener('touchstart', handleSlimePress, { passive: false });
slimeImg.addEventListener('touchend', handleSlimeRelease);
slimeImg.addEventListener('touchcancel', handleSlimeRelease);

// ==========================================
// NAVIGATION & BOUTIQUE
// ==========================================
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    document.querySelector(`.tab-btn[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`content-${tabName}`).classList.add('active');
    if (tabName === 'labo') renderUpgrades();
    if (tabName === 'prestige') updatePrestigeUI();
    if (tabName === 'succes') renderAchievements();
}

function setBuyAmount(amt, btnElement) {
    buyAmount = amt;
    document.querySelectorAll('.buy-btn').forEach(b => b.classList.remove('active'));
    btnElement.classList.add('active');
    updateShopCards();
    updateUI();
}

function buyBuilding(index) {
    const b = buildings[index];
    const cost = getBatchCost(b, buyAmount);
    if (game.slimes >= cost) {
        game.slimes -= cost;
        b.count += buyAmount;
        playSound('buy');
        updateShopCards();
        updateUI();
        checkAchievements();
    }
}

function buyUpgrade(u_id) {
    const u = upgradesDef.find(x => x.id === u_id);
    if (u && game.slimes >= u.cost && !game.upgradesBought.includes(u_id)) {
        game.slimes -= u.cost;
        game.upgradesBought.push(u_id);
        playSound(u_id.startsWith('u_asgad') ? 'asgad' : 'upgrade');
        renderUpgrades();
        updateUI();
        checkAchievements();
    }
}

function unlockAchievement(id) {
    if (!game.achievUnlocked.includes(id)) {
        game.achievUnlocked.push(id);
        const a = achievementsDef.find(x => x.id === id);
        if (a) {
            playSound('achievement');
            showToast(a.icon, "Succès Déverrouillé !", a.name);
        }
        renderAchievements();
    }
}

function checkAchievements() {
    achievementsDef.forEach(a => {
        if (!game.achievUnlocked.includes(a.id) && a.req()) unlockAchievement(a.id);
    });
}

function showToast(icon, title, text) {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<div style="font-size:2.5rem;">${icon}</div><div><h4>${title}</h4><p>${text}</p></div>`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
}

// ==========================================
// RENDU UI
// ==========================================
function updateUI() {
    document.getElementById('score-display').innerText = `${formatNum(game.slimes)} Slimes`;
    let spsText = `${formatSPS(getSPS())} / sec`;
    if (goldenMultiplier > 1) spsText += ` (x2 ACTIF)`;
    document.getElementById('sps-display').innerText = spsText;
    document.getElementById('crystals-display').innerText = `🌌 ${formatNum(game.cristaux)} Cristaux`;

    buildings.forEach((b, index) => {
        const el = document.getElementById(`shop-item-${index}`);
        if (el) {
            if (game.slimes >= getBatchCost(b, buyAmount)) el.classList.remove('disabled');
            else el.classList.add('disabled');
        }
    });

    upgradesDef.forEach((u) => {
        const el = document.getElementById(`upg-${u.id}`);
        if (el && !game.upgradesBought.includes(u.id)) {
            if (game.slimes >= u.cost) el.classList.remove('disabled');
            else el.classList.add('disabled');
        }
    });

    updatePrestigeUI();
}

function renderShop() {
    const shopList = document.getElementById('shop-list');
    shopList.innerHTML = '';
    buildings.forEach((b, index) => {
        const cost = getBatchCost(b, buyAmount);
        const isAffordable = game.slimes >= cost;
        shopList.innerHTML += `
            <div id="shop-item-${index}" class="shop-item ${isAffordable ? '' : 'disabled'}" onclick="buyBuilding(${index})">
                <div class="item-info"><div class="item-icon">${b.icon}</div>
                <div class="item-details"><h3>${b.name}</h3><p>${b.desc}</p><div class="item-cost" id="shop-cost-${index}">🩸 ${formatNum(cost)}</div></div></div>
                <div class="item-count" id="shop-count-${index}">${b.count}</div>
            </div>`;
    });
}

function updateShopCards() {
    buildings.forEach((b, index) => {
        const costEl = document.getElementById(`shop-cost-${index}`);
        const countEl = document.getElementById(`shop-count-${index}`);
        if (costEl) costEl.innerText = `🩸 ${formatNum(getBatchCost(b, buyAmount))}`;
        if (countEl) countEl.innerText = b.count;
    });
}

function renderUpgrades() {
    const upgList = document.getElementById('upgrades-list');
    upgList.innerHTML = '';
    upgradesDef.forEach((u) => {
        const isBought = game.upgradesBought.includes(u.id);
        const isAffordable = game.slimes >= u.cost;
        const stateClass = isBought ? 'bought' : (isAffordable ? '' : 'disabled');
        upgList.innerHTML += `
            <div id="upg-${u.id}" class="upg-item ${stateClass}" onclick="buyUpgrade('${u.id}')">
                <div class="upg-icon">${u.icon}</div><div class="upg-name">${u.name}</div><div class="upg-desc">${u.desc}</div>
                ${isBought ? `<div style="color:var(--slime-green); font-size:1rem; font-weight:bold; margin-top:5px;">✔️ Acquis</div>` : `<div class="upg-cost">🩸 ${formatNum(u.cost)}</div>`}
            </div>`;
    });
}

function renderAchievements() {
    const list = document.getElementById('achiev-list');
    list.innerHTML = '';
    achievementsDef.forEach((a) => {
        const isUnlocked = game.achievUnlocked.includes(a.id);
        list.innerHTML += `
            <div class="achiev-item ${isUnlocked ? 'unlocked' : ''}">
                <div class="achiev-icon">${isUnlocked ? a.icon : '❓'}</div>
                <div class="achiev-text"><h4>${isUnlocked ? a.name : 'Secret...'}</h4><p>${a.desc}</p></div>
            </div>`;
    });
}

function updatePrestigeUI() {
    document.getElementById('current-crystals').innerText = formatNum(game.cristaux);
    document.getElementById('crystal-bonus').innerText = `+${formatNum(game.cristaux * 1)}%`;
    const toGain = getCrystalsToGain();
    document.getElementById('crystals-to-gain').innerText = formatNum(toGain);
    const btn = document.getElementById('prestige-btn');
    if (toGain > 0) btn.classList.remove('disabled');
    else btn.classList.add('disabled');
}

// ==========================================
// BOUCLE PRINCIPALE
// ==========================================
setInterval(() => {
    document.getElementById('news-text').innerText = newsLines[Math.floor(Math.random() * newsLines.length)];
}, 15000);

loadGame();
renderShop();
renderUpgrades();
renderAchievements();
updateUI();
updateSettingsUI();

let lastTickTime = Date.now();
setInterval(() => {
    const now = Date.now();
    const deltaSec = (now - lastTickTime) / 1000;
    lastTickTime = now;

    if (goldenTimerRemaining > 0) {
        goldenTimerRemaining -= deltaSec;
        if (goldenTimerRemaining <= 0) {
            goldenTimerRemaining = 0;
            goldenMultiplier = 1;
            document.getElementById('golden-buff-ui').style.display = 'none';
            updateUI();
        } else {
            document.getElementById('golden-time').innerText = formatTime(goldenTimerRemaining);
        }
    }

    const sps = getSPS();
    if (sps > 0) {
        game.slimes += sps * deltaSec;
        game.totalSlimes += sps * deltaSec;
        updateUI();
        checkAchievements();
    }
}, 100);

setInterval(saveGame, 5000);
