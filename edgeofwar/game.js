// --- URL PARAMS & STARTUP ---
const urlParams = new URLSearchParams(window.location.search);
const forceMode = urlParams.get('mode');

window.addEventListener('DOMContentLoaded', () => {
    const netBtn = document.getElementById('net-button');
    const sep = document.getElementById('menu-separator');
    const mainMenu = document.getElementById('main-menu');

    if (forceMode === 'solo') {
        if (netBtn) netBtn.style.display = 'none';
        if (sep) sep.style.display = 'none';
    } else if (forceMode === 'multi') {
        if (mainMenu) mainMenu.style.display = 'none';
        showNetworkMenu();
    }
    updateSfxBtn();
});

// --- SETTINGS & AUDIO ---
let sfxEnabled = localStorage.getItem('slimewar_sfx') !== 'false';
let audioCtx = null;
try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
} catch (e) {}

function updateSfxBtn() {
    const btn = document.getElementById('btn-toggle-sfx');
    if (!btn) return;
    btn.innerText = sfxEnabled ? 'SFX : ON' : 'SFX : OFF';
    btn.classList.toggle('active', sfxEnabled);
}

function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    localStorage.setItem('slimewar_sfx', sfxEnabled);
    updateSfxBtn();
    if (sfxEnabled) playSfx('coin');
}

function playSfx(type) {
    if (!sfxEnabled || !audioCtx) return;
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const tone = (f1, f2, dur, wave = 'sine', vol = 0.06, delay = 0) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = wave;
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.setValueAtTime(f1, now + delay);
            osc.frequency.exponentialRampToValueAtTime(Math.max(30, f2), now + delay + dur);
            gain.gain.setValueAtTime(0.001, now + delay);
            gain.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
            osc.start(now + delay);
            osc.stop(now + delay + dur);
        };

        if (type === 'spawn') tone(320, 520, 0.09, 'sine', 0.06);
        else if (type === 'coin') tone(740, 1180, 0.1, 'triangle', 0.05);
        else if (type === 'hit') tone(190, 95, 0.06, 'triangle', 0.035);
        else if (type === 'laser') tone(680, 260, 0.08, 'sawtooth', 0.03);
        else if (type === 'spell') {
            tone(220, 80, 0.35, 'sawtooth', 0.09, 0);
            tone(480, 140, 0.3, 'triangle', 0.07, 0.06);
        } else if (type === 'heal') {
            tone(440, 660, 0.16, 'sine', 0.07, 0);
            tone(660, 990, 0.22, 'sine', 0.07, 0.1);
        } else if (type === 'evolve') {
            tone(440, 440, 0.12, 'triangle', 0.08, 0);
            tone(554, 554, 0.12, 'triangle', 0.08, 0.1);
            tone(659, 880, 0.28, 'triangle', 0.09, 0.2);
        }
    } catch (e) {}
}

function autoFullscreen() {
    const container = document.getElementById('game-container');
    if (container && !container.classList.contains('size-full')) {
        setGameSize('wide');
    }
}

function setGameSize(size) {
    const container = document.getElementById('game-container');
    if (!container) return;

    document.querySelectorAll('.btn-size[id^="btn-sz-"]').forEach(b => b.classList.remove('active'));
    container.classList.remove('size-classic', 'size-wide', 'size-full');

    const btnClassic = document.getElementById('btn-sz-classic');
    const btnWide = document.getElementById('btn-sz-wide');
    const btnFull = document.getElementById('btn-sz-full');

    if (size === 'classic') {
        container.classList.add('size-classic');
        if (btnClassic) btnClassic.classList.add('active');
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else if (size === 'wide') {
        container.classList.add('size-wide');
        if (btnWide) btnWide.classList.add('active');
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else if (size === 'full') {
        container.classList.add('size-full');
        if (btnFull) btnFull.classList.add('active');
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        }
    }
}

document.addEventListener('fullscreenchange', () => {
    const container = document.getElementById('game-container');
    if (!document.fullscreenElement && container && container.classList.contains('size-full')) {
        setGameSize('wide');
    }
});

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
    setTimeout(() => { if (settingsBtnImg) settingsBtnImg.src = '../img/setting.png'; }, 300);
}

function toggleSettings() {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.toggle('show');
}

// --- GAME ENGINE ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const WORLD_WIDTH = 2500;
const floorY = 262;
const PATH_Y = 190;

let cameraX = 0;
let scrollSpeed = 0;
let keyScrollDir = 0;
let isDraggingCam = false;
let isDraggingMinimap = false;
let lastTouchX = 0;

const imgs = {};
const imgFiles = {
    'map1': 'img/map1.png', 'map2': 'img/map2.png',
    'map1_tech1': 'img/map1_tech1.png', 'map2_tech1': 'img/map2_tech1.png',
    'map1_tech2': 'img/map1_tech2.png', 'map2_tech2': 'img/map2_tech2.png',
    'slimewest1': 'img/slimewest1.png', 'slimewest2': 'img/slimewest2.png', 'slimewest3': 'img/slimewest3.png',
    'fantassin_est': 'img/fantassin_est.png', 'tirreur_est': 'img/tirreur_est.png',
    'drone': 'img/drone.png', 'blaster': 'img/blaster.png', 'mech': 'img/mech.png', 'sniper1': 'img/sniper1.png',
    'drone2': 'img/drone2.png', 'blaster2': 'img/blaster2.png', 'mech2': 'img/mech2.png', 'sniper2': 'img/sniper2.png', 'titan2': 'img/titan2.png'
};

Object.keys(imgFiles).forEach(k => {
    imgs[k] = new Image();
    imgs[k].src = imgFiles[k];
});

const ambientMotes = Array.from({ length: 32 }, () => ({
    x: Math.random() * WORLD_WIDTH,
    y: 20 + Math.random() * (floorY - 40),
    r: 1.5 + Math.random() * 2.5,
    vx: (Math.random() - 0.5) * 0.35,
    vy: -0.15 - Math.random() * 0.25,
    phase: Math.random() * Math.PI * 2
}));

let peer = null, conn = null, gameMode = null, myTeam = 1, gameActive = false, timeElapsed = 0;
let economyInterval = null;
let screenShake = 0;
let renderedAges = { 1: 0, 2: 0 };

let gameState = {
    p1: { gold: 75, xp: 0, age: 1, hp: 1000, maxHp: 1000, spells: { 1: 0, 2: 0 }, incomeRate: 3, incomeCost: 50, turretCd: 0 },
    p2: { gold: 75, xp: 0, age: 1, hp: 1000, maxHp: 1000, spells: { 1: 0, 2: 0 }, incomeRate: 3, incomeCost: 50, turretCd: 0 },
    units: [],
    effects: []
};

const xpToEvolve = [150, 400, 9999];
const turretDmgByAge = [15, 35, 75];
const bases = {
    1: { x: 0, w: 120, h: 160, spawnX: 120, dir: 1, color: '#2ef2ff' },
    2: { x: WORLD_WIDTH - 120, w: 120, h: 160, spawnX: WORLD_WIDTH - 120, dir: -1, color: '#ff3366' }
};

const unitStats = {
    slime:         { cost: 15,   hp: 50,   dmg: 8,   spd: 1.2, rng: 20,  cd: 40,  w: 25,  h: 29,  type: 'melee',  rew: 10,  xp: 10,  imgKey: 'slimewest1', nativeFace: 'left',  tech: 1 },
    spear_slime:   { cost: 30,   hp: 40,   dmg: 15,  spd: 1.0, rng: 150, cd: 60,  w: 25,  h: 32,  type: 'ranged', rew: 15,  xp: 15,  imgKey: 'slimewest2', nativeFace: 'left',  tech: 1, projectile: true },
    dino_slime:    { cost: 60,   hp: 150,  dmg: 25,  spd: 0.8, rng: 30,  cd: 70,  w: 90,  h: 100, type: 'melee',  rew: 30,  xp: 25,  imgKey: 'slimewest3', nativeFace: 'left',  tech: 1 },
    warrior_slime: { cost: 100,  hp: 250,  dmg: 45,  spd: 1.1, rng: 25,  cd: 45,  w: 29,  h: 36,  type: 'melee',  rew: 50,  xp: 40,  imgKey: 'drone',      nativeFace: 'right', tech: 2 },
    mage_slime:    { cost: 150,  hp: 120,  dmg: 70,  spd: 0.9, rng: 200, cd: 70,  w: 25,  h: 36,  type: 'ranged', rew: 70,  xp: 60,  imgKey: 'blaster',    nativeFace: 'right', tech: 2 },
    mega_slime:    { cost: 250,  hp: 600,  dmg: 90,  spd: 0.7, rng: 35,  cd: 60,  w: 46,  h: 50,  type: 'melee',  rew: 120, xp: 90,  imgKey: 'mech',       nativeFace: 'right', tech: 2 },
    sniper_slime:  { cost: 350,  hp: 150,  dmg: 120, spd: 0.8, rng: 350, cd: 100, w: 29,  h: 38,  type: 'ranged', rew: 150, xp: 120, imgKey: 'sniper1',    nativeFace: 'right', tech: 2 },
    cyber_slime:   { cost: 400,  hp: 800,  dmg: 110, spd: 1.3, rng: 30,  cd: 40,  w: 34,  h: 40,  type: 'melee',  rew: 200, xp: 150, imgKey: 'drone2',     nativeFace: 'right', tech: 3 },
    shooter_slime: { cost: 500,  hp: 400,  dmg: 150, spd: 1.0, rng: 250, cd: 50,  w: 34,  h: 40,  type: 'ranged', rew: 250, xp: 180, imgKey: 'blaster2',   nativeFace: 'right', tech: 3 },
    mecha_slime:   { cost: 800,  hp: 1800, dmg: 250, spd: 0.8, rng: 40,  cd: 60,  w: 63,  h: 71,  type: 'melee',  rew: 350, xp: 250, imgKey: 'mech2',      nativeFace: 'right', tech: 3 },
    sniper_slime_3:{ cost: 1000, hp: 350,  dmg: 400, spd: 0.9, rng: 450, cd: 110, w: 34,  h: 42,  type: 'ranged', rew: 450, xp: 350, imgKey: 'sniper2',    nativeFace: 'right', tech: 3 },
    dragon_slime:  { cost: 1500, hp: 3000, dmg: 500, spd: 1.0, rng: 150, cd: 70,  w: 132, h: 132, type: 'ranged', rew: 600, xp: 500, imgKey: 'titan2',     nativeFace: 'right', tech: 3 }
};

const spellStats = {
    1: { cost: [50, 100, 200], cdMax: [35, 45, 55], names: ['ARROW RAIN', 'CARPET BOMB', 'ORBITAL STRIKE'], icons: ['🏹', '💣', '☄️'] },
    2: { cost: [0, 0, 150],    cdMax: [0, 0, 45],   names: ['LOCKED', 'LOCKED', 'NANO REPAIR'], icons: ['🔒', '🔒', '🔧'] }
};

class Unit {
    constructor(team, type) {
        const s = unitStats[type];
        this.id = Math.random().toString(36).slice(2, 11);
        this.team = team;
        this.type = type;
        this.w = s.w;
        this.h = s.h;
        this.x = team === 1 ? bases[1].spawnX : bases[2].spawnX - this.w;
        this.y = PATH_Y - this.h;
        this.speed = s.spd * bases[team].dir;
        this.hp = s.hp;
        this.maxHp = s.hp;
        this.dmg = s.dmg;
        this.rng = s.rng;
        this.cdMax = s.cd;
        this.cd = 0;
        this.rew = s.rew;
        this.xp = s.xp;
        this.action = 'walk';
        this.animCycle = 0;
    }
}

// --- CAMÉRA & MINIMAP INTERACTIVE ---
function clampCamera() {
    const maxCam = Math.max(0, WORLD_WIDTH - canvas.width);
    if (cameraX < 0) cameraX = 0;
    if (cameraX > maxCam) cameraX = maxCam;
}

function getCanvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
    };
}

function moveCameraFromMinimap(canvasX) {
    const mmX = 28;
    const mmW = canvas.width - 56;
    const pct = Math.max(0, Math.min(1, (canvasX - mmX) / mmW));
    cameraX = pct * WORLD_WIDTH - canvas.width / 2;
    clampCamera();
}

function focusCamera(side) {
    cameraX = side === 'west' ? 0 : WORLD_WIDTH - canvas.width;
    clampCamera();
}

function jumpToFront() {
    if (gameState.units.length === 0) {
        cameraX = (WORLD_WIDTH - canvas.width) / 2;
        clampCamera();
        return;
    }
    let p1Front = 0;
    let p2Front = WORLD_WIDTH;
    gameState.units.forEach(u => {
        if (u.team === 1 && u.x > p1Front) p1Front = u.x;
        if (u.team === 2 && u.x < p2Front) p2Front = u.x;
    });
    const avgX = (p1Front > 0 && p2Front < WORLD_WIDTH)
        ? (p1Front + p2Front) / 2
        : (p1Front > 0 ? p1Front : p2Front);

    cameraX = avgX - canvas.width / 2;
    clampCamera();
}

function jumpToEnemy() {
    const enemyTeam = myTeam === 1 ? 2 : 1;
    let vanguard = null;
    gameState.units.forEach(u => {
        if (u.team === enemyTeam) {
            if (!vanguard) vanguard = u;
            else if (myTeam === 1 && u.x < vanguard.x) vanguard = u;
            else if (myTeam === 2 && u.x > vanguard.x) vanguard = u;
        }
    });
    if (vanguard) {
        cameraX = vanguard.x - canvas.width / 2;
        clampCamera();
    }
}

canvas.addEventListener('mousedown', (e) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (pt.y >= floorY) {
        isDraggingMinimap = true;
        moveCameraFromMinimap(pt.x);
    }
});

canvas.addEventListener('mousemove', (e) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (isDraggingMinimap) {
        moveCameraFromMinimap(pt.x);
        scrollSpeed = 0;
        return;
    }
    if (pt.y >= floorY) {
        scrollSpeed = 0;
        canvas.style.cursor = 'pointer';
        return;
    }
    canvas.style.cursor = 'crosshair';
    if (pt.x < 90) scrollSpeed = -16;
    else if (pt.x > canvas.width - 90) scrollSpeed = 16;
    else scrollSpeed = 0;
});

window.addEventListener('mouseup', () => { isDraggingMinimap = false; });
canvas.addEventListener('mouseleave', () => { scrollSpeed = 0; });

canvas.addEventListener('touchstart', (e) => {
    if (!e.touches || !e.touches.length) return;
    const pt = getCanvasPoint(e.touches[0].clientX, e.touches[0].clientY);
    if (pt.y >= floorY) {
        isDraggingMinimap = true;
        moveCameraFromMinimap(pt.x);
    } else {
        lastTouchX = e.touches[0].clientX;
        isDraggingCam = true;
    }
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
    if (!e.touches || !e.touches.length) return;
    if (isDraggingMinimap) {
        const pt = getCanvasPoint(e.touches[0].clientX, e.touches[0].clientY);
        moveCameraFromMinimap(pt.x);
        return;
    }
    if (!isDraggingCam) return;
    const currentX = e.touches[0].clientX;
    cameraX -= (currentX - lastTouchX) * 1.5;
    lastTouchX = currentX;
    clampCamera();
}, { passive: true });

canvas.addEventListener('touchend', () => { isDraggingCam = false; isDraggingMinimap = false; });

// --- START MODES ---
function startSolo(mode) { gameMode = mode; myTeam = 1; startGame(); }
function startLocal() { gameMode = 'local'; myTeam = 1; startGame(); }

function showNetworkMenu() {
    const mainMenu = document.getElementById('main-menu');
    const netMenu = document.getElementById('network-menu');
    if (mainMenu) mainMenu.style.display = 'none';
    if (netMenu) netMenu.style.display = 'flex';
}

function hideOnlineMenu() {
    const netMenu = document.getElementById('network-menu');
    const mainMenu = document.getElementById('main-menu');
    if (netMenu) netMenu.style.display = 'none';
    if (forceMode === 'multi') window.location.href = '../index.html';
    else if (mainMenu) mainMenu.style.display = 'flex';
}

// --- MULTIPLAYER LOGIC ---
function hostGame() {
    const status = document.getElementById('status-text');
    if (typeof Peer === 'undefined') {
        if (status) status.innerText = "PeerJS not loaded.";
        return;
    }
    if (status) { status.style.color = "var(--primary)"; status.innerText = "Generating secure channel..."; }
    const code = 'EOW' + Math.floor(1000 + Math.random() * 9000);
    if (peer) peer.destroy();
    peer = new Peer(code);
    peer.on('open', id => {
        const myIdEl = document.getElementById('my-id');
        if (myIdEl) myIdEl.innerText = id;
        try { if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(id).catch(() => {}); } catch (e) {}
        if (status) { status.style.color = "var(--spell)"; status.innerText = "Code copied! Waiting for an opponent..."; }
        gameMode = 'host'; myTeam = 1;
    });
    peer.on('connection', connection => {
        conn = connection;
        conn.on('open', () => {
            if (status) status.innerText = "Opponent detected! Launching...";
            setTimeout(startGame, 1000);
        });
        setupConnection();
    });
    peer.on('error', err => {
        if (status) { status.style.color = "var(--enemy)"; status.innerText = "Error: " + err.type; }
    });
}

function joinGame() {
    const input = document.getElementById('join-id');
    const hostId = input ? input.value.trim().toUpperCase() : '';
    if (!hostId) return;
    const status = document.getElementById('status-text');
    if (typeof Peer === 'undefined') {
        if (status) status.innerText = "PeerJS not loaded.";
        return;
    }
    if (status) { status.style.color = "var(--enemy)"; status.innerText = "Connecting to enemy base..."; }
    if (peer) peer.destroy();
    peer = new Peer();
    peer.on('open', () => {
        conn = peer.connect(hostId, { reliable: true });
        gameMode = 'client'; myTeam = 2;
        conn.on('open', () => {
            if (status) { status.style.color = "var(--spell)"; status.innerText = "Connected! Deploying..."; }
            setTimeout(startGame, 1000);
        });
        setupConnection();
    });
    peer.on('error', err => {
        if (status) {
            status.style.color = "var(--enemy)";
            status.innerText = err.type === 'peer-unavailable' ? "Lobby does not exist!" : "Network error.";
        }
    });
}

function setupConnection() {
    if (!conn) return;
    conn.on('data', data => {
        if (gameMode === 'host' && data.type === 'action') processAction(2, data.action, data.val);
        if (gameMode === 'client' && data.type === 'state') {
            gameState = data.state;
            updateHUD();
        }
    });
    conn.on('close', handleDisconnect);
    if (peer) peer.on('disconnected', handleDisconnect);
}

function handleDisconnect() {
    if (!gameActive) return;
    gameActive = false;
    clearInterval(economyInterval);
    const go = document.getElementById('game-over');
    if (go) go.style.display = 'flex';
    const msg = document.getElementById('end-message');
    const stats = document.getElementById('end-stats');
    if (stats) stats.innerText = "NETWORK ERROR";
    if (msg) {
        msg.innerText = "OPPONENT DISCONNECTED";
        msg.style.color = 'var(--gold)';
        msg.style.textShadow = '0 0 20px var(--gold)';
    }
}

function buildControlsContainer(team) {
    return `<div class="team-controls" id="team-controls-${team}"></div>`;
}

function renderTeamControls(team) {
    const targetEl = document.getElementById(`team-controls-${team}`);
    if (!targetEl) return;

    const p = team === 1 ? gameState.p1 : gameState.p2;
    const pre = team === 1 ? 'p1' : 'p2';
    const tName = team === 1 ? 'WEST ARMY' : 'EAST ARMY';
    const color = team === 1 ? 'var(--primary)' : 'var(--enemy)';
    const keysText = (gameMode === 'local' && team === 2) ? "(Num 1-5)" : "(1-5 • Q/S • D)";

    const availableUnits = Object.keys(unitStats).filter(k => unitStats[k].tech === p.age);

    const unitBtnsHtml = availableUnits.map((uKey, i) => {
        const u = unitStats[uKey];
        const displayName = uKey.replace(/_/g, ' ').toUpperCase();
        const imgSrc = imgFiles[u.imgKey];
        const roleIcon = u.type === 'ranged' ? '🎯' : '⚔️';

        return `<button class="unit-btn" id="btn-${pre}-u${i + 1}" onclick="sendAction(${team}, 'spawn', '${uKey}')">
                    <span class="unit-hotkey">${i + 1}</span>
                    <img src="${imgSrc}" style="height: 36px; max-width: 100%; object-fit: contain; margin-bottom: 3px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.6));" alt="icon">
                    <span style="line-height: 1.05;">${displayName}</span>
                    <span class="unit-meta">❤️${u.hp} ${roleIcon}${u.dmg}</span>
                    <span class="unit-cost">${u.cost} 💰</span>
                </button>`;
    }).join('');

    const spell1Cost = spellStats[1].cost[p.age - 1];
    const spell1Name = spellStats[1].names[p.age - 1];
    const spell1Icon = spellStats[1].icons[p.age - 1];

    let spell2Html = '';
    if (p.age < 3) {
        spell2Html = `<button class="spell-btn" disabled>🔒 NANO REPAIR (TECH 3)</button>`;
    } else {
        const spell2Cost = spellStats[2].cost[p.age - 1];
        spell2Html = `<button class="spell-btn" id="btn-${pre}-spell2" onclick="sendAction(${team}, 'spell', 2)">
                        <span id="lbl-${pre}-spell2">🔧 NANO REPAIR (${spell2Cost} 💰)</span>
                        <div class="cooldown-overlay" id="cd-${pre}-spell2"></div>
                      </button>`;
    }

    targetEl.innerHTML = `
        <div style="border-top: 3px solid ${color}; width:100%; padding-top:6px;">
            <div class="ctrl-header">
                <h3 style="color:${color}">${tName} <span style="font-size:0.65em; color:#b6d0f2;">${keysText}</span></h3>
                <button class="btn-upgrade-eco" id="btn-${pre}-eco" onclick="sendAction(${team}, 'upgradeEco', null)">
                    + ECO (${p.incomeCost}💰)
                </button>
            </div>
            <div class="spells" style="margin: 8px 0;">
                <button class="spell-btn" id="btn-${pre}-spell1" onclick="sendAction(${team}, 'spell', 1)">
                    <span id="lbl-${pre}-spell1">${spell1Icon} ${spell1Name} (${spell1Cost} 💰)</span>
                    <div class="cooldown-overlay" id="cd-${pre}-spell1"></div>
                </button>
                ${spell2Html}
            </div>
            <div class="controls" id="units-container-${pre}">
                ${unitBtnsHtml}
            </div>
        </div>
    `;
}

function startGame() {
    document.querySelectorAll('.overlay').forEach(e => e.style.display = 'none');
    const hud = document.getElementById('game-hud');
    if (hud) hud.style.visibility = 'visible';

    cameraX = myTeam === 2 ? WORLD_WIDTH - canvas.width : 0;
    clampCamera();

    renderedAges = { 1: 0, 2: 0 };
    const depControls = document.getElementById('deployment-controls');

    if (gameMode === 'local') {
        if (depControls) depControls.innerHTML = buildControlsContainer(1) + buildControlsContainer(2);
        const p2GoldBox = document.getElementById('p2-gold-container');
        if (p2GoldBox) p2GoldBox.style.display = 'block';
        renderTeamControls(1);
        renderTeamControls(2);
        renderedAges[1] = gameState.p1.age;
        renderedAges[2] = gameState.p2.age;
    } else {
        if (depControls) depControls.innerHTML = buildControlsContainer(myTeam);
        renderTeamControls(myTeam);
        renderedAges[myTeam] = myTeam === 1 ? gameState.p1.age : gameState.p2.age;
    }

    gameActive = true;
    clearInterval(economyInterval);
    if (gameMode === 'host' || gameMode === 'solo' || gameMode === 'hardcore' || gameMode === 'local') {
        economyInterval = setInterval(economyTick, 1000);
    }
    requestAnimationFrame(gameLoop);
}

function economyTick() {
    if (!gameActive) return;
    timeElapsed++;
    gameState.p1.gold += gameState.p1.incomeRate;
    gameState.p2.gold += gameState.p2.incomeRate;

    if (gameMode === 'solo' || gameMode === 'hardcore') {
        const ai = gameState.p2;
        const r = Math.random();
        const isHard = (gameMode === 'hardcore');

        if (isHard) ai.gold += Math.floor(timeElapsed / 15) + 2;

        if (ai.xp >= xpToEvolve[ai.age - 1]) processAction(2, 'evolve', null);
        if (ai.gold > ai.incomeCost * 2 && r > 0.4) processAction(2, 'upgradeEco', null);

        const p1Units = gameState.units.filter(u => u.team === 1);
        const p2Units = gameState.units.filter(u => u.team === 2);

        let maxDensity = 0;
        for (const u1 of p1Units) {
            const density = p1Units.filter(u2 => Math.abs(u1.x - u2.x) < 220).length;
            if (density > maxDensity) maxDensity = density;
        }

        if (maxDensity >= (isHard ? 3 : 4) && ai.gold >= spellStats[1].cost[ai.age - 1] && ai.spells[1] === 0) {
            processAction(2, 'spell', 1);
        }
        if (ai.age >= 3 && ai.hp < ai.maxHp * 0.4 && ai.gold >= spellStats[2].cost[ai.age - 1] && ai.spells[2] === 0) {
            processAction(2, 'spell', 2);
        }

        const availableUnits = Object.keys(unitStats).filter(k => unitStats[k].tech === ai.age);
        const p1RangedCount = p1Units.filter(u => unitStats[u.type].type === 'ranged').length;
        const p1MeleeCount = p1Units.filter(u => unitStats[u.type].type === 'melee').length;
        const mostExpensive = unitStats[availableUnits[availableUnits.length - 1]];

        if (isHard && ai.gold > mostExpensive.cost * 1.5 && r > 0.3) {
            const tanks = availableUnits.filter(k => unitStats[k].type === 'melee');
            const dps = availableUnits.filter(k => unitStats[k].type === 'ranged');
            if (tanks.length) processAction(2, 'spawn', tanks[tanks.length - 1]);
            if (dps.length) processAction(2, 'spawn', dps[dps.length - 1]);
        } else {
            let chosenSpawn = null;
            for (let idx = availableUnits.length - 1; idx >= 0; idx--) {
                const uKey = availableUnits[idx];
                const uData = unitStats[uKey];
                if (ai.gold >= uData.cost) {
                    if (p1RangedCount > p1MeleeCount + 1 && uData.type === 'melee') {
                        chosenSpawn = uKey; break;
                    }
                    const aiRangedCount = p2Units.filter(u => unitStats[u.type].type === 'ranged').length;
                    const aiMeleeCount = p2Units.filter(u => unitStats[u.type].type === 'melee').length;
                    if (r > 0.4 && (aiMeleeCount === aiRangedCount || (aiMeleeCount > aiRangedCount && uData.type === 'ranged') || (aiRangedCount > aiMeleeCount && uData.type === 'melee'))) {
                        chosenSpawn = uKey; break;
                    }
                }
            }
            if (!chosenSpawn && p1Units.length > p2Units.length) {
                const cheapestUnit = availableUnits[0];
                if (ai.gold >= unitStats[cheapestUnit].cost) chosenSpawn = cheapestUnit;
            }
            if (chosenSpawn) processAction(2, 'spawn', chosenSpawn);
        }
    }

    [gameState.p1, gameState.p2].forEach(p => {
        p.spells[1] = Math.max(0, p.spells[1] - 1);
        p.spells[2] = Math.max(0, p.spells[2] - 1);
    });
}

function sendAction(team, action, val) {
    if (gameMode === 'client' && team === 2) {
        if (conn && conn.open) conn.send({ type: 'action', action, val });
    } else if (gameMode === 'host' && team === 1) {
        processAction(1, action, val);
    } else if (gameMode !== 'client') {
        processAction(team, action, val);
    }
}

function processAction(team, action, val) {
    const p = team === 1 ? gameState.p1 : gameState.p2;
    if (action === 'spawn' && unitStats[val] && p.gold >= unitStats[val].cost) {
        p.gold -= unitStats[val].cost;
        gameState.units.push(new Unit(team, val));
        addParticles(bases[team].spawnX, PATH_Y - 20, bases[team].color, 8);
        if (team === myTeam || gameMode === 'local') playSfx('spawn');
    } else if (action === 'upgradeEco' && p.gold >= p.incomeCost) {
        p.gold -= p.incomeCost;
        p.incomeRate += 2;
        p.incomeCost = Math.floor(p.incomeCost * 1.5);
        addEffect('text', bases[team].spawnX, 100, team, '+2/s ECO!');
        if (team === myTeam || gameMode === 'local') playSfx('coin');
    } else if (action === 'spell') {
        const sCost = spellStats[val].cost[p.age - 1];
        if (p.age >= (val === 2 ? 3 : 1) && p.gold >= sCost && p.spells[val] === 0) {
            p.gold -= sCost;
            p.spells[val] = spellStats[val].cdMax[p.age - 1];

            if (val === 1) {
                playSfx('spell');
                let dmg = 0;
                if (p.age === 1) { addEffect('arrows', 0, 0, team); screenShake = 8; dmg = 55; }
                else if (p.age === 2) { addEffect('bombs', 0, 0, team); screenShake = 15; dmg = 160; }
                else { addEffect('orbital', 0, 0, team); screenShake = 24; dmg = 420; }

                for (let i = gameState.units.length - 1; i >= 0; i--) {
                    const u = gameState.units[i];
                    if (u.team !== team) {
                        u.hp -= dmg;
                        if (u.hp <= 0) {
                            p.gold += u.rew;
                            if (p.age < 3) p.xp += u.xp;
                            addEffect('text', u.x, u.y, team, `+${u.rew}💰`);
                            addParticles(u.x + u.w / 2, u.y + u.h / 2, u.team === 1 ? '#2ef2ff' : '#ff3366', 16);
                            gameState.units.splice(i, 1);
                        }
                    }
                }
            } else if (val === 2) {
                playSfx('heal');
                addEffect('heal', 0, 0, team);
                gameState.units.filter(u => u.team === team).forEach(u => u.hp = Math.min(u.maxHp, u.hp + 500));
                p.hp = Math.min(p.maxHp, p.hp + 1000);
            }
        }
    } else if (action === 'evolve' && p.age < 3 && p.xp >= xpToEvolve[p.age - 1]) {
        p.xp -= xpToEvolve[p.age - 1];
        p.age++;
        p.maxHp += 1000;
        p.hp += 1000;
        addEffect('text', bases[team].spawnX, 85, team, `⚡ TECH ${p.age}!`);
        addParticles(bases[team].spawnX, PATH_Y - 50, '#e070ff', 24);
        screenShake = 10;
        playSfx('evolve');
    }
}

function addEffect(type, x, y, team, text = '') {
    gameState.effects.push({ type, x, y, team, text, life: 30, maxLife: 30 });
}

function addParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        gameState.effects.push({
            type: 'particle', x, y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8 - 2,
            life: 20 + Math.random() * 18, maxLife: 38, color
        });
    }
}

function addSpear(x, y, team, damage) {
    gameState.effects.push({ type: 'spear', x, y, team, damage, speed: 15 * bases[team].dir, w: 20, h: 4 });
}

function updatePhysics() {
    cameraX += scrollSpeed + keyScrollDir * 18;
    clampCamera();

    // Tourelles de base évolutives
    [1, 2].forEach(t => {
        const p = t === 1 ? gameState.p1 : gameState.p2;
        if (p.turretCd > 0) p.turretCd--;
        else {
            let target = null;
            const bx = bases[t].spawnX;
            for (let i = 0; i < gameState.units.length; i++) {
                const u = gameState.units[i];
                if (u.team !== t && Math.abs(u.x - bx) < 320) { target = u; break; }
            }
            if (target) {
                target.hp -= turretDmgByAge[p.age - 1];
                p.turretCd = 55;
                addEffect('laser', bx, 105, t, target.x + target.w / 2);
                addEffect('hit', target.x + target.w / 2, target.y + target.h / 2, t);
                playSfx('laser');
            }
        }
    });

    for (let i = gameState.effects.length - 1; i >= 0; i--) {
        const eff = gameState.effects[i];
        if (eff.type === 'spear') {
            eff.x += eff.speed;
            let target = null;
            const enemyTeam = eff.team === 1 ? 2 : 1;

            for (let j = 0; j < gameState.units.length; j++) {
                const u = gameState.units[j];
                if (u.team === enemyTeam && eff.x > u.x && eff.x < u.x + u.w) { target = u; break; }
            }
            if (!target) {
                const base = bases[enemyTeam];
                if ((enemyTeam === 2 && eff.x > base.x) || (enemyTeam === 1 && eff.x < base.x + base.w)) {
                    target = enemyTeam === 2 ? gameState.p2 : gameState.p1;
                }
            }

            if (target) {
                target.hp -= eff.damage;
                addEffect('hit', eff.x, eff.y, eff.team);
                gameState.effects.splice(i, 1);
            } else if (eff.x < 0 || eff.x > WORLD_WIDTH) {
                gameState.effects.splice(i, 1);
            }
        } else {
            if (eff.type === 'particle') {
                eff.x += eff.vx;
                eff.y += eff.vy;
                eff.vy += 0.45;
            }
            eff.life--;
            if (eff.life <= 0) gameState.effects.splice(i, 1);
        }
    }

    for (let i = gameState.units.length - 1; i >= 0; i--) {
        const u = gameState.units[i];
        let target = null;
        u.action = 'walk';

        for (let j = 0; j < gameState.units.length; j++) {
            const other = gameState.units[j];
            if (u.team !== other.team) {
                const dist = u.team === 1 ? (other.x - (u.x + u.w)) : (u.x - (other.x + other.w));
                if (dist <= u.rng && dist >= -20) { target = other; break; }
            }
        }
        if (!target) {
            const distToBase = u.team === 1 ? (bases[2].x - (u.x + u.w)) : (u.x - (bases[1].x + bases[1].w));
            if (distToBase <= u.rng) target = u.team === 1 ? gameState.p2 : gameState.p1;
        }

        if (target) {
            u.action = 'attack';
            if (u.cd <= 0) {
                u.cd = u.cdMax;
                const ty = (target === gameState.p1 || target === gameState.p2) ? PATH_Y - 10 : target.y + target.h / 2;
                const tx = (target === gameState.p1 || target === gameState.p2) ? (u.team === 1 ? bases[2].x : bases[1].x + bases[1].w) : target.x + target.w / 2;

                const s = unitStats[u.type];
                if (s.projectile) {
                    addSpear(u.x + (u.team === 1 ? u.w : 0), u.y + 10, u.team, u.dmg);
                } else if (s.type === 'ranged') {
                    addEffect('laser', u.x + (u.team === 1 ? u.w : 0), u.y + 10, u.team, tx);
                    addEffect('hit', tx, ty, u.team);
                    target.hp -= u.dmg;
                    playSfx('laser');
                } else {
                    if (u.type === 'dragon_slime' || u.type === 'mecha_slime') screenShake = 5;
                    addEffect('hit', tx, ty, u.team);
                    target.hp -= u.dmg;
                    playSfx('hit');
                }
            }
        } else {
            let canMove = true;
            const hitboxSpacing = u.w + 10;
            for (let j = 0; j < gameState.units.length; j++) {
                const other = gameState.units[j];
                if (u.team === other.team && u.id !== other.id) {
                    if (u.team === 1 && other.x > u.x && (other.x - u.x) < hitboxSpacing) canMove = false;
                    if (u.team === 2 && u.x > other.x && (u.x - other.x) < hitboxSpacing) canMove = false;
                }
            }
            if (canMove) u.x += u.speed;
        }

        if (u.cd > 0) u.cd--;
        if (u.hp <= 0) {
            const killer = u.team === 1 ? gameState.p2 : gameState.p1;
            killer.gold += u.rew;
            if (killer.age < 3) killer.xp += u.xp;
            addEffect('text', u.x, u.y, u.team === 1 ? 2 : 1, `+${u.rew}💰`);
            addParticles(u.x + u.w / 2, u.y + u.h / 2, u.team === 1 ? '#2ef2ff' : '#ff3366', 16);
            if (u.team !== myTeam) playSfx('coin');
            gameState.units.splice(i, 1);
        }
    }

    if (gameState.p1.hp <= 0 || gameState.p2.hp <= 0) {
        gameActive = false;
        clearInterval(economyInterval);
        const go = document.getElementById('game-over');
        const msg = document.getElementById('end-message');
        const stats = document.getElementById('end-stats');
        if (go) go.style.display = 'flex';
        if (stats) stats.innerText = `BATTLE DURATION : ${timeElapsed}s`;

        if (msg) {
            if (gameMode === 'hardcore') {
                msg.innerText = gameState.p2.hp <= 0 ? "🏆 LEGEND: YOU BEAT EXTREME AI" : "THE RESISTANCE HAS FALLEN";
                msg.style.color = gameState.p2.hp <= 0 ? 'var(--gold)' : 'var(--enemy)';
            } else {
                const p1Won = gameState.p2.hp <= 0;
                if ((p1Won && myTeam === 1) || (!p1Won && myTeam === 2) || (gameMode === 'local' && p1Won)) {
                    msg.innerText = "🏆 TOTAL VICTORY";
                    msg.style.color = 'var(--btn-green)';
                    msg.style.textShadow = '0 0 24px var(--btn-green)';
                    playSfx('evolve');
                } else {
                    msg.innerText = "TACTICAL DEFEAT";
                    msg.style.color = 'var(--enemy)';
                    msg.style.textShadow = '0 0 24px var(--enemy)';
                }
            }
        }
    }
}

window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        const modal = document.getElementById('settings-modal');
        if (modal) modal.classList.remove('show');
        return;
    }
    if (!gameActive) return;

    if (e.key === 'ArrowLeft') { keyScrollDir = -1; return; }
    if (e.key === 'ArrowRight') { keyScrollDir = 1; return; }
    if (e.code === 'Space') { e.preventDefault(); jumpToFront(); return; }

    const k = e.key.toLowerCase();
    const trigger = (idx, team) => {
        const p = team === 1 ? gameState.p1 : gameState.p2;
        const available = Object.keys(unitStats).filter(u => unitStats[u].tech === p.age);
        if (available[idx]) sendAction(team, 'spawn', available[idx]);
    };

    if (myTeam === 1 || gameMode === 'local') {
        if (k === '1') trigger(0, 1);
        if (k === '2') trigger(1, 1);
        if (k === '3') trigger(2, 1);
        if (k === '4') trigger(3, 1);
        if (k === '5') trigger(4, 1);
        if (k === 'q' || k === 'a') sendAction(1, 'spell', 1);
        if (k === 's') sendAction(1, 'spell', 2);
        if (k === 'd') sendAction(1, 'evolve', null);
    }

    if (myTeam === 2 && gameMode === 'client') {
        if (k === '1') trigger(0, 2);
        if (k === '2') trigger(1, 2);
        if (k === '3') trigger(2, 2);
        if (k === '4') trigger(3, 2);
        if (k === '5') trigger(4, 2);
        if (k === 'q' || k === 'a') sendAction(2, 'spell', 1);
        if (k === 's') sendAction(2, 'spell', 2);
        if (k === 'd') sendAction(2, 'evolve', null);
    }

    if (gameMode === 'local') {
        if (e.code === 'Numpad1') trigger(0, 2);
        if (e.code === 'Numpad2') trigger(1, 2);
        if (e.code === 'Numpad3') trigger(2, 2);
        if (e.code === 'Numpad4') trigger(3, 2);
        if (e.code === 'Numpad5') trigger(4, 2);
        if (e.code === 'Numpad7') sendAction(2, 'spell', 1);
        if (e.code === 'Numpad8') sendAction(2, 'spell', 2);
        if (e.code === 'Numpad9') sendAction(2, 'evolve', null);
    }
});

window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' && keyScrollDir === -1) keyScrollDir = 0;
    if (e.key === 'ArrowRight' && keyScrollDir === 1) keyScrollDir = 0;
});

// --- RENDER (CANVAS LUMINEUX + MINIMAP TACTIQUE) ---
function drawShape(type, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.shadowBlur = 10; ctx.shadowColor = color;
    ctx.beginPath();
    if (type.includes('slime') || type.includes('drone')) { ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w / 2, y + h); }
    else if (type.includes('blaster') || type.includes('mage')) { ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w / 2, y + h); ctx.lineTo(x, y + h / 2); }
    else if (type.includes('mech') || type.includes('warrior') || type.includes('mega')) { ctx.moveTo(x + w * 0.2, y); ctx.lineTo(x + w * 0.8, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w * 0.8, y + h); ctx.lineTo(x + w * 0.2, y + h); ctx.lineTo(x, y + h / 2); }
    else if (type.includes('sniper') || type.includes('spear')) { ctx.fillRect(x, y, w * 0.4, h); ctx.fillRect(x, y + h * 0.3, w, h * 0.2); }
    else if (type.includes('titan') || type.includes('dragon')) { ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w, y + h * 0.3); ctx.lineTo(x + w * 0.8, y + h); ctx.lineTo(x + w * 0.2, y + h); ctx.lineTo(x, y + h * 0.3); }
    else { ctx.fillRect(x, y, w, h); }
    ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fill();
}

function drawMinimap() {
    const barGrad = ctx.createLinearGradient(0, floorY, 0, canvas.height);
    barGrad.addColorStop(0, '#1a386b');
    barGrad.addColorStop(1, '#0e2042');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, floorY, canvas.width, canvas.height - floorY);

    ctx.strokeStyle = 'rgba(110, 230, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(canvas.width, floorY);
    ctx.stroke();

    const mmX = 28;
    const mmY = floorY + 13;
    const mmW = canvas.width - 56;
    const mmH = Math.max(16, canvas.height - floorY - 24);

    ctx.fillStyle = 'rgba(7, 16, 36, 0.82)';
    ctx.fillRect(mmX, mmY, mmW, mmH);
    ctx.strokeStyle = 'rgba(110, 230, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(mmX, mmY, mmW, mmH);

    // Bases
    ctx.fillStyle = '#2ef2ff';
    ctx.fillRect(mmX + 4, mmY + 4, 10, mmH - 8);
    ctx.fillStyle = '#ff3366';
    ctx.fillRect(mmX + mmW - 14, mmY + 4, 10, mmH - 8);

    // Unités
    gameState.units.forEach(u => {
        const ux = mmX + ((u.x + u.w / 2) / WORLD_WIDTH) * mmW;
        ctx.fillStyle = u.team === 1 ? '#5ef7ff' : '#ff4d79';
        ctx.beginPath();
        ctx.arc(ux, mmY + mmH / 2, u.w > 60 ? 5.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
    });

    // Zone visible de la caméra
    const viewX = mmX + (cameraX / WORLD_WIDTH) * mmW;
    const viewW = Math.min(mmW, (canvas.width / WORLD_WIDTH) * mmW);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(viewX, mmY + 2, viewW, mmH - 4);
    ctx.strokeStyle = '#ffe047';
    ctx.lineWidth = 2;
    ctx.strokeRect(viewX, mmY + 2, viewW, mmH - 4);
}

function drawGame() {
    ctx.save();
    if (screenShake > 0) {
        ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
        screenShake *= 0.88;
        if (screenShake < 0.5) screenShake = 0;
    }

    const skyGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    skyGrad.addColorStop(0, '#3da5ff');
    skyGrad.addColorStop(1, '#8be0ff');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvas.width, floorY);

    ctx.save();
    ctx.translate(-cameraX, 0);

    const p1MapName = gameState.p1.age === 1 ? 'map1' : (gameState.p1.age === 2 ? 'map1_tech1' : 'map1_tech2');
    const p2MapName = gameState.p2.age === 1 ? 'map2' : (gameState.p2.age === 2 ? 'map2_tech1' : 'map2_tech2');

    const img1 = imgs[p1MapName];
    if (img1 && img1.complete && img1.naturalWidth !== 0) {
        ctx.drawImage(img1, 0, 0, WORLD_WIDTH / 2, floorY);
    }

    const img2 = imgs[p2MapName];
    if (img2 && img2.complete && img2.naturalWidth !== 0) {
        ctx.drawImage(img2, WORLD_WIDTH / 2, 0, WORLD_WIDTH / 2, floorY);
    }

    const sunGlow = ctx.createLinearGradient(0, 0, 0, 90);
    sunGlow.addColorStop(0, 'rgba(255, 252, 220, 0.16)');
    sunGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(cameraX, 0, canvas.width, 90);

    ambientMotes.forEach(m => {
        m.x += m.vx; m.y += m.vy; m.phase += 0.04;
        if (m.y < 10) { m.y = floorY - 25; m.x = Math.random() * WORLD_WIDTH; }
        if (m.x >= cameraX - 10 && m.x <= cameraX + canvas.width + 10) {
            ctx.fillStyle = `rgba(255, 255, 220, ${0.25 + 0.25 * Math.sin(m.phase)})`;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
            ctx.fill();
        }
    });

    gameState.units.forEach(u => {
        const color = u.team === 1 ? '#2ef2ff' : '#ff3366';
        const stat = unitStats[u.type];
        if (!stat) return;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.beginPath();
        ctx.ellipse(u.x + u.w / 2, PATH_Y - 2, u.w * 0.45, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(u.x + u.w / 2, u.y + u.h / 2);

        if (u.action === 'walk') {
            u.animCycle += 0.15 * Math.abs(u.speed);
            ctx.translate(0, -Math.abs(Math.sin(u.animCycle)) * 4);
        } else if (u.action === 'attack') {
            const pct = (u.cdMax - u.cd) / u.cdMax;
            if (stat.type === 'melee') ctx.translate(u.team === 1 ? (pct < 0.3 ? 10 : 0) : (pct < 0.3 ? -10 : 0), 0);
        }

        const img = imgs[stat.imgKey];
        if (img && img.complete && img.naturalWidth !== 0) {
            let flip = false;
            if (u.team === 1 && stat.nativeFace === 'left') flip = true;
            if (u.team === 2 && stat.nativeFace === 'right') flip = true;
            if (flip) ctx.scale(-1, 1);

            const ratio = img.naturalWidth / img.naturalHeight;
            const drawW = u.h * ratio;
            ctx.drawImage(img, -drawW / 2, -u.h / 2, drawW, u.h);
        } else {
            drawShape(u.type, -u.w / 2, -u.h / 2, u.w, u.h, color);
        }
        ctx.restore();

        const barW = Math.max(26, u.w);
        const barX = u.x + (u.w - barW) / 2;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(barX - 1, u.y - 13, barW + 2, 6);
        ctx.fillStyle = u.team === 1 ? '#57ff6a' : '#ff4d79';
        ctx.fillRect(barX, u.y - 12, barW * Math.max(0, u.hp / u.maxHp), 4);
    });

    gameState.effects.forEach(eff => {
        const prog = eff.life / eff.maxLife;
        const color = eff.team === 1 ? '#2ef2ff' : '#ff3366';

        if (eff.type === 'laser') {
            ctx.shadowBlur = 12; ctx.shadowColor = color; ctx.strokeStyle = color; ctx.lineWidth = prog * 4.5;
            ctx.beginPath(); ctx.moveTo(eff.x, eff.y); ctx.lineTo(eff.text, eff.y); ctx.stroke();
        } else if (eff.type === 'hit' || eff.type === 'explosion') {
            ctx.fillStyle = color; ctx.globalAlpha = prog;
            ctx.beginPath(); ctx.arc(eff.x, eff.y, (1 - prog) * (eff.type === 'explosion' ? 30 : 16), 0, Math.PI * 2); ctx.fill();
        } else if (eff.type === 'orbital') {
            ctx.fillStyle = color; ctx.globalAlpha = prog * 0.4;
            ctx.fillRect(0, 0, WORLD_WIDTH, floorY);
            ctx.globalAlpha = 1; ctx.shadowBlur = 22; ctx.shadowColor = color;
            for (let i = 0; i < 30; i++) ctx.fillRect(Math.random() * WORLD_WIDTH, 0, 6, floorY);
        } else if (eff.type === 'arrows') {
            ctx.strokeStyle = '#fff9c4'; ctx.lineWidth = 2.5; ctx.globalAlpha = prog;
            for (let i = 0; i < 35; i++) {
                const ax = Math.random() * WORLD_WIDTH;
                ctx.beginPath(); ctx.moveTo(ax - 22, (1 - prog) * floorY - 40); ctx.lineTo(ax, (1 - prog) * floorY); ctx.stroke();
            }
        } else if (eff.type === 'bombs') {
            ctx.fillStyle = '#ff6a00'; ctx.globalAlpha = prog;
            for (let i = 0; i < 12; i++) {
                const bx = Math.random() * WORLD_WIDTH;
                ctx.beginPath(); ctx.arc(bx, PATH_Y, (1 - prog) * 95 + Math.random() * 45, 0, Math.PI * 2); ctx.fill();
            }
        } else if (eff.type === 'heal') {
            ctx.fillStyle = '#69f062'; ctx.globalAlpha = prog;
            gameState.units.filter(u => u.team === eff.team).forEach(u => {
                ctx.font = "bold 22px Chewy";
                ctx.fillText('+', u.x + u.w / 2 - 5, u.y - (30 - eff.life));
            });
        } else if (eff.type === 'text') {
            const txt = String(eff.text || '');
            ctx.fillStyle = txt.includes('💰') ? '#ffe047' : '#fff';
            ctx.font = "bold 21px Chewy";
            ctx.shadowBlur = 6; ctx.shadowColor = '#000';
            ctx.globalAlpha = prog;
            ctx.fillText(txt, eff.x, eff.y - (30 - eff.life));
        } else if (eff.type === 'particle') {
            ctx.fillStyle = eff.color;
            ctx.globalAlpha = prog;
            ctx.beginPath();
            ctx.arc(eff.x, eff.y, prog * 4.5, 0, Math.PI * 2);
            ctx.fill();
        } else if (eff.type === 'spear') {
            ctx.fillStyle = color;
            ctx.fillRect(eff.x, eff.y, eff.w, eff.h);
            ctx.beginPath();
            ctx.moveTo(eff.x + (eff.team === 1 ? eff.w : 0), eff.y - 3);
            ctx.lineTo(eff.x + (eff.team === 1 ? eff.w + 6 : -6), eff.y + eff.h / 2);
            ctx.lineTo(eff.x + (eff.team === 1 ? eff.w : 0), eff.y + eff.h + 3);
            ctx.fill();
        }
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    });

    ctx.restore();

    drawMinimap();

    ctx.restore();
}

function updateHUD() {
    if (renderedAges[1] !== gameState.p1.age && (myTeam === 1 || gameMode === 'local')) {
        renderTeamControls(1);
        renderedAges[1] = gameState.p1.age;
    }
    if (renderedAges[2] !== gameState.p2.age && (myTeam === 2 || gameMode === 'local')) {
        renderTeamControls(2);
        renderedAges[2] = gameState.p2.age;
    }

    const p1GoldEl = document.getElementById('p1-gold');
    const p2GoldEl = document.getElementById('p2-gold');
    const p1IncEl = document.getElementById('p1-income-txt');
    const p2IncEl = document.getElementById('p2-income-txt');

    if (gameMode === 'local') {
        if (p1GoldEl) p1GoldEl.innerText = Math.floor(gameState.p1.gold);
        if (p2GoldEl) p2GoldEl.innerText = Math.floor(gameState.p2.gold);
        if (p1IncEl) p1IncEl.innerText = `+${gameState.p1.incomeRate}/s`;
        if (p2IncEl) p2IncEl.innerText = `+${gameState.p2.incomeRate}/s`;
    } else {
        const myP = myTeam === 1 ? gameState.p1 : gameState.p2;
        if (p1GoldEl) p1GoldEl.innerText = Math.floor(myP.gold);
        if (p1IncEl) p1IncEl.innerText = `+${myP.incomeRate}/s`;
    }

    const p1Hp = Math.max(0, Math.ceil(gameState.p1.hp));
    const p1HpPct = Math.max(0, Math.round((p1Hp / gameState.p1.maxHp) * 100));
    const p1HpBar = document.getElementById('p1-hp-bar');
    const p1HpTxt = document.getElementById('p1-hp-text');
    if (p1HpBar) p1HpBar.style.width = p1HpPct + '%';
    if (p1HpTxt) p1HpTxt.innerText = `${p1Hp} / ${gameState.p1.maxHp} (${p1HpPct}%)`;

    const p2Hp = Math.max(0, Math.ceil(gameState.p2.hp));
    const p2HpPct = Math.max(0, Math.round((p2Hp / gameState.p2.maxHp) * 100));
    const p2HpBar = document.getElementById('p2-hp-bar');
    const p2HpTxt = document.getElementById('p2-hp-text');
    if (p2HpBar) p2HpBar.style.width = p2HpPct + '%';
    if (p2HpTxt) p2HpTxt.innerText = `${p2Hp} / ${gameState.p2.maxHp} (${p2HpPct}%)`;

    [1, 2].forEach(t => {
        const p = t === 1 ? gameState.p1 : gameState.p2;
        const pre = t === 1 ? 'p1' : 'p2';

        const ageEl = document.getElementById(`${pre}-age`);
        if (ageEl) ageEl.innerText = p.age;

        const xpBar = document.getElementById(`${pre}-xp-bar`);
        const xpTxt = document.getElementById(`${pre}-xp-text`);
        const btnEvolve = document.getElementById(`btn-evolve-${pre}`);

        if (p.age < 3) {
            const req = xpToEvolve[p.age - 1];
            const xpPct = Math.min(100, Math.floor((p.xp / req) * 100));
            if (xpBar) xpBar.style.width = xpPct + '%';
            if (xpTxt) xpTxt.innerText = `XP ${xpPct}%`;
            if (btnEvolve) btnEvolve.style.display = (p.xp >= req && (myTeam === t || gameMode === 'local')) ? 'inline-block' : 'none';
        } else {
            if (xpBar) xpBar.style.width = '100%';
            if (xpTxt) xpTxt.innerText = 'TECH MAX';
            if (btnEvolve) btnEvolve.style.display = 'none';
        }

        if (gameMode === 'local' || myTeam === t) {
            const availableUnits = Object.keys(unitStats).filter(k => unitStats[k].tech === p.age);
            availableUnits.forEach((uKey, i) => {
                const b = document.getElementById(`btn-${pre}-u${i + 1}`);
                if (b) b.disabled = p.gold < unitStats[uKey].cost;
            });

            const btnEco = document.getElementById(`btn-${pre}-eco`);
            if (btnEco) {
                btnEco.innerText = `+ ECO (${p.incomeCost}💰)`;
                btnEco.disabled = p.gold < p.incomeCost;
            }

            const btn1 = document.getElementById(`btn-${pre}-spell1`);
            if (btn1) {
                const cd1 = p.spells[1];
                const cost1 = spellStats[1].cost[p.age - 1];
                btn1.disabled = (p.gold < cost1) || (cd1 > 0);
                const cdEl1 = document.getElementById(`cd-${pre}-spell1`);
                if (cdEl1) cdEl1.style.width = (cd1 / spellStats[1].cdMax[p.age - 1] * 100) + '%';
                const lbl1 = document.getElementById(`lbl-${pre}-spell1`);
                if (lbl1) {
                    const baseLbl = `${spellStats[1].icons[p.age - 1]} ${spellStats[1].names[p.age - 1]} (${cost1} 💰)`;
                    lbl1.innerText = cd1 > 0 ? `${baseLbl} • ${cd1}s` : baseLbl;
                }
            }
            if (p.age >= 3) {
                const btn2 = document.getElementById(`btn-${pre}-spell2`);
                if (btn2) {
                    const cd2 = p.spells[2];
                    const cost2 = spellStats[2].cost[p.age - 1];
                    btn2.disabled = (p.gold < cost2) || (cd2 > 0);
                    const cdEl2 = document.getElementById(`cd-${pre}-spell2`);
                    if (cdEl2) cdEl2.style.width = (cd2 / spellStats[2].cdMax[p.age - 1] * 100) + '%';
                    const lbl2 = document.getElementById(`lbl-${pre}-spell2`);
                    if (lbl2) lbl2.innerText = cd2 > 0 ? `🔧 NANO REPAIR (${cost2} 💰) • ${cd2}s` : `🔧 NANO REPAIR (${cost2} 💰)`;
                }
            }
        }
    });

    const alertEl = document.getElementById('enemy-alert');
    if (alertEl && gameMode !== 'local') {
        const enemyTeam = myTeam === 1 ? 2 : 1;
        let vanguard = null;
        gameState.units.forEach(u => {
            if (u.team === enemyTeam) {
                if (!vanguard) vanguard = u;
                else if (myTeam === 1 && u.x < vanguard.x) vanguard = u;
                else if (myTeam === 2 && u.x > vanguard.x) vanguard = u;
            }
        });

        if (vanguard) {
            const isOffscreen = (myTeam === 1 && vanguard.x > cameraX + canvas.width) || (myTeam === 2 && vanguard.x < cameraX);
            if (isOffscreen) {
                alertEl.style.display = 'block';
                if (myTeam === 1) { alertEl.style.left = 'auto'; alertEl.style.right = '15px'; alertEl.innerHTML = '⚠️ ENEMIES ▶'; }
                else { alertEl.style.right = 'auto'; alertEl.style.left = '15px'; alertEl.innerHTML = '◀ ENEMIES ⚠️'; }
            } else {
                alertEl.style.display = 'none';
            }
        } else {
            alertEl.style.display = 'none';
        }
    }
}

function gameLoop() {
    if (!gameActive) return;
    if (gameMode === 'host' || gameMode === 'solo' || gameMode === 'hardcore' || gameMode === 'local') {
        updatePhysics();
        if (gameMode === 'host' && conn && conn.open) conn.send({ type: 'state', state: gameState });
    }
    updateHUD();
    drawGame();
    requestAnimationFrame(gameLoop);
}

// --- SWIPE HUB ---
const gamesHubList = [
    "../cybertank/index.html", "../tower_defense/index.html", "../edgeofwar/index.html",
    "../cyber_smash/index.html", "../guessthemanga/index.html", "../drawer/index.html",
    "../texas_poker/index.html", "../blindtest/index.html", "../2048slime/index.html", "../worms/index.html"
];

let globalTouchStartX = 0, globalTouchStartY = 0, globalTouchEndX = 0, globalTouchEndY = 0;

function handleSwipeGesture() {
    const swipeThreshold = 75;
    const diffX = globalTouchEndX - globalTouchStartX;
    const diffY = globalTouchEndY - globalTouchStartY;
    if (Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX < -swipeThreshold) navigateGames(1);
        else if (diffX > swipeThreshold) navigateGames(-1);
    } else {
        if (diffY < -swipeThreshold) navigateGames(1);
        else if (diffY > swipeThreshold) navigateGames(-1);
    }
}

function navigateGames(direction) {
    const currentPath = window.location.pathname;
    const currentIndex = gamesHubList.findIndex(game => currentPath.includes(game.split('/')[1]));
    if (currentIndex === -1) return;
    const nextIndex = (currentIndex + direction + gamesHubList.length) % gamesHubList.length;
    window.location.href = gamesHubList[nextIndex];
}

function isExcludedElement(target) {
    const tag = target.tagName.toLowerCase();
    if (tag === 'input' || tag === 'button' || tag === 'canvas' || tag === 'select' || target.id === 'enemy-alert') return true;
    if (target.closest('#game-container') || target.closest('.hud') || target.closest('.controls-container') || target.closest('#settings-modal') || target.closest('.settings-btn-wrapper')) return true;
    return false;
}

document.addEventListener('touchstart', e => {
    if (isExcludedElement(e.target)) return;
    globalTouchStartX = e.changedTouches[0].screenX;
    globalTouchStartY = e.changedTouches[0].screenY;
}, { passive: true });

document.addEventListener('touchend', e => {
    if (isExcludedElement(e.target)) return;
    globalTouchEndX = e.changedTouches[0].screenX;
    globalTouchEndY = e.changedTouches[0].screenY;
    handleSwipeGesture();
}, { passive: true });
