// Maj visuelle : barre à 5 entrées (avec sous-onglets) et carte de l'histoire en chemin de nœuds.
// À charger après extension.js et extension2.js, avant lang.js.
(function () {
  let chapitre = null; // index du chapitre affiché
  let etape = null;    // index de l'étape sélectionnée dans ce chapitre
  // Carte longue IMG_1084 (756 × 1344) : une fenêtre de 800 px de haut par chapitre.
  // FENETRE_Y = haut de la fenêtre pour les chapitres 1 à 5 (le chapitre 1 est en bas de la carte).
  const CARTE_H = 1344, FENETRE_H = 800;
  const FENETRE_Y = [544, 380, 200, 20, 0];

  /* ---------- 1. Barre du bas : groupes et sous-onglets ---------- */
  const GROUPES = {
    campagne: ['story', 'tower'],
    equipe: ['deck', 'slidex'],
    invocations: ['booster'],
    donjons: ['dungeons'],
    sac: ['inventory', 'runes']
  };
  const groupeDe = tab => Object.keys(GROUPES).find(g => GROUPES[g].includes(tab));

  function surligner(tab) {
    const g = groupeDe(tab);
    document.querySelectorAll('.bb-btn').forEach(b => b.classList.toggle('active', b.dataset.groupe === g));
    document.querySelectorAll('.sous-onglets').forEach(s => {
      s.style.display = s.dataset.groupe === g ? '' : 'none';
      s.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    });
  }

  const changerOrigine = window.switchTab;
  let dernierOnglet = null;
  window.switchTab = function (tab) {
    // Entrée dans la Carte : on repart sur le chapitre le plus avancé
    if (tab === 'story' && dernierOnglet !== 'story') { chapitre = null; etape = null; }
    dernierOnglet = tab;
    const r = changerOrigine.apply(this, arguments);
    surligner(tab);
    return r;
  };
  const actif = document.querySelector('.tab.active');
  surligner(actif ? actif.id.replace('tab-', '') : 'story');

  /* ---------- 2. Carte de l'histoire ---------- */

  const diffOrigine = setStoryDiff;
  setStoryDiff = function (d) { chapitre = null; etape = null; diffOrigine(d); };

  const histoireOrigine = renderStoryTab; // = version d'extension.js (étoiles, Aperçu, Survie, Run)
  renderStoryTab = function () {
    const y = window.scrollY;
    histoireOrigine();
    construireCarte();
    window.scrollTo(0, y);
  };

  function construireCarte() {
    const conteneur = document.getElementById('story-zones');
    if (!conteneur) return;
    const diff = currentStoryDiff;
    const cartes = [...conteneur.children].filter(el => el.classList.contains('zone-card'));
    if (!cartes.length) return;

    // Chapitre par défaut : le plus avancé déjà débloqué
    const debloques = CAMPAIGN_ZONES.map((_, zi) => zi).filter(zi => isStageUnlocked(diff, zi, 0));
    if (chapitre === null || chapitre >= CAMPAIGN_ZONES.length) {
      chapitre = debloques.length ? debloques[debloques.length - 1] : 0;
    }

    const zone = CAMPAIGN_ZONES[chapitre];
    const cle = st => `${diff}_${zone.id}_${st.id}`;
    const etats = zone.stages.map((st, si) => ({
      st, si,
      fait: !!state.storyCleared[cle(st)],
      ouvert: isStageUnlocked(diff, chapitre, si),
      etoiles: (state.etoiles || {})[cle(st)] || 0
    }));

    // Étape par défaut : la première ouverte non terminée, sinon la dernière ouverte
    if (etape === null || !etats[etape] || !etats[etape].ouvert) {
      const suivante = etats.find(e => e.ouvert && !e.fait);
      const ouvertes = etats.filter(e => e.ouvert);
      etape = (suivante || ouvertes[ouvertes.length - 1] || etats[0]).si;
    }

    // Sélecteur de chapitres
    const chips = document.createElement('div');
    chips.className = 'carte-chapitres';
    CAMPAIGN_ZONES.forEach((z, zi) => {
      const ouvert = isStageUnlocked(diff, zi, 0);
      const termines = z.stages.filter(st => state.storyCleared[`${diff}_${z.id}_${st.id}`]).length;
      const b = document.createElement('button');
      b.className = 'carte-chap' + (zi === chapitre ? ' actif' : '') + (ouvert ? '' : ' verrou');
      b.innerHTML = `${z.name.split(/[—:]/)[0].trim()}<small>${termines}/${z.stages.length}${ouvert ? '' : ' 🔒'}</small>`;
      b.onclick = () => { chapitre = zi; etape = null; renderStoryTab(); };
      chips.appendChild(b);
    });
    conteneur.prepend(chips);

    // En-tête du chapitre
    const cartesDuChapitre = [...cartes[chapitre].querySelectorAll('.stage-card')];
    const termines = etats.filter(e => e.fait).length;
    const entete = document.createElement('div');
    entete.className = 'carte-entete';
    entete.innerHTML = `<h2>${zone.name}</h2><p>${zone.desc}</p>
      <div class="carte-barre"><i style="width:${Math.round(100 * termines / etats.length)}%"></i></div>
      <p style="margin-top:6px;">${termines}/${etats.length} étapes terminées • ${STORY_DIFFS[diff].label}</p>`;

    // Chemin de nœuds
    const chemin = document.createElement('div');
    chemin.className = 'carte-chemin';
    // Fenêtre de la carte longue pour ce chapitre ; étapes en zigzag, la 1re en bas, la dernière en haut
    chemin.style.backgroundPosition = `0 ${(FENETRE_Y[chapitre] ?? 0) / (CARTE_H - FENETRE_H) * 100}%`;
    const haut = 18, bas = 82, pas = etats.length > 1 ? (bas - haut) / (etats.length - 1) : 0;
    etats.forEach(e => {
      const n = document.createElement('button');
      const carteOrigine = cartesDuChapitre[e.si];
      const avatar = carteOrigine ? carteOrigine.querySelector('.stage-avatar') : null;
      n.className = 'noeud' + (e.st.isBossStage ? ' boss' : '') + (e.fait ? ' fait' : '') +
        (e.ouvert ? '' : ' verrou') + (e.si === etape ? ' actif' : '');
      const etat = e.fait ? '✅' : (e.ouvert ? '' : '🔒');
      n.innerHTML = `<span class="noeud-cercle">${avatar ? avatar.innerHTML : ''}<span class="noeud-etat">${etat}</span></span>` +
        `<span class="noeud-nom">${e.st.name.split(' ')[0]}</span>` +
        `<span class="noeud-etoiles">${'★'.repeat(e.etoiles)}${'☆'.repeat(3 - e.etoiles)}</span>`;
      n.style.top = (bas - e.si * pas) + '%';
      n.style.left = e.si % 2 === 0 ? '34%' : '66%';
      n.onclick = () => { etape = e.si; renderStoryTab(); };
      chemin.appendChild(n);
    });

    // Panneau de l'étape choisie : on déplace le bloc d'origine (Combattre, Aperçu) pour garder sa logique
    const panneau = document.createElement('div');
    panneau.className = 'carte-panneau';
    const carteChoisie = cartesDuChapitre[etape];
    const corps = carteChoisie ? carteChoisie.querySelector('.stage-body') : null;
    if (corps) panneau.appendChild(corps);

    // Les cartes d'origine restent dans le DOM (le jeu les lit), mais elles sont cachées
    cartes.forEach((c, i) => { c.style.display = i === chapitre ? '' : 'none'; });
    const entetesZone = cartes[chapitre].querySelector('.zone-header');
    const rangee = cartes[chapitre].querySelector('.stages-row');
    if (entetesZone) entetesZone.style.display = 'none';
    // Chemin et panneau dans un même bloc : colonnes sur PC, empilés sur téléphone
    const mise = document.createElement('div');
    mise.className = 'carte-corps';
    mise.append(chemin, panneau);
    if (rangee) {
      rangee.style.display = 'none';
      rangee.after(entete);
      entete.after(mise);
    }
  }
})();
