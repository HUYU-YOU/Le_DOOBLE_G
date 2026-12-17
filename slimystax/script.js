// --- GESTION DE LA TAILLE, PARAMETRES ET SON ---
function setGameSize(size) {
    const container = document.getElementById('game-container');
    document.querySelectorAll('.btn-size[data-size]').forEach(b => b.classList.remove('active'));
    container.classList.remove('size-classic', 'size-wide', 'size-full');
    
    if (size === 'classic') {
        container.classList.add('size-classic');
        document.getElementById('btn-sz-classic').classList.add('active');
        if (document.fullscreenElement) document.exitFullscreen();
    } else if (size === 'wide') {
        container.classList.add('size-wide');
        document.getElementById('btn-sz-wide').classList.add('active');
        if (document.fullscreenElement) document.exitFullscreen();
    } else if (size === 'full') {
        container.classList.add('size-full');
        document.getElementById('btn-sz-full').classList.add('active');
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    }
}

document.querySelectorAll('.btn-size[data-size]').forEach(btn => {
    btn.addEventListener('click', (e) => setGameSize(e.target.dataset.size));
});

document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.getElementById('game-container').classList.contains('size-full')) {
        setGameSize('wide');
    }
});

const settingsBtnImg = document.getElementById('settings-btn-img');
const settingsWrapper = document.getElementById('settings-btn-wrapper');
const settingsModal = document.getElementById('settings-modal');
const animFrames = ['../img/settings1.png', '../img/settings2.png', '../img/settings3.png', '../img/settings5.png'];
let hoverInterval = null;
let currentFrame = 0;

settingsWrapper.addEventListener('mouseenter', () => {
    if (hoverInterval) return;
    currentFrame = 0;
    settingsBtnImg.src = animFrames[currentFrame];
    hoverInterval = setInterval(() => {
        currentFrame = (currentFrame + 1) % animFrames.length;
        settingsBtnImg.src = animFrames[currentFrame];
    }, 100); 
});

settingsWrapper.addEventListener('mouseleave', () => {
    clearInterval(hoverInterval);
    hoverInterval = null;
    if (!settingsBtnImg.src.includes('settings4.png')) settingsBtnImg.src = '../img/setting.png';
});

settingsWrapper.addEventListener('click', () => {
    clearInterval(hoverInterval);
    hoverInterval = null;
    settingsBtnImg.src = '../img/settings4.png';
    toggleSettings();
    setTimeout(() => { settingsBtnImg.src = '../img/setting.png'; }, 300);
});

function toggleSettings() { settingsModal.classList.toggle('show'); }
document.getElementById('close-settings-btn').addEventListener('click', toggleSettings);

// Audio Web API
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let isMuted = localStorage.getItem('isMuted') === 'true'; 
const soundBtn = document.getElementById('btn-toggle-sound');

function updateSoundBtn() {
    soundBtn.innerText = isMuted ? 'Son : Coupé' : 'Son : Activé';
    soundBtn.classList.toggle('active', !isMuted);
}
soundBtn.addEventListener('click', () => {
    isMuted = !isMuted;
    localStorage.setItem('isMuted', isMuted);
    updateSoundBtn();
});
updateSoundBtn();

function forceAudioUnlock() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
}
['click', 'keydown', 'touchstart'].forEach(evt => document.addEventListener(evt, forceAudioUnlock, { once: true }));

function playSound(type) {
    if (isMuted || audioCtx.state === 'suspended') return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'drop') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'land') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.15);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now); osc.stop(now + 0.15);
    } else if (type === 'perfect') {
        const baseFreq = Math.min(550 + (perfectCount * 90), 1550);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.linearRampToValueAtTime(baseFreq * 1.4, now + 0.12);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.start(now); osc.stop(now + 0.14);
    } else if (type === 'fail' || type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + 0.6);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
        osc.start(now); osc.stop(now + 0.6);
    } else if (type === 'legendary') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.linearRampToValueAtTime(1500, now + 0.45);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.45);
        osc.start(now); osc.stop(now + 0.45);
    }
}

// --- MOTEUR DE JEU (HAUTE FLUIDITÉ + DELTA TIME) ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const LOGICAL_WIDTH = 500;
const LOGICAL_HEIGHT = 700;

function setupCanvasDPR() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = LOGICAL_WIDTH * dpr;
    canvas.height = LOGICAL_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
setupCanvasDPR();
window.addEventListener('resize', setupCanvasDPR);

// Couleurs natives pour Canvas 2D
const COLORS = {
    p1: '#00f0ff',
    p2: '#ff007f',
    perfect: '#39ff14',
    gold: '#ffd700',
    legendary: '#ffffff',
    ice: '#80f8ff',
    heavy: '#9aa5b1'
};

// Chemins d'images réparés (dossier img/ local au jeu)
const imgs = {};
const imgPaths = {
    1: 'img/cube1.png', 2: 'img/cube2.png', 3: 'img/cube3.png', 4: 'img/cube4.png',
    5: 'img/cube5.png', 6: 'img/cube6.png', 7: 'img/cube7.png',
    8: 'img/cube8.png', 9: 'img/cube9.png',
    'map1': 'img/mapstax1.png', 'map2': 'img/mapstax2.png', 'map3': 'img/mapstax3.png'
};
const fallbackColors = {
    1: '#ff0055', 2: '#00f0ff', 3: '#39ff14', 4: '#b82aff', 5: '#ffaa00', 6: '#0055ff', 7: '#ff00ff',
    8: '#ffd700', 9: '#ffffff'
};

Object.keys(imgPaths).forEach(k => {
    imgs[k] = new Image();
    imgs[k].src = imgPaths[k];
});

// Fonction d'interpolation fluide indépendante des FPS
function lerpDt(current, target, factor, dt) {
    return current + (target - current) * (1 - Math.pow(1 - factor, dt));
}

// Variables d'état
let gameState = 'START';
let loopRunning = false;
let lastTime = 0;
let spawnTimer = null;
let gameOverTimer = null;

let score = 0;
let bestScore = parseInt(localStorage.getItem('slimyStaxBestScore')) || 0;
let perfectCount = 0;
let comboMultiplier = 1;

let currentBlockSize = 80;
let blocks = [];
let activeBlock = null;

let cameraY = 0, targetCameraY = 0;
let towerSway = 0, targetTotalOffset = 0, currentTotalOffset = 0;
let swingAngle = 0, swingSpeed = 0.02;

let shakeAmount = 0;
let windForce = 0;

let particles = [], floatingTexts = [], shockwaves = [], windLines = [];
const stars = [];
for (let i = 0; i < 90; i++) {
    stars.push({
        x: Math.random() * LOGICAL_WIDTH,
        y: -Math.random() * 10000,
        s: Math.random() * 2 + 0.8,
        a: Math.random() * 0.8 + 0.2
    });
}

class Shockwave {
    constructor(x, y, color, maxRadius) {
        this.x = x; this.y = y; this.color = color;
        this.radius = 15; this.maxRadius = maxRadius;
        this.life = 1.0;
    }
    update(dt) {
        this.radius = lerpDt(this.radius, this.maxRadius, 0.14, dt);
        this.life -= 0.045 * dt;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3 * this.life;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

class FloatingText {
    constructor(x, y, text, color) {
        this.x = x; this.y = y; this.text = text; this.color = color;
        this.life = 1.0; this.vy = -1.8;
    }
    update(dt) {
        this.y += this.vy * dt;
        this.life -= 0.022 * dt;
    }
    draw() {
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.font = 'bold 26px Rajdhani, sans-serif';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 8;
        ctx.shadowColor = this.color;
        ctx.fillText(this.text, this.x, this.y);
        ctx.restore();
    }
}

class Block {
    constructor(x, y, type, size, modifier = 'normal') {
        this.x = x; this.y = y; this.type = type; this.size = size;
        this.modifier = modifier;
        this.state = 'swinging';
        this.vx = 0; this.vy = 0;
        this.angle = 0; this.vAngle = 0;
        this.visualX = x;
        this.scaleX = 1; this.scaleY = 1;
    }
    draw(heightIndex, dt) {
        let drawX = this.x;
        let drawY = this.y;

        if (this.state === 'landed' && heightIndex > 0) {
            const swayAmplitude = (Math.abs(currentTotalOffset) * 0.05) + (heightIndex * 0.45);
            const swayOffset = Math.sin(towerSway + heightIndex * 0.1) * swayAmplitude;
            const staticBend = heightIndex * currentTotalOffset * 0.012;
            drawX += swayOffset + staticBend;
            this.visualX = drawX;
        } else {
            this.visualX = this.x;
        }

        // Retour élastique fluide (Squash & Stretch)
        this.scaleX = lerpDt(this.scaleX, 1, 0.18, dt);
        this.scaleY = lerpDt(this.scaleY, 1, 0.18, dt);

        ctx.save();
        ctx.translate(drawX, drawY);
        ctx.scale(this.scaleX, this.scaleY);

        if (this.state === 'dead') {
            this.angle += this.vAngle * dt;
            ctx.rotate(this.angle);
        }

        if (this.type === 8) { ctx.shadowBlur = 18; ctx.shadowColor = COLORS.gold; }
        else if (this.type === 9) { ctx.shadowBlur = 24; ctx.shadowColor = COLORS.legendary; }

        const half = this.size / 2;
        const img = imgs[this.type];

        if (img && img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, -half, -half, this.size, this.size);
        } else {
            ctx.fillStyle = fallbackColors[this.type] || '#fff';
            ctx.fillRect(-half, -half, this.size, this.size);
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.strokeRect(-half, -half, this.size, this.size);
        }

        // Habillage léger sans ctx.filter (zéro chute de FPS)
        ctx.shadowBlur = 0;
        if (this.modifier === 'heavy') {
            ctx.fillStyle = 'rgba(15, 20, 30, 0.48)';
            ctx.fillRect(-half, -half, this.size, this.size);
            ctx.strokeStyle = COLORS.heavy;
            ctx.lineWidth = 3;
            ctx.strokeRect(-half + 1.5, -half + 1.5, this.size - 3, this.size - 3);
        } else if (this.modifier === 'ice') {
            ctx.fillStyle = 'rgba(0, 240, 255, 0.28)';
            ctx.fillRect(-half, -half, this.size, this.size);
            ctx.strokeStyle = COLORS.ice;
            ctx.lineWidth = 3;
            ctx.strokeRect(-half + 1.5, -half + 1.5, this.size - 3, this.size - 3);
            // Reflet glacé
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-half + 8, -half + 18);
            ctx.lineTo(-half + 18, -half + 8);
            ctx.stroke();
        }

        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color, drop = false) {
        this.x = x; this.y = y;
        const angle = drop ? Math.PI / 2 + (Math.random() - 0.5) : Math.random() * Math.PI * 2;
        const speed = drop ? Math.random() * 1.8 : Math.random() * 4.5 + 1.5;
        this.vx = Math.cos(angle) * speed;
        this.vy = drop ? -Math.random() * 3.5 : Math.sin(angle) * speed;
        this.color = color;
        this.life = 1.0;
        this.decay = Math.random() * 0.04 + 0.025;
        this.size = Math.random() * 4 + 2;
    }
    update(dt) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.life -= this.decay * dt;
    }
    draw() {
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
    }
}

function createParticles(x, y, color, count, drop = false) {
    for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color, drop));
}

function popElement(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 150);
}

document.addEventListener('DOMContentLoaded', () => {
    setGameSize('wide');
    updateHUD();
    startGame();
});

function startGame() {
    clearTimeout(spawnTimer);
    clearTimeout(gameOverTimer);

    score = 0; perfectCount = 0; comboMultiplier = 1;
    targetTotalOffset = 0; currentTotalOffset = 0;
    cameraY = 0; targetCameraY = 0; towerSway = 0; swingSpeed = 0.022;
    currentBlockSize = 80; windForce = 0; shakeAmount = 0;
    particles = []; floatingTexts = []; shockwaves = []; windLines = [];
    lastTime = 0;

    blocks = [new Block(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 50, Math.floor(Math.random() * 7) + 1, currentBlockSize)];
    blocks[0].state = 'landed';
    blocks[0].visualX = LOGICAL_WIDTH / 2;

    spawnBlock();
    updateHUD();
    gameState = 'PLAYING';
    document.getElementById('game-over').style.display = 'none';

    if (!loopRunning) {
        loopRunning = true;
        requestAnimationFrame(gameLoop);
    }
}

document.getElementById('btn-replay').addEventListener('click', startGame);

function spawnBlock() {
    if (gameState !== 'PLAYING' && gameState !== 'START') return;

    const spawnY = targetCameraY + 85;
    let type = Math.floor(Math.random() * 7) + 1;
    let modifier = 'normal';

    currentBlockSize = Math.max(46, 80 - (blocks.length * 0.55));

    // Gestion du vent avec direction explicite
    const windUI = document.getElementById('wind-warning');
    if (blocks.length >= 10 && Math.random() < 0.4) {
        const dir = Math.random() > 0.5 ? 1 : -1;
        windForce = dir * (Math.random() * 1.6 + 0.9);
        windUI.innerText = dir > 0 ? '💨 VENT FORT →' : '← VENT FORT 💨';
        windUI.style.opacity = '1';
    } else {
        windForce = 0;
        windUI.style.opacity = '0';
    }

    if (blocks.length > 5) {
        const rand = Math.random();
        if (rand < 0.12) modifier = 'heavy';
        else if (rand < 0.25) modifier = 'ice';
    }

    if (perfectCount >= 10) {
        type = 8; perfectCount = 0; modifier = 'normal';
        playSound('legendary');
        floatingTexts.push(new FloatingText(LOGICAL_WIDTH / 2, spawnY - 40, 'GOLDEN CUBE !', COLORS.gold));
    } else if (Math.random() < 1 / 30) {
        type = 9; modifier = 'normal';
        playSound('legendary');
        floatingTexts.push(new FloatingText(LOGICAL_WIDTH / 2, spawnY - 40, 'LEGENDARY !', COLORS.legendary));
    }

    activeBlock = new Block(LOGICAL_WIDTH / 2, spawnY, type, currentBlockSize, modifier);
    swingAngle = Math.random() * Math.PI * 2;
    swingSpeed = Math.min(0.075, 0.022 + (blocks.length * 0.0014) + (Math.abs(currentTotalOffset) * 0.0001));
}

function updateHUD(animate = false) {
    document.getElementById('ui-score').innerText = score;
    document.getElementById('ui-best').innerText = bestScore;
    document.getElementById('ui-height').innerText = blocks.length;

    if (animate) popElement('ui-score');

    const comboBox = document.getElementById('combo-box');
    const comboUI = document.getElementById('ui-combo');
    if (perfectCount > 1) {
        comboUI.innerText = `x${perfectCount}`;
        comboBox.style.opacity = '1';
        if (animate) popElement('ui-combo');
    } else {
        comboBox.style.opacity = '0';
    }
}

function dropBlock() {
    if (settingsModal.classList.contains('show')) return;
    if (gameState !== 'PLAYING' || !activeBlock || activeBlock.state !== 'swinging') return;
    activeBlock.state = 'falling';
    activeBlock.vy = activeBlock.modifier === 'heavy' ? 5 : 2.5;
    playSound('drop');
}

canvas.addEventListener('mousedown', dropBlock);
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); dropBlock(); }, { passive: false });
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
        if (settingsModal.classList.contains('show')) return;
        if (e.target === document.body) e.preventDefault();

        if (gameState === 'GAMEOVER' && document.getElementById('game-over').style.display === 'flex') {
            startGame();
        } else {
            dropBlock();
        }
    }
});

function checkCollision() {
    if (!activeBlock || activeBlock.state !== 'falling') return;

    const topBlock = blocks[blocks.length - 1];
    const topVisualX = topBlock.visualX || topBlock.x;

    if (activeBlock.y + activeBlock.size / 2 >= topBlock.y - topBlock.size / 2) {
        let diffX = activeBlock.x - topVisualX;
        const maxTolerance = currentBlockSize * 0.56;

        if (activeBlock.modifier === 'ice' && Math.abs(diffX) > 7) {
            diffX *= 1.35;
        }

        if (Math.abs(diffX) <= maxTolerance) {
            activeBlock.y = topBlock.y - ((activeBlock.size + topBlock.size) / 2);
            activeBlock.state = 'landed';

            // Effet Slime (Squash & Stretch)
            activeBlock.scaleX = 1.35;
            activeBlock.scaleY = 0.65;
            topBlock.scaleX = 1.12;
            topBlock.scaleY = 0.85;

            let points = 10;

            if (Math.abs(diffX) <= 8) {
                activeBlock.x = topBlock.x;
                points = 50;
                perfectCount++;
                createParticles(topVisualX, activeBlock.y + activeBlock.size / 2, COLORS.perfect, 18);
                shockwaves.push(new Shockwave(topVisualX, activeBlock.y + activeBlock.size / 2, COLORS.perfect, currentBlockSize * 1.4));
                playSound('perfect');

                if (perfectCount >= 3) {
                    targetTotalOffset = 0;
                    floatingTexts.push(new FloatingText(topVisualX, activeBlock.y - 65, 'TOWER CENTERED!', COLORS.p1));
                }
                floatingTexts.push(new FloatingText(topVisualX, activeBlock.y - 20, 'PERFECT +50', COLORS.perfect));
            } else {
                activeBlock.x = activeBlock.x - (topVisualX - topBlock.x) + (activeBlock.modifier === 'ice' ? diffX * 0.35 : 0);
                perfectCount = 0;
                targetTotalOffset += diffX;
                const impactX = activeBlock.x + (topVisualX - topBlock.x);
                createParticles(impactX, activeBlock.y + activeBlock.size / 2, '#ffffff', 10);
                playSound('land');
                shakeAmount = 4;
                floatingTexts.push(new FloatingText(impactX, activeBlock.y - 20, '+10', '#ffffff'));
            }

            if (activeBlock.modifier === 'heavy') {
                targetTotalOffset *= 0.5;
                shakeAmount = 8;
                shockwaves.push(new Shockwave(activeBlock.x, activeBlock.y + activeBlock.size / 2, COLORS.heavy, currentBlockSize * 1.2));
                floatingTexts.push(new FloatingText(activeBlock.x, activeBlock.y - 45, 'STABILIZED!', COLORS.heavy));
            }

            if (activeBlock.type === 9) {
                points = 500;
                shockwaves.push(new Shockwave(topVisualX, activeBlock.y, COLORS.legendary, currentBlockSize * 1.8));
                floatingTexts.push(new FloatingText(topVisualX, activeBlock.y - 50, '+500 LEGENDARY', COLORS.legendary));
            }

            score += points * comboMultiplier;
            if (score > bestScore) {
                bestScore = score;
                localStorage.setItem('slimyStaxBestScore', bestScore);
            }

            comboMultiplier = activeBlock.type === 8 ? 2 : 1;

            blocks.push(activeBlock);
            updateHUD(true);
            targetCameraY -= activeBlock.size;

            if (Math.abs(targetTotalOffset) > currentBlockSize * 1.15) {
                triggerGameOver();
            } else {
                activeBlock = null;
                spawnTimer = setTimeout(spawnBlock, 140);
            }
        } else {
            activeBlock.state = 'dead';
            activeBlock.vx = (diffX > 0 ? 1 : -1) * (Math.random() * 4 + 3);
            activeBlock.vy = -4;
            activeBlock.vAngle = (diffX > 0 ? 1 : -1) * 0.15;
            triggerGameOver();
        }
    }
}

function triggerGameOver() {
    if (gameState === 'GAMEOVER') return;
    gameState = 'GAMEOVER';
    clearTimeout(spawnTimer);
    playSound('gameover');
    shakeAmount = 22;
    document.getElementById('wind-warning').style.opacity = '0';

    const fallDir = targetTotalOffset === 0 ? (Math.random() > 0.5 ? 1 : -1) : (targetTotalOffset > 0 ? 1 : -1);

    blocks.forEach((b, i) => {
        if (i > 0) {
            b.state = 'dead';
            b.vx = (Math.random() * 4.5 + 2) * fallDir;
            b.vy = -Math.random() * 5 - 2;
            b.vAngle = (Math.random() - 0.5) * 0.22;
        }
    });

    if (activeBlock && activeBlock.state !== 'dead') {
        activeBlock.state = 'dead';
        activeBlock.vx = (Math.random() - 0.5) * 8;
        activeBlock.vy = -8;
        activeBlock.vAngle = (Math.random() - 0.5) * 0.35;
    }

    gameOverTimer = setTimeout(() => {
        document.getElementById('final-score').innerText = score;
        document.getElementById('final-height').innerText = blocks.length;
        document.getElementById('game-over').style.display = 'flex';
    }, 1700);
}

function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min((timestamp - lastTime) / 16.6667, 2.5);
    lastTime = timestamp;

    // Génération des lignes de vent
    if (windForce !== 0 && gameState === 'PLAYING' && Math.random() < 0.14 * dt) {
        windLines.push({
            x: windForce > 0 ? -120 : LOGICAL_WIDTH + 120,
            y: cameraY + Math.random() * LOGICAL_HEIGHT,
            speed: windForce * 14,
            length: Math.random() * 90 + 45
        });
    }

    if (gameState === 'PLAYING' && activeBlock) {
        if (activeBlock.state === 'swinging') {
            swingAngle += swingSpeed * dt;
            const amplitude = LOGICAL_WIDTH / 2 - currentBlockSize / 2 - 10;
            activeBlock.x = LOGICAL_WIDTH / 2 + Math.sin(swingAngle) * amplitude;
        } else if (activeBlock.state === 'falling') {
            const gravity = activeBlock.modifier === 'heavy' ? 2.5 : 1.8;
            activeBlock.vy += gravity * dt;
            activeBlock.y += activeBlock.vy * dt;
            activeBlock.x += windForce * dt;

            if (Math.random() < 0.45 * dt) {
                createParticles(activeBlock.x, activeBlock.y - activeBlock.size / 2, 'rgba(0, 240, 255, 0.55)', 1, true);
            }
            checkCollision();
        }
    }

    currentTotalOffset = lerpDt(currentTotalOffset, targetTotalOffset, 0.12, dt);

    for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (b.state === 'dead') {
            b.x += b.vx * dt;
            b.vy += 0.55 * dt;
            b.y += b.vy * dt;
        }
    }
    if (activeBlock && activeBlock.state === 'dead') {
        activeBlock.x += activeBlock.vx * dt;
        activeBlock.vy += 0.55 * dt;
        activeBlock.y += activeBlock.vy * dt;
    }

    cameraY = lerpDt(cameraY, targetCameraY, 0.12, dt);
    towerSway += (0.045 + Math.abs(currentTotalOffset) * 0.0005) * dt;

    if (shakeAmount > 0.15) shakeAmount *= Math.pow(0.88, dt);
    else shakeAmount = 0;

    // --- RENDU ---
    const heightFactor = Math.min(1, Math.abs(cameraY) / 6000);
    const r = Math.floor(5 * (1 - heightFactor));
    const g = Math.floor(5 * (1 - heightFactor));
    const b = Math.floor(8 + 30 * (1 - heightFactor));

    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    grad.addColorStop(0, `rgb(${r}, ${g}, ${b})`);
    grad.addColorStop(1, '#020205');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.save();

    if (shakeAmount > 0) {
        ctx.translate((Math.random() - 0.5) * shakeAmount, (Math.random() - 0.5) * shakeAmount);
    }

    // Étoiles
    if (heightFactor > 0.05) {
        ctx.save();
        ctx.translate(0, -cameraY * 0.05);
        for (let i = 0; i < stars.length; i++) {
            const star = stars[i];
            if (star.y > cameraY * 0.05 - 50 && star.y < cameraY * 0.05 + LOGICAL_HEIGHT + 50) {
                ctx.fillStyle = `rgba(255, 255, 255, ${star.a * heightFactor})`;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.s, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.restore();
    }

    // Décors en parallaxe (sécurisés avec naturalWidth > 0)
    const parallaxY = cameraY * 0.15;
    ctx.save();
    ctx.translate(0, -parallaxY);

    const bg1 = imgs['map1'], bg2 = imgs['map2'], bg3 = imgs['map3'];
    if (bg1 && bg1.complete && bg1.naturalWidth > 0) {
        const h1 = bg1.naturalHeight * (LOGICAL_WIDTH / bg1.naturalWidth);
        let currentY = LOGICAL_HEIGHT - h1;
        ctx.drawImage(bg1, 0, currentY, LOGICAL_WIDTH, h1);

        if (bg2 && bg2.complete && bg2.naturalWidth > 0) {
            const h2 = bg2.naturalHeight * (LOGICAL_WIDTH / bg2.naturalWidth);
            currentY -= h2;
            ctx.drawImage(bg2, 0, currentY, LOGICAL_WIDTH, h2);

            if (bg3 && bg3.complete && bg3.naturalWidth > 0) {
                const h3 = bg3.naturalHeight * (LOGICAL_WIDTH / bg3.naturalWidth);
                if (h3 > 0) {
                    currentY -= h3;
                    while (currentY + h3 > parallaxY - LOGICAL_HEIGHT) {
                        ctx.drawImage(bg3, 0, currentY, LOGICAL_WIDTH, h3);
                        currentY -= h3;
                    }
                }
            }
        }
    }
    ctx.restore();

    // Scène principale (Caméra)
    ctx.save();
    ctx.translate(0, -cameraY);

    // Ligne de visée (Ghost Line)
    if (activeBlock && activeBlock.state === 'swinging') {
        const topBlock = blocks[blocks.length - 1];
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(activeBlock.x, activeBlock.y + currentBlockSize / 2);
        ctx.lineTo(activeBlock.x + windForce * 14, topBlock.y - topBlock.size / 2);
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.35)';
        ctx.stroke();
        ctx.restore();
    }

    // Dessin des blocs avec culling hors-écran
    const viewTop = cameraY - 120;
    const viewBottom = cameraY + LOGICAL_HEIGHT + 120;
    for (let i = 0; i < blocks.length; i++) {
        const blk = blocks[i];
        if (blk.state !== 'dead' && (blk.y - blk.size > viewBottom || blk.y + blk.size < viewTop)) {
            continue;
        }
        blk.draw(i, dt);
    }
    if (activeBlock) activeBlock.draw(-1, dt);

    // Ondes de choc
    for (let i = shockwaves.length - 1; i >= 0; i--) {
        shockwaves[i].update(dt);
        shockwaves[i].draw();
        if (shockwaves[i].life <= 0) shockwaves.splice(i, 1);
    }

    // Particules
    ctx.save();
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update(dt);
        particles[i].draw();
        if (particles[i].life <= 0) particles.splice(i, 1);
    }
    ctx.restore();

    // Textes flottants
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        floatingTexts[i].update(dt);
        floatingTexts[i].draw();
        if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
    }

    ctx.restore(); // Fin Caméra

    // Lignes de vent
    if (windLines.length > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 2;
        for (let i = windLines.length - 1; i >= 0; i--) {
            const wl = windLines[i];
            const screenY = wl.y - cameraY;
            ctx.beginPath();
            ctx.moveTo(wl.x, screenY);
            ctx.lineTo(wl.x + wl.length, screenY);
            ctx.stroke();
            wl.x += wl.speed * dt;
            if (wl.x > LOGICAL_WIDTH + 200 || wl.x < -200) windLines.splice(i, 1);
        }
        ctx.restore();
    }

    ctx.restore(); // Fin Screen Shake
    requestAnimationFrame(gameLoop);
}

// --- GESTION DU SWIPE GLOBAL ---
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
    const currentIndex = gamesHubList.findIndex(game => {
        const folderName = game.split('/')[1];
        return currentPath.includes(folderName);
    });
    if (currentIndex === -1) return;
    const nextIndex = (currentIndex + direction + gamesHubList.length) % gamesHubList.length;
    window.location.href = gamesHubList[nextIndex];
}

function isExcludedElement(target) {
    const tag = target.tagName.toLowerCase();
    if (tag === 'button' || tag === 'canvas') return true;
    if (target.closest('#settings-modal') || target.closest('.settings-btn-wrapper')) return true;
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
