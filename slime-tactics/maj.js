// Maj visuelle : barre à 5 entrées (avec sous-onglets), carte de l'histoire d'un seul tenant (plein écran)
// et explications au toucher. À charger après extension.js et extension2.js, avant lang.js.
(function () {
  // Carte longue unique (724 × 2172) : les 5 biomes dans l'ordre de l'Histoire (eau, feu, vent, ténèbres, lumière), le chapitre 1 en bas, le chapitre 5 (sanctuaire) en haut.
  const CARTE_W = 724, CARTE_H = 2172;
  // Bande de chaque chapitre sur l'image (haut, bas en pixels), dans l'ordre chapitre 1 à 5
  const BANDES = [[1777, 2172], [1392, 1777], [820, 1392], [415, 820], [0, 415]];
  // Pastilles des étapes (x, y en pixels de l'image), dans l'ordre des étapes : la première est en bas du chapitre
  const PASTILLES = [
    [[240, 2102], [460, 2012], [275, 1933]],
    [[459, 1751], [280, 1675], [452, 1602]],
    [[290, 1351], [485, 1107], [268, 1023]],
    [[225, 685], [451, 605], [250, 540]],
    [[290, 398], [430, 243], [285, 187], [363, 136]]
  ];

  let choix = null;         // { zi, si } : étape affichée dans le panneau (null = la prochaine à jouer)
  let frontiereVue = null;  // prochaine étape à jouer, telle que vue au dernier affichage
  let recentrer = true;     // se placer sur l'étape choisie au lieu de garder le défilement

  /* ---------- 0. Explications au toucher : plus de texte permanent ---------- */
  const bulle = document.createElement('div');
  bulle.id = 'aide-bulle';
  document.body.appendChild(bulle);
  let minuteurBulle = null;

  // Les textes d'en-tête (bandeaux et autel) se cachent : on touche le titre pour les lire
  function texteAuToucher() {
    document.querySelectorAll('.hero-banner, .altar-header').forEach(bloc => {
      const titre = bloc.querySelector('h1');
      const texte = bloc.querySelector('p');
      if (!titre || !texte || titre.classList.contains('titre-aide')) return;
      titre.classList.add('titre-aide');
      titre._aideEl = texte;      // lu en direct au toucher (le texte peut changer)
      texte.classList.add('aide-cache');
    });
  }
  texteAuToucher();

  document.addEventListener('click', e => {
    const cible = e.target.closest('[data-aide], .titre-aide');
    clearTimeout(minuteurBulle);
    const texte = cible ? (cible._aideEl ? cible._aideEl.textContent : (cible.dataset.aide || '')).trim() : '';
    if (!texte) { bulle.classList.remove('visible'); return; }
    bulle.textContent = texte;
    bulle.classList.add('visible');
    minuteurBulle = setTimeout(() => bulle.classList.remove('visible'), 4500);
  });

  /* ---------- 1. Barre du bas : groupes et sous-onglets ---------- */
  const GROUPES = {
    campagne: ['story', 'tower'],
    equipe: ['deck', 'slidex'],
    invocations: ['booster'],
    donjons: ['dungeons'],
    sac: ['inventory', 'runes', 'shop']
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
    // Entrée dans la Carte : on repart sur la prochaine étape à jouer, en haut de la page
    if (tab === 'story' && dernierOnglet !== 'story') { choix = null; window.scrollTo(0, 0); }
    dernierOnglet = tab;
    document.body.classList.toggle('onglet-carte', tab === 'story');
    const r = changerOrigine.apply(this, arguments);
    surligner(tab);
    return r;
  };
  const actif = document.querySelector('.tab.active');
  surligner(actif ? actif.id.replace('tab-', '') : 'story');
  document.body.classList.toggle('onglet-carte', !actif || actif.id === 'tab-story');

  /* ---------- 2. Carte de l'histoire : une seule carte, chapitre 1 en bas, on monte au fil de la progression ---------- */

  // Survie et Run (créés par extension.js) : gardés ici, car la carte est reconstruite à chaque affichage
  let survieEl = null;
  const diffOrigine = setStoryDiff;
  setStoryDiff = function (d) { choix = null; diffOrigine(d); };

  const histoireOrigine = renderStoryTab; // = version de extension.js (étoiles, Aperçu, Survie, Run)
  renderStoryTab = function () {
    const ancienne = document.querySelector('#story-zones .carte-monde');
    const defilement = ancienne ? ancienne.scrollTop : null;
    histoireOrigine();
    construireCarte(defilement);
  };

  const cle = (diff, zi, si) => `${diff}_${CAMPAIGN_ZONES[zi].id}_${CAMPAIGN_ZONES[zi].stages[si].id}`;
  const fait = (diff, zi, si) => !!state.storyCleared[cle(diff, zi, si)];

  // Prochaine étape à jouer : la première ouverte non terminée, sinon la dernière ouverte
  function frontiere(diff) {
    const ouvertes = [];
    CAMPAIGN_ZONES.forEach((z, zi) => z.stages.forEach((st, si) => {
      if (isStageUnlocked(diff, zi, si)) ouvertes.push({ zi, si, termine: fait(diff, zi, si) });
    }));
    const suivante = ouvertes.find(e => !e.termine) || ouvertes[ouvertes.length - 1] || { zi: 0, si: 0 };
    return { zi: suivante.zi, si: suivante.si };
  }

  function construireCarte(defilementPrec) {
    const conteneur = document.getElementById('story-zones');
    if (!conteneur) return;
    const diff = currentStoryDiff;
    const cartesOrigine = [...conteneur.children].filter(el => el.classList.contains('zone-card'));
    if (cartesOrigine.length !== CAMPAIGN_ZONES.length) return;
    // Les cartes d'origine restent dans le DOM (le jeu les lit), mais elles ne s'affichent plus
    cartesOrigine.forEach(c => { c.style.display = 'none'; });

    // On se place sur la prochaine étape à jouer dès que la progression avance
    const suivante = frontiere(diff);
    const cleSuivante = `${diff}_${suivante.zi}_${suivante.si}`;
    if (choix === null || cleSuivante !== frontiereVue || !isStageUnlocked(diff, choix.zi, choix.si)) {
      choix = suivante;
      recentrer = true;
    }
    frontiereVue = cleSuivante;

    const bloc = document.createElement('div');
    bloc.className = 'carte-bloc';
    const monde = document.createElement('div');
    monde.className = 'carte-monde';
    const long = document.createElement('div');
    long.className = 'carte-long';
    // Chapitre verrouillé : son biome est assombri
    CAMPAIGN_ZONES.forEach((zone, zi) => {
      if (isStageUnlocked(diff, zi, 0)) return;
      const [haut, bas] = BANDES[zi];
      const voile = document.createElement('div');
      voile.className = 'carte-voile';
      voile.style.top = (haut / CARTE_H * 100) + '%';
      voile.style.height = ((bas - haut) / CARTE_H * 100) + '%';
      long.appendChild(voile);
    });
    // Chapitre 1 en bas, chapitre 5 en haut : le joueur part du bas et monte
    CAMPAIGN_ZONES.forEach((zone, zi) => {
      zone.stages.forEach((st, si) => long.appendChild(construireNoeud(diff, zi, si, st, cartesOrigine[zi])));
    });
    monde.appendChild(long);
    bloc.append(monde, construirePanneau(diff, cartesOrigine));
    conteneur.appendChild(bloc);

    requestAnimationFrame(() => {
      ajusterHauteur();
      if (recentrer || defilementPrec === null) {
        const cible = monde.querySelector('.noeud.actif');
        if (cible) {
          const y = cible.getBoundingClientRect().top - monde.getBoundingClientRect().top + monde.scrollTop;
          monde.scrollTop = y - monde.clientHeight / 2;
        }
      } else {
        monde.scrollTop = defilementPrec;
      }
      recentrer = false;
    });
  }

  // Une étape = une pastille posée sur la route de la carte, à la position relevée sur l'image
  function construireNoeud(diff, zi, si, st, carteOrigine) {
    const ok = isStageUnlocked(diff, zi, si);
    const termine = fait(diff, zi, si);
    const etoiles = (state.etoiles || {})[cle(diff, zi, si)] || 0;
    const cartesEtapes = [...carteOrigine.querySelectorAll('.stage-card')];
    const avatar = cartesEtapes[si] ? cartesEtapes[si].querySelector('.stage-avatar') : null;
    const estChoisie = choix !== null && choix.zi === zi && choix.si === si;
    const [x, y] = PASTILLES[zi][si] || [CARTE_W / 2, CARTE_H / 2];
    // Si l'étape suivante est juste en dessous, le libellé passe au-dessus pour ne pas la recouvrir
    const dessus = PASTILLES.flat().some(([x2, y2]) => y2 > y && y2 - y < 120 && Math.abs(x2 - x) < 120);
    const n = document.createElement('button');
    n.type = 'button';
    n.className = 'noeud' + (st.isBossStage ? ' boss' : '') + (dessus ? ' etiquette-haut' : '') + (termine ? ' fait' : '') +
      (ok ? '' : ' verrou') + (estChoisie ? ' actif' : '');
    const etat = termine ? '✅' : (ok ? '' : '🔒');
    n.innerHTML = `<span class="noeud-cercle">${avatar ? avatar.innerHTML : ''}<span class="noeud-etat">${etat}</span></span>` +
      `<span class="noeud-ligne"><span class="noeud-nom">${st.name.split(' ')[0]}</span>` +
      `<span class="noeud-etoiles">${'★'.repeat(etoiles)}${'☆'.repeat(3 - etoiles)}</span></span>`;
    n.style.left = (x / CARTE_W * 100) + '%';
    n.style.top = (y / CARTE_H * 100) + '%';
    n.onclick = () => { choix = { zi, si }; recentrer = false; renderStoryTab(); };
    return n;
  }

  // Panneau posé sur le bas de la carte : nom de l'étape, Combattre, Aperçu (les boutons d'origine sont déplacés)
  function construirePanneau(diff, cartesOrigine) {
    const zi = choix.zi, zone = CAMPAIGN_ZONES[zi];
    const termines = zone.stages.filter((st, si) => fait(diff, zi, si)).length;
    const panneau = document.createElement('div');
    panneau.className = 'carte-panneau';

    const entete = document.createElement('div');
    entete.className = 'cp-entete';
    const totalEtapes = CAMPAIGN_ZONES.reduce((acc, z) => acc + z.stages.length, 0) * 3;
    const dejaFaites = Object.keys(state.storyCleared || {}).length;
    entete.dataset.aide = `${zone.name} : ${zone.desc}`;
    entete.innerHTML = `<span>${zone.name.includes('—') ? zone.name.split('—')[1].trim() : zone.name}</span>` +
      `<span>${STORY_DIFFS[diff].label} · ${dejaFaites}/${totalEtapes}</span>`;
    const barre = document.createElement('div');
    barre.className = 'carte-barre';
    barre.innerHTML = `<i style="width:${Math.round(100 * termines / zone.stages.length)}%"></i>`;
    panneau.append(entete, barre);

    const carteEtape = cartesOrigine[zi].querySelectorAll('.stage-card')[choix.si];
    const corps = carteEtape ? carteEtape.querySelector('.stage-body') : null;
    if (corps) {
      const nomEtape = corps.querySelector('.stage-name');
      const recompense = corps.querySelector('.stage-reward, .cleared-tag');
      // La récompense n'est pas écrite : elle apparaît quand on touche le nom de l'étape
      if (nomEtape && recompense) nomEtape.dataset.aide = recompense.textContent.trim();
      panneau.appendChild(corps);
    }
    // Survie et Run passent en bas du panneau, en petite rangée
    if (!survieEl) survieEl = document.getElementById('story-survie');
    if (survieEl) panneau.appendChild(survieEl);
    return panneau;
  }

  // La carte remplit tout l'espace entre la barre du haut et la barre du bas ; le panneau se pose dessus
  function ajusterHauteur() {
    const bloc = document.querySelector('#story-zones .carte-bloc');
    if (!bloc) return;
    const nav = document.querySelector('nav.barre-bas');
    const enBas = !!nav && getComputedStyle(nav).position === 'fixed';
    const basEcran = enBas ? nav.getBoundingClientRect().top : window.innerHeight;
    bloc.style.height = Math.max(320, basEcran - bloc.getBoundingClientRect().top - 6) + 'px';
    const panneau = bloc.querySelector('.carte-panneau');
    const monde = bloc.querySelector('.carte-monde');
    // Espace en bas pour que le dernier nœud reste visible au-dessus du panneau
    if (panneau && monde) monde.style.paddingBottom = (panneau.offsetHeight + 44) + 'px';
  }
  window.addEventListener('resize', () => requestAnimationFrame(ajusterHauteur));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => requestAnimationFrame(ajusterHauteur));
})();
