// Doublons et boutique (Slime Tactics) : à charger en dernier, après maj.js et lang.js.
// - Une copie en double peut monter un slime (⚡ Skill +1) ou être sacrifiée contre des jetons (🪙).
// - La boutique (onglet Sac) vend des objets payés en jetons.
(function () {
  // ---- Réglages faciles à changer ----
  // Jetons donnés par un doublon sacrifié, selon ses étoiles
  const VALEUR_DOUBLON = { 3: 1, 4: 3, 5: 8, 6: 15 };
  // Objets de la boutique : prix en jetons ; le gain passe par grantRewardBundle (game.js)
  const OBJETS = [
    { id: 'or',      icone: '🟡', nom: 'Or x300',            desc: 'Pour les niveaux et les étoiles.',   prix: 2,  gain: { gold: 300 } },
    { id: 'xp',      icone: '🧪', nom: "Potion d'XP",        desc: '+500 XP sur un slime.',              prix: 3,  gain: { xpPotion: 1 } },
    { id: 'royale',  icone: '👑', nom: 'Gelée Royale',       desc: '+1 Skill sur un slime.',             prix: 6,  gain: { royalJelly: 1 } },
    { id: 'classic', icone: '🎴', nom: 'Vélin Mystique',     desc: 'Invoque un Slime Feu, Eau ou Vent.', prix: 20, gain: { boosters: 1 } },
    { id: 'ld',      icone: '☯️', nom: 'Vélin Noir & Blanc', desc: 'Un tirage Noir & Blanc.',            prix: 60, gain: { ldBoosters: 1 } },
    { id: 'legend',  icone: '🌟', nom: 'Vélin Légendaire',   desc: 'Un tirage légendaire.',              prix: 100, gain: { legendScrolls: 1 } }
  ];

  const valeur = c => VALEUR_DOUBLON[c.stars] || 1;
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

  function sacrifier(id) {
    if (boutiqueFermee()) return;
    const doublon = doublonDe(id, null);
    if (!doublon) return;
    const gain = valeur(doublon);
    retirer(doublon);
    state.jetons = (state.jetons || 0) + gain;
    playSound('click');
    showToast('🪙', 'Doublon sacrifié', `+${gain} jeton${gain > 1 ? 's' : ''} (total : ${state.jetons})`);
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

  window.BQ = { monter, sacrifier, acheter };

  /* ---------- Doublons dans la grille Équipe / Collection : barre toujours visible ---------- */
  const grilleAvant = renderDeckAndCollection;
  renderDeckAndCollection = function () {
    grilleAvant();
    document.querySelectorAll('#collection-grid .card').forEach(carte => {
      const uid = carte.dataset.uid || carte.querySelector('.card-actions button').getAttribute('onclick').match(/'([^']+)'/)[1];
      const inst = state.collection.find(c => c.uid === uid);
      if (!inst || copiesDe(inst.id) < 2) return;
      const cible = doublonDe(inst.id, null);
      const monterOk = inst.skillLvl < 5 && !!doublonDe(inst.id, inst.uid);
      const rangee = document.createElement('div');
      rangee.className = 'bq-dup';
      rangee.innerHTML = `
        <button type="button" class="bq-b" ${monterOk ? '' : 'disabled'} onclick="BQ.monter('${inst.uid}')">⚡ Skill +1</button>
        ${boutiqueFermee() ? '' : `<button type="button" class="bq-b bq-vert" ${cible ? '' : 'disabled'} onclick="BQ.sacrifier('${inst.id}')">🪙 +${cible ? valeur(cible) : 0}</button>`}`;
      carte.appendChild(rangee);
    });
  };

  /* ---------- Boutique : dans l'onglet Sac, sous le bandeau ---------- */
  function creerZone() {
    if (!state || boutiqueFermee()) { document.getElementById('bq-boutique')?.remove(); return; }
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
    if (boutiqueFermee()) { zone.remove(); return; }
    const jetons = state.jetons || 0;
    const ids = [...new Set(state.collection.map(c => c.id))].filter(id => doublonDe(id, null));
    zone.innerHTML = `
      <div class="bq-tete"><h2>🛒 Boutique</h2><span class="bq-jetons">🪙 <b>${jetons}</b> jetons</span></div>
      <p class="bq-aide">Sacrifie un doublon hors équipe pour gagner des jetons : 3★ = 1 · 4★ = 3 · 5★ = 8. Les objets se paient en jetons, un seul achat par partie.</p>
      <h3 class="bq-titre">Doublons à sacrifier</h3>
      <div class="bq-grille">${ids.length ? ids.map(id => {
        const data = getSlimeData(id);
        const cible = doublonDe(id, null);
        return `
          <div class="bq-tuile">
            <div class="bq-img">${renderGemVisual(data, false)}</div>
            <div class="bq-nom">${data.name}</div>
            <div class="bq-sous">×${copiesDe(id)} • ${'★'.repeat(cible.stars)}</div>
            <button type="button" class="bq-b bq-vert" onclick="BQ.sacrifier('${id}')">🪙 +${valeur(cible)}</button>
          </div>`;
      }).join('') : '<p class="bq-vide">Aucun doublon hors équipe pour l\'instant.</p>'}</div>
      <h3 class="bq-titre">Objets</h3>
      <div class="bq-grille">${OBJETS.map(o => `
          <div class="bq-tuile">
            <div class="bq-icone">${o.icone}</div>
            <div class="bq-nom">${o.nom}</div>
            <div class="bq-sous">${o.desc}</div>
            <button type="button" class="bq-b" ${jetons < o.prix ? 'disabled' : ''} onclick="BQ.acheter('${o.id}')">🪙 ${o.prix}</button>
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
