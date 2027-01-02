// Extensions Slime Tactics : à charger en DERNIER (après game.js, invocation.js, deck.js)
(function () {
  const M = DUNGEON_MOBS;
  const puissance = c => { const s = getUnitStats(c); return s.hp * .2 + s.atk * 2.5 + s.def * 2 + s.spd * 3; };
  const copies = id => state.collection.filter(c => c.id === id).length;
  const uidCarte = el => el.querySelector('.card-actions button').getAttribute('onclick').match(/'([^']+)'/)[1];
  const bouton = (txt, fn, classe = 'btn-glass') => {
    const b = document.createElement('button');
    b.className = 'btn btn-sm ' + classe; b.textContent = txt; b.onclick = fn;
    return b;
  };

  /* ---------- Chapitre 5 : Sanctuaire de Lumière ---------- */
  const archange = { id: 'mob_archange', name: 'Archange Gélatineux', elem: 'light', stars: 5, isBoss: true,
    hp: 2600, atk: 135, def: 115, spd: 104, passive: { id: 'none', name: 'Halo', desc: '' },
    skills: [ { name: 'Lance', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe.' },
      { name: 'Grâce', cd: 3, type: 'healLow', healPct: 0.15, desc: 'Soigne l’allié le plus blessé (15 %).' },
      { name: 'Égide', cd: 4, type: 'allies', atbBoost: 20, cleanse: true, buff: { id: 'defUp', dur: 2 }, desc: 'Nettoie les debuffs · +20 % ATB · DEF équipe +50 % (2 tours).' } ] };
  const oeil = (name, elem, skin) => ({ ...M.oeil, id: skin || M.oeil.id, name, elem, hp: 1700, isBoss: true });
  CAMPAIGN_ZONES.push({ id: 'z5', name: 'Chapitre 5 — Sanctuaire de Lumière', elem: 'light',
    desc: 'L’Archange veille, puis les trois Yeux Runiques.', stages: [
      { id: '1', name: '5-1 Parvis Radieux', scale: 2.55, waves: [[M.oeil, M.golem], [M.oeil, M.armure, M.quartz]], firstReward: { gold: 600, boosters: 2, xpPotion: 2 } },
      { id: '2', name: '5-2 Nef des Reflets', scale: 2.7, waves: [[M.oeil, M.automate, M.quartz], [M.armure, M.oeil, M.oeil]], firstReward: { gold: 700, boosters: 2, legendPieces: 25 } },
      { id: '3', name: '5-3 BOSS : Archange', scale: 2.8, isBossStage: true, ldBoss: true, waves: [[M.oeil, M.armure], [M.oeil, archange, M.oeil]], firstReward: { gold: 900, ldBoosters: 1, royalJelly: 1 } },
      { id: '4', name: '5-4 FINAL : Les Trois Yeux', scale: 2.9, isBossStage: true, ldBoss: true,
        waves: [[oeil('Œil du Passé', 'water', 'mob_oeil_passe'), oeil('Œil Suprême', 'light', 'mob_oeil_supreme'), oeil('Œil du Néant', 'dark', 'mob_oeil_neant')]],
        firstReward: { gold: 1500, legendScrolls: 1, ldBoosters: 1, royalJelly: 2 } }
    ] });

  /* ---------- Correctif : les multiplicateurs suivaient le combat précédent ---------- */
  const preparer = (mode, diff) => { battle.mode = mode; battle.diff = diff; };
  const histoire0 = startCampaignStage, tour0 = startTowerFloor, donjon0 = launchDungeonFight;
  startCampaignStage = (z, d, i) => { preparer('story', d); histoire0(z, d, i); };
  startTowerFloor = f => { preparer('tower', 'normal'); tour0(f); };
  launchDungeonFight = (id, f) => { preparer('dungeon', 'normal'); donjon0(id, f); };

  const arene0 = openBattleOverlay;
  openBattleOverlay = (elem, titre, ...reste) => arene0(elem, titre + (battle.auto ? ' ⚠️ Auto : ennemis x2' : ''), ...reste);

  /* ---------- Fenêtre commune ---------- */
  const voile = document.createElement('div');
  voile.id = 'ext-voile';
  document.body.appendChild(voile);
  function fenetre(titre) {
    voile.innerHTML = `<div class="ext-boite"><h3>${titre}</h3><div class="ext-corps"></div><div class="ext-actions"></div></div>`;
    voile.style.display = 'flex';
    const actions = voile.querySelector('.ext-actions');
    actions.appendChild(bouton('Fermer', fermer));
    return { corps: voile.querySelector('.ext-corps'), actions };
  }
  function fermer() { voile.style.display = 'none'; }

  function apercu(zone, i) {
    const st = zone.stages[i], f = fenetre(st.name);
    f.corps.innerHTML = st.waves.map((v, n) => `<p><b>Vague ${n + 1}</b><br>` + v.map(e =>
      `<span style="color:${ELEMENTS[e.elem].color}">${e.isBoss ? '💀 ' : ''}${e.name} (${ELEMENTS[e.elem].name})</span>`).join('<br>') + '</p>').join('') +
      '<p>★ Gagner • ★ Aucun Slime perdu • ★ ' + st.waves.length * 10 + ' actions maximum</p>';
    f.actions.appendChild(bouton('⚔️ Combattre', () => { fermer(); startCampaignStage(zone.id, currentStoryDiff, i); }, 'btn-green'));
  }

  /* ---------- Survie ---------- */
  function vague(n) {
    const pool = [M.golem, M.armure, M.gargouille, M.oeil, M.automate,
      M.gargouillePierre, M.acolyte, M.guepe, M.meduse, M.sentinelle, M.fee, M.chaman, M.scarabee, M.archere, M.quartz];
    const tpls = [0, 1, 2].map(k => pool[(n * 3 + k) % pool.length]);
    if (n % 5 === 4) tpls[1] = [DUNGEONS.giant.boss, DUNGEONS.dragon.boss, archange, M.chasseur][Math.floor(n / 5) % 4];
    // Départ doux (vague 1 à 50 % de la puissance de base), puis +0,4 par vague : dès la vague 16 c'est plus dur qu'avant.
    // Boucle : le Auto est forcé (tout tourne sans toi), mais son malus ×2 est annulé : la boucle garde la difficulté de la survie.
    const echelle = (0.5 + n * 0.4) / (loopState.active && battle.auto ? AUTO_DIFF_MULT : 1);
    return tpls.map((t, k) => makeEnemyUnit(t, k, echelle, n));
  }
  function survie() {
    if (!getDeckInstances().length) return alert('Ajoute au moins 1 Slime dans ton Deck !');
    loopState.active = false;
    document.getElementById('loop-banner').style.display = 'none';
    document.getElementById('btn-stop-loop').style.display = 'none';
    lancerSurvie();
  }
  // Une partie de survie (sans toucher à la boucle : sert aussi aux relances de boucle)
  function lancerSurvie() {
    const deck = getDeckInstances();
    clearTimeout(battle.timer);
    battle = { active: true, mode: 'survie', diff: 'normal', waves: [], waveIdx: 0,
      allies: deck.map(makeAllyUnit), enemies: [], turnUnit: null, targetId: null,
      auto: battle.auto, speed: battle.speed, timer: null };
    openBattleOverlay('dark', '♾️ Survie');
    loadCurrentWave();
    nextTurn();
  }
  // Boucle survie ×5 / ×10 : chaque partie repart de la vague 1. Passe en Auto, comme les autres boucles.
  function survieBoucle(n) {
    if (!getDeckInstances().length) return alert('Ajoute au moins 1 Slime dans ton Deck !');
    loopState = { active: true, current: 1, total: n, wins: 0, gold: 0, loot: 0, best: 0 };
    battle.auto = true;
    document.getElementById('btn-auto').textContent = '🤖 Auto : ON';
    document.getElementById('btn-stop-loop').style.display = 'inline-block';
    lancerSurvie();
    bannierSurvie();
  }
  function bannierSurvie(fin) {
    const b = document.getElementById('loop-banner');
    b.style.display = 'block';
    const bilan = `meilleure vague : ${loopState.best} • total : +${loopState.gold}🟡`;
    b.textContent = fin
      ? `✅ BOUCLE SURVIE TERMINÉE (${loopState.total} parties) • ${bilan}`
      : `🔁 SURVIE ${loopState.current}/${loopState.total} • ${bilan}`;
  }
  const vague0 = loadCurrentWave;
  loadCurrentWave = function () {
    if (battle.mode === 'survie') while (battle.waves.length < battle.waveIdx + 2) battle.waves.push(vague(battle.waves.length));
    vague0();
    if (battle.mode === 'survie') document.getElementById('wave-badge').textContent = `VAGUE ${battle.waveIdx + 1}`;
  };

  /* ---------- Run élémentaire ---------- */
  const etapes = () => CAMPAIGN_ZONES.flatMap(z => z.stages.map((s, i) => ({ z: z.id, i, nom: s.name })));
  function choisirRun(elem) {
    const choix = [], f = fenetre(`Run ${ELEMENTS[elem].name} : choisis 1 à 5 Slimes`);
    state.collection.filter(c => getSlimeData(c.id).elem === elem).sort((a, b) => puissance(b) - puissance(a)).forEach(c => {
      const b = bouton(`${getSlimeData(c.id).name} • Nv.${c.level} ${'★'.repeat(c.stars)}`, () => {
        const k = choix.indexOf(c.uid);
        if (k >= 0) choix.splice(k, 1); else if (choix.length < 5) choix.push(c.uid);
        b.classList.toggle('ext-choisi', choix.includes(c.uid));
      });
      f.corps.appendChild(b);
    });
    f.actions.appendChild(bouton('🚀 Lancer', () => {
      if (!choix.length) return;
      state.run = { elem, deck: choix, i: 0 };
      saveState(); combatRun();
    }, 'btn-gold'));
  }
  function combatRun() {
    fermer();
    const e = etapes()[state.run.i], normal = state.deck;
    state.deck = state.run.deck.filter(u => state.collection.some(c => c.uid === u));
    startCampaignStage(e.z, 'normal', e.i);
    state.deck = normal;
    battle.run = true;
  }

  /* ---------- Fin de combat : étoiles, run, survie ---------- */
  const action0 = executeSkill;
  executeSkill = (acteur, s, cible) => { if (acteur.side === 'ally') battle.actions = (battle.actions || 0) + 1; action0(acteur, s, cible); };

  const fin0 = endBattle;
  endBattle = function (win) {
    fin0(win);
    const recompenses = document.getElementById('result-rewards');
    const actions = document.getElementById('result-actions');
    const puce = t => recompenses.insertAdjacentHTML('beforeend', `<span class="reward-chip">${t}</span>`);
    if (battle.mode === 'story' && win) {
      const zone = CAMPAIGN_ZONES.find(z => z.id === battle.zoneId);
      const cle = `${battle.diff}_${zone.id}_${zone.stages[battle.stageIdx].id}`;
      const n = 1 + battle.allies.every(a => a.hp > 0) + ((battle.actions || 0) <= battle.waves.length * 10);
      state.etoiles = state.etoiles || {};
      if (n === 3 && state.etoiles[cle] !== 3) { state.boosters++; puce('🎴 +1 (3 étoiles !)'); }
      state.etoiles[cle] = Math.max(n, state.etoiles[cle] || 0);
      puce('★'.repeat(n) + '☆'.repeat(3 - n));
    }
    if (battle.run) {
      actions.innerHTML = '';
      if (!win) { state.run = null; puce('Run terminée'); }
      else if (++state.run.i >= etapes().length) { state.run = null; state.legendScrolls++; puce('🏆 Run réussie ! 🌟 +1'); }
      else actions.appendChild(bouton('➡️ Étape suivante', combatRun, 'btn-green'));
      actions.appendChild(bouton('Retour', exitBattle));
    }
    if (battle.mode === 'survie') {
      const n = battle.waveIdx, or = n * 40;
      state.gold += or;
      state.survieRecord = Math.max(n, state.survieRecord || 0);
      document.getElementById('result-title').textContent = `♾️ ${n} vague(s) survécue(s)`;
      recompenses.innerHTML = ''; puce(`🟡 +${or}`); puce(`Record : ${state.survieRecord}`);
      actions.innerHTML = '';
      actions.append(bouton('🔁 Rejouer', survie, 'btn-gold'), bouton('Retour', exitBattle));
      if (loopState.active) { // boucle survie : enchaîne une partie, ou conclut la boucle
        loopState.gold += or;
        loopState.best = Math.max(loopState.best || 0, n);
        if (loopState.current < loopState.total) {
          loopState.current++;
          bannierSurvie();
          battle.timer = setTimeout(() => { if (loopState.active) lancerSurvie(); }, 1000 / battle.speed);
        } else {
          loopState.active = false;
          document.getElementById('btn-stop-loop').style.display = 'none';
          bannierSurvie(true);
          puce(`🔁 Boucle terminée : meilleure vague ${loopState.best}`);
        }
      }
    }
    saveState();
  };

  /* ---------- Onglet Histoire ---------- */
  const panneau = document.createElement('div');
  panneau.className = 'ext-barre';
  panneau.id = 'story-survie';
  document.getElementById('story-zones').before(panneau);
  const rendreHistoire = renderStoryTab;
  renderStoryTab = function () {
    rendreHistoire();
    const liste = etapes();
    document.querySelectorAll('#story-zones .stage-card').forEach((carte, k) => {
      const zone = CAMPAIGN_ZONES.find(z => z.id === liste[k].z), i = liste[k].i;
      const n = (state.etoiles || {})[`${currentStoryDiff}_${zone.id}_${zone.stages[i].id}`] || 0;
      carte.querySelector('.stage-name').insertAdjacentHTML('beforeend', ` <span style="color:#fbbf24">${'★'.repeat(n)}${'☆'.repeat(3 - n)}</span>`);
      carte.querySelector('.stage-body').appendChild(bouton('👁 Aperçu', () => apercu(zone, i)));
    });
    panneau.innerHTML = '';
    // Survie et Runs sont repliés sous un bouton : le panneau reste petit et la carte reste visible
    const tete = bouton('', () => {
      const ouvert = panneau.classList.toggle('modes-ouverts');
      tete.textContent = `♾️ Survie & Runs ${ouvert ? '▴' : '▾'}`;
      window.dispatchEvent(new Event('resize')); // recale la marge de la carte sous le panneau
    }, 'btn-glass');
    tete.textContent = `♾️ Survie & Runs ${panneau.classList.contains('modes-ouverts') ? '▴' : '▾'}`;
    tete.classList.add('modes-tete');
    const grille = document.createElement('div');
    grille.className = 'modes-grille';
    grille.appendChild(bouton(`♾️ Survie (record : ${state.survieRecord || 0})`, survie, 'btn-gold'));
    grille.appendChild(bouton('🔁 Survie ×5', () => survieBoucle(5), 'btn-green'));
    grille.appendChild(bouton('🔁 Survie ×10', () => survieBoucle(10), 'btn-green'));
    if (!state.storyCleared.normal_z5_4) grille.appendChild(bouton('🔒 Run élémentaire (finis le 5-4)', () => {})).classList.add('pleine');
    else if (state.run) grille.append(
      bouton(`▶ Run ${ELEMENTS[state.run.elem].name} ${state.run.i + 1}/${liste.length}`, combatRun, 'btn-green'),
      bouton('Abandonner', () => { state.run = null; saveState(); renderStoryTab(); }));
    else Object.entries(ELEMENTS).forEach(([k, el]) => grille.appendChild(bouton(`Run ${el.name}`, () => choisirRun(k))));
    panneau.append(tete, grille);
  };

  /* ---------- Deck : équipe auto, decks enregistrés, doublons ---------- */
  let doublons = false;
  const outils = document.createElement('div');
  outils.className = 'ext-barre';
  document.querySelector('#tab-deck .deck-bar').appendChild(outils);
  const rendreDeck = renderDeckAndCollection;
  renderDeckAndCollection = function () {
    rendreDeck();
    outils.innerHTML = '';
    const maj = () => { saveState(); renderDeckAndCollection(); };
    outils.appendChild(bouton('⚡ Équipe auto', () => {
      state.deck = [...state.collection].sort((a, b) => puissance(b) - puissance(a)).slice(0, 5).map(c => c.uid); maj();
    }, 'btn-gold'));
    outils.appendChild(bouton(doublons ? 'Voir tout' : 'Doublons', () => { doublons = !doublons; renderDeckAndCollection(); }));
    state.decks = state.decks || [];
    [0, 1, 2].forEach(n => {
      outils.appendChild(bouton(`💾 ${n + 1}`, () => { state.decks[n] = [...state.deck]; maj(); showToast('💾', 'Deck', `Deck ${n + 1} enregistré`); }));
      if (state.decks[n]) outils.appendChild(bouton(`Deck ${n + 1}`, () => { state.deck = state.decks[n].filter(u => state.collection.some(c => c.uid === u)); maj(); }, 'btn-green'));
    });
    document.querySelectorAll('#collection-grid .card').forEach(carte => {
      const inst = state.collection.find(c => c.uid === uidCarte(carte)), n = copies(inst.id);
      if (doublons && n < 2) carte.style.display = 'none';
      if (n > 1) carte.querySelector('.card-name').insertAdjacentText('beforeend', ` ×${n}${inst.skillLvl < 5 && findSkillUpFood(inst) ? ' ⚡' : ''}`);
    });
  };

  /* ---------- XP conservée et taux affichés ---------- */
  levelUp = function (uid) {
    const c = state.collection.find(x => x.uid === uid);
    if (!c || c.level >= getSlimeLevelCap(c) || state.gold < c.level * 40) return; // niveau max : passer en étoile
    state.gold -= c.level * 40; c.level++;
    playSound('click'); saveState(); renderDeckAndCollection();
  };
  document.querySelector('.altar-header p').textContent =
    'Mystique / Élémentaire / L&D : 3★ (89,5 %) • 4★ (10 %) • 5★ (0,5 %) | Légendaire : 4★ (92 %) • 5★ (8 %)';
})();
