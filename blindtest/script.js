// ==========================================
// GESTION DES PARAMÈTRES ET DE LA LANGUE
// ==========================================
let currentLang = 'FR';
let currentVolume = 1;

function toggleSettings() {
    const modal = document.getElementById('settings-modal');
    modal.classList.toggle('show');
}

function changeLanguage(lang) {
    currentLang = lang;
    document.getElementById('btn-lang-fr').classList.remove('active');
    document.getElementById('btn-lang-en').classList.remove('active');

    const hubImg = document.getElementById('hub-img');
    const playlistTitle = document.getElementById('playlist-title');
    const lobbyCount = document.getElementById('lobby-count');
    const count = Object.keys(scores).length;

    if (lang === 'FR') {
        document.getElementById('btn-lang-fr').classList.add('active');
        hubImg.src = '../img/retourhub.png';

        if (playlistTitle) playlistTitle.innerText = "SÉLECTION DE LA PLAYLIST";
        if (lobbyCount) lobbyCount.innerText = `${count} joueur(s) dans le salon`;
        document.getElementById('btn-replay').innerText = "Rejouer une partie";
        document.getElementById('btn-close-settings').innerText = "Fermer";
        document.getElementById('btn-send').innerText = "ENVOYER";

        document.getElementById('net-title').innerText = "RÉSEAU";
        document.getElementById('net-pseudo-label').innerText = "VOTRE PSEUDO :";
        document.getElementById('player-name-input').placeholder = "EX: CYBERSLIME";
        document.getElementById('net-create-title').innerText = "CRÉER UN SALON";
        document.getElementById('net-code-label').innerText = "Code de votre salon :";
        document.getElementById('btn-host').innerText = "1. GÉNÉRER LE CODE";
        document.getElementById('btn-start-host').innerText = "2. CONFIGURER ➔";
        document.getElementById('net-join-title').innerText = "REJOINDRE";
        document.getElementById('join-id').placeholder = "Code de l'hôte...";
        document.getElementById('btn-join').innerText = "INFILTRER";
        document.getElementById('btn-back').innerText = "RETOUR";
        document.getElementById('wait-title').innerText = "CONNEXION ÉTABLIE";
        document.getElementById('waiting-text').innerText = "En attente du lancement par l'hôte...";
        document.getElementById('loading-text').innerText = "Génération en cours...";

        if (currentCategory === 'ANIME') document.getElementById('guess-input').placeholder = "Nom de l'anime (ex: SNK...)";
        else if (currentCategory === 'FILMS') document.getElementById('guess-input').placeholder = "Nom du film (ex: Interstellar...)";
        else if (currentCategory === 'DISNEY') document.getElementById('guess-input').placeholder = "Nom du Disney (ex: Le Roi Lion...)";
        else document.getElementById('guess-input').placeholder = "Tapez l'artiste ou le titre ici...";

    } else {
        document.getElementById('btn-lang-en').classList.add('active');
        hubImg.src = '../img/returbhub.png';

        if (playlistTitle) playlistTitle.innerText = "PLAYLIST SELECTION";
        if (lobbyCount) lobbyCount.innerText = `${count} player(s) in lobby`;
        document.getElementById('btn-replay').innerText = "Play Again";
        document.getElementById('btn-close-settings').innerText = "Close";
        document.getElementById('btn-send').innerText = "SEND";

        document.getElementById('net-title').innerText = "NETWORK";
        document.getElementById('net-pseudo-label').innerText = "YOUR NICKNAME :";
        document.getElementById('player-name-input').placeholder = "E.g.: CYBERSLIME";
        document.getElementById('net-create-title').innerText = "CREATE A ROOM";
        document.getElementById('net-code-label').innerText = "Your room code :";
        document.getElementById('btn-host').innerText = "1. GENERATE CODE";
        document.getElementById('btn-start-host').innerText = "2. SETUP ➔";
        document.getElementById('net-join-title').innerText = "JOIN ROOM";
        document.getElementById('join-id').placeholder = "Host code...";
        document.getElementById('btn-join').innerText = "JOIN GAME";
        document.getElementById('btn-back').innerText = "BACK";
        document.getElementById('wait-title').innerText = "CONNECTION ESTABLISHED";
        document.getElementById('waiting-text').innerText = "Waiting for host to start...";
        document.getElementById('loading-text').innerText = "Generating tracks...";

        if (currentCategory === 'ANIME') document.getElementById('guess-input').placeholder = "Anime name (e.g., AOT...)";
        else if (currentCategory === 'FILMS') document.getElementById('guess-input').placeholder = "Movie name (e.g., Inception...)";
        else if (currentCategory === 'DISNEY') document.getElementById('guess-input').placeholder = "Disney movie (e.g., Lion King...)";
        else document.getElementById('guess-input').placeholder = "Type artist or title here...";
    }
}

function setGameVolume(val) {
    currentVolume = parseFloat(val);
    audioPlayer.volume = currentVolume;
}

// ==========================================
// CONFIGURATION PEERJS & ÉTAT DU JEU
// ==========================================
const peerConfig = {
    debug: 2,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' }
        ]
    }
};

let gameMode = 'solo';
let currentCategory = 'RAP';
let myPid = 1;
let myName = "Solo";

let peer = null;
let conns = [];
let nextPid = 2;
let scores = { 1: 0 };
let playerNames = { 1: "Solo" };
let playerColors = ['#00f0ff', '#ff007f', '#f1c40f', '#39ff14', '#ff8800', '#b800ff', '#00ffaa', '#ff0000'];

let playlist = [];
let currentTrackIndex = -1;
let currentTrack = null;
let audioPlayer = new Audio();

let state = { artistFoundBy: [], titleFoundBy: [], animeFoundBy: [], filmFoundBy: [], disneyFoundBy: [], timeLeft: 20 };
let roundInterval = null;
let isRoundActive = false;
let fadeInterval = null;
let isFading = false;

const chatMsgs = document.getElementById('chat-messages');
const guessInput = document.getElementById('guess-input');
const timerBox = document.getElementById('timer-box');
const boxArtist = document.getElementById('box-artist');
const boxTitle = document.getElementById('box-title');
const boxAnime = document.getElementById('box-anime');

window.addEventListener('DOMContentLoaded', () => {
    updateScoreUI();
});

guessInput.addEventListener("keypress", function(event) {
    if (event.key === "Enter") {
        event.preventDefault();
        submitGuess();
    }
});

function getPlayerColor(pid) {
    return playerColors[(Number(pid) - 1) % playerColors.length];
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function openMenu(mode) {
    gameMode = mode;
    if (mode === 'solo') {
        myName = "Solo";
        playerNames = { 1: "Solo" };
        scores = { 1: 0 };
        document.getElementById('network-menu').style.display = 'none';
        document.getElementById('category-menu').style.display = 'flex';
        document.getElementById('btn-multi-toggle').style.display = 'block';
        updateScoreUI();
    } else {
        document.getElementById('category-menu').style.display = 'none';
        document.getElementById('network-menu').style.display = 'flex';
        document.getElementById('my-id').innerText = "...";
        document.getElementById('btn-host').style.display = 'inline-block';
        document.getElementById('btn-start-host').style.display = 'none';
        document.getElementById('conn-status').innerText = "";
    }
}

function setupUIForCategory(cat) {
    currentCategory = cat;
    if (cat === 'ANIME' || cat === 'FILMS' || cat === 'DISNEY') {
        boxArtist.style.display = 'none';
        boxTitle.style.display = 'none';
        boxAnime.style.display = 'block';
        if (cat === 'ANIME') {
            guessInput.placeholder = currentLang === 'FR' ? "Nom de l'anime (ex: SNK...)" : "Anime name (e.g., AOT...)";
            boxAnime.innerText = "📺 ANIME : ? ? ?";
        } else if (cat === 'FILMS') {
            guessInput.placeholder = currentLang === 'FR' ? "Nom du film (ex: Interstellar...)" : "Movie name (e.g., Inception...)";
            boxAnime.innerText = "🎬 FILM : ? ? ?";
        } else if (cat === 'DISNEY') {
            guessInput.placeholder = currentLang === 'FR' ? "Nom du Disney (ex: Le Roi Lion...)" : "Disney movie (e.g., Lion King...)";
            boxAnime.innerText = "🏰 DISNEY : ? ? ?";
        }
    } else {
        boxAnime.style.display = 'none';
        boxArtist.style.display = 'block';
        boxTitle.style.display = 'block';
        guessInput.placeholder = currentLang === 'FR' ? "Tapez l'artiste ou le titre ici..." : "Type artist or title here...";
    }
}

// ==========================================
// GESTION RÉSEAU (PEERJS)
// ==========================================
function hostGame(retryCount = 0) {
    const status = document.getElementById('conn-status');

    if (typeof Peer === 'undefined') {
        status.style.color = "var(--p2)";
        status.innerText = currentLang === 'FR'
            ? "Erreur : Librairie PeerJS non chargée (vérifiez votre connexion internet)."
            : "Error: PeerJS library failed to load (check your internet connection).";
        return;
    }

    const pseudoInput = document.getElementById('player-name-input').value.trim();
    myName = pseudoInput ? pseudoInput : "Host";
    playerNames = { 1: myName };
    scores = { 1: 0 };
    conns = [];
    nextPid = 2;

    status.style.color = "var(--p1)";
    status.innerText = currentLang === 'FR' ? "Création du serveur..." : "Creating server...";

    const code = 'BLD' + Math.floor(1000 + Math.random() * 9000);

    if (peer) {
        try { peer.destroy(); } catch (e) {}
    }

    peer = new Peer(code, peerConfig);

    peer.on('open', id => {
        document.getElementById('my-id').innerText = id;
        try {
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(id).catch(() => {});
            }
        } catch (e) {}

        status.style.color = "var(--sys)";
        status.innerText = currentLang === 'FR' ? "Serveur prêt ! (Code copié)" : "Server Ready! (Code copied)";

        document.getElementById('btn-host').style.display = 'none';
        document.getElementById('btn-start-host').style.display = 'inline-block';

        gameMode = 'host';
        myPid = 1;
        updateLobbyCount();
    });

    peer.on('connection', c => {
        c.on('open', () => {
            console.log("Nouvelle connexion entrante :", c.peer);
        });

        c.on('data', data => {
            if (!data || typeof data !== 'object') return;

            if (data.type === 'join') {
                const newPid = nextPid++;
                c.pid = newPid;
                scores[newPid] = 0;
                playerNames[newPid] = (data.name || `Joueur ${newPid}`).substring(0, 15);
                conns.push(c);

                const totalPlayers = Object.keys(scores).length;
                status.style.color = "var(--sys)";
                status.innerText = currentLang === 'FR'
                    ? `${totalPlayers} joueur(s) connectés !`
                    : `${totalPlayers} player(s) connected!`;
                updateLobbyCount();

                c.send({
                    type: 'init',
                    pid: newPid,
                    playerNames: playerNames,
                    scores: scores,
                    category: currentCategory
                });

                const msg = currentLang === 'FR'
                    ? `${playerNames[newPid]} a rejoint la partie !`
                    : `${playerNames[newPid]} joined the game!`;
                broadcast({ type: 'sys', msg: msg, playerNames: playerNames, scores: scores });
                displaySys(msg);
                updateScoreUI();
            }

            if (data.type === 'guess' && c.pid) {
                processGuess(data.text, c.pid);
            }
        });

        c.on('close', () => {
            if (!c.pid) return;
            const leftName = playerNames[c.pid] || `Joueur ${c.pid}`;
            conns = conns.filter(conn => conn !== c);
            delete scores[c.pid];
            delete playerNames[c.pid];

            const msg = currentLang === 'FR'
                ? `⚠️ ${leftName} s'est déconnecté.`
                : `⚠️ ${leftName} disconnected.`;
            displaySys(msg);
            updateScoreUI();
            updateLobbyCount();
            broadcast({ type: 'sys', msg: msg, playerNames: playerNames, scores: scores });
        });

        c.on('error', err => {
            console.error("Erreur connexion client :", err);
            conns = conns.filter(conn => conn !== c);
        });
    });

    peer.on('error', err => {
        console.error("Erreur PeerJS (Host) :", err);
        if (err.type === 'unavailable-id' && retryCount < 3) {
            hostGame(retryCount + 1);
            return;
        }
        status.style.color = "var(--p2)";
        status.innerText = currentLang === 'FR'
            ? `Erreur serveur (${err.type}). Réessayez.`
            : `Server error (${err.type}). Try again.`;
    });
}

function updateLobbyCount() {
    const count = Object.keys(scores).length;
    const el = document.getElementById('lobby-count');
    if (el) {
        el.innerText = currentLang === 'FR'
            ? `${count} joueur(s) dans le salon`
            : `${count} player(s) in lobby`;
    }
}

function goToLobby() {
    document.getElementById('network-menu').style.display = 'none';
    document.getElementById('category-menu').style.display = 'flex';
    document.getElementById('btn-multi-toggle').style.display = 'none';
    document.getElementById('lobby-count').style.display = 'block';
    document.getElementById('game-container').classList.remove('playing');
    updateLobbyCount();
    updateScoreUI();
}

function joinGame() {
    const status = document.getElementById('conn-status');

    if (typeof Peer === 'undefined') {
        status.style.color = "var(--p2)";
        status.innerText = currentLang === 'FR'
            ? "Erreur : Librairie PeerJS non chargée."
            : "Error: PeerJS library not loaded.";
        return;
    }

    const id = document.getElementById('join-id').value.trim().toUpperCase();
    const pseudoInput = document.getElementById('player-name-input').value.trim();
    myName = pseudoInput ? pseudoInput : "Guest";

    if (!id) {
        status.style.color = "var(--p2)";
        status.innerText = currentLang === 'FR' ? "Entrez un code de salon." : "Enter a room code.";
        return;
    }

    status.style.color = "var(--p1)";
    status.innerText = currentLang === 'FR' ? "Connexion à l'hôte..." : "Connecting to host...";

    if (peer) {
        try { peer.destroy(); } catch (e) {}
    }

    let connected = false;
    const connTimeout = setTimeout(() => {
        if (!connected) {
            status.style.color = "var(--p2)";
            status.innerText = currentLang === 'FR'
                ? "Délai dépassé : salon introuvable ou bloqué par le réseau."
                : "Timeout: room not found or blocked by network.";
            if (peer) {
                try { peer.destroy(); } catch (e) {}
            }
        }
    }, 10000);

    peer = new Peer(peerConfig);

    peer.on('open', () => {
        const conn = peer.connect(id, { reliable: true });
        gameMode = 'client';

        conn.on('open', () => {
            connected = true;
            clearTimeout(connTimeout);
            conns = [conn];
            conn.send({ type: 'join', name: myName });

            document.getElementById('network-menu').style.display = 'none';
            document.getElementById('waiting-menu').style.display = 'flex';
        });

        conn.on('data', data => {
            if (!data || typeof data !== 'object') return;

            if (data.type === 'init') {
                myPid = data.pid;
                playerNames = data.playerNames;
                scores = data.scores;
                updateScoreUI();
            }
            if (data.type === 'chat') {
                displayChat(data.msg, data.pid);
            }
            if (data.type === 'sys') {
                if (data.playerNames) playerNames = data.playerNames;
                if (data.scores) scores = data.scores;
                displaySys(data.msg);
                updateScoreUI();
            }
            if (data.type === 'start_game') {
                setupUIForCategory(data.category);
                document.getElementById('waiting-text').innerText = currentLang === 'FR'
                    ? `Playlist ${data.category} sélectionnée ! Chargement des musiques...`
                    : `Playlist ${data.category} selected! Loading tracks...`;
            }
            if (data.type === 'start_round') {
                clientStartRound(data.track, data.round, data.totalRounds || 10);
            }
            if (data.type === 'update_state') {
                if (data.stateData.playerNames) playerNames = data.stateData.playerNames;
                clientUpdateState(data.stateData);
            }
            if (data.type === 'end_round') {
                clientEndRound(data.track);
            }
            if (data.type === 'end_game') {
                showEndScreen(data.scores);
            }
        });

        conn.on('close', () => {
            clearTimeout(connTimeout);
            audioPlayer.pause();
            clearInterval(roundInterval);
            clearInterval(fadeInterval);
            alert(currentLang === 'FR'
                ? "L'hôte s'est déconnecté. Retour au menu principal."
                : "The host has disconnected. Returning to main menu.");
            location.reload();
        });

        conn.on('error', err => {
            console.error("Erreur connexion client :", err);
            clearTimeout(connTimeout);
            status.style.color = "var(--p2)";
            status.innerText = currentLang === 'FR' ? "Échec de connexion." : "Connection failed.";
        });
    });

    peer.on('error', err => {
        console.error("Erreur PeerJS (Client) :", err);
        clearTimeout(connTimeout);
        status.style.color = "var(--p2)";
        if (err.type === 'peer-unavailable') {
            status.innerText = currentLang === 'FR'
                ? "Code introuvable ! Vérifiez le code de l'hôte."
                : "Room code not found! Check the host code.";
        } else {
            status.innerText = currentLang === 'FR'
                ? `Erreur réseau (${err.type}).`
                : `Network error (${err.type}).`;
        }
    });
}

function broadcast(data) {
    conns.forEach(c => {
        if (c && c.open) {
            try { c.send(data); } catch (e) { console.error("Erreur broadcast :", e); }
        }
    });
}

// ==========================================
// FETCH DYNAMIQUE DE LA PLAYLIST (DEEZER + SECOURS ITUNES)
// ==========================================
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function loadJSONP(urlPrefix, timeoutMs = 5000) {
    return new Promise((resolve) => {
        const cbName = 'music_cb_' + Date.now() + '_' + Math.floor(Math.random() * 100000);
        const script = document.createElement('script');
        let finished = false;

        const cleanup = () => {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            try { delete window[cbName]; } catch (e) { window[cbName] = undefined; }
            if (script.parentNode) script.parentNode.removeChild(script);
        };

        const timer = setTimeout(() => {
            console.warn("Timeout JSONP :", urlPrefix);
            cleanup();
            resolve(null);
        }, timeoutMs);

        window[cbName] = (data) => {
            cleanup();
            resolve(data);
        };

        script.onerror = () => {
            console.warn("Erreur réseau/bloqueur JSONP :", urlPrefix);
            cleanup();
            resolve(null);
        };

        script.src = urlPrefix + encodeURIComponent(cbName);
        document.head.appendChild(script);
    });
}

async function fetchFromDeezer(term) {
    const url = `https://api.deezer.com/search?q=${encodeURIComponent(term)}&limit=15&output=jsonp&callback=`;
    const data = await loadJSONP(url, 5000);
    if (!data || data.error || !Array.isArray(data.data)) return null;
    return data.data.map(t => ({
        trackName: t.title || '',
        artistName: (t.artist && t.artist.name) ? t.artist.name : '',
        previewUrl: t.preview || ''
    }));
}

async function fetchFromItunes(term) {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&country=fr&media=music&entity=song&limit=20&callback=`;
    const data = await loadJSONP(url, 5000);
    if (!data || !Array.isArray(data.results)) return null;
    return data.results.map(t => ({
        trackName: t.trackName || '',
        artistName: t.artistName || '',
        previewUrl: t.previewUrl || ''
    }));
}

function pickValidTrack(results) {
    if (!results || results.length === 0) return null;
    let validTracks = results.filter(t => {
        if (!t.previewUrl) return false;
        const n = t.trackName.toLowerCase();
        const a = t.artistName.toLowerCase();
        if (/cover|tribute|karaoke|instrumental|8-bit|lullaby|remix/i.test(n)) return false;
        if (/cover|tribute|karaoke/i.test(a)) return false;
        return true;
    });
    if (validTracks.length === 0) {
        validTracks = results.filter(t => t.previewUrl);
    }
    return validTracks.length > 0 ? validTracks[0] : null;
}

function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

async function launchGame(cat) {
    if (typeof catalogs === 'undefined' || !catalogs[cat]) {
        alert(currentLang === 'FR'
            ? "Erreur : Le fichier js/music.js n'a pas pu être chargé."
            : "Error: js/music.js could not be loaded.");
        return;
    }

    setupUIForCategory(cat);
    if (gameMode === 'host') broadcast({ type: 'start_game', category: cat });

    document.getElementById('cat-buttons').style.display = 'none';
    document.getElementById('btn-multi-toggle').style.display = 'none';
    document.getElementById('loading-api').style.display = 'flex';
    document.getElementById('playlist-title').style.display = 'none';

    const loadingText = document.getElementById('loading-text');
    const selectedTracks = [];
    const usedKeys = new Set();
    const shuffled = shuffleArray(catalogs[cat]);

    let deezerDown = false;
    let itunesDown = false;
    let deezerFails = 0;
    let itunesFails = 0;

    for (let i = 0; i < shuffled.length; i++) {
        if (selectedTracks.length >= 10) break;
        if (deezerDown && itunesDown) break;

        loadingText.innerText = currentLang === 'FR'
            ? `Génération en cours... (${selectedTracks.length}/10)`
            : `Generating tracks... (${selectedTracks.length}/10)`;

        const searchItem = shuffled[i];
        const uniqueKey = (searchItem.anime || searchItem.film || searchItem.disney || searchItem.artist || searchItem.search).toLowerCase();
        if (usedKeys.has(uniqueKey)) continue;

        const searchTerm = searchItem.search || searchItem;
        let rTrack = null;

        // 1. Essai via Deezer
        if (!deezerDown) {
            const dzResults = await fetchFromDeezer(searchTerm);
            if (dzResults === null) {
                deezerFails++;
                if (deezerFails >= 3) deezerDown = true;
            } else {
                deezerFails = 0;
                rTrack = pickValidTrack(dzResults);
            }
        }

        // 2. Secours via iTunes si Deezer n'a rien trouvé
        if (!rTrack && !itunesDown) {
            const itResults = await fetchFromItunes(searchTerm);
            if (itResults === null) {
                itunesFails++;
                if (itunesFails >= 3) itunesDown = true;
            } else {
                itunesFails = 0;
                rTrack = pickValidTrack(itResults);
            }
        }

        if (rTrack) {
            usedKeys.add(uniqueKey);

            if (cat === 'ANIME') {
                selectedTracks.push({ animeName: searchItem.anime, aliases: searchItem.aliases || [], previewUrl: rTrack.previewUrl });
            } else if (cat === 'FILMS') {
                selectedTracks.push({ filmName: searchItem.film, aliases: searchItem.aliases || [], previewUrl: rTrack.previewUrl });
            } else if (cat === 'DISNEY') {
                selectedTracks.push({ disneyName: searchItem.disney, aliases: searchItem.aliases || [], previewUrl: rTrack.previewUrl });
            } else {
                selectedTracks.push({
                    artistName: searchItem.artist || rTrack.artistName,
                    trackName: rTrack.trackName,
                    previewUrl: rTrack.previewUrl,
                    aliases: searchItem.aliases || []
                });
            }
        }

        await sleep(250);
    }

    if (selectedTracks.length === 0) {
        alert(currentLang === 'FR'
            ? "Erreur : Impossible de contacter Deezer ou iTunes. Vérifiez votre connexion ou désactivez votre bloqueur de pub."
            : "Error: Cannot reach Deezer or iTunes. Check your connection or disable your adblocker.");
        document.getElementById('loading-api').style.display = 'none';
        document.getElementById('cat-buttons').style.display = 'grid';
        document.getElementById('playlist-title').style.display = 'block';
        if (gameMode === 'solo') document.getElementById('btn-multi-toggle').style.display = 'block';
        return;
    }

    playlist = selectedTracks;
    currentTrackIndex = -1;

    document.getElementById('game-container').classList.add('playing');
    document.querySelectorAll('.overlay').forEach(el => el.style.display = 'none');
    document.getElementById('in-game-ui').style.display = 'flex';

    if (gameMode === 'host') {
        broadcast({
            type: 'sys',
            msg: currentLang === 'FR'
                ? `L'hôte a lancé la catégorie ${cat} !`
                : `Host launched category ${cat}!`
        });
    }
    displaySys(currentLang === 'FR'
        ? `🎵 DÉBUT DE LA PARTIE (${playlist.length} Manches) 🎵`
        : `🎵 GAME START (${playlist.length} Rounds) 🎵`);

    setTimeout(startNextRound, 2000);
}

function startFadeOut() {
    if (isFading) return;
    isFading = true;
    const step = audioPlayer.volume / 30;
    fadeInterval = setInterval(() => {
        if (audioPlayer.volume - step > 0) audioPlayer.volume -= step;
        else {
            audioPlayer.volume = 0;
            clearInterval(fadeInterval);
        }
    }, 100);
}

// ==========================================
// GESTION DES ROUNDS
// ==========================================
function startNextRound() {
    currentTrackIndex++;
    if (currentTrackIndex >= playlist.length) {
        endGame();
        return;
    }

    currentTrack = playlist[currentTrackIndex];
    state = { artistFoundBy: [], titleFoundBy: [], animeFoundBy: [], filmFoundBy: [], disneyFoundBy: [], timeLeft: 20 };

    clearInterval(fadeInterval);
    isFading = false;
    audioPlayer.pause();
    audioPlayer.currentTime = 0;
    audioPlayer.volume = currentVolume;

    resetRoundUI();
    audioPlayer.src = currentTrack.previewUrl;
    audioPlayer.play().catch(e => console.warn("Autoplay bloqué :", e));

    isRoundActive = true;
    if (gameMode === 'host') {
        broadcast({
            type: 'start_round',
            track: { previewUrl: currentTrack.previewUrl },
            round: currentTrackIndex + 1,
            totalRounds: playlist.length
        });
    }

    displaySys(currentLang === 'FR'
        ? `▶️ MANCHE ${currentTrackIndex + 1} / ${playlist.length}`
        : `▶️ ROUND ${currentTrackIndex + 1} / ${playlist.length}`);

    clearInterval(roundInterval);
    roundInterval = setInterval(() => {
        state.timeLeft--;
        timerBox.innerText = state.timeLeft;
        timerBox.style.color = state.timeLeft <= 3 ? '#ff0000' : 'var(--gold)';
        if (state.timeLeft === 3) startFadeOut();
        if (gameMode === 'host') {
            broadcast({ type: 'update_state', stateData: { ...state, scores: scores, playerNames: playerNames } });
        }
        if (state.timeLeft <= 0) endRound();
    }, 1000);
}

function endRound() {
    if (!isRoundActive) return;
    isRoundActive = false;
    clearInterval(roundInterval);
    clearInterval(fadeInterval);
    audioPlayer.pause();

    revealAnswers(currentTrack);
    displaySys(currentLang === 'FR' ? `Fin de la manche...` : `Round over...`);

    if (gameMode === 'host') broadcast({ type: 'end_round', track: currentTrack });
    setTimeout(startNextRound, 5000);
}

function endGame() {
    showEndScreen();
    if (gameMode === 'host') broadcast({ type: 'end_game', scores: scores });
}

// ==========================================
// LOGIQUE CLIENT
// ==========================================
function clientStartRound(track, round, totalRounds) {
    currentTrack = track;

    document.getElementById('game-container').classList.add('playing');
    document.querySelectorAll('.overlay').forEach(el => el.style.display = 'none');
    document.getElementById('in-game-ui').style.display = 'flex';

    clearInterval(fadeInterval);
    isFading = false;
    audioPlayer.pause();
    audioPlayer.currentTime = 0;
    audioPlayer.volume = currentVolume;

    resetRoundUI();
    audioPlayer.src = track.previewUrl;
    audioPlayer.play().catch(e => console.warn("Autoplay client bloqué :", e));

    isRoundActive = true;
    displaySys(currentLang === 'FR'
        ? `▶️ MANCHE ${round} / ${totalRounds}`
        : `▶️ ROUND ${round} / ${totalRounds}`);
}

function clientUpdateState(stateData) {
    state.timeLeft = stateData.timeLeft;
    timerBox.innerText = state.timeLeft;
    timerBox.style.color = state.timeLeft <= 3 ? '#ff0000' : 'var(--gold)';
    if (state.timeLeft <= 3 && !isFading) startFadeOut();

    updateScoreUI(stateData.scores);

    if (currentCategory === 'ANIME') {
        if (stateData.animeFoundBy.includes(myPid) && !boxAnime.classList.contains('found')) {
            boxAnime.classList.add('found');
            boxAnime.innerText = currentLang === 'FR' ? "📺 ANIME TROUVÉ !" : "📺 ANIME FOUND !";
        }
    } else if (currentCategory === 'FILMS') {
        if (stateData.filmFoundBy.includes(myPid) && !boxAnime.classList.contains('found')) {
            boxAnime.classList.add('found');
            boxAnime.innerText = currentLang === 'FR' ? "🎬 FILM TROUVÉ !" : "🎬 MOVIE FOUND !";
        }
    } else if (currentCategory === 'DISNEY') {
        if (stateData.disneyFoundBy.includes(myPid) && !boxAnime.classList.contains('found')) {
            boxAnime.classList.add('found');
            boxAnime.innerText = currentLang === 'FR' ? "🏰 DISNEY TROUVÉ !" : "🏰 DISNEY FOUND !";
        }
    } else {
        if (stateData.artistFoundBy.includes(myPid) && !boxArtist.classList.contains('found')) {
            boxArtist.classList.add('found');
            boxArtist.innerText = currentLang === 'FR' ? "🧑‍🎤 ARTISTE TROUVÉ !" : "🧑‍🎤 ARTIST FOUND !";
        }
        if (stateData.titleFoundBy.includes(myPid) && !boxTitle.classList.contains('found')) {
            boxTitle.classList.add('found');
            boxTitle.innerText = currentLang === 'FR' ? "🎵 TITRE TROUVÉ !" : "🎵 TITLE FOUND !";
        }
    }
}

function clientEndRound(track) {
    isRoundActive = false;
    clearInterval(fadeInterval);
    audioPlayer.pause();
    revealAnswers(track);
    displaySys(currentLang === 'FR' ? `Fin de la manche...` : `Round over...`);
}

// ==========================================
// ALGORITHME DE CORRECTION
// ==========================================
function cleanText(str) {
    if (!str) return '';
    let s = str.toLowerCase();

    s = s.split(/\s+(feat\.?|ft\.?|featuring|with)\s+/i)[0];
    s = s.replace(/\[.*?\]/g, '');
    s = s.replace(/\((?:from|soundtrack|ost|bande originale|version|edit|live|bonus|deluxe|mono|stereo|single|radio).*?\)/gi, '');
    s = s.replace(/\(\d{4}.*?\)/g, '');
    s = s.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'’]/g, ' ');
    s = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    s = s.trim().replace(/^(the|le|la|les|l)\s+/i, '');
    s = s.replace(/[^a-z0-9]/g, '');

    return s;
}

function levenshtein(a, b) {
    if (a.length === 0) return b.length;
    if (b.length === 0) return a.length;
    const matrix = [];
    for (let i = 0; i <= b.length; i++) matrix[i] = [i];
    for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) matrix[i][j] = matrix[i - 1][j - 1];
            else matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1));
        }
    }
    return matrix[b.length][a.length];
}

function checkMatch(guess, target) {
    const g = cleanText(guess);
    const t = cleanText(target);
    if (g.length < 2 || t.length < 2) return false;
    if (g === t || (t.includes(g) && g.length >= t.length * 0.75) || (g.includes(t) && t.length >= g.length * 0.75)) return true;
    const distance = levenshtein(g, t);
    if (t.length > 5 && distance <= 2) return true;
    if (t.length <= 5 && distance <= 1) return true;
    return false;
}

function calculatePoints(orderRank, totalPlayers, timeLeft) {
    const basePts = Math.max(1, totalPlayers - orderRank + 1);
    let speedBonus = 0;
    if (timeLeft >= 15) speedBonus = 2;
    else if (timeLeft >= 10) speedBonus = 1;
    return { total: basePts + speedBonus, speedBonus: speedBonus };
}

function submitGuess() {
    const text = guessInput.value.trim();
    if (!text || !isRoundActive) return;
    guessInput.value = '';

    if (gameMode === 'client') {
        if (conns[0] && conns[0].open) {
            conns[0].send({ type: 'guess', text: text });
        }
    } else {
        processGuess(text, 1);
    }
}

function processGuess(text, pid) {
    if (!isRoundActive || !currentTrack) return;

    let correct = false;
    const playerPseudo = playerNames[pid] || `Joueur ${pid}`;
    const numPlayers = Object.keys(scores).length;

    if (currentCategory === 'ANIME') {
        if (state.animeFoundBy.includes(pid)) return;

        correct = checkMatch(text, currentTrack.animeName);
        if (!correct && currentTrack.aliases) {
            for (const alias of currentTrack.aliases) {
                if (checkMatch(text, alias)) { correct = true; break; }
            }
        }

        if (correct) {
            state.animeFoundBy.push(pid);
            const ptsData = calculatePoints(state.animeFoundBy.length, numPlayers, state.timeLeft);
            scores[pid] += ptsData.total;
            const bonusMsg = ptsData.speedBonus > 0 ? ` ⚡ (+${ptsData.speedBonus} bonus vitesse)` : '';

            const msg = currentLang === 'FR'
                ? `🔥 ${playerPseudo} a trouvé l'Anime ! (+${ptsData.total} pts${bonusMsg})`
                : `🔥 ${playerPseudo} found the Anime! (+${ptsData.total} pts${bonusMsg})`;
            displaySys(msg);
            if (gameMode === 'host') broadcast({ type: 'sys', msg: msg });

            if (pid === myPid) {
                boxAnime.classList.add('found');
                boxAnime.innerText = gameMode === 'solo'
                    ? `📺 ${currentTrack.animeName}`
                    : (currentLang === 'FR' ? "📺 ANIME TROUVÉ !" : "📺 ANIME FOUND!");
            }
        }
    } else if (currentCategory === 'FILMS') {
        if (state.filmFoundBy.includes(pid)) return;

        correct = checkMatch(text, currentTrack.filmName);
        if (!correct && currentTrack.aliases) {
            for (const alias of currentTrack.aliases) {
                if (checkMatch(text, alias)) { correct = true; break; }
            }
        }

        if (correct) {
            state.filmFoundBy.push(pid);
            const ptsData = calculatePoints(state.filmFoundBy.length, numPlayers, state.timeLeft);
            scores[pid] += ptsData.total;
            const bonusMsg = ptsData.speedBonus > 0 ? ` ⚡ (+${ptsData.speedBonus} bonus vitesse)` : '';

            const msg = currentLang === 'FR'
                ? `🔥 ${playerPseudo} a trouvé le Film ! (+${ptsData.total} pts${bonusMsg})`
                : `🔥 ${playerPseudo} found the Movie! (+${ptsData.total} pts${bonusMsg})`;
            displaySys(msg);
            if (gameMode === 'host') broadcast({ type: 'sys', msg: msg });

            if (pid === myPid) {
                boxAnime.classList.add('found');
                boxAnime.innerText = gameMode === 'solo'
                    ? `🎬 ${currentTrack.filmName}`
                    : (currentLang === 'FR' ? "🎬 FILM TROUVÉ !" : "🎬 MOVIE FOUND!");
            }
        }
    } else if (currentCategory === 'DISNEY') {
        if (state.disneyFoundBy.includes(pid)) return;

        correct = checkMatch(text, currentTrack.disneyName);
        if (!correct && currentTrack.aliases) {
            for (const alias of currentTrack.aliases) {
                if (checkMatch(text, alias)) { correct = true; break; }
            }
        }

        if (correct) {
            state.disneyFoundBy.push(pid);
            const ptsData = calculatePoints(state.disneyFoundBy.length, numPlayers, state.timeLeft);
            scores[pid] += ptsData.total;
            const bonusMsg = ptsData.speedBonus > 0 ? ` ⚡ (+${ptsData.speedBonus} bonus vitesse)` : '';

            const msg = currentLang === 'FR'
                ? `🔥 ${playerPseudo} a trouvé le Disney ! (+${ptsData.total} pts${bonusMsg})`
                : `🔥 ${playerPseudo} found the Disney! (+${ptsData.total} pts${bonusMsg})`;
            displaySys(msg);
            if (gameMode === 'host') broadcast({ type: 'sys', msg: msg });

            if (pid === myPid) {
                boxAnime.classList.add('found');
                boxAnime.innerText = gameMode === 'solo'
                    ? `🏰 ${currentTrack.disneyName}`
                    : (currentLang === 'FR' ? "🏰 DISNEY TROUVÉ !" : "🏰 DISNEY FOUND!");
            }
        }
    } else {
        let aMatch = false;
        if (!state.artistFoundBy.includes(pid)) {
            aMatch = checkMatch(text, currentTrack.artistName);
            if (!aMatch && currentTrack.aliases) {
                for (const alias of currentTrack.aliases) {
                    if (checkMatch(text, alias)) { aMatch = true; break; }
                }
            }
        }

        let tMatch = false;
        if (!state.titleFoundBy.includes(pid)) {
            tMatch = checkMatch(text, currentTrack.trackName);
        }

        if (aMatch) {
            state.artistFoundBy.push(pid);
            const ptsData = calculatePoints(state.artistFoundBy.length, numPlayers, state.timeLeft);
            scores[pid] += ptsData.total;
            correct = true;
            const bonusMsg = ptsData.speedBonus > 0 ? ` ⚡ (+${ptsData.speedBonus} bonus vitesse)` : '';

            const msg = currentLang === 'FR'
                ? `🔥 ${playerPseudo} a trouvé l'Artiste ! (+${ptsData.total} pts${bonusMsg})`
                : `🔥 ${playerPseudo} found the Artist! (+${ptsData.total} pts${bonusMsg})`;
            displaySys(msg);
            if (gameMode === 'host') broadcast({ type: 'sys', msg: msg });

            if (pid === myPid) {
                boxArtist.classList.add('found');
                boxArtist.innerText = gameMode === 'solo'
                    ? `🧑‍🎤 ${currentTrack.artistName}`
                    : (currentLang === 'FR' ? "🧑‍🎤 ARTISTE TROUVÉ !" : "🧑‍🎤 ARTIST FOUND!");
            }
        }

        if (tMatch) {
            state.titleFoundBy.push(pid);
            const ptsData = calculatePoints(state.titleFoundBy.length, numPlayers, state.timeLeft);
            scores[pid] += ptsData.total;
            correct = true;
            const bonusMsg = ptsData.speedBonus > 0 ? ` ⚡ (+${ptsData.speedBonus} bonus vitesse)` : '';

            const msg = currentLang === 'FR'
                ? `🔥 ${playerPseudo} a trouvé le Titre ! (+${ptsData.total} pts${bonusMsg})`
                : `🔥 ${playerPseudo} found the Title! (+${ptsData.total} pts${bonusMsg})`;
            displaySys(msg);
            if (gameMode === 'host') broadcast({ type: 'sys', msg: msg });

            if (pid === myPid) {
                boxTitle.classList.add('found');
                boxTitle.innerText = gameMode === 'solo'
                    ? `🎵 ${currentTrack.trackName.split('(')[0]}`
                    : (currentLang === 'FR' ? "🎵 TITRE TROUVÉ !" : "🎵 TITLE FOUND!");
            }
        }
    }

    updateScoreUI();
    if (gameMode === 'host') {
        broadcast({ type: 'update_state', stateData: { ...state, scores: scores, playerNames: playerNames } });
    }

    if (!correct) {
        displayChat(text, pid);
        if (gameMode === 'host') broadcast({ type: 'chat', msg: text, pid: pid });
    }
}

// ==========================================
// INTERFACE UTILE
// ==========================================
function displayChat(msg, pid) {
    const div = document.createElement('div');
    div.className = 'msg';
    const color = getPlayerColor(pid);
    div.style.alignSelf = Number(pid) === Number(myPid) ? 'flex-end' : 'flex-start';
    const pseudo = escapeHtml(playerNames[pid] || `Joueur ${pid}`);
    const safeMsg = escapeHtml(msg);

    if (Number(pid) === Number(myPid)) {
        div.style.borderRight = `4px solid ${color}`;
        div.style.background = `linear-gradient(90deg, rgba(255,255,255,0.02), rgba(${hexToRgb(color)}, 0.15))`;
    } else {
        div.style.borderLeft = `4px solid ${color}`;
        div.style.background = `linear-gradient(90deg, rgba(${hexToRgb(color)}, 0.15), rgba(255,255,255,0.02))`;
    }

    div.style.color = '#fff';
    div.innerHTML = `<span style="font-size:0.7em; opacity:0.7; display:block; margin-bottom:2px; color:${color};">${pseudo}</span>${safeMsg}`;
    chatMsgs.appendChild(div);
    chatMsgs.scrollTop = chatMsgs.scrollHeight;
}

function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}` : '255, 255, 255';
}

function displaySys(msg) {
    const div = document.createElement('div');
    div.className = 'msg msg-sys';
    div.innerText = msg;
    chatMsgs.appendChild(div);
    chatMsgs.scrollTop = chatMsgs.scrollHeight;
}

function updateScoreUI(scoresData = scores) {
    const container = document.getElementById('scores-container');
    container.innerHTML = '';
    for (const pid in scoresData) {
        const div = document.createElement('div');
        div.className = 'score-box';
        const color = getPlayerColor(pid);
        div.style.color = color;
        div.style.borderColor = color;
        div.style.boxShadow = `0 0 15px rgba(${hexToRgb(color)}, 0.3)`;
        const pseudo = playerNames[pid] || `J${pid}`;
        div.innerText = `${pseudo} : ${scoresData[pid]}`;
        container.appendChild(div);
    }
}

function resetRoundUI() {
    timerBox.innerText = "20";
    timerBox.style.color = 'var(--gold)';
    if (currentCategory === 'ANIME') {
        boxAnime.className = 'mystery-box';
        boxAnime.innerText = "📺 ANIME : ? ? ?";
    } else if (currentCategory === 'FILMS') {
        boxAnime.className = 'mystery-box';
        boxAnime.innerText = "🎬 FILM : ? ? ?";
    } else if (currentCategory === 'DISNEY') {
        boxAnime.className = 'mystery-box';
        boxAnime.innerText = "🏰 DISNEY : ? ? ?";
    } else {
        boxArtist.className = 'mystery-box';
        boxArtist.innerText = "🧑‍🎤 ARTISTE : ? ? ?";
        boxTitle.className = 'mystery-box';
        boxTitle.innerText = "🎵 TITRE : ? ? ?";
    }
    guessInput.focus();
}

function revealAnswers(trackObj) {
    if (!trackObj) return;
    if (currentCategory === 'ANIME') {
        boxAnime.classList.add('found');
        boxAnime.innerText = `📺 ${trackObj.animeName}`;
    } else if (currentCategory === 'FILMS') {
        boxAnime.classList.add('found');
        boxAnime.innerText = `🎬 ${trackObj.filmName}`;
    } else if (currentCategory === 'DISNEY') {
        boxAnime.classList.add('found');
        boxAnime.innerText = `🏰 ${trackObj.disneyName}`;
    } else {
        boxArtist.classList.add('found');
        boxArtist.innerText = `🧑‍🎤 ${trackObj.artistName}`;
        boxTitle.classList.add('found');
        boxTitle.innerText = `🎵 ${trackObj.trackName.split('(')[0]}`;
    }
}

function showEndScreen(finalScores = scores) {
    document.getElementById('game-container').classList.remove('playing');
    document.querySelectorAll('.overlay').forEach(el => el.style.display = 'none');
    document.getElementById('in-game-ui').style.display = 'none';
    document.getElementById('end-screen').style.display = 'flex';
    const t = document.getElementById('final-scores-text');

    if (gameMode === 'solo') {
        t.innerHTML = currentLang === 'FR'
            ? `Score Final : <br><b style="color:var(--sys); font-size: 1.5em; text-shadow: 0 0 20px var(--sys);">${finalScores[1] || 0}</b>`
            : `Final Score : <br><b style="color:var(--sys); font-size: 1.5em; text-shadow: 0 0 20px var(--sys);">${finalScores[1] || 0}</b>`;
    } else {
        const sortedPids = Object.keys(finalScores).sort((a, b) => finalScores[b] - finalScores[a]);
        const winnerPid = sortedPids[0];
        const winnerColor = getPlayerColor(winnerPid);
        const winnerName = escapeHtml(playerNames[winnerPid] || `JOUEUR ${winnerPid}`);
        t.innerHTML = currentLang === 'FR'
            ? `<span style="color:${winnerColor}; font-weight:700; text-shadow: 0 0 15px ${winnerColor}; text-transform: uppercase;">${winnerName} REMPORTE LA PARTIE !</span><br><br>`
            : `<span style="color:${winnerColor}; font-weight:700; text-shadow: 0 0 15px ${winnerColor}; text-transform: uppercase;">${winnerName} WINS THE GAME !</span><br><br>`;
        sortedPids.forEach(pid => {
            const pseudo = escapeHtml(playerNames[pid] || `Joueur ${pid}`);
            t.innerHTML += `<div style="color:${getPlayerColor(pid)}; margin: 8px; font-weight:600; font-size: 1.2em;">${pseudo} : ${finalScores[pid]} pts</div>`;
        });
    }
}

// ==========================================
// SCRIPT DE NAVIGATION SWIPE GLOBAL
// ==========================================
const gamesHubList = [
    "../cybertank/index.html", "../tower_defense/index.html", "../edgeofwar/index.html",
    "../cyber_smash/index.html", "../guessthemanga/index.html", "../drawer/index.html",
    "../texas_poker/index.html", "../blindtest/index.html", "../2048slime/index.html",
    "../worms/index.html"
];
let globalTouchStartX = 0, globalTouchStartY = 0;
let globalTouchEndX = 0, globalTouchEndY = 0;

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
    if (tag === 'input' || tag === 'button' || tag === 'canvas' || tag === 'select') return true;
    if (target.closest('#game-container') || target.closest('#chat-messages') || target.closest('#settings-modal')) return true;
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

let isMouseDown = false;
document.addEventListener('mousedown', e => {
    if (isExcludedElement(e.target)) return;
    isMouseDown = true;
    globalTouchStartX = e.screenX;
    globalTouchStartY = e.screenY;
});

document.addEventListener('mouseup', e => {
    if (isExcludedElement(e.target) || !isMouseDown) {
        isMouseDown = false;
        return;
    }
    isMouseDown = false;
    globalTouchEndX = e.screenX;
    globalTouchEndY = e.screenY;
    handleSwipeGesture();
});
