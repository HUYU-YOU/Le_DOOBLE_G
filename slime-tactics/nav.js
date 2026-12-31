// Icônes de la barre du bas et logo : à charger en DERNIER (après lang.js)
(function () {
  const ICONES = {
    'tab-story': 'icone_campagne.png',
    'tab-dungeons': 'icone_donjons.png',
    'tab-tower': 'icone_tour.png',
    'tab-booster': 'icone_invocations.png',
    'tab-inventory': 'icone_inventaire_runes.png',
    'tab-deck': 'icone_equipe_slimes.png'
  };
  const PICTO = /^\s*\p{Extended_Pictographic}\uFE0F?\s*/u;

  function remplacer() {
    document.querySelectorAll('nav button[data-tab]').forEach(btn => {
      const icone = ICONES['tab-' + btn.dataset.tab];
      if (!icone || btn.querySelector('img.nav-ico')) return;
      const texte = [...btn.childNodes].find(n => n.nodeType === 3 && PICTO.test(n.nodeValue));
      if (!texte) return;
      texte.nodeValue = texte.nodeValue.replace(PICTO, '');
      const img = document.createElement('img');
      img.className = 'nav-ico';
      img.src = 'nav/' + icone;
      img.alt = '';
      btn.prepend(img);
    });
  }

  const titre = document.getElementById('game-title');
  if (titre && !titre.querySelector('img')) {
    titre.innerHTML = '<img src="nav/logo_slime_tactics.png" alt="Slime Tactics" class="logo-img">';
  }

  remplacer();
  // Les onglets sont reconstruits par le jeu : on remet les icônes à chaque changement
  new MutationObserver(remplacer).observe(document.querySelector('nav'), { childList: true, subtree: true });
})();
