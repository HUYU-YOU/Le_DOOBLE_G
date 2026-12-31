// Extension 2 : à charger juste après extension.js
(function () {
  const css = document.createElement('style');
  css.textContent = `#collection-grid .card,.slidex-card,#deck-slots .deck-slot{position:relative}
    .nb-copies{position:absolute;right:3px;bottom:34px;z-index:5;min-width:24px;padding:2px 6px;border-radius:12px;
    background:#ffcf5c;color:#2b1a00;font:900 .75rem Nunito,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.6);pointer-events:none}`;
  document.head.appendChild(css);

  /* ---------- Combien de fois on a chaque carte ---------- */
  const copies = id => state.collection.filter(c => c.id === id).length;
  function pastille(el, id) {
    el.querySelector('.nb-copies')?.remove();
    const n = copies(id);
    if (n > 1) el.insertAdjacentHTML('beforeend', `<span class="nb-copies">×${n}</span>`);
  }
  const deck0 = renderDeckAndCollection;
  renderDeckAndCollection = function () {
    deck0();
    document.querySelectorAll('#collection-grid .card').forEach(carte => {
      const uid = carte.querySelector('.card-actions button').getAttribute('onclick').match(/'([^']+)'/)[1];
      const nom = carte.querySelector('.card-name');
      nom.textContent = nom.textContent.replace(/ ×\d+/, '');
      pastille(carte, state.collection.find(c => c.uid === uid).id);
    });
  };
  const slidex0 = renderSlidexTab;
  renderSlidexTab = function () {
    slidex0();
    document.querySelectorAll('#slidex-grid .slidex-card:not(.missing)').forEach(carte => {
      const s = SLIME_DB.find(x => x.name === carte.querySelector('.slidex-name').textContent);
      if (s) pastille(carte, s.id);
    });
  };

  /* ---------- Paliers de Survie (une seule fois chacun) ---------- */
  const PALIERS = { 10: { boosters: 2 }, 20: { ldBoosters: 1 }, 30: { legendScrolls: 1, royalJelly: 1 } };
  const fin0 = endBattle;
  endBattle = function (win) {
    fin0(win);
    if (battle.mode !== 'survie') return;
    state.surviePaliers = state.surviePaliers || {};
    Object.entries(PALIERS).forEach(([vague, gain]) => {
      if (battle.waveIdx < vague || state.surviePaliers[vague]) return;
      state.surviePaliers[vague] = true;
      grantRewardBundle(gain).forEach(t => document.getElementById('result-rewards')
        .insertAdjacentHTML('beforeend', `<span class="reward-chip">${t} (vague ${vague})</span>`));
    });
    saveState();
  };

  /* ---------- Cadeau quotidien ---------- */
  window.addEventListener('DOMContentLoaded', () => {
    const jour = d => d.toDateString();
    const hier = new Date(); hier.setDate(hier.getDate() - 1);
    const c = state.cadeau || {};
    if (c.jour === jour(new Date())) return;
    const serie = c.jour === jour(hier) ? c.serie + 1 : 1;
    state.cadeau = { jour: jour(new Date()), serie };
    const gain = { gold: 100 + 50 * Math.min(serie, 7) };
    if (serie % 7 === 0) gain.ldBoosters = 1; else gain.boosters = 1;
    const texte = grantRewardBundle(gain).join(' • ');
    saveState();
    showToast('🎁', `Cadeau du jour ${serie}`, texte);
  });
})();
