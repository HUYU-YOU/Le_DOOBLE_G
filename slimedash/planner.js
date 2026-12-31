/* Planificateur de faisabilité pour Slime-Dash.

   Rejoue la physique de script.js image par image (pas fixe de 1/60 s) et garde l'ensemble des
   positions du joueur encore en vie. Le mode infini n'ajoute un morceau que si au moins une de ces
   positions peut encore passer : un niveau ne peut donc pas devenir impossible.

   Les appuis sont limités à une cadence de 3 images (50 ms). C'est plus strict que la réalité
   (un joueur peut appuyer à tout moment) : un passage trouvé ici existe donc aussi à la main. */
(function (racine, fabrique) {
    if (typeof module === 'object' && module.exports) module.exports = fabrique();
    else racine.SlimePlanner = fabrique();
})(typeof self !== 'undefined' ? self : this, function () {
    'use strict';

    // Repère : y = 0 quand le joueur est posé sur le sol ; y augmente vers le bas, comme le canvas.
    // Tout est relatif au sol, donc le résultat ne dépend pas de la taille de l'écran.
    const C = {
        CASE: 60,            // GRID_SIZE
        TAILLE: 60,          // taille du joueur
        X_JOUEUR: 150,       // position horizontale du joueur à l'écran
        CHUTE: 250,          // mort si le joueur descend de 250 px sous le sol (height + 100)
        GRAVITE: 3600,
        SAUT: -1050,         // JUMP_FORCE
        SAUT_REBOND: -1575,  // JUMP_FORCE * 1.5 (tremplin)
        COYOTE: 0.15,        // COYOTE_TIME_MAX
        TAMPON: 0.15,        // mémoire d'un saut demandé juste avant d'atterrir
        VITESSE_MAX: 850,    // MAX_SPEED
        ACCELERATION: 5,     // gameSpeed += dt * 5
        DT: 1 / 60,
        PORTEE: 200,         // obstacles pris en compte si |x - joueur| < 200
        // Un obstacle ne peut toucher le joueur qu'à partir de 198 px avant lui (180 px pour un trou) :
        // une image est donc figée dès qu'elle est à 200 px de la dernière case connue.
        MARGE_FUTUR: 200,
        CADENCE: 3,          // un appui au plus toutes les 3 images
        PLAFOND: 160         // nombre maximal de positions gardées (échantillon régulier au-delà)
    };

    function saut(e) { e.vy = C.SAUT; e.sol = false; e.coyote = 0; }

    // Atterrissage : un saut demandé juste avant est déclenché aussitôt (comme dans le jeu).
    function atterrir(e) {
        e.sol = true;
        e.coyote = C.COYOTE;
        if (e.tampon > 0) { saut(e); e.tampon = 0; }
    }

    // Renvoie 0 (mort), 1 (vivant) ou 2 (drapeau atteint), dans le même ordre que checkCollisions.
    function collision(e, cam, obs) {
        const monde = C.X_JOUEUR + cam;
        const caseCentre = Math.floor((monde + C.TAILLE / 2) / C.CASE);
        let trou = false;
        for (let i = 0; i < obs.length; i++) {
            if (obs[i].type === 'hole' && obs[i].x === caseCentre) { trou = true; break; }
        }
        if (e.y >= 0) {
            if (trou) return 0;                 // tombé dans un trou au niveau du sol
            e.y = 0; e.vy = 0;
            if (!e.sol) atterrir(e);
        } else {
            e.sol = false;
        }
        if (e.y > C.CHUTE) return 0;

        for (let i = 0; i < obs.length; i++) {
            const o = obs[i];
            const t = o.type;
            if (t === 'hole' || t === 'coin' || t === 'holo' || t === 'start_flag') continue;
            if (Math.abs(o.x * C.CASE - monde) >= C.PORTEE) continue;
            const ox = o.x * C.CASE - cam;      // obsScreenX
            const oy = -C.CASE * o.y;           // obsScreenY relatif au sol : groundTop - y * 60
            const toucheX = (C.X_JOUEUR + 12 < ox + C.CASE) && (C.X_JOUEUR + C.TAILLE - 12 > ox);
            if (t === 'pad') {
                if (toucheX && e.y < oy + C.CASE && e.y + C.TAILLE > oy) {
                    e.vy = C.SAUT_REBOND; e.sol = false; e.coyote = 0;
                }
            } else if (t === 'block') {
                if (toucheX && e.y + 12 < oy + C.CASE && e.y + C.TAILLE - 12 > oy) {
                    if (e.vy > 0 && e.prev + C.TAILLE <= oy + 25) {
                        e.y = oy - C.TAILLE; e.vy = 0;
                        if (!e.sol) atterrir(e);
                    } else {
                        return 0;
                    }
                }
            } else if (t === 'spike') {
                let dessus = false;
                for (let j = 0; j < obs.length; j++) {
                    if (obs[j].x === o.x && obs[j].y === o.y + 1 && obs[j].type === 'block') { dessus = true; break; }
                }
                const toucheX16 = (C.X_JOUEUR + 16 < ox + C.CASE) && (C.X_JOUEUR + C.TAILLE - 16 > ox);
                const toucheY = dessus
                    ? (e.y + 14 < oy + 36 && e.y + C.TAILLE - 14 > oy)
                    : (e.y + C.TAILLE - 14 > oy + 24 && e.y + 14 < oy + C.CASE);
                if (toucheX16 && toucheY) return 0;
            } else if (t === 'flag') {
                if (toucheX && e.y + 12 < oy + C.CASE && e.y + C.TAILLE > oy) return 2;
            }
        }
        return 1;
    }

    // Une image : appui éventuel, puis physique, puis collisions (même ordre que update()).
    function avance(e, appui, camSuiv, obs) {
        if (appui) {
            if (e.sol || e.coyote > 0) saut(e);
            else e.tampon = C.TAMPON;
        }
        if (e.tampon > 0) e.tampon -= C.DT;
        if (e.coyote > 0 && !e.sol) e.coyote -= C.DT;
        e.prev = e.y;
        e.vy += C.GRAVITE * C.DT;
        e.y += e.vy * C.DT;
        return collision(e, camSuiv, obs);
    }

    function cle(e) {
        return Math.round(e.y * 4) + '|' + Math.round(e.vy) + '|' + Math.round(e.prev * 4) + '|' +
            (e.sol ? 1 : 0) + '|' + Math.round(e.coyote * 100) + '|' + Math.round(e.tampon * 100);
    }

    // Toutes les positions possibles après une image. Doublons fusionnés ; au-delà du plafond, on garde
    // un échantillon régulier (déterministe). Chaque position gardée est réellement atteignable.
    function pas(etats, camSuiv, obs, trame, suivi, plafond) {
        const vus = new Map();
        const appuis = (trame % C.CADENCE === 0) ? [false, true] : [false];
        for (let i = 0; i < etats.length; i++) {
            const e = etats[i];
            for (let k = 0; k < appuis.length; k++) {
                const appui = appuis[k];
                const f = { y: e.y, vy: e.vy, prev: e.prev, sol: e.sol, coyote: e.coyote, tampon: e.tampon, h: e.h };
                if (appui && suivi) f.h = { t: trame, p: e.h };
                const r = avance(f, appui, camSuiv, obs);
                if (r === 0) continue;
                if (r === 2) return { etats: [], gagne: true, h: f.h };
                const c = cle(f);
                if (!vus.has(c)) vus.set(c, { c: c, e: f });
            }
        }
        let liste = Array.from(vus.values());
        if (liste.length > plafond) {
            liste.sort((a, b) => (a.e.y - b.e.y) || (a.e.vy - b.e.vy) || (a.e.tampon - b.e.tampon) || (a.e.coyote - b.e.coyote));
            const pasEch = liste.length / plafond;
            const reduit = [];
            for (let i = 0; i < plafond; i++) reduit.push(liste[Math.floor(i * pasEch)]);
            liste = reduit;
        }
        return { etats: liste.map(x => x.e), gagne: false, h: null };
    }

    function presses(h) {
        const liste = [];
        for (let n = h; n; n = n.p) liste.push(n.t);
        return liste.reverse();
    }

    class Planificateur {
        constructor(opts) {
            opts = opts || {};
            this.plafond = opts.plafond || C.PLAFOND;
            this.acceleration = !!opts.acceleration;
            this.suivi = !!opts.suivi;
            this.vitesseDepart = opts.vitesse || 300;
            this.reinitialiser(opts.depart);
        }

        reinitialiser(depart) {
            depart = depart || {};
            const y0 = depart.y || 0;
            this.cam = depart.cam || 0;
            this.vitesse = this.vitesseDepart;
            this.trame = 0;
            this.obs = [];
            this.gagneH = null;
            this.etats = [{ y: y0, vy: 0, prev: y0, sol: false, coyote: 0, tampon: 0, h: null }];
        }

        // Une image. Renvoie 0 si plus aucune position ne survit, 2 si le drapeau est atteint, 1 sinon.
        etape() {
            const camSuiv = this.cam + this.vitesse * C.DT;
            this.obs = this.obs.filter(o => o.x * C.CASE > this.cam - 500);
            const fenetre = this.obs.filter(o => o.x * C.CASE < camSuiv + 500);
            const r = pas(this.etats, camSuiv, fenetre, this.trame, this.suivi, this.plafond);
            if (r.gagne) { this.cam = camSuiv; this.gagneH = r.h; return 2; }
            if (r.etats.length === 0) return 0;
            this.etats = r.etats;
            this.cam = camSuiv;
            this.trame++;
            if (this.acceleration && this.vitesse < C.VITESSE_MAX) this.vitesse += C.ACCELERATION * C.DT;
            return 1;
        }

        // Avance tant que chaque image est entièrement connue (jusqu'à limitePx - MARGE_FUTUR).
        avancerJusqua(limitePx) {
            while (this.cam + this.vitesse * C.DT <= limitePx - C.MARGE_FUTUR) {
                if (this.etape() === 0) return false;
            }
            return true;
        }

        // Ajoute des obstacles puis avance jusqu'à limiteCases. Tout est annulé si c'est impossible.
        essayer(elements, limiteCases) {
            const s = { cam: this.cam, vitesse: this.vitesse, trame: this.trame, etats: this.etats, obs: this.obs };
            this.obs = this.obs.concat(elements);
            if (this.avancerJusqua(limiteCases * C.CASE)) return true;
            this.cam = s.cam; this.vitesse = s.vitesse; this.trame = s.trame;
            this.etats = s.etats; this.obs = s.obs;
            return false;
        }
    }

    // Choisit un morceau franchissable à partir de xSpawn (en cases). Essais dans un ordre déterministe :
    // le tirage du jeu d'abord, puis les autres morceaux, puis des écarts plus grands.
    // Le repli (espace vide) ne peut pas échouer : aucun obstacle n'y est posé.
    function placerMorceau(pl, morceaux, rnd, xSpawn) {
        const n = morceaux.length;
        const premier = Math.floor(rnd() * n);
        const ecartPrefere = 2 + Math.floor(rnd() * 3);
        const ecarts = [ecartPrefere, 2, 3, 4, 5, 6].filter((e, i, t) => t.indexOf(e) === i);
        for (let a = 0; a < ecarts.length; a++) {
            const ecart = ecarts[a];
            for (let i = 0; i < n; i++) {
                const idx = (premier + i) % n;
                const m = morceaux[idx];
                const decalage = m.reduce((mx, it) => Math.max(mx, it.offset), 0);
                const items = m.map(it => ({ x: xSpawn + it.offset, y: it.y, type: it.type }));
                const suivant = xSpawn + decalage + ecart;
                if (pl.essayer(items, suivant)) return { items: items, suivant: suivant, index: idx, ecart: ecart, repli: false };
            }
        }
        const suivant = xSpawn + 8;
        if (!pl.essayer([], suivant)) console.warn('SlimePlanner : repli refusé (anomalie)');
        return { items: [], suivant: suivant, index: -1, ecart: 8, repli: true };
    }

    // Vérifie un niveau complet depuis le départ.
    // Renvoie { ok, chemin (images où appuyer), trames, distance }.
    // Sans drapeau, le niveau est faisable si le joueur survit jusqu'à la fin des obstacles.
    function faisable(objets, opts) {
        opts = opts || {};
        const p = new Planificateur({
            vitesse: opts.vitesse || 350,
            acceleration: !!opts.acceleration,
            suivi: true,
            depart: opts.depart
        });
        p.obs = objets.map(o => ({ x: o.x, y: o.y, type: o.type }));
        const finPx = objets.reduce((m, o) => Math.max(m, o.x), 0) * C.CASE + 1000;
        const avecDrapeau = objets.some(o => o.type === 'flag');
        if (!Number.isFinite(finPx)) throw new Error('faisable : position d\'obstacle invalide');
        for (;;) {
            if (p.trame > 300000) return { ok: false, chemin: null, trames: p.trame, distance: p.cam };
            const r = p.etape();
            if (r === 2) return { ok: true, chemin: presses(p.gagneH), trames: p.trame, distance: p.cam };
            if (r === 0) return { ok: false, chemin: null, trames: p.trame, distance: p.cam };
            if (p.cam > finPx) return { ok: !avecDrapeau, chemin: presses(p.etats[0].h), trames: p.trame, distance: p.cam };
        }
    }

    return { C: C, Planificateur: Planificateur, avance: avance, collision: collision, placerMorceau: placerMorceau, faisable: faisable };
});
