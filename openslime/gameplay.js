// =========================================================================
// OPEN FRONT - MOTEUR DE JEU & GUERRE TERRITORIALE
// =========================================================================

const SIM_W = 512;
const SIM_H = 256;

let troopPercentage = 50;
let buildTargetPosition = null; 
let buildTargetTerrain = null; 
let gameState = 'MENU'; 
let spawnCountdown = 10;
let aiMode = 'dumb_bots'; 
let myCapitalPlaced = false;

let playerCapitalUV = null; 
let entities = []; 
let selectedEntity = null; 
let actionState = 'NORMAL'; 
let playerCapitalMesh = null;

let playerStats = { pop: 500, maxPop: 1000, gold: 500, territory: 0, alive: true, cityCount: 0 };
let tradeShips = []; 

const FACTIONS = [
    { id: 0, name: "Joueur", rgb: [0, 240, 255], hex: 0x00f0ff, css: '#00f0ff' }, 
    { id: 1, name: "Empire Crimson", rgb: [255, 0, 68], hex: 0xff0044 }, 
    { id: 2, name: "Tribu Toxique", rgb: [57, 255, 20], hex: 0x39ff14 }, 
    { id: 3, name: "Dynastie Royale", rgb: [176, 0, 255], hex: 0xb000ff }, 
    { id: 4, name: "Légion Solaire", rgb: [255, 140, 0], hex: 0xff8c00 }, 
    { id: 5, name: "Ordre Rubis", rgb: [255, 0, 150], hex: 0xff0096 }, 
    { id: 6, name: "Sultanat Doré", rgb: [255, 230, 0], hex: 0xffe600 }, 
    { id: 7, name: "Conféd. Océane", rgb: [0, 168, 150], hex: 0x00a896 }, 
    { id: 8, name: "Clan Cobalt", rgb: [67, 97, 238], hex: 0x4361ee }, 
    { id: 9, name: "Horde Sanglante", rgb: [230, 57, 70], hex: 0xe63946 }, 
    { id: 10, name: "Fédération Menthe", rgb: [46, 196, 182], hex: 0x2ec4b6 } 
];

// Archétypes d'IA
const AI_PERSONALITIES = ['expansionist', 'turtle', 'balanced', 'economic'];

let ais = [];
const grid = new Int8Array(SIM_W * SIM_H).fill(-1); // terre libre par défaut, même si l’image du globe ne charge pas
let grilleSale = false; // vrai quand la carte a changé et doit être redessinée à la prochaine image
const frontierMap = new Map(); 
let particles = []; // Pour les explosions

const overlayCanvas = document.createElement('canvas');
overlayCanvas.width = SIM_W; overlayCanvas.height = SIM_H;
const overlayCtx = overlayCanvas.getContext('2d');
let overlayImgData = overlayCtx.createImageData(SIM_W, SIM_H);
let overlayTexture;

// --- 1. RADAR TERRAIN ---
const terrainCanvas = document.createElement('canvas');
const terrainCtx = terrainCanvas.getContext('2d', { willReadFrequently: true });
const terrainImg = new Image();

terrainImg.src = 'assets/map_globe_terreste.png'; 
terrainImg.onerror = () => { if(terrainImg.src.includes('terrestre')) terrainImg.src = 'assets/map_globe_terrestre.png'; };
terrainImg.onload = () => {
    terrainCanvas.width = SIM_W; terrainCanvas.height = SIM_H;
    terrainCtx.drawImage(terrainImg, 0, 0, SIM_W, SIM_H);
    initGridLandWater();
};

function initGridLandWater() {
    try {
        const pData = terrainCtx.getImageData(0, 0, SIM_W, SIM_H).data;
        for (let y = 0; y < SIM_H; y++) {
            for (let x = 0; x < SIM_W; x++) {
                const idx = (y * SIM_W + x) * 4;
                const r = pData[idx], g = pData[idx + 1], b = pData[idx + 2], a = pData[idx + 3];
                const isOcean = (a < 50) || (r < 20 && g < 20 && b < 20);
                grid[y * SIM_W + x] = isOcean ? -2 : -1;
            }
        }
    } catch(e) { grid.fill(-1); }
}

function isWaterPixel(x, y) {
    if (x < 0 || x >= SIM_W || y < 0 || y >= SIM_H) return true;
    return grid[y * SIM_W + x] === -2;
}

// --- 2. MENUS & HUD ---
window.openMenu = function(menuId) { document.getElementById('main-menu').style.display = 'none'; document.getElementById('local-menu').style.display = 'none'; document.getElementById('network-menu').style.display = 'none'; if(menuId !== 'main') document.getElementById(menuId + '-menu').style.display = 'flex'; else document.getElementById('main-menu').style.display = 'flex'; }
window.joinNetworkGame = function() { alert("Multijoueur en dev !"); }
window.toggleSettings = function() { document.getElementById('settings-modal').classList.toggle('show'); }

// Bouton ⚙️ : petite rotation au survol, ouverture au clic
let settingsAnimId = null, settingsAngle = 0;
window.startSettingsAnim = function() {
    const icone = document.getElementById('settings-btn-img');
    if (!icone || settingsAnimId) return;
    settingsAnimId = setInterval(() => { settingsAngle = (settingsAngle + 6) % 360; icone.style.transform = `rotate(${settingsAngle}deg)`; }, 16);
};
window.stopSettingsAnim = function() { clearInterval(settingsAnimId); settingsAnimId = null; };
window.clickSettingsAnim = function() { window.toggleSettings(); };
window.toggleTheme = function() { document.body.classList.toggle('dark-mode'); }
window.toggleFullscreen = function() { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(e=>{}); else if (document.exitFullscreen) document.exitFullscreen(); }
window.setGameSize = function(size) { const c = document.getElementById('game-container'); if (!c) return; document.querySelectorAll('.btn-size').forEach(b => b.classList.remove('active')); c.classList.remove('size-classic', 'size-wide', 'size-full'); if (size === 'classic') c.classList.add('size-classic'); else if (size === 'wide') c.classList.add('size-wide'); if (typeof window.resize3DEnvironment === "function") { setTimeout(window.resize3DEnvironment, 50); setTimeout(window.resize3DEnvironment, 400); } }

// UI Flottante pour feedbacks
function showFloatingText(text, pos3D, color = '#ffbf00') {
    const conteneur = document.getElementById('game-container');
    const el = document.createElement('div');
    el.innerText = text;
    el.style.position = 'absolute';
    el.style.color = color;
    el.style.fontWeight = 'bold';
    el.style.fontSize = '1.5rem';
    el.style.pointerEvents = 'none';
    el.style.textShadow = '0 0 10px #000';
    el.style.zIndex = 100;
    el.style.transition = 'transform 2s ease-out, opacity 2s ease-out';
    conteneur.appendChild(el);

    // Position à l'écran : projection sur le canvas 3D, ramenée dans le conteneur
    const tempV = pos3D.clone();
    tempV.project(window.gameCamera);
    const r = renderer.domElement.getBoundingClientRect();
    const c = conteneur.getBoundingClientRect();
    el.style.left = `${(r.left - c.left) + (tempV.x * 0.5 + 0.5) * r.width}px`;
    el.style.top = `${(r.top - c.top) + (-tempV.y * 0.5 + 0.5) * r.height}px`;
    el.style.transform = 'translate(-50%, -50%)';

    requestAnimationFrame(() => {
        el.style.transform = 'translate(-50%, -150px) scale(1.5)';
        el.style.opacity = '0';
    });
    setTimeout(() => el.remove(), 2000);
}

// --- 3. DÉMARRAGE ---
window.startGame = function(mode) {
    aiMode = mode;
    document.getElementById('local-menu').style.display = 'none';
    document.getElementById('ui-container').style.display = 'flex';
    document.getElementById('spawn-timer-container').style.display = 'block';
    
    gameState = 'SPAWNING'; myCapitalPlaced = false; spawnCountdown = 10;
    document.getElementById('spawn-timer').innerText = spawnCountdown;

    if(!overlayTexture && window.gameScene) {
        overlayTexture = new THREE.CanvasTexture(overlayCanvas);
        overlayTexture.magFilter = THREE.NearestFilter; 
        const overlayGeo = new THREE.SphereGeometry(5.03, 64, 64);
        const overlayMat = new THREE.MeshBasicMaterial({ map: overlayTexture, transparent: true, opacity: 0.8 });
        const overlaySphere = new THREE.Mesh(overlayGeo, overlayMat);
        overlaySphere.rotation.y = -Math.PI / 2;
        window.gameScene.add(overlaySphere);
    }

    let timerInterval = setInterval(() => {
        spawnCountdown--; document.getElementById('spawn-timer').innerText = spawnCountdown;
        if (spawnCountdown <= 0) { clearInterval(timerInterval); finishSpawningPhase(); }
    }, 1000);
}

function finishSpawningPhase() {
    gameState = 'PLAYING';
    document.getElementById('spawn-timer-container').style.display = 'none';
    document.getElementById('game-phase-text').innerText = "GUERRE GLOBALE";

    if (!myCapitalPlaced) {
        let uv = getRandomLandUV();
        setPlayerCapital(uv, get3DPosFromUV(uv.x, uv.y));
    }
    spawnAllAIs();

    setInterval(() => {
        if(gameState === 'PLAYING') {
            if (playerStats.alive) {
                playerStats.pop = Math.min(playerStats.maxPop, playerStats.pop + Math.max(1, Math.floor(playerStats.pop * 0.04)));
                playerStats.gold += Math.floor(playerStats.territory * 0.15) + 2;
                updateHUD();
            }
            updateAllAIs();
            tenteFrappeIA();
            verifierIAsSansTerritoire();
            manageTradeRoutes(); 
        }
    }, 1000);
}

function updateHUD() {
    document.getElementById('ui-pop').innerText = Math.floor(playerStats.pop);
    document.getElementById('ui-max-pop').innerText = "/ " + playerStats.maxPop;
    document.getElementById('ui-ter').innerText = playerStats.territory;
    document.getElementById('ui-gold').innerText = playerStats.gold;
}

// --- 4. GESTION DES POSITIONS ---
function get3DPosFromUV(u, v) {
    let phi = (1 - v) * Math.PI; let theta = u * Math.PI * 2; 
    let x = -5 * Math.sin(phi) * Math.cos(theta); let y = 5 * Math.cos(phi); let z = 5 * Math.sin(phi) * Math.sin(theta);
    let pos = new THREE.Vector3(x, y, z); pos.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
    return pos;
}

function getRandomLandUV() {
    for(let i = 0; i < 200; i++) {
        let u = Math.random(); let v = Math.random() * 0.7 + 0.15; 
        let gx = Math.floor(u * SIM_W); let gy = Math.floor((1 - v) * SIM_H);
        if (!isWaterPixel(gx, gy) && grid[gy * SIM_W + gx] === -1) return new THREE.Vector2(u, v);
    }
    return new THREE.Vector2(0.5, 0.5);
}

function setPlayerCapital(uv, pos3D) {
    if (playerCapitalMesh) {
        window.gameScene.remove(playerCapitalMesh);
        entities = entities.filter(e => e.mesh !== playerCapitalMesh);
    }
    if (playerCapitalUV) {
        const oldGx = Math.floor(playerCapitalUV.x * SIM_W), oldGy = Math.floor((1 - playerCapitalUV.y) * SIM_H);
        if (grid[oldGy * SIM_W + oldGx] === 0) {
            grid[oldGy * SIM_W + oldGx] = -1;
            playerStats.territory = Math.max(0, playerStats.territory - 1);
        }
        updateFrontierPixel(oldGx, oldGy, -1);
    }

    playerCapitalUV = uv.clone(); buildTargetPosition = pos3D;

    const geometry = new THREE.OctahedronGeometry(0.18, 0); geometry.scale(1, 1.8, 1);
    const material = new THREE.MeshStandardMaterial({ color: 0xffbf00, roughness: 0.4, metalness: 0.1, emissive: 0xffbf00, emissiveIntensity: 0.35 });
    playerCapitalMesh = new THREE.Mesh(geometry, material);
    playerCapitalMesh.position.copy(pos3D);
    playerCapitalMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos3D.clone().normalize());
    window.gameScene.add(playerCapitalMesh);
    entities.push({ type: 'capital', owner: 'player', mesh: playerCapitalMesh, factionId: 0 });

    // claimPixel incrémente le territoire du joueur
    claimPixel(Math.floor(uv.x * SIM_W), Math.floor((1 - uv.y) * SIM_H), 0);

    myCapitalPlaced = true;
    playerStats.pop = 500; playerStats.maxPop = 1000; playerStats.gold = 500;
    updateHUD(); renderGridToCanvas();

    const tCont = document.getElementById('spawn-timer-container');
    if (tCont) { tCont.querySelector('h2').innerText = "CAPITALE PLACÉE !"; tCont.querySelector('p').innerText = "Touche de nouveau la terre pour déplacer ta capitale."; }
}

// --- 5. MOTEUR D'EXPANSION ---
function updateFrontierPixel(x, y, factionId) {
    for(let i=0; i<=10; i++) {
        if(frontierMap.has(i)) frontierMap.get(i).delete(`${x},${y}`);
    }
    if (factionId < 0) return; 

    if (!frontierMap.has(factionId)) frontierMap.set(factionId, new Set());
    const set = frontierMap.get(factionId);
    
    const dirs = [[1,0], [-1,0], [0,1], [0,-1]];
    let isBorder = false;
    for(let [dx, dy] of dirs) {
        let nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < SIM_W && ny >= 0 && ny < SIM_H) {
            let neighborOwner = grid[ny * SIM_W + nx];
            if (neighborOwner !== factionId && neighborOwner !== -2 && neighborOwner !== -3) {
                isBorder = true; break;
            }
        }
    }
    if (isBorder) set.add(`${x},${y}`);
}

function claimPixel(x, y, factionId) {
    if (x < 0 || x >= SIM_W || y < 0 || y >= SIM_H) return;
    const idx = y * SIM_W + x;
    const oldOwner = grid[idx];
    if (oldOwner === factionId || oldOwner === -3 || oldOwner === -2) return;

    // Compteurs de territoire : -1 à l'ancien propriétaire, +1 au nouveau
    if (oldOwner === 0) playerStats.territory = Math.max(0, playerStats.territory - 1);
    else if (oldOwner > 0) { const ancien = ais.find(a => a.id === oldOwner); if (ancien) ancien.territory = Math.max(0, ancien.territory - 1); }
    if (factionId === 0) playerStats.territory++;
    else if (factionId > 0) { const nouveau = ais.find(a => a.id === factionId); if (nouveau) nouveau.territory++; }

    grid[idx] = factionId;
    updateMaxPop(factionId);
    if (oldOwner >= 0) updateMaxPop(oldOwner);

    // Une faction qui perd son dernier pixel tombe
    if (oldOwner > 0) {
        const ancien = ais.find(a => a.id === oldOwner);
        if (ancien && ancien.alive && ancien.territory <= 0) eliminateFaction(ancien, factionId);
    }
    if (oldOwner === 0) checkPlayerElimination();

    updateFrontierPixel(x, y, factionId);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < SIM_W && ny >= 0 && ny < SIM_H) {
            const nOwner = grid[ny * SIM_W + nx];
            if (nOwner >= 0) updateFrontierPixel(nx, ny, nOwner);
        }
    }
}

function updateMaxPop(factionId) {
    if (factionId === 0) {
        playerStats.maxPop = Math.max(1000, 1000 + (playerStats.territory * 15) + (playerStats.cityCount * 3000));
    } else if (factionId > 0) {
        let ai = ais.find(a => a.id === factionId);
        if (ai) { ai.maxPop = Math.max(1000, 1000 + (ai.territory * 15) + (ai.cityCount * 3000)); }
    }
}

function expandFactionTerritory(factionId, pixelsToClaim, targetPoint = null) {
    if (!frontierMap.has(factionId)) return;
    const frontierSet = frontierMap.get(factionId);
    if (frontierSet.size === 0) return;

    const frontierArray = Array.from(frontierSet);
    if (targetPoint) {
        frontierArray.sort((a, b) => {
            const [ax, ay] = a.split(',').map(Number); const [bx, by] = b.split(',').map(Number);
            return ((ax - targetPoint.x) ** 2 + (ay - targetPoint.y) ** 2) - ((bx - targetPoint.x) ** 2 + (by - targetPoint.y) ** 2);
        });
    } else {
        frontierArray.sort(() => Math.random() - 0.5);
    }

    let claimed = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    // File en tableau avec curseur (shift() est lent sur les grandes frontières)
    const file = [...frontierArray];
    const vus = new Set(file);
    let tete = 0;
    while (tete < file.length && claimed < pixelsToClaim) {
        const [fx, fy] = file[tete++].split(',').map(Number);
        for (const [dx, dy] of dirs) {
            if (claimed >= pixelsToClaim) break;
            const nx = fx + dx, ny = fy + dy;
            if (nx >= 0 && nx < SIM_W && ny >= 0 && ny < SIM_H) {
                const cible = grid[ny * SIM_W + nx];
                if (cible !== factionId && cible !== -2 && cible !== -3) {
                    claimPixel(nx, ny, factionId);
                    claimed++;
                    const cle = `${nx},${ny}`;
                    if (!vus.has(cle)) { vus.add(cle); file.push(cle); }
                }
            }
        }
    }
    grilleSale = true; // redessin regroupé à la prochaine image (évite 10 redessins par seconde)
}

function renderGridToCanvas() {
    const data = overlayImgData.data;
    for (let i = 0; i < grid.length; i++) {
        const owner = grid[i]; const idx = i * 4;
        if (owner >= 0 && owner < FACTIONS.length) {
            const rgb = FACTIONS[owner].rgb;
            data[idx] = rgb[0]; data[idx + 1] = rgb[1]; data[idx + 2] = rgb[2]; data[idx + 3] = 200; 
        } else if (owner === -3) { // Terres irradiées
            data[idx] = 120; data[idx + 1] = 255; data[idx + 2] = 20; data[idx + 3] = 220; 
        } else { data[idx + 3] = 0; }
    }
    overlayCtx.putImageData(overlayImgData, 0, 0);
    if (overlayTexture) overlayTexture.needsUpdate = true;
}

// --- 6. GESTION DE L'IA (Avec Personnalités) ---
function spawnAllAIs() {
    ais = []; const isEmpire = (aiMode === 'smart_bots');
    for (let id = 1; id <= 10; id++) {
        const uv = getRandomLandUV(); const pos3D = get3DPosFromUV(uv.x, uv.y); const faction = FACTIONS[id];
        const personality = AI_PERSONALITIES[Math.floor(Math.random() * AI_PERSONALITIES.length)];

        const ai = {
            id: id, name: faction.name, hex: faction.hex, uv: uv, pos3D: pos3D,
            pop: isEmpire ? 3000 : 500, maxPop: isEmpire ? 10000 : 1500,
            gold: isEmpire ? 1500 : 500, territory: 0, alive: true, cityCount: 0,
            personality: personality
        };

        const geo = new THREE.OctahedronGeometry(0.18, 0); geo.scale(1, 1.8, 1);
        const mat = new THREE.MeshStandardMaterial({ color: faction.hex, roughness: 0.4, metalness: 0.1, emissive: faction.hex, emissiveIntensity: 0.35 });
        const mesh = new THREE.Mesh(geo, mat); mesh.position.copy(pos3D); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos3D.clone().normalize());
        window.gameScene.add(mesh); ai.mesh = mesh;
        entities.push({ type: 'capital', owner: 'ai_' + id, mesh: mesh, factionId: id });
        ais.push(ai); // avant la capitale : le compteur de territoire doit trouver l'IA

        claimPixel(Math.floor(uv.x * SIM_W), Math.floor((1 - uv.y) * SIM_H), id);
        if (isEmpire) expandFactionTerritory(id, 80);
    }
    renderGridToCanvas();
}

function updateAllAIs() {
    const isEmpire = (aiMode === 'smart_bots');
    ais.forEach(ai => {
        if (!ai.alive) return;
        
        let growthRate = isEmpire ? 0.08 : 0.04;
        if (ai.personality === 'economic') growthRate *= 1.2;
        
        ai.pop = Math.min(ai.maxPop, ai.pop + Math.max(2, Math.floor(ai.pop * growthRate)));
        ai.gold += Math.floor(ai.territory * (ai.personality === 'economic' ? 0.2 : 0.15)) + 2;

        let expandProb = isEmpire ? 0.6 : 0.35;
        if (ai.personality === 'expansionist') expandProb += 0.3;
        if (ai.personality === 'turtle') expandProb -= 0.15;

        if (Math.random() < expandProb && ai.pop > 100) {
            let troopsToSend = Math.floor(ai.pop * (Math.random() * 0.3 + 0.2));
            ai.pop -= troopsToSend;
            let pixels = Math.max(1, Math.floor(troopsToSend * 0.25));
            expandFactionTerritory(ai.id, pixels);
        }

        let cityGoldThreshold = ai.personality === 'turtle' ? 1000 : 1500;
        if (ai.gold >= cityGoldThreshold && Math.random() < 0.05) {
            ai.gold -= cityGoldThreshold;
            let frontiers = Array.from(frontierMap.get(ai.id) || []);
            if (frontiers.length > 0) {
                let randKey = frontiers[Math.floor(Math.random() * frontiers.length)];
                let [fx, fy] = randKey.split(',').map(Number);
                let pos = get3DPosFromUV(fx / SIM_W, 1 - (fy / SIM_H));
                
                const g = new THREE.CylinderGeometry(0.06, 0.1, 0.25, 6); const m = new THREE.MeshStandardMaterial({ color: ai.hex });
                const mesh = new THREE.Mesh(g, m); mesh.position.copy(pos); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
                window.gameScene.add(mesh); entities.push({ type: 'city', owner: 'ai_' + ai.id, mesh: mesh, factionId: ai.id });
                ai.cityCount++;
                updateMaxPop(ai.id);
            }
        }
    });
}

function eliminateFaction(defeatedAI, conquerorId) {
    if (!defeatedAI.alive) return;
    defeatedAI.alive = false;
    if (defeatedAI.mesh) window.gameScene.remove(defeatedAI.mesh);
    frontierMap.delete(defeatedAI.id);

    entities.forEach(ent => {
        if (ent.factionId === defeatedAI.id) {
            ent.factionId = conquerorId; ent.owner = conquerorId === 0 ? 'player' : 'ai_' + conquerorId;
            if (ent.mesh && ent.mesh.material) { ent.mesh.material.color.setHex(FACTIONS[conquerorId].hex); if (ent.mesh.material.emissive) ent.mesh.material.emissive.setHex(FACTIONS[conquerorId].hex); }
            if (ent.type === 'city') {
                if (conquerorId === 0) { playerStats.cityCount++; updateMaxPop(0); }
                else { const w = ais.find(a => a.id === conquerorId); if (w) { w.cityCount++; updateMaxPop(conquerorId); } }
            }
        }
    });

    const butin = defeatedAI.gold;
    if (conquerorId === 0) {
        playerStats.gold += butin;
        showFloatingText(`+${butin} Or`, defeatedAI.pos3D);
        updateHUD();
    } else {
        const vainqueur = ais.find(a => a.id === conquerorId);
        if (vainqueur) vainqueur.gold += butin;
    }

    // Victoire : toutes les nations IA sont tombées
    if (gameState === 'PLAYING' && playerStats.alive && ais.every(a => !a.alive)) {
        gameState = 'ENDED';
        setTimeout(() => alert('🏆 VICTOIRE : toutes les nations sont tombées !'), 60);
    }
}

// Une nation IA qui n'a plus aucune case tombe (ex. après une frappe nucléaire)
function verifierIAsSansTerritoire() {
    ais.forEach(ai => {
        if (ai.alive && ai.territory <= 0) {
            ai.alive = false;
            if (ai.mesh) window.gameScene.remove(ai.mesh);
            frontierMap.delete(ai.id);
        }
    });
    if (gameState === 'PLAYING' && playerStats.alive && ais.every(a => !a.alive)) {
        gameState = 'ENDED';
        setTimeout(() => alert('🏆 VICTOIRE : toutes les nations sont tombées !'), 60);
    }
}

function checkPlayerElimination() {
    if (playerStats.territory <= 0 && playerStats.alive && gameState === 'PLAYING') {
        playerStats.alive = false;
        gameState = 'ENDED';
        setTimeout(() => alert('💀 DÉFAITE : ta nation a été entièrement conquise !'), 60);
    }
}

// --- 7. CONTRÔLES SOURIS & TACTILE ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Coordonnées (-1..1) relatives au canvas 3D, et non à toute la fenêtre
function coordonneesEcran(clientX, clientY) {
    const r = renderer.domElement.getBoundingClientRect();
    return new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
}

// Point touché sur le globe sous l'écran (ou null)
function impactGlobe(clientX, clientY) {
    raycaster.setFromCamera(coordonneesEcran(clientX, clientY), window.gameCamera);
    const hits = raycaster.intersectObject(window.gameEarth);
    return (hits.length > 0 && hits[0].uv) ? hits[0] : null;
}

// Un tap = pointeur relâché près de l'endroit posé et assez vite.
// Sinon, faire tourner le globe déclencherait une action.
let pointeurDebut = null;
window.addEventListener('pointerdown', e => { pointeurDebut = { x: e.clientX, y: e.clientY, t: performance.now() }; });
function estUnTap(e) {
    if (!pointeurDebut) return false;
    const distance = Math.hypot(e.clientX - pointeurDebut.x, e.clientY - pointeurDebut.y);
    return distance < 12 && (performance.now() - pointeurDebut.t) < 500;
}

// Les interfaces (menus, réglages, barre du haut, retour au hub) ne doivent pas agir sur le globe
function estSurInterface(cible) {
    return !!(cible && cible.closest && cible.closest('.settings-btn-wrapper, #settings-modal, #ui-container, #action-menu, .overlay, .hub-link'));
}

window.addEventListener('pointerup', function(event) {
    if (estSurInterface(event.target) || !estUnTap(event)) return;
    if (gameState === 'SPAWNING') {
        const hit = impactGlobe(event.clientX, event.clientY);
        if (!hit) return;
        const gx = Math.floor(hit.uv.x * SIM_W), gy = Math.floor((1 - hit.uv.y) * SIM_H);
        if (!isWaterPixel(gx, gy)) setPlayerCapital(hit.uv, hit.point);
    } else if (gameState === 'PLAYING' && playerStats.alive && (event.pointerType === 'touch' || actionState === 'TARGETING_ICBM')) {
        // Sur téléphone il n'y a pas de clic droit : un tap ouvre le menu tactique
        dernierPointeur = 'tactile';
        ouvrirMenuTactique(event.clientX, event.clientY);
    }
});

window.addEventListener('dblclick', function(event) {
    event.preventDefault();
    if (gameState !== 'PLAYING' || !playerStats.alive || estSurInterface(event.target)) return;
    const hit = impactGlobe(event.clientX, event.clientY);
    if (hit) attaquerUV(hit.uv);
});

window.addEventListener('contextmenu', function(event) {
    event.preventDefault();
    dernierPointeur = 'souris';
    if (gameState !== 'PLAYING' || !playerStats.alive || estSurInterface(event.target)) return;
    ouvrirMenuTactique(event.clientX, event.clientY);
});

let dernierPointeur = 'souris'; // 'souris' (PC) ou 'tactile' : le menu ne se place pas de la même façon
// Menu tactique (clic droit ou tap) : silo, construction, ou attaque selon la case visée
function ouvrirMenuTactique(clientX, clientY) {
    // Une frappe nucléaire attend sa cible
    if (actionState === 'TARGETING_ICBM') {
        const silo = selectedEntity;
        const hit = impactGlobe(clientX, clientY);
        actionState = 'NORMAL';
        document.getElementById('game-phase-text').innerText = 'GUERRE GLOBALE';
        selectedEntity = null;
        if (hit && silo) launchMissile(silo, hit.point, hit.uv);
        else closeActionMenu();
        return;
    }

    // Seul un silo ouvre son propre menu ; la capitale et les villes ouvrent le menu de terrain
    raycaster.setFromCamera(coordonneesEcran(clientX, clientY), window.gameCamera);
    const silos = entities.filter(e => e.owner === 'player' && e.type === 'missile' && e.mesh);
    const contacts = raycaster.intersectObjects(silos.map(e => e.mesh));
    if (contacts.length > 0) {
        const silo = silos.find(e => e.mesh === contacts[0].object);
        if (silo) { openActionMenu(clientX, clientY, silo, null); return; }
    }

    // Sinon, la case visée
    const hit = impactGlobe(clientX, clientY);
    if (!hit) { closeActionMenu(); return; }
    buildTargetPosition = hit.point;
    buildTargetUV = hit.uv.clone();
    const gx = Math.floor(hit.uv.x * SIM_W), gy = Math.floor((1 - hit.uv.y) * SIM_H);
    const proprio = grid[gy * SIM_W + gx];
    let type = 'Ennemi';
    if (proprio === 0) type = 'Terre';
    else if (proprio === -2) type = 'Eau';
    else if (proprio === -3) type = 'Irradié';
    else if (proprio === -1) type = 'Neutre';
    openActionMenu(clientX, clientY, null, type);
}

// Envoie une part des troupes vers une case (attaque ou conquête de terre libre)
function attaquerUV(uv) {
    if (!uv || gameState !== 'PLAYING' || !playerStats.alive) return;
    const troupes = Math.floor(playerStats.pop * (troopPercentage / 100));
    if (troupes <= 0) return;
    const frontiere = frontierMap.get(0);
    if (!frontiere || frontiere.size === 0) {
        showFloatingText('Aucune frontière', get3DPosFromUV(uv.x, uv.y), '#ff007f');
        return;
    }
    playerStats.pop -= troupes;
    const pixels = Math.max(1, Math.floor(troupes * 0.25));
    expandFactionTerritory(0, pixels, { x: Math.floor(uv.x * SIM_W), y: Math.floor((1 - uv.y) * SIM_H) });
    updateHUD();
}

// Frappe nucléaire de l'IA (mode Empires) : interceptée par un anti-missile du joueur proche de la cible
function tenteFrappeIA() {
    if (gameState !== 'PLAYING' || aiMode !== 'smart_bots' || !playerStats.alive) return;
    const candidats = ais.filter(a => a.alive && a.gold >= 1500);
    if (candidats.length === 0 || Math.random() > 0.02) return; // environ une tentative toutes les 50 s
    let k = -1;
    for (let i = 0; i < 300 && k < 0; i++) {
        const essai = Math.floor(Math.random() * grid.length);
        if (grid[essai] === 0) k = essai;
    }
    if (k < 0) return;
    const ai = candidats[Math.floor(Math.random() * candidats.length)];
    ai.gold -= 1500;
    const uv = new THREE.Vector2((k % SIM_W + 0.5) / SIM_W, 1 - (Math.floor(k / SIM_W) + 0.5) / SIM_H);
    tirerMissileIA(ai, get3DPosFromUV(uv.x, uv.y), uv);
}

function tirerMissileIA(ai, cible3D, cibleUV) {
    const depart = ai.pos3D.clone();
    const milieu = depart.clone().add(cible3D).multiplyScalar(0.5).normalize().multiplyScalar(5 + depart.distanceTo(cible3D) * 0.5);
    const points = new THREE.QuadraticBezierCurve3(depart, milieu, cible3D).getPoints(60);
    const missile = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8), new THREE.MeshBasicMaterial({ color: 0xffaa00 }));
    missile.position.copy(depart);
    window.gameScene.add(missile);
    let i = 0;
    (function avance() {
        if (i < points.length) { missile.position.copy(points[i++]); requestAnimationFrame(avance); return; }
        window.gameScene.remove(missile);
        const bouclier = entities.find(e => e.type === 'anti_missile' && e.owner === 'player' && e.mesh.position.distanceTo(cible3D) < 1.2);
        if (bouclier) {
            window.gameScene.remove(bouclier.mesh);
            entities = entities.filter(e => e !== bouclier);
            showFloatingText('Interceptée !', cible3D, '#39ff14');
        } else {
            showFloatingText('Frappe nucléaire !', cible3D, '#ff007f');
            createExplosion(cible3D, cibleUV);
        }
    })();
}

// --- 8. MENUS & CONSTRUCTION ---
let buildTargetUV = null;
// Place le menu près du point touché (PC) ou centré sur le doigt (téléphone), sans sortir du cadre
function placerMenu(mouseX, mouseY) {
    const menu = document.getElementById('action-menu');
    const cadre = document.getElementById('game-container').getBoundingClientRect();
    const x = mouseX - cadre.left, y = mouseY - cadre.top; // le mode « Petit » n'occupe pas tout l'écran
    menu.style.display = 'flex';
    const w = menu.offsetWidth, h = menu.offsetHeight, W = cadre.width, H = cadre.height;
    if (dernierPointeur === 'souris') {
        // PC : à côté du curseur ; le menu change de côté s'il ne tient pas
        menu.style.transform = 'none';
        let gauche = x + 12, haut = y + 12;
        if (gauche + w > W - 4) gauche = x - 12 - w;
        if (haut + h > H - 4) haut = y - 12 - h;
        menu.style.left = Math.max(4, Math.min(gauche, W - w - 4)) + 'px';
        menu.style.top = Math.max(4, Math.min(haut, H - h - 4)) + 'px';
    } else {
        // Téléphone : centré sur le doigt, sans sortir de l'écran
        menu.style.transform = '';
        menu.style.left = Math.max(w / 2 + 4, Math.min(x, W - w / 2 - 4)) + 'px';
        menu.style.top = Math.max(h / 2 + 4, Math.min(y, H - h / 2 - 4)) + 'px';
    }
}

window.openActionMenu = function(mouseX, mouseY, entity = null, terrainType = null) {
    const menu = document.getElementById('action-menu');
    const header = document.getElementById('action-title');
    const subheader = document.getElementById('action-subtitle');
    const buildOptions = document.getElementById('build-options');
    const commandOptions = document.getElementById('command-options');
    const btnCity = document.getElementById('btn-city'), btnPort = document.getElementById('btn-port');
    const btnMissile = document.getElementById('btn-missile'), btnAnti = document.getElementById('btn-anti-missile');
    const btnAttack = document.getElementById('btn-attack');


    if (entity) {
        buildOptions.style.display = 'none';
        commandOptions.style.display = 'flex'; commandOptions.style.flexDirection = 'column';
        selectedEntity = entity;
        if (entity.type === 'missile') {
            header.innerText = '🚀 SILO NUCLÉAIRE'; header.style.color = '#ff007f';
            subheader.innerText = 'Touche la carte pour choisir la cible';
            document.getElementById('btn-launch-icbm').style.display = 'block';
            document.getElementById('btn-establish-route').style.display = 'none';
        } else {
            closeActionMenu();
        }
        if (menu.style.display !== 'none') placerMenu(mouseX, mouseY);
        return;
    }

    buildOptions.style.display = 'flex'; buildOptions.style.flexDirection = 'column';
    commandOptions.style.display = 'none';
    btnAttack.style.display = 'none';
    const construire = actif => { btnCity.disabled = !actif; btnMissile.disabled = !actif; btnAnti.disabled = !actif; };

    if (terrainType === 'Eau') {
        header.innerText = '🌊 ZONE MARITIME'; header.style.color = '#00f0ff'; subheader.innerText = 'Commerce océanique';
        construire(false); btnPort.disabled = false;
    } else if (terrainType === 'Irradié') {
        header.innerText = '☢️ TERRE IRRADIÉE'; header.style.color = '#b6ff00'; subheader.innerText = 'Rien ne peut être bâti ici';
        construire(false); btnPort.disabled = true;
    } else if (terrainType === 'Ennemi' || terrainType === 'Neutre') {
        header.innerText = terrainType === 'Neutre' ? '🌍 TERRE LIBRE' : '⚔️ TERRITOIRE ÉTRANGER';
        header.style.color = '#ff007f';
        subheader.innerText = terrainType === 'Neutre' ? 'Conquiers-la avec tes troupes' : 'Envoie tes troupes pour le conquérir';
        construire(false); btnPort.disabled = true;
        btnAttack.style.display = 'block';
        btnAttack.innerText = `⚔️ Envoyer ${troopPercentage}% des troupes`;
    } else {
        header.innerText = '⛰️ TON TERRITOIRE'; header.style.color = '#39ff14'; subheader.innerText = 'Construire des infrastructures';
        btnCity.innerText = '🏙️ Ville (+3000 Hab) (500 Or)';
        btnMissile.innerText = '🚀 Silo Nucléaire (1500 Or)';
        btnAnti.innerText = '🛡️ Anti-Missile (1500 Or)';
        construire(true); btnPort.disabled = true;
    }
    placerMenu(mouseX, mouseY);
};
window.closeActionMenu = function() {
    document.getElementById('action-menu').style.display = 'none';
    if (actionState === 'NORMAL') selectedEntity = null;
};

window.executeAction = function(action) {
    if (action === 'launch_icbm') {
        // Le silo reste sélectionné : on attend la cible sur la carte
        if (!selectedEntity) return;
        document.getElementById('action-menu').style.display = 'none';
        actionState = 'TARGETING_ICBM';
        document.getElementById('game-phase-text').innerText = 'CIBLE NUCLÉAIRE : touche la carte';
        return;
    }
    closeActionMenu();
    if (action === 'attack_here') { attaquerUV(buildTargetUV); return; }
    if (!buildTargetPosition) return;

    const type = action.replace('build_', '');
    const cout = { city: 500, port: 800, missile: 1500, anti_missile: 1500 }[type];
    if (cout === undefined) return;
    if (playerStats.gold < cout) { showFloatingText('Or insuffisant', buildTargetPosition, '#ff007f'); return; }
    playerStats.gold -= cout;

    let geometry, couleur = 0x00f0ff;
    if (type === 'city') {
        geometry = new THREE.CylinderGeometry(0.08, 0.12, 0.25, 6);
        playerStats.cityCount++; updateMaxPop(0);
    } else if (type === 'port') {
        geometry = new THREE.BoxGeometry(0.15, 0.05, 0.15);
    } else if (type === 'missile') {
        geometry = new THREE.CylinderGeometry(0.1, 0.1, 0.2, 8); couleur = 0xff007f;
    } else {
        geometry = new THREE.DodecahedronGeometry(0.15, 0); couleur = 0x39ff14;
    }

    const structure = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: couleur }));
    structure.position.copy(buildTargetPosition);
    structure.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), buildTargetPosition.clone().normalize());
    if (type === 'city' || type === 'missile') structure.translateY(0.1);
    window.gameScene.add(structure);
    entities.push({ type: type, owner: 'player', mesh: structure, factionId: 0 });
    updateHUD();
};

// --- 9. NAVIRES ET ANIMATIONS GLOBALES ---
function manageTradeRoutes() {
    let ports = entities.filter(e => e.type === 'port');
    if (ports.length >= 2 && Math.random() < 0.4) {
        let p1 = ports[Math.floor(Math.random() * ports.length)];
        let p2 = ports[Math.floor(Math.random() * ports.length)];
        if (p1 !== p2) spawnShip(p1, p2);
    }
}

function spawnShip(portA, portB) {
    let shipGeo = new THREE.BoxGeometry(0.06, 0.03, 0.12);
    let shipMat = new THREE.MeshStandardMaterial({ color: 0xffffff });
    let shipMesh = new THREE.Mesh(shipGeo, shipMat);
    shipMesh.position.copy(portA.mesh.position);
    window.gameScene.add(shipMesh);
    tradeShips.push({ mesh: shipMesh, start: portA.mesh.position.clone(), end: portB.mesh.position.clone(), progress: 0, owner: portA.owner });
}

function customAnimations() {
    requestAnimationFrame(customAnimations);
    if (grilleSale) { grilleSale = false; renderGridToCanvas(); }
    
    entities.forEach(ent => {
        if (ent.type === 'capital' && ent.mesh) ent.mesh.rotateY(0.02);
    });

    // Animation des bateaux
    for (let i = tradeShips.length - 1; i >= 0; i--) {
        let ship = tradeShips[i];
        ship.progress += 0.003; 
        if (ship.progress >= 1) {
            window.gameScene.remove(ship.mesh);
            if (ship.owner === 'player') { 
                playerStats.gold += 150; 
                showFloatingText("+150 Or", ship.end, '#00f0ff');
                updateHUD(); 
            }
            tradeShips.splice(i, 1);
        } else {
            let t = ship.progress; let u = 1 - t;
            let mid = ship.start.clone().lerp(ship.end, 0.5);
            mid.normalize().multiplyScalar(5.02);
            let pos = new THREE.Vector3(); pos.x = u*u*ship.start.x + 2*u*t*mid.x + t*t*ship.end.x; pos.y = u*u*ship.start.y + 2*u*t*mid.y + t*t*ship.end.y; pos.z = u*u*ship.start.z + 2*u*t*mid.z + t*t*ship.end.z; pos.normalize().multiplyScalar(5.01);
            
            let nextT = Math.min(1, t + 0.01); let nu = 1 - nextT;
            let nextPos = new THREE.Vector3(); nextPos.x = nu*nu*ship.start.x + 2*nu*nextT*mid.x + nextT*nextT*ship.end.x; nextPos.y = nu*nu*ship.start.y + 2*nu*nextT*mid.y + nextT*nextT*ship.end.y; nextPos.z = nu*nu*ship.start.z + 2*nu*nextT*mid.z + nextT*nextT*ship.end.z; nextPos.normalize().multiplyScalar(5.01);
            
            ship.mesh.position.copy(pos); ship.mesh.lookAt(nextPos);
        }
    }

    // Animation des particules d'explosion
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.mesh.position.add(p.velocity);
        p.life -= 0.02;
        p.mesh.material.opacity = p.life;
        if (p.life <= 0) {
            window.gameScene.remove(p.mesh);
            particles.splice(i, 1);
        }
    }
}
customAnimations();

// --- 10. ARMES NUCLÉAIRES & IRRADIATION ---
window.updateTroopVal = function(val) { troopPercentage = val; let elem = document.getElementById('troop-val'); if(elem) elem.innerText = val + "%"; }

function launchMissile(siloEntity, targetPos, targetUV) {
    window.gameScene.remove(siloEntity.mesh);
    entities = entities.filter(e => e !== siloEntity);

    const missileGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8); const missileMat = new THREE.MeshBasicMaterial({ color: 0xff0000 }); const missile = new THREE.Mesh(missileGeo, missileMat);
    missile.position.copy(siloEntity.mesh.position); window.gameScene.add(missile);
    
    const start = siloEntity.mesh.position.clone(); const end = targetPos.clone();
    const midPoint = start.clone().add(end).multiplyScalar(0.5); 
    midPoint.normalize().multiplyScalar(5 + start.distanceTo(end) * 0.5);
    
    const curve = new THREE.QuadraticBezierCurve3(start, midPoint, end); const points = curve.getPoints(60); 
    let index = 0;
    function animateMissile() {
        if (index < points.length) {
            missile.position.copy(points[index]); if(index < points.length - 1) missile.lookAt(points[index+1]);
            missile.rotateX(Math.PI / 2); index++; requestAnimationFrame(animateMissile);
        } else { 
            window.gameScene.remove(missile); createExplosion(end, targetUV); 
        }
    } animateMissile();
}

function createExplosion(pos, uv) {
    // SCREEN SHAKE
    if (window.gameCamera) window.shakeIntensity = 0.5;

    // SYSTÈME DE PARTICULES (Remplace la sphère)
    for(let i=0; i<30; i++) {
        let geo = new THREE.SphereGeometry(Math.random() * 0.1 + 0.05, 4, 4);
        let mat = new THREE.MeshBasicMaterial({ color: 0x88ff00, transparent: true, opacity: 1 });
        let mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(pos);
        
        let velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.2,
            (Math.random() - 0.5) * 0.2
        );
        // Pousse les particules vers l'extérieur de la planète
        velocity.add(pos.clone().normalize().multiplyScalar(0.1));

        window.gameScene.add(mesh);
        particles.push({ mesh: mesh, velocity: velocity, life: 1.0 });
    }

    let cx = Math.floor(uv.x * SIM_W); let cy = Math.floor((1 - uv.y) * SIM_H); let nRadius = 12;
    for(let y = cy - nRadius; y <= cy + nRadius; y++) {
        for(let x = cx - nRadius; x <= cx + nRadius; x++) {
            if(x >= 0 && x < SIM_W && y >= 0 && y < SIM_H) {
                if((x - cx)**2 + (y - cy)**2 <= nRadius**2) {
                    let idx = y * SIM_W + x; let oldOwner = grid[idx];
                    if (oldOwner !== -2) { 
                        if (oldOwner >= 0) {
                            if (oldOwner === 0) { playerStats.territory = Math.max(0, playerStats.territory - 1); updateMaxPop(0); }
                            else { let ai = ais.find(a => a.id === oldOwner); if(ai) { ai.territory = Math.max(0, ai.territory - 1); updateMaxPop(oldOwner); } }
                        }
                        grid[idx] = -3; 
                    }
                }
            }
        }
    }
    renderGridToCanvas();
    entities = entities.filter(ent => { if (ent.mesh.position.distanceTo(pos) < 0.8) { window.gameScene.remove(ent.mesh); return false; } return true; });
    verifierIAsSansTerritoire();
}

// iPhone (Safari) n'autorise pas le plein écran d'une page : on cache le bouton plutôt que de le laisser sans effet
if (!document.fullscreenEnabled) { const b = document.querySelector('button[onclick="toggleFullscreen()"]'); if (b) b.style.display = 'none'; }
