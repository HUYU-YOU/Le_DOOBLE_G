// Combat réduit : à charger après extensions.js (et avant lang.js)
(function () {
  const overlay = document.getElementById('battle-overlay');
  let reduit = false;

  const mini = document.createElement('button');
  mini.style.cssText = 'display:none;position:fixed;right:10px;bottom:90px;z-index:150;padding:10px 14px;border-radius:16px;' +
    'border:2px solid #4be3a0;background:#0d2c33;color:#fff;font:800 .75rem Nunito,sans-serif;text-align:left;white-space:pre-line;' +
    'box-shadow:0 6px 16px rgba(0,0,0,.5);cursor:pointer';
  document.body.appendChild(mini);

  function majMini() {
    if (!reduit) return;
    const pv = liste => Math.round(100 * liste.reduce((s, u) => s + u.hp, 0) / (liste.reduce((s, u) => s + u.maxHp, 0) || 1));
    let etat = battle.auto ? '🤖 Auto' : (battle.turnUnit && battle.turnUnit.side === 'ally' ? '👉 À toi de jouer' : '⏳ En cours');
    if (!battle.active && !loopState.active) etat = '🏁 Terminé';
    mini.textContent = `⚔️ Voir le combat • ${etat}\n💚 ${pv(battle.allies)} %   💀 ${pv(battle.enemies)} %`;
  }
  setInterval(majMini, 500);

  function montrer(oui) {
    reduit = !oui;
    overlay.style.display = oui ? 'flex' : 'none';
    mini.style.display = oui ? 'none' : 'block';
    if (oui) renderArena(); else { refreshCurrentUI(); majMini(); }
  }
  mini.onclick = () => montrer(true);

  const bouton = document.createElement('button');
  bouton.className = 'btn btn-sm btn-glass';
  bouton.textContent = '➖ Réduire';
  bouton.onclick = () => montrer(false);
  document.getElementById('btn-speed').after(bouton);

  // Une boucle de donjon relance un combat : il reste réduit
  const ouvrir = openBattleOverlay;
  openBattleOverlay = (elem, titre, ...reste) => { ouvrir(elem, titre, ...reste); if (reduit) overlay.style.display = 'none'; };

  const quitter = exitBattle;
  exitBattle = () => { reduit = false; mini.style.display = 'none'; quitter(); };

  // Pas de textes de dégâts quand le combat est caché
  const flottant = spawnFloatText;
  spawnFloatText = (...args) => { if (!reduit) flottant(...args); };

  // Impossible de lancer un 2e combat par-dessus le premier
  document.addEventListener('click', e => {
    if (!reduit || !(battle.active || loopState.active)) return;
    if (e.target.closest('.stage-card button, .dungeon-controls button, .tower-floor-btn, #btn-tower-start, #tab-story .ext-barre button')) {
      e.stopPropagation();
      showToast('⚔️', 'Combat en cours', 'Termine-le ou quitte-le avant d’en lancer un autre.');
    }
  }, true);
})();
