// =========================================================
// 1. PARAMÈTRES, VIDÉO DE FOND ET ENGRENAGE
// =========================================================

const animFrames = ['../img/settings1.png', '../img/settings2.png', '../img/settings3.png', '../img/settings5.png'];
let hoverInterval = null;
let currentFrame = 0;
const settingsBtnImg = document.getElementById('settings-btn-img');

function startSettingsAnim() {
    if (hoverInterval) return;
    currentFrame = 0;
    if (settingsBtnImg) settingsBtnImg.src = animFrames[currentFrame];
    hoverInterval = setInterval(() => {
        currentFrame = (currentFrame + 1) % animFrames.length;
        if (settingsBtnImg) settingsBtnImg.src = animFrames[currentFrame];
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
    if (modal) modal.classList.toggle('show');
}

function toggleTheme() {
    const isDark = document.body.classList.toggle('dark-mode');
    const bgVideo = document.getElementById('bg-video');
    if (bgVideo) {
        bgVideo.src = isDark ? 'assets/backgroundnight.mp4' : 'assets/daybackground.mp4';
        bgVideo.play().catch(() => {});
    }
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => console.log(err));
    } else {
        if (document.exitFullscreen) document.exitFullscreen();
    }
}

document.addEventListener('fullscreenchange', () => {
    let fsToggle = document.getElementById('fs-toggle');
    if (fsToggle) fsToggle.checked = !!document.fullscreenElement;
});

// --- GESTION AUDIO (YOUTUBE & SFX) ---
let ytPlayer;
let isMuted = localStorage.getItem('isMuted') === 'true';
let sfxEnabled = localStorage.getItem('fuslime2_sfx') !== 'false';

document.addEventListener('DOMContentLoaded', () => {
    const musicToggle = document.getElementById('music-toggle');
    if (musicToggle) musicToggle.checked = !isMuted;
    const sfxToggle = document.getElementById('sfx-toggle');
    if (sfxToggle) sfxToggle.checked = sfxEnabled;
});

function toggleMusic() {
    isMuted = !document.getElementById('music-toggle').checked;
    localStorage.setItem('isMuted', isMuted);
    if (ytPlayer && ytPlayer.mute) {
        if (isMuted) ytPlayer.mute();
        else {
            ytPlayer.unMute();
            ytPlayer.playVideo();
        }
    }
}

function toggleSfx() {
    sfxEnabled = document.getElementById('sfx-toggle').checked;
    localStorage.setItem('fuslime2_sfx', sfxEnabled);
}

function onYouTubeIframeAPIReady() {
    ytPlayer = new YT.Player('youtube-audio', {
        height: '0', width: '0', videoId: '4RaguYU_SQI',
        playerVars: { 'autoplay': 1, 'controls': 0, 'showinfo': 0, 'autohide': 1, 'loop': 1, 'playlist': '4RaguYU_SQI' },
        events: { 'onReady': (e) => { if (isMuted) e.target.mute(); else e.target.unMute(); } }
    });
}


// =========================================================
// 2. MOTEUR DU JEU FUSLIME 2 (MATTER.JS & PHYSIQUE)
// =========================================================

const isLocalFile = window.location.protocol === 'file:';
const TAILLE_IMAGE_EN_PIXELS = 256; 

const SLIMES = [
    { level: 1,  radius: 25,  zoom: 1.85, points: 2,    texture: 'assets/slime2.png',  color: '#aaffaa' }, 
    { level: 2,  radius: 36,  zoom: 1.66, points: 4,    texture: 'assets/slime3.png',  color: '#aaaaff' }, 
    { level: 3,  radius: 50,  zoom: 1.22, points: 8,    texture: 'assets/slime4.png',  color: '#ffffaa' }, 
    { level: 4,  radius: 65,  zoom: 1.36, points: 16,   texture: 'assets/slime5.png',  color: '#ffaaff' }, 
    { level: 5,  radius: 82,  zoom: 1.26, points: 32,   texture: 'assets/slime6.png',  color: '#aaffff' }, 
    { level: 6,  radius: 100, zoom: 1.07, points: 64,   texture: 'assets/slime7.png',  color: '#ffccaa' }, 
    { level: 7,  radius: 120, zoom: 1.12, points: 128,  texture: 'assets/slime8.png',  color: '#aaccff' }, 
    { level: 8,  radius: 140, zoom: 1.07, points: 256,  texture: 'assets/slime9.png',  color: '#ccaaff' }, 
    { level: 9,  radius: 165, zoom: 0.86, points: 512,  texture: 'assets/slime10.png', color: '#ff9999' },
    { level: 10, radius: 190, zoom: 0.60, points: 1024, texture: 'assets/slime11.png', color: '#99ff99' },
    { level: 11, radius: 215, zoom: 0.60, points: 2048, texture: 'assets/slime12.png', color: '#9999ff' },
    { level: 12, radius: 245, zoom: 1.07, points: 4096, texture: 'assets/slime13.png', color: '#ffffff' }  
];

SLIMES.forEach(slime => {
    slime.imageLoaded = false;
    const img = new Image();
    img.onload = () => { slime.imageLoaded = true; };
    img.onerror = () => { console.warn("L'image " + slime.texture + " n'a pas pu être chargée."); };
    img.src = slime.texture;
});

const Engine = Matter.Engine,
      Render = Matter.Render,
      Runner = Matter.Runner,
      Bodies = Matter.Bodies,
      Composite = Matter.Composite,
      Events = Matter.Events;

const engine = Engine.create();
const world = engine.world;

engine.positionIterations = 15;
engine.velocityIterations = 15;

const GAME_WIDTH = 600;
const GAME_HEIGHT = 800;

const render = Render.create({
    canvas: document.getElementById('game-canvas'),
    engine: engine,
    options: {
        width: GAME_WIDTH,
        height: GAME_HEIGHT,
        wireframes: false, 
        background: 'transparent'
    }
});

Render.run(render);
const runner = Runner.create();
Runner.run(runner, engine);

// --- SEAU ET LIGNE DE DÉFAITE ---
const wallOptions = { isStatic: true, render: { visible: false }, restitution: 0.2, friction: 0.1 };
const ground = Bodies.rectangle(GAME_WIDTH / 2, GAME_HEIGHT + 25, GAME_WIDTH, 50, wallOptions);
const leftWall = Bodies.rectangle(-25, GAME_HEIGHT / 2, 50, GAME_HEIGHT, wallOptions);
const rightWall = Bodies.rectangle(GAME_WIDTH + 25, GAME_HEIGHT / 2, 50, GAME_HEIGHT, wallOptions);

const loseLineY = 110; 
Composite.add(world, [ground, leftWall, rightWall]);

let currentSlime = null;
let currentSlimeLevel = 1;
let nextSlimeLevel = Math.floor(Math.random() * 3) + 1;
let lastDropX = GAME_WIDTH / 2;
let score = 0;
let canDrop = true;
let isGameOver = false;
let overflowTimer = 0;

// Système de combos en chaîne
let comboCount = 0;
let lastMergeTime = 0;

let bestScore = parseInt(localStorage.getItem('fuslime2_best_score'), 10) || 0;
document.getElementById('best-score').innerText = bestScore;

// --- AUDIO SFX ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
let audioInitialized = false;

function playSound(type, level = 1) {
    if (!audioInitialized || !sfxEnabled) return; 
    if (audioCtx.state === 'suspended') audioCtx.resume();
    
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'drop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(500, now + 0.1);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now); osc.stop(now + 0.1);
    } else if (type === 'merge') {
        osc.type = 'triangle';
        const baseFreq = 220 + (level * 48); 
        osc.frequency.setValueAtTime(baseFreq, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + 0.15);
        gain.gain.setValueAtTime(0.32, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.16);
        osc.start(now); osc.stop(now + 0.16);
    } else if (type === 'gameover') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(70, now + 0.5);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.005, now + 0.5);
        osc.start(now); osc.stop(now + 0.5);
    }
}

// --- EFFETS VISUELS (POSITIONNÉS EN % POUR TOUTES LES TAILLES D'ÉCRAN) ---
function createEffects(x, y, points, slimeData, combo = 1) {
    const container = document.getElementById('effects-container');
    const leftPct = (x / GAME_WIDTH) * 100 + '%';
    const topPct = (y / GAME_HEIGHT) * 100 + '%';

    const text = document.createElement('div');
    text.className = 'floating-text';
    text.innerText = combo > 1 ? `+${points} (x${combo}!)` : `+${points}`;
    text.style.left = leftPct;
    text.style.top = topPct;
    text.style.color = combo > 1 ? '#ffd700' : slimeData.color;
    container.appendChild(text);
    setTimeout(() => text.remove(), 800);

    for (let i = 0; i < 10; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        p.style.backgroundColor = slimeData.color;
        p.style.width = (Math.random() * 12 + 6) + 'px';
        p.style.height = p.style.width;
        p.style.left = leftPct;
        p.style.top = topPct;
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * 80 + 30;
        p.style.setProperty('--tx', Math.cos(angle) * dist + 'px');
        p.style.setProperty('--ty', Math.sin(angle) * dist + 'px');
        container.appendChild(p);
        setTimeout(() => p.remove(), 500);
    }

    const scoreEl = document.getElementById('score').parentElement;
    scoreEl.classList.add('score-bump');
    setTimeout(() => scoreEl.classList.remove('score-bump'), 100);
}

function updateScore(points) {
    score += points;
    document.getElementById('score').innerText = score;
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('fuslime2_best_score', bestScore);
        document.getElementById('best-score').innerText = bestScore;
    }
}

function updateNextSlimeUI() {
    const nextImg = document.getElementById('next-slime-img');
    if (!nextImg) return;
    const nextData = SLIMES[nextSlimeLevel - 1];
    nextImg.src = nextData.texture;
    nextImg.classList.remove('pop');
    void nextImg.offsetWidth;
    nextImg.classList.add('pop');
    setTimeout(() => nextImg.classList.remove('pop'), 220);
}

function getScale(radius, customZoom) {
    return (radius * 2 * customZoom) / TAILLE_IMAGE_EN_PIXELS;
}

function getRenderOptions(slimeData, isGhost = false) {
    let options = {
        fillStyle: slimeData.color,
        strokeStyle: '#ffffff',
        lineWidth: 2,
        opacity: isGhost ? 0.65 : 1
    };

    if (slimeData.imageLoaded && !isLocalFile) {
        options.sprite = {
            texture: slimeData.texture,
            xScale: getScale(slimeData.radius, slimeData.zoom),
            yScale: getScale(slimeData.radius, slimeData.zoom)
        };
    }
    return options;
}

function clampGhostX(x, radius) {
    if (x < radius) return radius;
    if (x > GAME_WIDTH - radius) return GAME_WIDTH - radius;
    return x;
}

function spawnGhostSlime(x) {
    currentSlimeLevel = nextSlimeLevel;
    nextSlimeLevel = Math.floor(Math.random() * 3) + 1;
    updateNextSlimeUI();

    const slimeData = SLIMES[currentSlimeLevel - 1];
    const safeX = clampGhostX(x, slimeData.radius);

    currentSlime = Bodies.circle(safeX, 50, slimeData.radius, {
        isStatic: true,
        isSensor: true,
        label: 'ghost',
        slimeLevel: currentSlimeLevel,
        render: getRenderOptions(slimeData, true)
    });
    Composite.add(world, currentSlime);
}

function dropSlime() {
    if (!canDrop || isGameOver || !currentSlime) return;
    canDrop = false;
    audioInitialized = true; 
    playSound('drop');

    const x = currentSlime.position.x;
    const y = currentSlime.position.y;
    lastDropX = x;
    const slimeData = SLIMES[currentSlimeLevel - 1];

    Composite.remove(world, currentSlime);
    currentSlime = null;

    const realSlime = Bodies.circle(x, y, slimeData.radius, {
        restitution: 0.1, 
        friction: 0.005, 
        frictionAir: 0.001,
        density: 0.001 + (slimeData.level * 0.0005),
        label: 'slime',
        slimeLevel: currentSlimeLevel,
        createdAt: Date.now(),
        render: getRenderOptions(slimeData, false)
    });

    Composite.add(world, realSlime);

    setTimeout(() => {
        if (!isGameOver) {
            spawnGhostSlime(lastDropX);
            canDrop = true;
        }
    }, 650); 
}

// --- CONTRÔLES SOURIS, TACTILE & CLAVIER ---
const canvasEl = document.getElementById('game-canvas');

canvasEl.addEventListener('mousemove', (e) => {
    if (!canDrop || isGameOver || !currentSlime) return;
    const rect = canvasEl.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const x = clampGhostX((e.clientX - rect.left) * scaleX, SLIMES[currentSlimeLevel - 1].radius);
    lastDropX = x;
    Matter.Body.setPosition(currentSlime, { x: x, y: 50 });
});

canvasEl.addEventListener('click', dropSlime);

canvasEl.addEventListener('touchmove', (e) => {
    if (!canDrop || isGameOver || !currentSlime) return;
    e.preventDefault();
    const rect = canvasEl.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const x = clampGhostX((e.touches[0].clientX - rect.left) * scaleX, SLIMES[currentSlimeLevel - 1].radius);
    lastDropX = x;
    Matter.Body.setPosition(currentSlime, { x: x, y: 50 });
}, { passive: false });

canvasEl.addEventListener('touchend', (e) => {
    e.preventDefault();
    dropSlime();
});

window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'd') {
        render.options.wireframes = !render.options.wireframes;
    }
    if (isGameOver || !canDrop || !currentSlime) return;
    const step = 28;
    const radius = SLIMES[currentSlimeLevel - 1].radius;
    if (e.key === 'ArrowLeft') {
        lastDropX = clampGhostX(currentSlime.position.x - step, radius);
        Matter.Body.setPosition(currentSlime, { x: lastDropX, y: 50 });
    } else if (e.key === 'ArrowRight') {
        lastDropX = clampGhostX(currentSlime.position.x + step, radius);
        Matter.Body.setPosition(currentSlime, { x: lastDropX, y: 50 });
    } else if (e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        dropSlime();
    }
});

// --- COLLISIONS ET FUSION ---
Events.on(engine, 'collisionStart', (event) => {
    const pairs = event.pairs;
    for (let i = 0; i < pairs.length; i++) {
        const bodyA = pairs[i].bodyA;
        const bodyB = pairs[i].bodyB;

        if (bodyA.label === 'slime' && bodyB.label === 'slime') {
            if (bodyA.slimeLevel === bodyB.slimeLevel && bodyA.slimeLevel < SLIMES.length) {
                if (bodyA.isMerging || bodyB.isMerging) continue;
                bodyA.isMerging = true;
                bodyB.isMerging = true;

                const newLevel = bodyA.slimeLevel + 1;
                const slimeData = SLIMES[newLevel - 1];
                const midX = (bodyA.position.x + bodyB.position.x) / 2;
                const midY = (bodyA.position.y + bodyB.position.y) / 2;

                const newSlime = Bodies.circle(midX, midY, slimeData.radius, {
                    restitution: 0.1,
                    friction: 0.005,
                    frictionAir: 0.001,
                    density: 0.001 + (slimeData.level * 0.0005),
                    label: 'slime',
                    slimeLevel: newLevel,
                    createdAt: Date.now() - 2000, // Un slime fusionné compte immédiatement
                    render: getRenderOptions(slimeData, false)
                });

                Composite.remove(world, [bodyA, bodyB]);
                Composite.add(world, newSlime);
                
                Matter.Body.setVelocity(newSlime, { 
                    x: (bodyA.velocity.x + bodyB.velocity.x) / 2, 
                    y: -4 
                });

                // Combo en chaîne (si fusion < 1.2s après la précédente)
                const now = Date.now();
                comboCount = (now - lastMergeTime < 1200) ? comboCount + 1 : 1;
                lastMergeTime = now;
                const earnedPoints = slimeData.points * comboCount;
                
                updateScore(earnedPoints);
                playSound('merge', newLevel);
                createEffects(midX, midY, earnedPoints, slimeData, comboCount);
            }
        }
    }
});

// --- GAME OVER : ANTI-SPAM FIABILISÉ ---
Events.on(engine, 'beforeUpdate', () => {
    if (isGameOver) return;
    const now = Date.now();
    const bodies = Composite.allBodies(world);
    let slimeAboveLine = false;

    for (let i = 0; i < bodies.length; i++) {
        const body = bodies[i];
        if (body.label === 'slime') {
            // Ignore les slimes lâchés depuis moins de 1,5 seconde (en train de tomber)
            if (body.createdAt && (now - body.createdAt < 1500)) continue;

            if (body.position.y - body.circleRadius * 0.4 < loseLineY && body.velocity.y > -2.5 && body.velocity.y < 2.5) {
                slimeAboveLine = true;
                break;
            }
        }
    }

    if (slimeAboveLine) {
        overflowTimer++;
        if (overflowTimer > 90) { // ~1.5 seconde continue en danger
            gameOver();
        }
    } else {
        if (overflowTimer > 0) overflowTimer -= 2;
        if (overflowTimer < 0) overflowTimer = 0;
    }
});

// --- RENDU LIGNE DE VISÉE & LIGNE DE DÉFAITE ---
Events.on(render, 'afterRender', () => {
    const context = render.context;

    // 1. Ligne de visée verticale sous le slime fantôme
    if (currentSlime && canDrop && !isGameOver) {
        context.beginPath();
        context.moveTo(currentSlime.position.x, currentSlime.position.y + currentSlime.circleRadius);
        context.lineTo(currentSlime.position.x, GAME_HEIGHT);
        context.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        context.lineWidth = 2;
        context.setLineDash([6, 8]);
        context.stroke();
        context.setLineDash([]);
    }

    // 2. Ligne rouge de défaite (clignote en danger)
    const dangerRatio = Math.min(overflowTimer / 90, 1);
    context.beginPath();
    context.moveTo(0, loseLineY);
    context.lineTo(GAME_WIDTH, loseLineY);
    if (dangerRatio > 0) {
        const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 80);
        context.strokeStyle = `rgba(255, 50, 80, ${0.65 + pulse * 0.35})`;
        context.lineWidth = 2 + dangerRatio * 3;
    } else {
        context.strokeStyle = 'rgba(233, 69, 96, 0.7)';
        context.lineWidth = 2;
    }
    context.setLineDash([10, 10]);
    context.stroke();
    context.setLineDash([]);

    // 3. Fallback numéros si images non chargées
    const bodies = Composite.allBodies(world);
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (let i = 0; i < bodies.length; i++) {
        const body = bodies[i];
        if ((body.label === 'slime' || body.label === 'ghost') && body.slimeLevel) {
            const data = SLIMES[body.slimeLevel - 1];
            if (!data.imageLoaded || isLocalFile) { 
                context.fillStyle = "#000000"; 
                context.font = `bold ${body.circleRadius}px Arial`;
                context.fillText(body.slimeLevel, body.position.x, body.position.y);
            }
        }
    }
});

function gameOver() {
    isGameOver = true;
    playSound('gameover');
    document.getElementById('final-score').innerText = score;
    document.getElementById('final-best').innerText = bestScore;
    document.getElementById('game-over').classList.remove('hidden');
    if (currentSlime) {
        Composite.remove(world, currentSlime);
        currentSlime = null;
    }
}

function restartGame() {
    const bodies = Composite.allBodies(world);
    bodies.forEach(b => {
        if (b.label === 'slime' || b.label === 'ghost') {
            Composite.remove(world, b);
        }
    });
    currentSlime = null;
    score = 0;
    overflowTimer = 0;
    comboCount = 0;
    isGameOver = false;
    canDrop = true;
    lastDropX = GAME_WIDTH / 2;

    document.getElementById('score').innerText = '0';
    document.getElementById('game-over').classList.add('hidden');
    nextSlimeLevel = Math.floor(Math.random() * 3) + 1;
    spawnGhostSlime(GAME_WIDTH / 2);
}

setTimeout(() => spawnGhostSlime(GAME_WIDTH / 2), 500);
