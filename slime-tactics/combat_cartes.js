// Cartes de combat (Slime Tactics) : chaque carte reçoit son élément (data-elem),
// utilisé par combat_cartes.css pour la couleur du cadre et du fond.
(function () {
  const rendu = renderArena;
  renderArena = function () {
    rendu();
    [...(battle.allies || []), ...(battle.enemies || [])].forEach(u => {
      const el = document.getElementById('fighter_' + u.bid);
      if (el) el.dataset.elem = u.elem || '';
    });
  };
})();
