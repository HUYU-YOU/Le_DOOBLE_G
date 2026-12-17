// =========================================================
// 1. UI, PARAMÈTRES, ENGRENAGE & AUDIO
// =========================================================
let ytPlayer;
let isMuted = localStorage.getItem('isMuted') === 'true';
let sfxEnabled = localStorage.getItem('cyberspy_sfx') !== 'false';

let audioCtx;
try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) audioCtx = new AC();
} catch (e) {}

function playSfx(type) {
    if (!sfxEnabled || !audioCtx) return;
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const tone = (f1, f2, dur, wave = 'sine', vol = 0.08, delay = 0) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = wave;
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.setValueAtTime(f1, now + delay);
            osc.frequency.exponentialRampToValueAtTime(f2, now + delay + dur);
            gain.gain.setValueAtTime(0.001, now + delay);
            gain.gain.linearRampToValueAtTime(vol, now + delay + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
            osc.start(now + delay);
            osc.stop(now + delay + dur);
        };

        if (type === 'turn') {
            tone(520, 740, 0.12, 'sine', 0.09, 0);
            tone(740, 980, 0.14, 'sine', 0.09, 0.1);
        } else if (type === 'msg') {
            tone(420, 560, 0.08, 'sine', 0.06);
        } else if (type === 'vote') {
            tone(340, 480, 0.1, 'triangle', 0.08);
        } else if (type === 'elim') {
            tone(320, 120, 0.3, 'sawtooth', 0.08);
        } else if (type === 'win') {
            tone(523, 523, 0.12, 'triangle', 0.09, 0);
            tone(659, 659, 0.12, 'triangle', 0.09, 0.1);
            tone(784, 1046, 0.25, 'triangle', 0.1, 0.2);
        }
    } catch (e) {}
}

function setGameSize(size) {
    const container = document.getElementById('game-container');
    document.querySelectorAll('.btn-size').forEach(b => b.classList.remove('active'));
    container.classList.remove('size-classic', 'size-wide', 'size-full');

    if (size === 'classic') {
        container.classList.add('size-classic');
        document.getElementById('btn-sz-classic').classList.add('active');
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else if (size === 'wide') {
        container.classList.add('size-wide');
        document.getElementById('btn-sz-wide').classList.add('active');
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } else if (size === 'full') {
        container.classList.add('size-full');
        document.getElementById('btn-sz-full').classList.add('active');
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
        }
    }
}

document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.getElementById('game-container').classList.contains('size-full')) {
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
    setTimeout(() => {
        if (settingsBtnImg) settingsBtnImg.src = '../img/setting.png';
    }, 300);
}

function toggleSettings() {
    document.getElementById('settings-modal').classList.toggle('show');
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        document.getElementById('settings-modal').classList.remove('show');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const musicToggle = document.getElementById('music-toggle');
    if (musicToggle) musicToggle.checked = !isMuted;
    const sfxToggle = document.getElementById('sfx-toggle');
    if (sfxToggle) sfxToggle.checked = sfxEnabled;
    setGameSize('wide');
});

function onYouTubeIframeAPIReady() {
    ytPlayer = new YT.Player('youtube-audio', {
        height: '0', width: '0', videoId: '4RaguYU_SQI',
        playerVars: { autoplay: 1, controls: 0, showinfo: 0, autohide: 1, loop: 1, playlist: '4RaguYU_SQI' },
        events: { onReady: (e) => { if (isMuted) e.target.mute(); else e.target.unMute(); } }
    });
}

function toggleMusic() {
    isMuted = !document.getElementById('music-toggle').checked;
    localStorage.setItem('isMuted', isMuted);
    if (ytPlayer && ytPlayer.mute) {
        if (isMuted) ytPlayer.mute();
        else { ytPlayer.unMute(); ytPlayer.playVideo(); }
    }
}

function toggleSfx() {
    sfxEnabled = document.getElementById('sfx-toggle').checked;
    localStorage.setItem('cyberspy_sfx', sfxEnabled);
    if (sfxEnabled) playSfx('msg');
}


// =========================================================
// 2. MOTEUR DE JEU CYBER-SPY (PEERJS & UNDERCOVER)
// =========================================================
const ROLES = { CIVIL: 'Civil', UNDERCOVER: 'Undercover', GLITCH: 'Glitch' };
const GAME_PHASES = { LOBBY: 1, ROLE_REVEAL: 2, DESCRIPTION: 3, VOTING: 4, GLITCH_GUESS: 5, END: 6 };

let peer = null;
let myId = null;
let myPseudo = "Anonyme";
let hostId = null;
let hostConn = null; // Connexion directe côté client
let isHost = false;
let nextPlayerId = 1;
let usedPairIndices = new Set();
let phaseTimer = null;

let players = [];
let gameLogic = createEmptyGameLogic();

function createEmptyGameLogic() {
    return {
        phase: GAME_PHASES.LOBBY,
        currentPair: [],
        turnOrder: [],
        turnIndex: 0,
        civilWord: "",
        undercoverWord: "",
        roundNumber: 0,
        descRound: 1,
        maxDescRounds: 2,
        hasVoted: false,
        votesCast: 0,
        secretData: null
    };
}

const screens = document.querySelectorAll('.screen');
const loginErr = document.getElementById('login-error');
const chatArea = document.getElementById('chat-area');
const actionZone = document.getElementById('action-zone-container');
const actionTitle = document.getElementById('action-title');
const gameStatus = document.getElementById('game-status');
const chatInputArea = document.getElementById('chat-input-area');
const votingZone = document.getElementById('voting-zone');
const glitchZone = document.getElementById('glitch-guess-zone');

function showScreen(screenId) {
    screens.forEach(s => s.classList.remove('active-screen'));
    document.getElementById(screenId).classList.add('active-screen');
}

function setActionUI(title, msg, activeModule = null, blink = false) {
    actionTitle.innerText = title;
    gameStatus.innerText = msg;
    gameStatus.style.opacity = blink ? "0.65" : "1";

    chatInputArea.style.display = 'none';
    votingZone.style.display = 'none';
    glitchZone.style.display = 'none';

    const isInteractive = activeModule !== null;
    actionZone.classList.toggle('your-turn', isInteractive);

    if (activeModule === 'chat') chatInputArea.style.display = 'flex';
    if (activeModule === 'vote') votingZone.style.display = 'block';
    if (activeModule === 'glitch-block') glitchZone.style.display = 'flex';
}

function addChatMsg(senderStr, msg, type = 'player') {
    const msgEl = document.createElement('div');
    msgEl.classList.add('chat-msg');

    if (type === 'system') {
        const span = document.createElement('span');
        span.className = 'chat-system';
        span.textContent = msg;
        msgEl.appendChild(span);
    } else {
        const pSpan = document.createElement('span');
        pSpan.className = 'chat-player';
        pSpan.textContent = `${senderStr} : `;
        const tSpan = document.createElement('span');
        tSpan.className = 'chat-text';
        tSpan.textContent = msg;
        msgEl.appendChild(pSpan);
        msgEl.appendChild(tSpan);
    }
    chatArea.prepend(msgEl);
}

// Copie rapide du code de salon au clic
document.getElementById('my-id').addEventListener('click', () => {
    const code = document.getElementById('my-id').innerText.trim();
    if (!code || code === 'Génération...') return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => {
            const fb = document.getElementById('copy-feedback');
            fb.innerText = '✅ Code copié !';
            setTimeout(() => { fb.innerText = ''; }, 2000);
        }).catch(() => {});
    }
});

// Touche Entrée sur les champs de connexion
document.getElementById('player-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const code = document.getElementById('join-id').value.trim();
        document.getElementById(code ? 'btn-join' : 'btn-host').click();
    }
});
document.getElementById('join-id').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') document.getElementById('btn-join').click();
});

// --- INIT PEERJS ---
function initPeer(pseudo, callback, customId = null) {
    if (peer) {
        try { peer.destroy(); } catch (e) {}
        peer = null;
    }

    myPseudo = pseudo || "Agent_" + Math.floor(Math.random() * 1000);
    loginErr.innerText = "Connexion au réseau...";
    loginErr.style.color = "var(--cyan)";

    peer = customId ? new Peer(customId) : new Peer();

    peer.on('open', (id) => {
        myId = id;
        loginErr.innerText = "";
        callback(id);
    });

    peer.on('error', (err) => {
        console.error('Erreur PeerJS:', err.type);
        showScreen('screen-login');
        let friendlyMsg = "Erreur réseau.";
        if (err.type === 'peer-unavailable') friendlyMsg = "Partie introuvable. Vérifiez le code.";
        if (err.type === 'network') friendlyMsg = "Erreur de connexion internet.";
        if (err.type === 'unavailable-id') friendlyMsg = "Ce code est déjà pris, réessayez.";
        loginErr.innerText = friendlyMsg;
        loginErr.style.color = "var(--pink)";
    });

    peer.on('connection', (conn) => {
        if (isHost) handleHostIncomingConnection(conn);
        else conn.close();
    });
}

function broadcast(data) {
    if (!isHost) return;
    players.forEach(p => {
        if (p.conn && p.conn.open && p.peerId !== myId) p.conn.send(data);
    });
}

function sendTo(playerId, data) {
    const player = players.find(p => p.id === playerId);
    if (player && player.conn && player.conn.open) player.conn.send(data);
}

// --- CLIENT : REJOINDRE ---
document.getElementById('btn-join').addEventListener('click', () => {
    const pseudo = document.getElementById('player-name').value.trim();
    if (!pseudo) { loginErr.innerText = "Pseudo requis."; loginErr.style.color = "var(--pink)"; return; }
    const targetId = document.getElementById('join-id').value.trim().toUpperCase();
    if (!targetId) { loginErr.innerText = "Code de partie requis."; loginErr.style.color = "var(--pink)"; return; }

    initPeer(pseudo, () => {
        hostId = targetId;
        isHost = false;
        loginErr.innerText = "Accès à la salle...";
        loginErr.style.color = "var(--slime)";

        hostConn = peer.connect(targetId, { reliable: true });
        setupClientConnectionEvents(hostConn);
    });
});

function setupClientConnectionEvents(conn) {
    conn.on('open', () => {
        conn.send({ type: 'c_handshake', pseudo: myPseudo });
    });

    conn.on('data', (data) => {
        handleClientIncomingData(data, conn);
    });

    conn.on('close', () => {
        alert("La connexion avec l'hôte a été perdue.");
        location.reload();
    });
}

function handleClientIncomingData(data, conn) {
    switch (data.type) {
        case 's_handshake_ok':
            isHost = false;
            hostId = conn.peer;
            document.getElementById('my-id').innerText = hostId;
            showScreen('screen-lobby');
            document.getElementById('waiting-host-msg').style.display = 'block';
            break;

        case 's_lobby_update':
            updateLobbyUI(data.playerList);
            break;

        case 's_game_setup':
            players = data.playerList;
            gameLogic.turnOrder = data.turnOrder;
            gameLogic.maxDescRounds = data.maxDescRounds || 2;
            gameLogic.secretData = null;
            showScreen('screen-game');
            setupGameUI();
            gameLogic.phase = GAME_PHASES.ROLE_REVEAL;
            break;

        case 's_role_data':
            document.getElementById('secret-word').innerText = data.word;
            setActionUI("MOT REÇU", "Découvrez et mémorisez votre mot. L'enquête démarre dans quelques secondes...");
            playSfx('msg');
            break;

        case 's_start_descriptions':
            gameLogic.turnOrder = data.turnOrder;
            addChatMsg("SYSTÈME", `--- PHASE D'ENQUÊTE ${data.round} ---`, 'system');
            gameLogic.phase = GAME_PHASES.DESCRIPTION;
            gameLogic.turnIndex = 0;
            gameLogic.descRound = 1;
            updateGamePlayersListUI();
            checkIfMyTurnDesc();
            break;

        case 's_next_desc_round':
            gameLogic.turnIndex = 0;
            gameLogic.descRound = data.round;
            addChatMsg("SYSTÈME", `--- TOUR D'INDICES N°${data.round} ---`, 'system');
            updateGamePlayersListUI();
            checkIfMyTurnDesc();
            break;

        case 's_player_desc': {
            const speaker = players.find(p => p.id === data.playerId);
            if (speaker) {
                addChatMsg(speaker.pseudo, data.msg);
                playSfx('msg');
                gameLogic.turnIndex++;
                updateGamePlayersListUI();
            }
            checkIfMyTurnDesc();
            break;
        }

        case 's_start_voting':
            handleStartVoting(data.vokPlayerIds);
            break;

        case 's_vote_feed':
            addChatMsg("VOTE", `${data.voterPseudo} a voté contre ${data.targetPseudo}`, 'system');
            updateVoteProgressUI(data.votesCast, data.aliveCount);
            playSfx('vote');
            break;

        case 's_elimination_results':
            handleEliminationResults(data);
            break;

        case 's_glitch_last_chance':
            handleGlitchLastChance(data.glitchPlayerId);
            break;

        case 's_system_msg':
            addChatMsg("SYSTÈME", data.msg, 'system');
            break;

        case 's_game_over':
            handleGameOver(data);
            break;

        case 's_restart_game':
            resetToLobby();
            break;

        case 's_error':
            alert("Erreur: " + data.message);
            location.reload();
            break;
    }
}

// --- HÔTE : CRÉER ---
document.getElementById('btn-host').addEventListener('click', () => {
    const pseudo = document.getElementById('player-name').value.trim();
    if (!pseudo) { loginErr.innerText = "Pseudo requis."; loginErr.style.color = "var(--pink)"; return; }

    isHost = true;
    const roomId = 'SPY' + Math.floor(1000 + Math.random() * 9000);

    initPeer(pseudo, (id) => {
        hostId = id;
        nextPlayerId = 1;
        document.getElementById('my-id').innerText = id;
        showScreen('screen-lobby');
        document.getElementById('host-config').style.display = 'block';

        players = [{
            id: 0,
            peerId: id,
            pseudo: pseudo,
            conn: null,
            role: null,
            isAlive: true,
            hasVoted: false,
            votesReceived: 0
        }];
        updateLobbyUI(players);
    }, roomId);
});

function handleHostIncomingConnection(conn) {
    if (players.length >= 8) {
        conn.on('open', () => conn.send({ type: 's_error', message: 'La partie est pleine (Max 8).' }));
        setTimeout(() => conn.close(), 1000);
        return;
    }
    if (gameLogic.phase !== GAME_PHASES.LOBBY && gameLogic.phase !== GAME_PHASES.END) {
        conn.on('open', () => conn.send({ type: 's_error', message: 'La partie a déjà commencé.' }));
        setTimeout(() => conn.close(), 1000);
        return;
    }

    conn.on('data', (data) => {
        if (data.type === 'c_handshake') {
            const safePseudo = (data.pseudo || "").trim().slice(0, 12) || ("Agent_" + nextPlayerId);
            const newPlayer = {
                id: nextPlayerId++,
                peerId: conn.peer,
                pseudo: safePseudo,
                conn: conn,
                role: null,
                isAlive: true,
                hasVoted: false,
                votesReceived: 0
            };
            players.push(newPlayer);
            conn.send({ type: 's_handshake_ok' });
            sendLobbyUpdate();
            playSfx('msg');
        }

        if (gameLogic.phase === GAME_PHASES.DESCRIPTION && data.type === 'c_desc_msg') {
            handleClientDescription(conn.peer, data.msg);
        }

        if (gameLogic.phase === GAME_PHASES.VOTING && data.type === 'c_vote') {
            handleClientVote(conn.peer, data.targetPlayerId);
        }

        if (gameLogic.phase === GAME_PHASES.GLITCH_GUESS && data.type === 'c_glitch_guess') {
            handleGlitchGuessSubmit(conn.peer, data.guess);
        }
    });

    conn.on('close', () => {
        if (gameLogic.phase !== GAME_PHASES.LOBBY && gameLogic.phase !== GAME_PHASES.END) {
            broadcast({ type: 's_error', message: 'Un joueur a quitté la partie en cours.' });
            setTimeout(() => location.reload(), 1500);
        } else {
            players = players.filter(p => p.peerId !== conn.peer);
            sendLobbyUpdate();
        }
    });
}

function sendLobbyUpdate() {
    const lightList = players.map(p => ({ id: p.id, peerId: p.peerId, pseudo: p.pseudo, isHost: p.id === 0 }));
    updateLobbyUI(lightList);
    broadcast({ type: 's_lobby_update', playerList: lightList });

    if (isHost && players.length >= 3) {
        document.getElementById('btn-start').style.display = 'block';
        document.getElementById('min-players-msg').style.display = 'none';
    } else if (isHost) {
        document.getElementById('btn-start').style.display = 'none';
        document.getElementById('min-players-msg').style.display = 'block';
    }
}

function updateLobbyUI(playerList) {
    const countEl = document.getElementById('lobby-player-count');
    if (countEl) countEl.innerText = playerList.length;

    const container = document.getElementById('players-list-container');
    container.innerHTML = "";
    playerList.forEach(p => {
        const badge = document.createElement('span');
        badge.classList.add('player-badge');
        badge.textContent = p.pseudo + (p.isHost ? " 👑" : "");
        container.appendChild(badge);
    });
}

// --- LANCEMENT DE LA PARTIE ---
document.getElementById('btn-start').addEventListener('click', () => {
    if (!isHost || players.length < 3) return;
    if (typeof wordPairs === 'undefined' || wordPairs.length === 0) {
        alert("Erreur : le dictionnaire 'mots.js' n'est pas chargé.");
        return;
    }
    launchGameProtocol();
});

function pickUnusedPair() {
    if (usedPairIndices.size >= wordPairs.length) usedPairIndices.clear();
    let idx;
    do {
        idx = Math.floor(Math.random() * wordPairs.length);
    } while (usedPairIndices.has(idx));
    usedPairIndices.add(idx);
    return wordPairs[idx];
}

function launchGameProtocol() {
    clearTimeout(phaseTimer);
    gameLogic.roundNumber = 0;
    gameLogic.maxDescRounds = parseInt(document.getElementById('host-rounds-select').value, 10) || 2;

    const pairData = pickUnusedPair();
    const lang = document.getElementById('host-lang-select').value;
    const glitchSetting = document.getElementById('host-glitch-select').value;

    const pair = (lang === 'dual')
        ? [`${pairData.fr[0]} / ${pairData.en[0]}`, `${pairData.fr[1]} / ${pairData.en[1]}`]
        : pairData[lang];

    gameLogic.currentPair = pair;
    if (Math.random() > 0.5) {
        gameLogic.civilWord = pair[0];
        gameLogic.undercoverWord = pair[1];
    } else {
        gameLogic.civilWord = pair[1];
        gameLogic.undercoverWord = pair[0];
    }

    const n = players.length;
    const rolesDeck = [ROLES.UNDERCOVER];
    if (n >= 7) rolesDeck.push(ROLES.UNDERCOVER);

    const includeGlitch = (glitchSetting === 'auto' && n >= 5) || (glitchSetting === 'on' && n >= 4);
    if (includeGlitch) rolesDeck.push(ROLES.GLITCH);

    while (rolesDeck.length < n) rolesDeck.push(ROLES.CIVIL);

    for (let i = rolesDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [rolesDeck[i], rolesDeck[j]] = [rolesDeck[j], rolesDeck[i]];
    }

    players.forEach((p, i) => {
        p.role = rolesDeck[i];
        p.isAlive = true;
        p.hasVoted = false;
        p.votesReceived = 0;
    });

    // Ordre de parole aléatoire (évite que le Glitch commence en tout premier au tour 1)
    gameLogic.turnOrder = players.map(p => p.id);
    for (let i = gameLogic.turnOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [gameLogic.turnOrder[i], gameLogic.turnOrder[j]] = [gameLogic.turnOrder[j], gameLogic.turnOrder[i]];
    }
    const firstPlayer = players.find(p => p.id === gameLogic.turnOrder[0]);
    if (firstPlayer && firstPlayer.role === ROLES.GLITCH && gameLogic.turnOrder.length > 1) {
        [gameLogic.turnOrder[0], gameLogic.turnOrder[1]] = [gameLogic.turnOrder[1], gameLogic.turnOrder[0]];
    }

    gameLogic.phase = GAME_PHASES.ROLE_REVEAL;

    // Stocké UNIQUEMENT côté hôte jusqu'à la fin de la partie (anti-triche)
    const undercovers = players.filter(p => p.role === ROLES.UNDERCOVER).map(p => p.pseudo).join(', ');
    const glitch = players.filter(p => p.role === ROLES.GLITCH).map(p => p.pseudo).join(', ') || 'Aucun';
    gameLogic.secretData = {
        civilWord: gameLogic.civilWord,
        undercoverWord: gameLogic.undercoverWord,
        undercovers,
        glitch
    };

    const cleanPlayerList = players.map(p => ({ id: p.id, peerId: p.peerId, pseudo: p.pseudo, isAlive: true }));
    broadcast({
        type: 's_game_setup',
        playerList: cleanPlayerList,
        turnOrder: gameLogic.turnOrder,
        maxDescRounds: gameLogic.maxDescRounds
    });

    showScreen('screen-game');
    setupGameUI();

    let glitchMsg = "TU ES LE GLITCH ! Mêle-toi à la foule sans mot.";
    if (lang === 'en') glitchMsg = "YOU ARE THE GLITCH! Blend in with no word.";
    if (lang === 'dual') glitchMsg = "GLITCH : Mêle-toi à la foule / Blend in!";

    players.forEach(p => {
        let wordToSend = "";
        if (p.role === ROLES.CIVIL) wordToSend = gameLogic.civilWord;
        if (p.role === ROLES.UNDERCOVER) wordToSend = gameLogic.undercoverWord;
        if (p.role === ROLES.GLITCH) wordToSend = glitchMsg;

        if (p.id === 0) {
            document.getElementById('secret-word').innerText = wordToSend;
            setActionUI("MOT REÇU", "Découvrez et mémorisez votre mot. L'enquête démarre dans quelques secondes...");
        } else {
            sendTo(p.id, { type: 's_role_data', word: wordToSend });
        }
    });

    addChatMsg("SYSTÈME", "La partie a commencé ! Découvrez votre mot secret.", "system");
    phaseTimer = setTimeout(hostStartDescriptionPhase, 6000);
}

function setupGameUI() {
    chatArea.innerHTML = "";
    document.getElementById('game-player-rpc').innerText = `👤 ${myPseudo}`;
    document.getElementById('game-over-screen').style.display = 'none';
    document.getElementById('action-zone-container').style.display = 'block';
    document.getElementById('secret-word').innerText = "...";

    const revealBtn = document.getElementById('btn-reveal-role');
    revealBtn.style.display = 'block';
    revealBtn.innerText = "👁️ Découvrir mon mot secret";
    revealBtn.classList.remove('btn-cyan');
    revealBtn.classList.add('btn-pink');

    const roleDisplay = document.getElementById('role-display');
    roleDisplay.style.display = 'none';

    revealBtn.onclick = () => {
        if (roleDisplay.style.display === 'none') {
            roleDisplay.style.display = 'block';
            revealBtn.innerText = '🙈 Cacher mon mot secret';
            revealBtn.classList.remove('btn-pink');
            revealBtn.classList.add('btn-cyan');
        } else {
            roleDisplay.style.display = 'none';
            revealBtn.innerText = '👁️ Découvrir mon mot secret';
            revealBtn.classList.remove('btn-cyan');
            revealBtn.classList.add('btn-pink');
        }
    };

    updateGamePlayersListUI();
}

function updateGamePlayersListUI() {
    const listUI = document.getElementById('game-players-list');
    listUI.innerHTML = "";

    players.forEach(p => {
        const li = document.createElement('li');
        li.classList.add('player-item');

        const nameSpan = document.createElement('span');
        nameSpan.className = 'player-name';
        nameSpan.textContent = p.pseudo;

        const statusSpan = document.createElement('span');
        statusSpan.className = 'player-status';

        if (!p.isAlive) {
            li.classList.add('status-eliminated');
            statusSpan.textContent = 'ÉLIMINÉ';
        } else {
            statusSpan.textContent = 'En vie';
            if (gameLogic.phase === GAME_PHASES.DESCRIPTION) {
                const currentSpeakerId = gameLogic.turnOrder[gameLogic.turnIndex];
                if (p.id === currentSpeakerId) {
                    li.classList.add('is-speaking');
                    statusSpan.classList.add('status-speaking');
                    statusSpan.textContent = '💬 À SON TOUR';
                }
            }
        }

        li.appendChild(nameSpan);
        li.appendChild(statusSpan);
        listUI.appendChild(li);
    });
}

// --- PHASE D'INDICES ---
function hostStartDescriptionPhase() {
    gameLogic.phase = GAME_PHASES.DESCRIPTION;
    gameLogic.roundNumber++;
    gameLogic.turnIndex = 0;
    gameLogic.descRound = 1;

    gameLogic.turnOrder = gameLogic.turnOrder.filter(id => {
        const p = players.find(player => player.id === id);
        return p && p.isAlive;
    });

    broadcast({ type: 's_start_descriptions', round: gameLogic.roundNumber, turnOrder: gameLogic.turnOrder });
    addChatMsg("SYSTÈME", `--- PHASE D'ENQUÊTE ${gameLogic.roundNumber} ---`, 'system');
    updateGamePlayersListUI();
    checkIfMyTurnDesc();
}

function checkIfMyTurnDesc() {
    if (gameLogic.phase !== GAME_PHASES.DESCRIPTION) return;

    const currentSpeakerId = gameLogic.turnOrder[gameLogic.turnIndex];
    const myPlayerObj = players.find(p => p.peerId === myId);

    if (myPlayerObj && currentSpeakerId === myPlayerObj.id) {
        setActionUI("À VOTRE TOUR !", "Écrivez un mot indice en rapport avec votre mot secret.", "chat");
        playSfx('turn');
        setTimeout(() => {
            const input = document.getElementById('chat-input');
            if (input) input.focus();
        }, 80);
    } else {
        const speaker = players.find(p => p.id === currentSpeakerId);
        setActionUI("ENQUÊTE EN COURS", `En attente de l'indice de : ${speaker ? speaker.pseudo : "..."}`, null, true);
    }
}

document.getElementById('btn-send-desc').addEventListener('click', submitDescription);
document.getElementById('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitDescription();
});

function submitDescription() {
    if (gameLogic.phase !== GAME_PHASES.DESCRIPTION) return;
    const currentSpeakerId = gameLogic.turnOrder[gameLogic.turnIndex];
    const myPlayerObj = players.find(p => p.peerId === myId);
    if (!myPlayerObj || currentSpeakerId !== myPlayerObj.id) return;

    const input = document.getElementById('chat-input');
    const msg = input.value.trim().slice(0, 30);
    if (!msg) return;

    input.value = "";
    setActionUI("INDICE ENVOYÉ", "Attente du prochain joueur...", null);

    if (isHost) {
        handleClientDescription(myId, msg);
    } else if (hostConn && hostConn.open) {
        hostConn.send({ type: 'c_desc_msg', msg });
    }
}

function handleClientDescription(peerId, msg) {
    if (gameLogic.phase !== GAME_PHASES.DESCRIPTION) return;
    const speaker = players.find(p => p.peerId === peerId);
    const expectedSpeakerId = gameLogic.turnOrder[gameLogic.turnIndex];
    if (!speaker || speaker.id !== expectedSpeakerId) return;

    const cleanMsg = String(msg || "").trim().slice(0, 30);
    if (!cleanMsg) return;

    broadcast({ type: 's_player_desc', playerId: speaker.id, msg: cleanMsg });
    addChatMsg(speaker.pseudo, cleanMsg);
    playSfx('msg');
    hostAdvanceDescriptionTurn();
}

function hostAdvanceDescriptionTurn() {
    gameLogic.turnIndex++;
    updateGamePlayersListUI();

    if (gameLogic.turnIndex >= gameLogic.turnOrder.length) {
        gameLogic.descRound++;
        if (gameLogic.descRound > gameLogic.maxDescRounds) {
            gameLogic.phase = GAME_PHASES.VOTING;
            phaseTimer = setTimeout(hostStartVotingPhase, 1800);
        } else {
            gameLogic.turnIndex = 0;
            broadcast({ type: 's_next_desc_round', round: gameLogic.descRound });
            addChatMsg("SYSTÈME", `--- TOUR D'INDICES N°${gameLogic.descRound} ---`, 'system');
            updateGamePlayersListUI();
            checkIfMyTurnDesc();
        }
    } else {
        checkIfMyTurnDesc();
    }
}

// --- PHASE DE VOTE ---
function hostStartVotingPhase() {
    addChatMsg("SYSTÈME", "⚖️ La phase de vote est ouverte !", 'system');
    players.forEach(p => { p.votesReceived = 0; p.hasVoted = false; });
    gameLogic.votesCast = 0;

    const vokPlayerIds = players.filter(p => p.isAlive).map(p => p.id);
    broadcast({ type: 's_start_voting', vokPlayerIds });
    handleStartVoting(vokPlayerIds);
}

function updateVoteProgressUI(votesCast, aliveCount) {
    const el = document.getElementById('vote-progress');
    if (el) el.innerText = `Votes enregistrés : ${votesCast} / ${aliveCount}`;
}

function handleStartVoting(vokPlayerIds) {
    gameLogic.phase = GAME_PHASES.VOTING;
    gameLogic.hasVoted = false;
    updateVoteProgressUI(0, vokPlayerIds.length);

    const myPlayer = players.find(p => p.peerId === myId);
    if (!myPlayer || !myPlayer.isAlive) {
        setActionUI("VOTE EN COURS", "Vous êtes éliminé(e), observez le vote.");
        return;
    }

    setActionUI("PHASE DE VOTE ⚖️", "Démasquez l'intrus et votez contre lui !", "vote");
    playSfx('turn');

    const container = document.getElementById('vote-buttons-container');
    container.innerHTML = "";

    vokPlayerIds.forEach(id => {
        const p = players.find(player => player.id === id);
        if (p && p.peerId !== myId && p.isAlive) {
            const btn = document.createElement('button');
            btn.classList.add('vote-btn');
            btn.textContent = p.pseudo;
            btn.onclick = () => submitVote(p.id);
            container.appendChild(btn);
        }
    });
}

function submitVote(targetPlayerId) {
    if (gameLogic.phase !== GAME_PHASES.VOTING || gameLogic.hasVoted) return;
    gameLogic.hasVoted = true;
    setActionUI("VOTE ENREGISTRÉ", "En attente des autres agents...", null, true);

    if (isHost) {
        handleClientVote(myId, targetPlayerId);
    } else if (hostConn && hostConn.open) {
        hostConn.send({ type: 'c_vote', targetPlayerId });
    }
}

function handleClientVote(voterPeerId, targetPlayerId) {
    if (gameLogic.phase !== GAME_PHASES.VOTING) return;

    const voter = players.find(p => p.peerId === voterPeerId);
    const target = players.find(p => p.id === targetPlayerId);

    // Validation stricte côté hôte (anti double-vote)
    if (!voter || !target || !voter.isAlive || !target.isAlive || voter.hasVoted || voter.id === target.id) return;

    voter.hasVoted = true;
    target.votesReceived++;
    gameLogic.votesCast++;

    const aliveCount = players.filter(p => p.isAlive).length;
    broadcast({
        type: 's_vote_feed',
        voterPseudo: voter.pseudo,
        targetPseudo: target.pseudo,
        votesCast: gameLogic.votesCast,
        aliveCount
    });
    addChatMsg("VOTE", `${voter.pseudo} a voté contre ${target.pseudo}`, 'system');
    updateVoteProgressUI(gameLogic.votesCast, aliveCount);
    playSfx('vote');

    if (gameLogic.votesCast >= aliveCount) {
        phaseTimer = setTimeout(processVoteResolution, 800);
    }
}

function processVoteResolution() {
    let maxVotes = -1;
    let target = null;
    let equality = false;

    players.forEach(p => {
        if (p.isAlive) {
            if (p.votesReceived > maxVotes) {
                maxVotes = p.votesReceived;
                target = p;
                equality = false;
            } else if (p.votesReceived === maxVotes) {
                equality = true;
            }
        }
    });

    if (equality || !target) {
        const msg = "Égalité parfaite ! Personne n'est éliminé ce tour-ci.";
        addChatMsg("SYSTÈME", msg, 'system');
        broadcast({ type: 's_elimination_results', text: msg });
        setActionUI("ÉGALITÉ", msg);
        phaseTimer = setTimeout(hostStartDescriptionPhase, 3500);
        return;
    }

    target.isAlive = false;
    const roleLabel = target.role === ROLES.UNDERCOVER ? "Anomalie" : target.role;
    const resultText = `${target.pseudo} a été éliminé(e) (${maxVotes} votes). Rôle : ${roleLabel}.`;

    addChatMsg("SYSTÈME", resultText, 'system');
    playSfx('elim');

    broadcast({ type: 's_elimination_results', text: resultText, deadId: target.id });
    handleEliminationResults({ text: resultText, deadId: target.id });

    // Si le Glitch vient d'être éliminé, il a sa dernière chance de deviner le mot !
    if (target.role === ROLES.GLITCH) {
        phaseTimer = setTimeout(() => hostLaunchGlitchGuess(target), 2200);
        return;
    }

    checkWinConditionsAfterResolution();
}

function handleEliminationResults(data) {
    setActionUI("RÉSULTAT DU VOTE", data.text);
    if (data.deadId !== undefined) {
        const p = players.find(player => player.id === data.deadId);
        if (p) p.isAlive = false;
        playSfx('elim');
    }
    updateGamePlayersListUI();
}

function checkWinConditionsAfterResolution() {
    const alive = players.filter(p => p.isAlive);
    const aliveUndercovers = alive.filter(p => p.role === ROLES.UNDERCOVER);
    const aliveCivils = alive.filter(p => p.role === ROLES.CIVIL);
    const aliveGlitches = alive.filter(p => p.role === ROLES.GLITCH);

    // 1. Tous les intrus éliminés -> Victoire des Civils
    if (aliveUndercovers.length === 0 && aliveGlitches.length === 0) {
        hostGameOver('civils_win', "Tous les intrus ont été démasqués !");
        return;
    }

    // 2. Plus de Civils ou duel final avec un Undercover -> Victoire de l'Anomalie
    if (aliveUndercovers.length > 0 && (aliveCivils.length === 0 || (aliveGlitches.length === 0 && aliveUndercovers.length >= aliveCivils.length))) {
        hostGameOver('undercover_win', "L'Anomalie a dupé tous les agents !");
        return;
    }

    // 3. Duel final 1v1 avec le Glitch uniquement -> Victoire du Glitch
    if (aliveGlitches.length > 0 && aliveUndercovers.length === 0 && alive.length <= 2) {
        hostGameOver('glitch_win', "Le Glitch a survécu jusqu'au bout sans être démasqué !");
        return;
    }

    phaseTimer = setTimeout(hostStartDescriptionPhase, 3800);
}

// --- DERNIÈRE CHANCE DU GLITCH ---
function hostLaunchGlitchGuess(glitchPlayer) {
    gameLogic.phase = GAME_PHASES.GLITCH_GUESS;
    const msg = `⚡ ${glitchPlayer.pseudo} (Glitch) tente un piratage de la dernière chance !`;
    addChatMsg("SYSTÈME", msg, 'system');
    broadcast({ type: 's_system_msg', msg });
    broadcast({ type: 's_glitch_last_chance', glitchPlayerId: glitchPlayer.id });
    handleGlitchLastChance(glitchPlayer.id);
}

function handleGlitchLastChance(glitchPlayerId) {
    gameLogic.phase = GAME_PHASES.GLITCH_GUESS;
    const myPlayer = players.find(p => p.peerId === myId);

    if (myPlayer && myPlayer.id === glitchPlayerId) {
        setActionUI("⚡ DERNIÈRE CHANCE", "Vous êtes démasqué ! Devinez le mot des Civils pour voler la victoire !", "glitch-block");
        playSfx('turn');

        const input = document.getElementById('glitch-guess-input');
        const btn = document.getElementById('btn-glitch-submit');
        input.value = "";
        input.disabled = false;
        btn.disabled = false;
        setTimeout(() => input.focus(), 80);

        const sendGuess = () => {
            const guess = input.value.trim();
            if (!guess) return;
            input.disabled = true;
            btn.disabled = true;
            setActionUI("PIRATAGE EN COURS", "Vérification du mot...", null, true);

            if (isHost) handleGlitchGuessSubmit(myId, guess);
            else if (hostConn && hostConn.open) hostConn.send({ type: 'c_glitch_guess', guess });
        };

        btn.onclick = sendGuess;
        input.onkeydown = (e) => { if (e.key === 'Enter') sendGuess(); };
    } else {
        const glitchP = players.find(p => p.id === glitchPlayerId);
        setActionUI("TENTATIVE DE PIRATAGE", `Le Glitch (${glitchP ? glitchP.pseudo : '?'}) tente de deviner le mot des Civils...`, null, true);
    }
}

function normalizeWord(str) {
    return String(str || "")
        .toLowerCase()
        .trim()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, "")
        .replace(/\s+/g, " ");
}

function levenshtein(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
        for (let j = 1; j <= n; j++) {
            dp[i][j] = a[i - 1] === b[j - 1]
                ? dp[i - 1][j - 1]
                : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
        }
    }
    return dp[m][n];
}

function isGlitchGuessCorrect(guess, civilWord) {
    const normGuess = normalizeWord(guess);
    if (!normGuess) return false;

    // Gère le mode FR, EN et Bilingue ("MotFR / MotEN")
    const candidates = civilWord.split('/').map(part => normalizeWord(part)).filter(Boolean);
    return candidates.some(target => {
        if (normGuess === target) return true;
        if (target.length >= 4 && levenshtein(normGuess, target) <= 1) return true;
        return false;
    });
}

function handleGlitchGuessSubmit(peerId, guess) {
    if (gameLogic.phase !== GAME_PHASES.GLITCH_GUESS) return;
    const sender = players.find(p => p.peerId === peerId);
    if (!sender || sender.role !== ROLES.GLITCH) return;

    if (isGlitchGuessCorrect(guess, gameLogic.civilWord)) {
        hostGameOver('glitch_win', `Le Glitch a trouvé le mot ("${gameLogic.civilWord}") et vole la victoire !`);
    } else {
        const failMsg = `❌ Le Glitch a proposé "${guess}" et s'est trompé !`;
        addChatMsg("SYSTÈME", failMsg, 'system');
        broadcast({ type: 's_system_msg', msg: failMsg });
        checkWinConditionsAfterResolution();
    }
}

// --- FIN DE PARTIE & REJOUER ---
function hostGameOver(type, reason) {
    clearTimeout(phaseTimer);
    gameLogic.phase = GAME_PHASES.END;

    const winnerTitle = type === 'civils_win'
        ? "🎉 VICTOIRE DES CIVILS"
        : type === 'undercover_win'
            ? "🕵️ VICTOIRE DE L'ANOMALIE"
            : "⚡ VICTOIRE DU GLITCH";

    const payload = {
        type: 's_game_over',
        winner: winnerTitle,
        desc: reason,
        secretData: gameLogic.secretData
    };
    broadcast(payload);
    handleGameOver(payload);
}

function handleGameOver(data) {
    document.getElementById('action-zone-container').style.display = 'none';
    const goScreen = document.getElementById('game-over-screen');
    goScreen.style.display = 'block';
    document.getElementById('winner-text').innerText = data.winner;
    document.getElementById('winner-desc').innerText = data.desc;
    playSfx('win');

    const secret = data.secretData || gameLogic.secretData;
    if (secret) {
        document.getElementById('end-civil').innerText = secret.civilWord;
        document.getElementById('end-undercover').innerText = secret.undercoverWord;
        document.getElementById('end-undercover-names').innerText = secret.undercovers;

        if (secret.glitch && secret.glitch !== 'Aucun') {
            document.getElementById('end-glitch-row').style.display = 'block';
            document.getElementById('end-glitch-name').innerText = secret.glitch;
        } else {
            document.getElementById('end-glitch-row').style.display = 'none';
        }
    }

    const restartBtn = document.getElementById('btn-restart');
    const waitingMsg = document.getElementById('waiting-restart-msg');

    if (isHost) {
        restartBtn.style.display = 'inline-block';
        waitingMsg.style.display = 'none';
        restartBtn.onclick = () => {
            broadcast({ type: 's_restart_game' });
            resetToLobby();
        };
    } else {
        restartBtn.style.display = 'none';
        waitingMsg.style.display = 'block';
    }
}

function resetToLobby() {
    clearTimeout(phaseTimer);
    gameLogic = createEmptyGameLogic();

    players.forEach(p => {
        p.isAlive = true;
        p.role = null;
        p.hasVoted = false;
        p.votesReceived = 0;
    });

    chatArea.innerHTML = "";
    document.getElementById('secret-word').innerText = "...";
    showScreen('screen-lobby');

    if (isHost) {
        sendLobbyUpdate();
    } else {
        document.getElementById('waiting-host-msg').style.display = 'block';
    }
}
