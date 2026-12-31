// Navigation simplifiée : 5 entrées principales, avec sous-onglets dans chaque section.
// Les onglets d'origine (tab-*) restent en place pour que le reste du jeu fonctionne.
(function () {
  const CHEMIN = 'assets/MAJ/';
  const GROUPES = [
    { id: 'campagne',    label: 'Carte',        ico: 'icone_campagne.png',        tabs: [['story', '🗺️ Carte'], ['tower', '🗼 Tour']] },
    { id: 'equipe',      label: 'Équipe',       ico: 'icone_equipe_slimes.png',   tabs: [['deck', '🃏 Équipe'], ['slidex', '📖 Slidex']] },
    { id: 'invocations', label: 'Invocations',  ico: 'icone_invocations.png',     tabs: [['booster', '✨ Autel']] },
    { id: 'donjons',     label: 'Donjons',      ico: 'icone_donjons.png',         tabs: [['dungeons', '🏰 Donjons & Éveil']] },
    { id: 'sac',         label: 'Sac / Runes',  ico: 'icone_inventaire_runes.png', tabs: [['inventory', '🎒 Sac'], ['runes', '💎 Runes']] }
  ];

  function groupeDe(tab) {
    return GROUPES.find(g => g.tabs.some(t => t[0] === tab));
  }

  function init() {
    const ancienNav = document.querySelector('nav');
    if (!ancienNav) return;

    // 1) Nouvelle barre à 5 entrées
    const nav = document.createElement('nav');
    nav.id = 'nav-groupes';
    GROUPES.forEach(g => {
      const b = document.createElement('button');
      b.dataset.groupe = g.id;
      const img = document.createElement('img');
      img.src = CHEMIN + g.ico;
      img.alt = '';
      img.className = 'nav-ico';
      const span = document.createElement('span');
      span.textContent = g.label;
      b.append(img, span);
      b.addEventListener('click', () => window.switchTab(g.tabs[0][0]));
      nav.appendChild(b);
    });
    ancienNav.style.display = 'none';
    ancienNav.parentNode.insertBefore(nav, ancienNav);

    // 2) Badges existants déplacés dans les nouvelles entrées (les IDs restent valides)
    const badges = { 'nav-summon-badge': 'invocations', 'nav-inv-badge': 'sac', 'nav-slidex-badge': 'equipe' };
    Object.entries(badges).forEach(([id, gid]) => {
      const el = document.getElementById(id);
      const btn = nav.querySelector('[data-groupe="' + gid + '"]');
      if (el && btn) btn.appendChild(el);
    });

    // 3) Sous-onglets dans chaque section d'un groupe à plusieurs onglets
    GROUPES.forEach(g => {
      if (g.tabs.length < 2) return;
      g.tabs.forEach(([tab]) => {
        const sec = document.getElementById('tab-' + tab);
        if (!sec) return;
        const bande = document.createElement('div');
        bande.className = 'sous-onglets';
        bande.dataset.groupe = g.id;
        g.tabs.forEach(([t, lib]) => {
          const b = document.createElement('button');
          b.textContent = lib;
          b.dataset.tab = t;
          b.addEventListener('click', () => window.switchTab(t));
          bande.appendChild(b);
        });
        sec.prepend(bande);
      });
    });

    // 4) Mise en surbrillance selon l'onglet actif
    function rafraichir(actif) {
      const g = groupeDe(actif);
      nav.querySelectorAll('button[data-groupe]').forEach(b => {
        b.classList.toggle('active', !!g && b.dataset.groupe === g.id);
      });
      document.querySelectorAll('.sous-onglets').forEach(s => {
        s.style.display = (g && s.dataset.groupe === g.id) ? '' : 'none';
        s.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === actif));
      });
    }

    const original = window.switchTab;
    if (typeof original === 'function') {
      window.switchTab = function (id) {
        const r = original.apply(this, arguments);
        rafraichir(id);
        return r;
      };
    }
    const actuel = document.querySelector('.tab.active');
    rafraichir(actuel ? actuel.id.replace('tab-', '') : 'story');

    // 5) Logo à la place de l'emoji du titre
    const titre = document.getElementById('game-title');
    if (titre) titre.innerHTML = '<img src="' + CHEMIN + 'logo_slime_tactics_v2.webp" alt="Slime Tactics" class="logo-img">';
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
