// Doublons et boutique (Slime Tactics) : à charger en dernier, après maj.js et lang.js.
// - Une copie en double peut monter un slime (⚡ Skill +1) ou être échangée contre un autre slime de même étoile (⇄).
// - Les jetons (🪙) ne se gagnent plus : ils servent seulement à acheter les objets de la boutique (onglet Sac).
(function () {
  // ---- Réglages faciles à changer ----
  // Objets de la boutique : prix en jetons ; le gain passe par grantRewardBundle (game.js)
  const OBJETS = [
    { id: 'or',      icone: '🟡', nom: 'Or x300',            desc: 'Pour les niveaux et les étoiles.',   prix: 2,  gain: { gold: 300 } },
    { id: 'xp',      icone: '🧪', nom: "Potion d'XP",        desc: '+500 XP sur un slime.',              prix: 3,  gain: { xpPotion: 1 } },
    { id: 'royale',  icone: '👑', nom: 'Gelée Royale',       desc: '+1 Skill sur un slime.',             prix: 6,  gain: { royalJelly: 1 } },
    { id: 'classic', icone: '🎴', nom: 'Vélin Mystique',     desc: 'Invoque un Slime Feu, Eau ou Vent.', prix: 20, gain: { boosters: 1 } },
    { id: 'ld',      icone: '☯️', nom: 'Vélin Noir & Blanc', desc: 'Un tirage Noir & Blanc.',            prix: 60, gain: { ldBoosters: 1 } },
    { id: 'legend',  icone: '🌟', nom: 'Vélin Légendaire',   desc: 'Un tirage légendaire.',              prix: 100, gain: { legendScrolls: 1 } }
  ];

  const copiesDe = id => state.collection.filter(c => c.id === id).length;
  // Un seul achat par partie : une fois fait, la boutique ferme pour le reste de la partie
  const boutiqueFermee = () => !!state && (state.achatsPartie || 0) >= 1;

  // Copie sacrifiable : même carte, hors équipe, la plus faible d'abord (la meilleure reste)
  function doublonDe(id, sauf) {
    if (copiesDe(id) < 2) return null;
    const libres = state.collection.filter(c => c.id === id && c.uid !== sauf && !state.deck.includes(c.uid));
    libres.sort((a, b) => (a.skillLvl || 0) - (b.skillLvl || 0) || a.level - b.level || (a.xp || 0) - (b.xp || 0));
    return libres[0] || null;
  }

  // Copie à échanger : d'abord un doublon hors équipe ; sinon un doublon dans l'équipe (le slime reçu prend sa place)
  function copieEchangeable(id) {
    if (copiesDe(id) < 2) return null;
    const tri = (a, b) => (a.skillLvl || 0) - (b.skillLvl || 0) || a.level - b.level || (a.xp || 0) - (b.xp || 0);
    const copies = state.collection.filter(c => c.id === id);
    const horsEquipe = copies.filter(c => !state.deck.includes(c.uid)).sort(tri);
    return horsEquipe[0] || copies.sort(tri)[0];
  }

  // Retire une copie de la collection ; ses runes reviennent dans le sac
  function retirer(c) {
    (c.runes || []).forEach(r => { if (r) state.runes.push(r); });
    state.collection = state.collection.filter(x => x.uid !== c.uid);
  }

  function rafraichir() {
    saveState();
    renderDeckAndCollection();
    renderBoutique();
  }

  function monter(uid) {
    const inst = state.collection.find(c => c.uid === uid);
    if (!inst || inst.skillLvl >= 5) return;
    const doublon = doublonDe(inst.id, inst.uid);
    if (!doublon) return showToast('⚠️', 'Pas de doublon', 'Il faut une autre copie de cette carte, hors équipe');
    retirer(doublon);
    inst.skillLvl++;
    playSound('reward');
    showToast('⚡', `Skill +${inst.skillLvl}/5`, `${getSlimeData(inst.id).name} grandit grâce à un doublon`);
    rafraichir();
  }

  // Échange : la copie part, on reçoit un slime au hasard de même étoile (une espèce qu'on ne possède pas encore en priorité).
  // Si la copie était dans l'équipe, le slime reçu prend sa place.
  function echanger(id) {
    const doublon = copieEchangeable(id);
    if (!doublon) return showToast('⚠️', 'Pas de doublon', 'Il faut une copie en plus');
    const etoiles = getSlimeData(id).stars;
    const pool = SLIME_DB.filter(s => s.stars === etoiles && s.id !== id);
    if (!pool.length) return showToast('⚠️', 'Échange impossible', 'Aucun autre slime de cette étoile');
    const neufs = pool.filter(s => copiesDe(s.id) === 0);
    const liste = neufs.length ? neufs : pool;
    const recu = liste[Math.floor(Math.random() * liste.length)];
    const ancien = getSlimeData(id).name;
    const place = state.deck.indexOf(doublon.uid);
    retirer(doublon);
    const nouveau = {
      uid: makeId('u'), id: recu.id, level: 1, xp: 0, stars: recu.stars,
      skillLvl: 0, awakened: false, runes: [null, null, null, null]
    };
    state.collection.push(nouveau);
    if (place >= 0) state.deck[place] = nouveau.uid;
    registerSlidexOwned(recu.id);
    playSound('reward');
    showToast('⇄', `Échange ${'★'.repeat(etoiles)}`, `${ancien} ➜ ${getSlimeData(recu.id).name}${place >= 0 ? ' (dans l’équipe)' : ''}`);
    rafraichir();
  }

  function acheter(id) {
    const o = OBJETS.find(x => x.id === id);
    if (!o || boutiqueFermee() || (state.jetons || 0) < o.prix) return;
    state.jetons -= o.prix;
    state.achatsPartie = (state.achatsPartie || 0) + 1;
    const morceaux = grantRewardBundle(o.gain);
    playSound('reward');
    showToast(o.icone, `Acheté : ${o.nom}`, morceaux.join(' · '));
    if (boutiqueFermee()) showToast('🔒', 'Boutique fermée', 'Un seul achat par partie. Nouvelle partie pour la rouvrir.');
    updateHeader();
    rafraichir();
  }

  // Pas plus de deux notifications à la fois : elles ne couvrent pas tout l'écran
  const toastAvant = showToast;
  showToast = function (icone, titre, texte) {
    const zone = document.getElementById('toast-container');
    if (zone) while (zone.children.length >= 2) zone.firstElementChild.remove();
    return toastAvant(icone, titre, texte);
  };

  window.BQ = { monter, echanger, acheter };

  /* ---------- Doublons dans la grille Équipe / Collection : barre toujours visible ---------- */
  const grilleAvant = renderDeckAndCollection;
  renderDeckAndCollection = function () {
    grilleAvant();
    document.querySelectorAll('#collection-grid .card').forEach(carte => {
      const uid = carte.dataset.uid || carte.querySelector('.card-actions button').getAttribute('onclick').match(/'([^']+)'/)[1];
      const inst = state.collection.find(c => c.uid === uid);
      if (!inst || copiesDe(inst.id) < 2) return;
      const cible = copieEchangeable(inst.id);
      const monterOk = inst.skillLvl < 5 && !!doublonDe(inst.id, inst.uid);
      const rangee = document.createElement('div');
      rangee.className = 'bq-dup';
      rangee.innerHTML = `
        <button type="button" class="bq-b" ${monterOk ? '' : 'disabled'} onclick="BQ.monter('${inst.uid}')">⚡ Skill +1</button>
        <button type="button" class="bq-b bq-vert" ${cible ? '' : 'disabled'} onclick="BQ.echanger('${inst.id}')">⇄ Échanger</button>`;
      carte.appendChild(rangee);
    });
  };

  /* ---------- Boutique : dans l'onglet Sac, sous le bandeau ---------- */
  function creerZone() {
    if (!state) return;
    const onglet = document.getElementById('tab-inventory');
    if (!onglet || document.getElementById('bq-boutique')) return;
    const zone = document.createElement('section');
    zone.id = 'bq-boutique';
    const bandeau = onglet.querySelector('.hero-banner');
    if (bandeau) bandeau.after(zone); else onglet.prepend(zone);
  }

  function renderBoutique() {
    const zone = document.getElementById('bq-boutique');
    if (!zone) return;
    const jetons = state.jetons || 0;
    const ferme = boutiqueFermee();
    const ids = [...new Set(state.collection.map(c => c.id))].filter(id => copieEchangeable(id));
    zone.innerHTML = `
      <div class="bq-tete"><h2>🛒 Boutique</h2><span class="bq-jetons">🪙 <b>${jetons}</b> jetons</span></div>
      <p class="bq-aide">Échange un doublon contre un autre slime de même étoile : 3★ ↔ 3★, 4★ ↔ 4★, 5★ ↔ 5★. Un doublon hors équipe part en premier ; s'il est dans l'équipe, le slime reçu le remplace. Les jetons ne se gagnent plus ; ceux qu'il te reste servent aux objets, un seul achat par partie.</p>
      <h3 class="bq-titre">Doublons à échanger</h3>
      <div class="bq-grille">${ids.length ? ids.map(id => {
        const data = getSlimeData(id);
        return `
          <div class="bq-tuile">
            <div class="bq-img">${renderGemVisual(data, false)}</div>
            <div class="bq-nom">${data.name}</div>
            <div class="bq-sous">×${copiesDe(id)} • ${'★'.repeat(data.stars)}</div>
            <button type="button" class="bq-b bq-vert" onclick="BQ.echanger('${id}')">⇄ Échanger</button>
          </div>`;
      }).join('') : '<p class="bq-vide">Aucun doublon pour l\'instant.</p>'}</div>
      <h3 class="bq-titre">Objets</h3>
      ${ferme ? '<p class="bq-aide">Achat déjà fait cette partie : les objets rouvrent à la prochaine partie.</p>' : ''}
      <div class="bq-grille">${OBJETS.map(o => `
          <div class="bq-tuile">
            <div class="bq-icone">${o.icone}</div>
            <div class="bq-nom">${o.nom}</div>
            <div class="bq-sous">${o.desc}</div>
            <button type="button" class="bq-b" ${ferme || jetons < o.prix ? 'disabled' : ''} onclick="BQ.acheter('${o.id}')">🪙 ${o.prix}</button>
          </div>`).join('')}</div>`;
  }

  const sacAvant = renderInventoryTab;
  renderInventoryTab = function () {
    creerZone();
    sacAvant();
    renderBoutique();
  };
  creerZone();
})();
