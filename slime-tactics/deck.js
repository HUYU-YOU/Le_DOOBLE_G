// Vue compacte "Slimes & Deck" : à charger APRÈS game.js
(function () {
  const grille = document.getElementById('collection-grid');
  let ouverte = null;

  const rendu = renderDeckAndCollection;
  renderDeckAndCollection = function () {
    rendu();
    grille.querySelectorAll('.card').forEach(carte => {
      const premier = carte.querySelector('.card-actions button');
      const uid = premier.getAttribute('onclick').match(/'([^']+)'/)[1];
      carte.dataset.uid = uid;
      carte.classList.toggle('ouverte', uid === ouverte);
      const gerer = document.createElement('button');
      gerer.className = 'btn-gerer';
      gerer.textContent = uid === ouverte ? 'Fermer' : 'Gérer';
      gerer.onclick = () => {
        ouverte = ouverte === uid ? null : uid;
        renderDeckAndCollection();
      };
      carte.appendChild(gerer);
    });
  };

  // Toucher une carte = l'ajouter ou la retirer de l'équipe
  grille.addEventListener('click', e => {
    const carte = e.target.closest('.card');
    if (!carte || e.target.closest('button') || carte.classList.contains('ouverte')) return;
    toggleDeck(carte.dataset.uid);
  });
})();
