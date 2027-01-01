// Cinématique d'invocation de Slime Tactics : à charger APRÈS game.js
(function () {
  const COULEURS = { 3: '#38bdf8', 4: '#e879f9', 5: '#fbbf24' };
  const scene = document.createElement('div');
  scene.id = 'invoc';
  scene.innerHTML = `
    <div class="iv-rayons"></div>
    <div class="iv-onde"></div>
    <div class="iv-contenu"></div>
    <div class="iv-boutons">
      <button class="iv-suite">Continuer</button>
      <button class="iv-passer">Tout voir</button>
    </div>`;
  document.body.appendChild(scene);
  const contenu = scene.querySelector('.iv-contenu');
  const suite = scene.querySelector('.iv-suite');
  const passer = scene.querySelector('.iv-passer');
  let tirages = [], i = 0, etape = 'ferme', minuteur;
  let videoAuDebut = false; // vrai seulement au lancement d'un tirage : la vidéo ne joue qu'une fois

  const carte = (p, neuf, detail = true) => `
    <div class="iv-case">
    <div class="hexa r${p.stars}" style="--c:${COULEURS[p.stars]}">
      <div class="hexa-fond">
        <div class="hexa-etoiles">${'★'.repeat(p.stars)}</div>
        <div class="hexa-image">${renderGemVisual(p, false)}</div>
        <div class="hexa-nom">${p.name}</div>
        <div class="hexa-role" style="color:${ELEMENTS[p.elem].color}">${ELEMENTS[p.elem].name} • ${p.role}</div>
        ${neuf ? '<div class="hexa-neuf">Nouveau !</div>' : ''}
      </div>
    </div>
    ${sortsHtml(p, detail)}
    </div>`;

  function particules(couleur, n) {
    for (let k = 0; k < n; k++) {
      const s = document.createElement('i');
      const a = Math.random() * Math.PI * 2, d = 150 + Math.random() * 350;
      s.className = 'iv-eclat';
      s.style.background = couleur;
      s.style.setProperty('--x', Math.cos(a) * d + 'px');
      s.style.setProperty('--y', Math.sin(a) * d + 'px');
      scene.appendChild(s);
      setTimeout(() => s.remove(), 1000);
    }
  }

  function phase(nom, stars) {
    etape = nom;
    scene.className = 'ouvert';
    void scene.offsetWidth; // relance les animations
    scene.className = `ouvert ${nom} s${stars}`;
    scene.style.setProperty('--c', COULEURS[stars]);
  }

  function charger(stars, icone) {
    clearTimeout(minuteur);
    phase('charge', stars);
    contenu.innerHTML = `<div class="iv-velin">${icone}</div>`;
    // Vidéo d'invocation (maj_invocation.js) : elle remplace l'attente, la révélation part à sa fin
    const avecVideo = videoAuDebut && window.MAJ_VIDEO && MAJ_VIDEO.jouer(stars, reveler);
    videoAuDebut = false;
    if (!avecVideo) minuteur = setTimeout(reveler, { 3: 800, 4: 1500, 5: 2500 }[stars]);
  }

  function reveler() {
    const t = tirages[i];
    phase('revele', t.p.stars);
    contenu.innerHTML = carte(t.p, t.neuf);
    particules(COULEURS[t.p.stars], { 3: 25, 4: 55, 5: 110 }[t.p.stars]);
    playSound(t.p.stars === 5 ? 'summon5' : t.p.stars === 4 ? 'summon4' : 'reward');
  }

  function resume() {
    clearTimeout(minuteur);
    const max = Math.max(...tirages.map(t => t.p.stars));
    phase('resume', max);
    contenu.innerHTML = `<div class="iv-grille">${tirages.map(t => carte(t.p, t.neuf, false)).join('')}</div>`;
    // Vidéo passée : les 4★ et 5★ popent une à une (boutique.css), avec une gerbe d'étincelles
    contenu.querySelectorAll('.iv-grille .hexa').forEach((el, k) => el.style.setProperty('--retard', (k * 0.12) + 's'));
    if (max >= 4) particules(COULEURS[max], max >= 5 ? 90 : 50);
  }

  function fermer() {
    clearTimeout(minuteur);
    etape = 'ferme';
    scene.className = '';
    contenu.innerHTML = '';
    isSummoning = false;
    refreshCurrentUI();
  }

  function avancer() {
    if (etape === 'charge') { clearTimeout(minuteur); reveler(); }
    else if (etape === 'resume' || tirages.length === 1) fermer();
    else if (++i >= tirages.length) resume();
    else if (tirages[i].p.stars === 5) charger(5, '🌟');
    else reveler();
  }

  scene.onclick = avancer;
  passer.onclick = e => { e.stopPropagation(); resume(); };

  openBooster = function (type, count) {
    const cfg = SCROLL_TYPES[type];
    if (isSummoning || !cfg) return;
    if ((state[cfg.stateKey] || 0) < count) return alert(`Pas assez de ${cfg.name} !`);
    isSummoning = true;
    state[cfg.stateKey] -= count;
    tirages = [];
    i = 0;
    for (let n = 0; n < count; n++) {
      const rarete = rollRarityFor(cfg);
      let pool = SLIME_DB.filter(s => cfg.elems.includes(s.elem) && s.stars === rarete);
      if (!pool.length) pool = SLIME_DB.filter(s => cfg.elems.includes(s.elem));
      const p = pool[Math.floor(Math.random() * pool.length)];
      state.collection.push({ uid: makeId('u'), id: p.id, level: 1, xp: 0, stars: p.stars,
        skillLvl: 0, awakened: false, runes: [null, null, null, null] });
      state.totalSummons = (state.totalSummons || 0) + 1;
      tirages.push({ p, neuf: registerSlidexOwned(p.id) });
    }
    saveState();
    document.getElementById('pull-results').innerHTML = '';
    document.getElementById('summon-msg').textContent = '';
    passer.hidden = count === 1;
    videoAuDebut = true;
    charger(Math.max(...tirages.map(t => t.p.stars)), cfg.icon);
  };
})();