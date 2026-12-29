// Améliorations de Slime Clicker : à charger APRÈS script.js

// 1) Réinitialisation et import : la sauvegarde auto ne les écrase plus
function rechargerAvec(valeur) {
  const ecrire = () => valeur === null
    ? localStorage.removeItem('slimeClickerSave')
    : localStorage.setItem('slimeClickerSave', valeur);
  window.removeEventListener('beforeunload', saveGame);
  saveGame = function () {};
  window.addEventListener('pagehide', ecrire);
  ecrire();
  location.reload();
}

hardReset = function () {
  if (confirm('⚠️ Tout effacer, cristaux compris ?') && confirm('Vraiment sûr ? Aucun retour possible.')) {
    rechargerAvec(null);
  }
};

importSave = function () {
  const code = prompt('Collez votre code de sauvegarde ici :');
  if (!code) return;
  let data;
  try {
    data = JSON.parse(decodeURIComponent(escape(atob(code.trim()))));
    if (typeof data.slimes !== 'number') throw new Error('format');
  } catch (e) {
    alert('Code de sauvegarde invalide !');
    return;
  }
  data.lastSaveTime = Date.now();
  rechargerAvec(JSON.stringify(data));
};

// 2) Un seul minuteur de Slime Doré à la fois
let minuteurDore;
scheduleGoldenSlime = function () {
  clearTimeout(minuteurDore);
  minuteurDore = setTimeout(spawnGoldenSlime, 180000 + Math.random() * 180000);
};

// 3) Achat "Max"
function nbMax(b) {
  let n = 0, total = 0;
  while (n < 1000) {
    total += Math.floor(b.baseCost * Math.pow(1.15, b.count + n));
    if (total > game.slimes) break;
    n++;
  }
  return n;
}

const coutOriginal = getBatchCost;
getBatchCost = (b, q) => coutOriginal(b, q === 'max' ? Math.max(1, nbMax(b)) : q);

buyBuilding = function (i) {
  const b = buildings[i];
  const n = buyAmount === 'max' ? nbMax(b) : buyAmount;
  const cout = coutOriginal(b, n);
  if (n < 1 || game.slimes < cout) return;
  game.slimes -= cout;
  b.count += n;
  playSound('buy');
  updateUI();
  checkAchievements();
  saveGame();
};

const boutonMax = document.createElement('button');
boutonMax.className = 'buy-btn';
boutonMax.textContent = 'Max';
boutonMax.onclick = () => setBuyAmount('max', boutonMax);
document.querySelector('.buy-multiplier').appendChild(boutonMax);

// 4) Infos en direct : production par bâtiment, améliorations dispo, titre d'onglet
function ecrireSiChange(el, texte) {
  if (el && el.textContent !== texte) el.textContent = texte;
}

const uiOriginale = updateUI;
updateUI = function () {
  uiOriginale();
  updateShopCards();
  const bonus = getGlobalUpgradeMultiplier() * goldenMultiplier * (1 + game.cristaux * 0.01);
  buildings.forEach((b, i) => {
    const desc = document.querySelector(`#shop-item-${i} .item-details p`);
    const unite = (b.id === 'b1' ? b.clickBonus : b.sps) * getBuildingMultiplier(b.id) * bonus;
    ecrireSiChange(desc, `${b.desc} (+${formatSPS(unite)}${b.id === 'b1' ? ' par clic' : '/s'} chacun)`);
  });
  const dispo = upgradesDef.filter(u => !game.upgradesBought.includes(u.id) && game.slimes >= u.cost).length;
  ecrireSiChange(document.querySelector('.tab-btn[data-tab="labo"]'), dispo ? `Labo 🧬 (${dispo})` : 'Labo 🧬');
  const titre = `${formatNum(game.slimes)} Slimes`;
  if (document.title !== titre) document.title = titre;
};
updateUI();