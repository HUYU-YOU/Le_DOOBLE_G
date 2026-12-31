// ==========================================
// SOMMET DE LA TOUR (étage 51)
// Après l'étage 50 : petite animation de montée, puis les 5 boss combattent ensemble.
// ==========================================
(function () {
  let enCours = null;

  function jouerMontee(surFin) {
    if (enCours) return;
    const el = document.createElement('div');
    el.id = 'sommet-overlay';
    const marches = [0, 1, 2, 3, 4, 5].map(i =>
      `<span class="som-marche" style="left:${14 + i * 12}%;bottom:${6 + i * 7}%;animation-delay:${0.25 + i * 0.3}s"></span>`
    ).join('');
    el.innerHTML = `
      <div class="som-faisceau"></div>
      ${marches}
      <div class="som-titre">ÉTAGE ${TOWER_SOMMET.floor}</div>
      <div class="som-sous">Le sommet : les 5 gardiens de la tour combattent ensemble.</div>
      <div class="som-passer">Touche pour passer</div>`;
    document.body.appendChild(el);
    enCours = el;

    let termine = false;
    const minuterie = setTimeout(fin, 3200);
    function fin() {
      if (termine) return;
      termine = true;
      clearTimeout(minuterie);
      el.remove();
      enCours = null;
      if (surFin) surFin();
    }
    el.addEventListener('click', fin);
  }

  window.lancerSommet = function () {
    if (getDeckInstances().length === 0) return alert('Ajoute au moins 1 Slime dans ton Deck !');
    exitBattle();
    jouerMontee(() => startTowerFloor(TOWER_SOMMET.floor));
  };
})();
