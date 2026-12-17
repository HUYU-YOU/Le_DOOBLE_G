/* =========================================
   1. MENU ET PARAMÈTRES
========================================= */
const settingsBtnImg = document.getElementById('settings-btn-img');
const animFrames = ['../img/settings1.png', '../img/settings2.png', '../img/settings3.png', '../img/settings5.png'];
let hoverInterval;
let currentFrame = 0;

function startSettingsAnim() {
    if (hoverInterval) return;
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
    if (!settingsBtnImg.src.includes('settings4.png')) settingsBtnImg.src = '../img/setting.png';
}

function clickSettingsAnim() {
    clearInterval(hoverInterval);
    hoverInterval = null;
    settingsBtnImg.src = '../img/settings4.png';
    toggleSettings();
    setTimeout(() => { settingsBtnImg.src = '../img/setting.png'; }, 300);
}

function toggleSettings() {
    document.getElementById('settings-modal').classList.toggle('show');
}

function setGameSize(size) {
    const container = document.getElementById('game-container');
    const btns = document.querySelectorAll('.btn-size');
    btns.forEach(b => b.classList.remove('active'));

    if (size === 'classic') {
        document.getElementById('btn-sz-classic').classList.add('active');
        container.style.transform = 'scale(0.8)';
        if (document.fullscreenElement) document.exitFullscreen();
    } else if (size === 'wide') {
        document.getElementById('btn-sz-wide').classList.add('active');
        container.style.transform = 'scale(1.08)';
        if (document.fullscreenElement) document.exitFullscreen();
    } else if (size === 'full') {
        document.getElementById('btn-sz-full').classList.add('active');
        container.style.transform = 'scale(1.32)';
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(e => console.log(e));
    }
}

document.addEventListener('DOMContentLoaded', () => { setGameSize('wide'); });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) setGameSize('wide'); });

/* =========================================
   2. VARIABLES GLOBALES ET SETUP
========================================= */
let isGameStarted = false;
let shakeAmount = 0;
let damageFlash = 0;

const targetModes = ['first', 'closest', 'strongest'];
const targetModeNames = { first: 'Premier', closest: 'Plus Proche', strongest: 'Plus Fort' };

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const logicalWidth = 600;
const logicalHeight = 450;
const tileSize = 30;
const cols = 20;
const rows = 15;

function resizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = logicalWidth * ratio;
    canvas.height = logicalHeight * ratio;
    canvas.style.width = logicalWidth + 'px';
    canvas.style.height = logicalHeight + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
resizeCanvas();

let gold = 150, lives = 20, wave = 0, isWaveActive = false, enemiesToSpawn = [], spawnTimer = 0, gameOver = false;
let towers = [], enemies = [], projectiles = [], particles = [], empWaves = [], floatingTexts = [], effects = [];
let selectedTowerType = 1, hoveredGrid = { x: -1, y: -1 }, selectedTowerInstance = null;
let autoWave = false, gameSpeed = 1, timeAccumulator = 0, lastTime = 0;
let skeletonsUnlocked = false;

function drawRoundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'shoot_normal') {
        osc.type = 'square'; osc.frequency.setValueAtTime(400, now); osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.015, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'shoot_ricochet') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(600, now); osc.frequency.linearRampToValueAtTime(800, now + 0.1);
        gain.gain.setValueAtTime(0.015, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'shoot_armor') {
        osc.type = 'square'; osc.frequency.setValueAtTime(150, now); osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
        gain.gain.setValueAtTime(0.03, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        osc.start(now); osc.stop(now + 0.2);
    } else if (type === 'shoot_sniper') {
        osc.type = 'triangle'; osc.frequency.setValueAtTime(1200, now); osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);
        gain.gain.setValueAtTime(0.03, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'shoot_aoe') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(300, now); osc.frequency.exponentialRampToValueAtTime(50, now + 0.3);
        gain.gain.setValueAtTime(0.04, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now); osc.stop(now + 0.3);
    } else if (type === 'shoot_poison') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(500, now); osc.frequency.linearRampToValueAtTime(200, now + 0.15);
        gain.gain.setValueAtTime(0.02, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'hit') {
        osc.type = 'triangle'; osc.frequency.setValueAtTime(200, now); osc.frequency.exponentialRampToValueAtTime(50, now + 0.05);
        gain.gain.setValueAtTime(0.008, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
        osc.start(now); osc.stop(now + 0.05);
    } else if (type === 'kill') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(300, now); osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.02, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'base_damage') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(100, now); osc.frequency.linearRampToValueAtTime(80, now + 0.3);
        gain.gain.setValueAtTime(0.08, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now); osc.stop(now + 0.3);
    } else if (type === 'game_over') {
        osc.type = 'sawtooth'; osc.frequency.setValueAtTime(200, now); osc.frequency.exponentialRampToValueAtTime(20, now + 1.5);
        gain.gain.setValueAtTime(0.1, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
        osc.start(now); osc.stop(now + 1.5);
    } else if (type === 'ui_buy') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(400, now); osc.frequency.linearRampToValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.03, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'ui_upgrade') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.linearRampToValueAtTime(900, now + 0.15);
        gain.gain.setValueAtTime(0.03, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'ui_sell') {
        osc.type = 'sine'; osc.frequency.setValueAtTime(600, now); osc.frequency.linearRampToValueAtTime(300, now + 0.15);
        gain.gain.setValueAtTime(0.03, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.15);
    }
}

const imgs = {};
const imgFiles = {
    'map': 'img/map.png', 'fantassin': 'img/fantassin.png', 'tirreur': 'img/tirreur.png',
    'blindé': 'img/blindé.png', 'sniper': 'img/sniper.png', 'bombardier': 'img/bombardier.png', 'alchimiste': 'img/alchimiste.png',
    'gobelin': 'img/gobelin.png', 'squelette': 'img/squelette.png', 'boss1': 'img/boss1.png', 'boss2': 'img/boss2.png'
};
Object.keys(imgFiles).forEach(k => { imgs[k] = new Image(); imgs[k].src = imgFiles[k]; });

const pathCoords = [
    { x: 0, y: 2 }, { x: 4, y: 2 }, { x: 4, y: 10 }, { x: 10, y: 10 },
    { x: 10, y: 4 }, { x: 16, y: 4 }, { x: 16, y: 12 }, { x: 19, y: 12 }
];

const pathPixels = pathCoords.map(p => ({
    x: p.x * tileSize + tileSize / 2,
    y: p.y * tileSize + tileSize / 2
}));

let mapGrid = Array(cols).fill().map(() => Array(rows).fill(0));
for (let i = 0; i < pathCoords.length - 1; i++) {
    let p1 = pathCoords[i], p2 = pathCoords[i + 1];
    let x1 = Math.min(p1.x, p2.x), x2 = Math.max(p1.x, p2.x);
    let y1 = Math.min(p1.y, p2.y), y2 = Math.max(p1.y, p2.y);
    for (let x = x1; x <= x2; x++) {
        for (let y = y1; y <= y2; y++) { mapGrid[x][y] = 1; }
    }
}

const towerDefs = {
    1: { name: 'Fantassin', cost: 20, range: 90, damage: 15, cooldown: 25, skin: 'fantassin', pColor: '#38bdf8', type: 'normal' },
    2: { name: 'Tireur', cost: 60, range: 100, damage: 20, cooldown: 40, skin: 'tirreur', pColor: '#fde047', type: 'ricochet' },
    3: { name: 'Blindé', cost: 120, range: 100, damage: 25, cooldown: 80, skin: 'blindé', pColor: '#6ee7b7', type: 'armorBreak' },
    4: { name: 'Sniper', cost: 100, range: 250, damage: 80, cooldown: 90, skin: 'sniper', pColor: '#fb7185', type: 'pierce' },
    5: { name: 'Bombardier', cost: 90, range: 120, damage: 75, cooldown: 100, skin: 'bombardier', pColor: '#fb923c', type: 'aoe' },
    6: { name: 'Alchimiste', cost: 80, range: 110, damage: 15, cooldown: 60, skin: 'alchimiste', pColor: '#34d399', type: 'poison' }
};

/* =========================================
   3. GESTION SOURIS & UI
========================================= */
canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = logicalWidth / rect.width;
    const scaleY = logicalHeight / rect.height;
    hoveredGrid.x = Math.floor(((e.clientX - rect.left) * scaleX) / tileSize);
    hoveredGrid.y = Math.floor(((e.clientY - rect.top) * scaleY) / tileSize);
});

canvas.addEventListener('mouseleave', () => { hoveredGrid = { x: -1, y: -1 }; });

canvas.addEventListener('click', (e) => {
    if (!isGameStarted || gameOver) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = logicalWidth / rect.width;
    const scaleY = logicalHeight / rect.height;
    const hx = Math.floor(((e.clientX - rect.left) * scaleX) / tileSize);
    const hy = Math.floor(((e.clientY - rect.top) * scaleY) / tileSize);

    const clickedTower = towers.find(t => Math.floor(t.x / tileSize) === hx && Math.floor(t.y / tileSize) === hy);

    if (clickedTower) {
        selectedTowerInstance = clickedTower;
        updateUpgradePanel();
        return;
    }

    if (selectedTowerInstance) {
        selectedTowerInstance = null;
        document.getElementById('upgrade-panel').style.display = 'none';
        return;
    }

    if (hx < 0 || hx >= cols || hy < 0 || hy >= rows) return;
    if (mapGrid[hx][hy] === 1) return;

    const def = towerDefs[selectedTowerType];
    if (gold >= def.cost) {
        gold -= def.cost;
        const newTower = new Tower(hx, hy, selectedTowerType);
        towers.push(newTower);
        effects.push({ type: 'shockwave', x: newTower.x, y: newTower.y, radius: 6, maxRadius: 28, color: '#34d399', life: 16, maxLife: 16 });
        playSound('ui_buy');
        updateUI();
    }
});

window.startGame = () => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    isGameStarted = true;
    const screen = document.getElementById('start-screen');
    screen.style.opacity = '0';
    setTimeout(() => { screen.style.display = 'none'; }, 450);
};

window.cycleTargeting = () => {
    if (selectedTowerInstance) {
        let idx = targetModes.indexOf(selectedTowerInstance.targetMode);
        selectedTowerInstance.targetMode = targetModes[(idx + 1) % targetModes.length];
        document.getElementById('btn-target').innerText = 'Cible : ' + targetModeNames[selectedTowerInstance.targetMode];
        playSound('ui_upgrade');
    }
};

window.selectTower = (t) => {
    selectedTowerType = t;
    selectedTowerInstance = null;
    document.getElementById('upgrade-panel').style.display = 'none';
    [1, 2, 3, 4, 5, 6].forEach(id => document.getElementById(`btn-tower-${id}`).classList.remove('selected'));
    document.getElementById(`btn-tower-${t}`).classList.add('selected');
};

window.upgradeSelectedTower = () => {
    if (selectedTowerInstance && selectedTowerInstance.level < 3 && gold >= selectedTowerInstance.upgradeCost) {
        gold -= selectedTowerInstance.upgradeCost;
        selectedTowerInstance.upgrade();
        effects.push({ type: 'shockwave', x: selectedTowerInstance.x, y: selectedTowerInstance.y, radius: 8, maxRadius: 38, color: '#fbbf24', life: 20, maxLife: 20 });
        playSound('ui_upgrade');
        updateUI();
        updateUpgradePanel();
    }
};

window.sellSelectedTower = () => {
    if (selectedTowerInstance) {
        const refund = Math.floor(selectedTowerInstance.totalValue * 0.6);
        gold += refund;
        floatingTexts.push(new FloatingText(selectedTowerInstance.x, selectedTowerInstance.y, `+${refund} ⚡`, '#fbbf24', false));
        towers = towers.filter(t => t !== selectedTowerInstance);
        selectedTowerInstance = null;
        document.getElementById('upgrade-panel').style.display = 'none';
        playSound('ui_sell');
        updateUI();
    }
};

function updateUpgradePanel() {
    const panel = document.getElementById('upgrade-panel');
    if (selectedTowerInstance) {
        panel.style.display = 'flex';
        document.getElementById('tower-name-display').innerText = selectedTowerInstance.name;
        document.getElementById('tower-lvl-badge').innerText = `Niv. ${selectedTowerInstance.level}/3`;
        document.getElementById('btn-target').innerText = 'Cible : ' + targetModeNames[selectedTowerInstance.targetMode];

        let speedBuff = Math.round((1 - selectedTowerInstance.cdMax / towerDefs[selectedTowerInstance.tK].cooldown) * 100);
        document.getElementById('tower-stats').innerHTML = `
            <div class="mini-stat">Dégâts<strong>${selectedTowerInstance.damage}</strong></div>
            <div class="mini-stat">Portée<strong>${selectedTowerInstance.range}</strong></div>
            <div class="mini-stat">Cadence<strong style="color:#34d399">+${speedBuff}%</strong></div>
        `;

        const btnUp = document.getElementById('btn-upgrade');
        if (selectedTowerInstance.level < 3) {
            btnUp.innerText = `Améliorer (${selectedTowerInstance.upgradeCost} ⚡)`;
            btnUp.disabled = gold < selectedTowerInstance.upgradeCost;
        } else {
            btnUp.innerText = 'MAX';
            btnUp.disabled = true;
        }

        const refund = Math.floor(selectedTowerInstance.totalValue * 0.6);
        document.getElementById('btn-sell').innerText = `Vendre (+${refund} ⚡)`;
    }
}

window.toggleAuto = () => {
    autoWave = !autoWave;
    const btn = document.getElementById('btn-auto');
    btn.innerText = 'Auto : ' + (autoWave ? 'ON' : 'OFF');
    btn.classList.toggle('active', autoWave);
    if (autoWave && !isWaveActive && !gameOver) startWave();
};

window.toggleSpeed = () => {
    const btn = document.getElementById('btn-speed');
    btn.classList.remove('speed-mid', 'speed-fast');
    if (gameSpeed === 1) {
        gameSpeed = 1.5;
        btn.innerText = 'Vitesse : x1.5';
        btn.classList.add('speed-mid');
    } else if (gameSpeed === 1.5) {
        gameSpeed = 2;
        btn.innerText = 'Vitesse : x2';
        btn.classList.add('speed-fast');
    } else {
        gameSpeed = 1;
        btn.innerText = 'Vitesse : x1';
    }
};

window.startWave = () => {
    if (!isWaveActive && isGameStarted) {
        wave++;
        document.getElementById('wave-display').innerText = wave;
        generateWaveQueue();
        isWaveActive = true;
        const btn = document.getElementById('btn-wave');
        btn.disabled = true;
        btn.innerText = 'Vague en cours...';
    }
};

function generateWaveQueue() {
    enemiesToSpawn = [];
    if (wave % 5 === 0) {
        if (wave % 10 === 5) enemiesToSpawn.push('boss1');
        else enemiesToSpawn.push('boss2');
        for (let i = 0; i < Math.floor(wave / 2); i++) enemiesToSpawn.push('squelette');
        return;
    }

    let count = 10 + (wave * 3);
    for (let i = 0; i < count; i++) {
        if (skeletonsUnlocked && Math.random() > 0.6) enemiesToSpawn.push('squelette');
        else enemiesToSpawn.push('gobelin');
    }
}

/* =========================================
   4. CLASSES DU JEU
========================================= */
class FloatingText {
    constructor(x, y, text, color, isCrit = false) {
        this.x = x + (Math.random() - 0.5) * 14;
        this.y = y - 10;
        this.text = text;
        this.color = color;
        this.life = 32;
        this.maxLife = 32;
        this.size = isCrit ? 18 : 13;
    }
    update() {
        this.y -= 0.75;
        this.life--;
        return this.life <= 0;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
        ctx.font = `800 ${this.size}px 'Segoe UI'`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.strokeText(this.text, this.x, this.y);
        ctx.fillStyle = this.color;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

class Enemy {
    constructor(type, currentWave) {
        this.id = Math.random().toString(36).substr(2, 9);
        this.type = type;
        this.skin = type;

        let hpScale = Math.pow(1.2, currentWave);
        let baseHp = 30 + (currentWave * 20);

        if (type === 'gobelin') { this.maxHp = baseHp * hpScale; this.speed = 1.3 + (currentWave * 0.01); this.radius = 12; this.rew = 5; }
        if (type === 'squelette') { this.maxHp = baseHp * hpScale * 2.5; this.speed = 0.9 + (currentWave * 0.01); this.radius = 15; this.rew = 12; }
        if (type === 'boss1') { this.maxHp = baseHp * hpScale * 15; this.speed = 0.6; this.radius = 25; this.rew = 500; this.abilityTimer = 0; }
        if (type === 'boss2') { this.maxHp = baseHp * hpScale * 20; this.speed = 0.5; this.radius = 25; this.rew = 500; this.abilityTimer = 0; }

        this.hp = this.maxHp;
        this.debuffs = {};
        this.armorBroken = false;

        this.path = pathPixels;
        this.wpIndex = 1;
        this.x = this.path[0].x;
        this.y = this.path[0].y;
    }

    applyDebuff(name, duration, power) {
        this.debuffs[name] = { timer: duration, power: power };
    }

    draw() {
        let target = this.path[this.wpIndex] || this.path[this.path.length - 1];
        let angle = Math.atan2(target.y - this.y, target.x - this.x);
        const now = Date.now();
        const isBoss = this.type.includes('boss');

        // Ombre douce au sol
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(this.x, this.y + this.radius * 0.72, this.radius * 0.9, this.radius * 0.42, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.fill();

        // Aura de boss pulsante
        if (isBoss) {
            const pulse = 1 + Math.sin(now / 180) * 0.12;
            ctx.beginPath();
            ctx.arc(this.x, this.y, (this.radius + 7) * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = this.type === 'boss2' ? 'rgba(168, 85, 247, 0.75)' : 'rgba(251, 191, 36, 0.75)';
            ctx.lineWidth = 2.5;
            ctx.stroke();
        }

        // Halos de statuts (lisibles individuellement)
        if (this.debuffs['poison']) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 5, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.7)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
        if (this.debuffs['armorBreak']) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 8, 0, Math.PI * 2);
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(167, 139, 250, 0.9)';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.setLineDash([]);
        }
        if (this.debuffs['slow']) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius + 3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
            ctx.fill();
        }

        // Sprite avec squish slimesque fluide
        ctx.translate(this.x, this.y);
        let squish = 1 + Math.sin(now / 155 + this.id.charCodeAt(0)) * 0.1;
        ctx.scale(1 / squish, squish);
        ctx.rotate(angle);

        let img = imgs[this.skin];
        if (img && img.complete && img.naturalWidth !== 0) {
            ctx.drawImage(img, -this.radius * 1.5, -this.radius * 1.5, this.radius * 3, this.radius * 3);
        } else {
            ctx.beginPath();
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = isBoss ? '#fbbf24' : '#f43f5e';
            ctx.fill();
        }
        ctx.restore();

        // Barre de vie arrondie
        const barW = isBoss ? 48 : 28;
        const barH = isBoss ? 6 : 4;
        const bx = this.x - barW / 2;
        const by = this.y - this.radius - 13;
        const ratio = Math.max(0, this.hp / this.maxHp);

        drawRoundRect(bx - 1, by - 1, barW + 2, barH + 2, 3);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.fill();

        if (ratio > 0) {
            drawRoundRect(bx, by, barW * ratio, barH, 2);
            ctx.fillStyle = isBoss ? '#fbbf24' : (ratio < 0.35 ? '#f43f5e' : '#34d399');
            ctx.fill();
        }
    }

    update() {
        let speedMult = 1;
        this.armorBroken = false;

        if (this.debuffs['slow']) {
            speedMult = this.debuffs['slow'].power;
            this.debuffs['slow'].timer--;
            if (this.debuffs['slow'].timer <= 0) delete this.debuffs['slow'];
        }
        if (this.debuffs['poison']) {
            if (this.debuffs['poison'].timer % 30 === 0) {
                this.hp -= this.debuffs['poison'].power;
                particles.push({ x: this.x + (Math.random() - 0.5) * 10, y: this.y, vx: 0, vy: -1.1, life: 14, maxLife: 14, size: 3.5, color: '#34d399' });
                floatingTexts.push(new FloatingText(this.x, this.y, Math.floor(this.debuffs['poison'].power), '#34d399', false));
            }
            this.debuffs['poison'].timer--;
            if (this.debuffs['poison'].timer <= 0) delete this.debuffs['poison'];
        }
        if (this.debuffs['armorBreak']) {
            this.armorBroken = true;
            this.debuffs['armorBreak'].timer--;
            if (this.debuffs['armorBreak'].timer <= 0) delete this.debuffs['armorBreak'];
        }

        if (this.type === 'boss1') {
            this.abilityTimer++;
            if (this.abilityTimer >= 150) {
                this.abilityTimer = 0;
                let minion = new Enemy('gobelin', wave);
                minion.x = this.x; minion.y = this.y; minion.wpIndex = this.wpIndex;
                enemies.push(minion);
                effects.push({ type: 'shockwave', x: this.x, y: this.y, radius: 10, maxRadius: 40, color: '#fbbf24', life: 18, maxLife: 18 });
            }
        }
        if (this.type === 'boss2') {
            this.abilityTimer++;
            if (this.abilityTimer >= 180) {
                this.abilityTimer = 0;
                let activeTowers = towers.filter(t => t.disabledTimer <= 0);
                if (activeTowers.length > 0) {
                    let targetTower = activeTowers[Math.floor(Math.random() * activeTowers.length)];
                    targetTower.disabledTimer = 180;
                    empWaves.push({ x1: this.x, y1: this.y, x2: targetTower.x, y2: targetTower.y, life: 22 });
                    effects.push({ type: 'shockwave', x: targetTower.x, y: targetTower.y, radius: 6, maxRadius: 28, color: '#a855f7', life: 16, maxLife: 16 });
                }
            }
        }

        let target = this.path[this.wpIndex];
        if (!target) return 'reached_end';

        let dx = target.x - this.x;
        let dy = target.y - this.y;
        let dist = Math.hypot(dx, dy);
        let cSpd = this.speed * speedMult;

        if (dist < cSpd) {
            this.x = target.x;
            this.y = target.y;
            this.wpIndex++;
            if (this.wpIndex >= this.path.length) return 'reached_end';
        } else {
            this.x += (dx / dist) * cSpd;
            this.y += (dy / dist) * cSpd;
        }
        return 'alive';
    }
}

class Tower {
    constructor(gx, gy, tK) {
        this.x = gx * tileSize + tileSize / 2;
        this.y = gy * tileSize + tileSize / 2;
        this.tK = tK;
        let def = towerDefs[tK];
        this.name = def.name;
        this.skin = def.skin;
        this.dType = def.type;
        this.range = def.range;
        this.damage = def.damage;
        this.cdMax = def.cooldown;
        this.cd = 0;
        this.pColor = def.pColor;
        this.angle = 0;
        this.level = 1;
        this.baseCost = def.cost;
        this.upgradeCost = Math.floor(def.cost * 1.5);
        this.totalValue = def.cost;
        this.disabledTimer = 0;
        this.targetMode = 'first';
        this.recoil = 0;
        this.popScale = 0.6;
    }

    upgrade() {
        this.level++;
        this.totalValue += this.upgradeCost;
        this.damage = Math.floor(this.damage * 2.2);
        if (this.dType !== 'ricochet') this.range += 25;
        this.cdMax = Math.max(5, Math.floor(this.cdMax * 0.8));
        this.upgradeCost = Math.floor(this.upgradeCost * 1.6);
        this.popScale = 1.25;
    }

    draw() {
        const isSelected = selectedTowerInstance === this;
        const padColor = this.level === 3 ? '#fbbf24' : (this.level === 2 ? '#22d3ee' : '#34d399');

        // Socle cyber-gel sous la tour
        ctx.save();
        drawRoundRect(this.x - 14, this.y - 14, 28, 28, 8);
        ctx.fillStyle = isSelected ? 'rgba(16, 185, 129, 0.22)' : 'rgba(10, 22, 30, 0.72)';
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#6ee7b7' : padColor;
        ctx.globalAlpha = isSelected ? 0.95 : (0.28 + this.level * 0.18);
        ctx.lineWidth = this.level === 3 ? 2 : 1.3;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Aura de niveau 3
        if (this.level === 3) {
            const pulse = 1 + Math.sin(Date.now() / 220) * 0.08;
            ctx.beginPath();
            ctx.arc(this.x, this.y, 17 * pulse, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        // Corps + recul élastique au tir
        const kick = this.recoil * 3.2;
        const squishX = this.popScale * (1 - this.recoil * 0.14);
        const squishY = this.popScale * (1 + this.recoil * 0.12);

        ctx.translate(this.x - Math.cos(this.angle) * kick, this.y - Math.sin(this.angle) * kick);
        ctx.rotate(this.angle);
        ctx.scale(squishX, squishY);

        let img = imgs[this.skin];
        if (img && img.complete && img.naturalWidth !== 0) {
            ctx.drawImage(img, -18, -18, 36, 36);
        } else {
            ctx.fillStyle = '#555';
            ctx.fillRect(-10, -10, 20, 20);
        }
        ctx.restore();

        // Indicateurs de niveau (gouttes néon)
        const totalW = (this.level - 1) * 6;
        for (let i = 0; i < this.level; i++) {
            ctx.beginPath();
            ctx.arc(this.x - totalW / 2 + i * 6, this.y + 13, 2.2, 0, Math.PI * 2);
            ctx.fillStyle = padColor;
            ctx.fill();
        }

        // Effet EMP (désactivée par Boss 2)
        if (this.disabledTimer > 0) {
            const t = Date.now() / 120;
            ctx.save();
            ctx.beginPath();
            ctx.arc(this.x, this.y, 19, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
            ctx.fill();
            ctx.setLineDash([5, 4]);
            ctx.lineDashOffset = -t * 4;
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.restore();
        }
    }

    update() {
        this.recoil *= 0.74;
        if (this.recoil < 0.02) this.recoil = 0;
        this.popScale += (1 - this.popScale) * 0.2;

        if (this.disabledTimer > 0) { this.disabledTimer--; return; }
        if (this.cd > 0) this.cd--;

        let target = null;
        let bestVal = (this.targetMode === 'closest') ? Infinity : -Infinity;

        for (let e of enemies) {
            let d = Math.hypot(e.x - this.x, e.y - this.y);
            if (d <= this.range) {
                if (this.targetMode === 'closest') {
                    if (d < bestVal) { bestVal = d; target = e; }
                } else if (this.targetMode === 'strongest') {
                    if (e.hp > bestVal) { bestVal = e.hp; target = e; }
                } else {
                    let nextWp = Math.min(e.wpIndex, e.path.length - 1);
                    let distToNextWp = Math.hypot(e.path[nextWp].x - e.x, e.path[nextWp].y - e.y);
                    let progress = (e.wpIndex * 1000) - distToNextWp;
                    if (progress > bestVal) { bestVal = progress; target = e; }
                }
            }
        }

        if (target) {
            let targetAngle = Math.atan2(target.y - this.y, target.x - this.x);
            let diff = targetAngle - this.angle;
            diff = Math.atan2(Math.sin(diff), Math.cos(diff));
            this.angle += diff * 0.2;

            let barrelX = this.x + Math.cos(this.angle) * 15;
            let barrelY = this.y + Math.sin(this.angle) * 15;

            if (this.cd <= 0 && Math.abs(diff) < 0.5) {
                const soundMap = { 1: 'shoot_normal', 2: 'shoot_ricochet', 3: 'shoot_armor', 4: 'shoot_sniper', 5: 'shoot_aoe', 6: 'shoot_poison' };
                playSound(soundMap[this.tK]);

                this.recoil = 1;
                particles.push({ x: barrelX, y: barrelY, vx: Math.cos(this.angle) * 1.5, vy: Math.sin(this.angle) * 1.5, life: 8, maxLife: 8, size: 4, color: this.pColor });

                if (this.dType === 'pierce') {
                    projectiles.push(new Projectile(barrelX, barrelY, target, this.damage, this.pColor, this.dType, this.level, this.angle, this.range));
                } else {
                    let bounces = this.dType === 'ricochet' ? 1 + this.level : 0;
                    projectiles.push(new Projectile(barrelX, barrelY, target, this.damage, this.pColor, this.dType, this.level, 0, 0, bounces));
                }
                this.cd = this.cdMax;
            }
        }
    }
}

class Projectile {
    constructor(x, y, target, dmg, color, type, level, angle = 0, range = 0, bounces = 0) {
        this.x = x; this.y = y; this.target = target; this.dmg = dmg; this.color = color; this.type = type;
        this.level = level; this.bounces = bounces;
        this.trail = [{ x, y }];

        if (this.type === 'pierce') {
            this.speed = 25; this.angle = angle; this.maxDist = range; this.distTraveled = 0; this.hitSet = new Set();
        } else {
            this.speed = (type === 'aoe') ? 6 : 12;
        }
    }

    draw() {
        ctx.save();
        // Traînée énergétique
        if (this.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i
