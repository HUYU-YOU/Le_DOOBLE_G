// Musique de combat (Slime Tactics) : synthétisée dans le navigateur, sans fichier audio.
// Combat normal : sombre et tendue. Boss : épique (tambours de guerre, cuivres, nappes graves).
// Démarre à chaque vague (loadCurrentWave), s'arrête à la fin du combat ou en quittant ; la musique d'ambiance reprend ensuite.
// Utilise le réglage « Musique » de ⚙️ Paramètres, le même que la musique d'ambiance.
(function () {
  const freq = m => 440 * Math.pow(2, (m - 69) / 12); // numéro MIDI -> fréquence en Hz

  // Accords : note de basse et trois notes de l'accord (numéros MIDI)
  const ACCORDS = {
    Dm: { basse: 38, notes: [50, 53, 57] },
    Bb: { basse: 34, notes: [46, 50, 53] },
    F:  { basse: 41, notes: [53, 57, 60] },
    C:  { basse: 36, notes: [48, 52, 55] },
    Gm: { basse: 43, notes: [55, 58, 62] },
    A:  { basse: 33, notes: [57, 61, 64] },
  };
  // Enchaînements : chaque accord tient deux mesures
  const SUITES = { normal: ['Dm', 'Bb', 'F', 'C'], boss: ['Dm', 'Bb', 'Gm', 'A'] };
  const TEMPO = { normal: 100, boss: 126 };

  let ctx = null, bus = null, bruit = null, analyseur = null;
  let actif = false, mode = 'normal', modeDemande = null;
  let pas = 0, prochain = 0, minuterie = null;

  function contexte() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const compresseur = ctx.createDynamicsCompressor();
      compresseur.threshold.value = -14;
      compresseur.ratio.value = 4;
      bus = ctx.createGain();
      bus.gain.value = 0;
      bus.connect(compresseur);
      compresseur.connect(ctx.destination);
      analyseur = ctx.createAnalyser(); // ne sert qu'à vérifier le son (tests)
      compresseur.connect(analyseur);
      bruit = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = bruit.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // ---- Sons ----
  function enveloppe(g, t, attaque, duree, volume) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + attaque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  }

  function bruitFiltre(t, duree, volume, type, frequence, q) {
    const s = ctx.createBufferSource();
    s.buffer = bruit;
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = frequence; f.Q.value = q;
    const g = ctx.createGain();
    enveloppe(g, t, 0.002, duree, volume);
    s.connect(f); f.connect(g); g.connect(bus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + duree + 0.05);
  }

  function kick(t, volume) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    const g = ctx.createGain();
    enveloppe(g, t, 0.002, 0.32, volume);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + 0.36);
  }

  function tambour(t, volume) { // tambour de guerre : corps grave et claquement
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(115, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.4);
    const g = ctx.createGain();
    enveloppe(g, t, 0.004, 0.7, volume);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + 0.75);
    bruitFiltre(t, 0.06, volume * 0.6, 'bandpass', 1300, 1.2);
  }

  function caisse(t, volume) { // caisse claire
    bruitFiltre(t, 0.17, volume, 'highpass', 1800, 0.7);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(200, t);
    o.frequency.exponentialRampToValueAtTime(130, t + 0.1);
    const g = ctx.createGain();
    enveloppe(g, t, 0.002, 0.13, volume * 0.6);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + 0.16);
  }

  function hiHat(t, volume) { bruitFiltre(t, 0.04, volume, 'highpass', 7000, 0.7); }
  function crash(t, volume) { bruitFiltre(t, 1.8, volume, 'highpass', 3000, 0.5); }

  function cuivres(t, m, duree, volume) { // trois dents de scie désaccordées, filtre qui s'ouvre puis se ferme
    [-9, 0, 9].forEach(cents => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq(m);
      o.detune.value = cents;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.Q.value = 4;
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(2000, t + 0.07);
      f.frequency.exponentialRampToValueAtTime(500, t + duree);
      const g = ctx.createGain();
      enveloppe(g, t, 0.025, duree, volume / 3);
      o.connect(f); f.connect(g); g.connect(bus);
      o.start(t); o.stop(t + duree + 0.05);
    });
  }

  function accord(t, midis, duree, volume) { midis.forEach(m => cuivres(t, m, duree, volume)); }

  function basse(t, m, duree, volume) {
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = freq(m);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 240; f.Q.value = 1.5;
    const g = ctx.createGain();
    enveloppe(g, t, 0.01, duree, volume);
    o.connect(f); f.connect(g); g.connect(bus);
    o.start(t); o.stop(t + duree + 0.05);
  }

  function nappe(t, midis, duree, volume) { // cordes graves : chaque note en deux dents de scie légèrement désaccordées
    midis.forEach(m => [-7, 7].forEach(cents => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = freq(m);
      o.detune.value = cents;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 800; f.Q.value = 0.7;
      const g = ctx.createGain();
      const niveau = volume / (midis.length * 2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(niveau, t + 0.8);
      g.gain.setValueAtTime(niveau, Math.max(t + 0.8, t + duree - 0.7));
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      o.connect(f); f.connect(g); g.connect(bus);
      o.start(t); o.stop(t + duree + 0.05);
    }));
  }

  // ---- Partition : un seizième de temps à la fois ----
  function jouerPas(t, p, m) {
    const boss = mode === 'boss';
    const suite = SUITES[mode];
    const acc = ACCORDS[suite[Math.floor(m / 2) % suite.length]];
    const pasSec = 60 / TEMPO[mode] / 4;
    const dansPhrase = m % 8; // 0 = début de phrase, 7 = dernière mesure (roulement)
    const niveau = boss ? 1 : 0.8;

    // Nappes : un accord toutes les deux mesures
    if (p === 0 && m % 2 === 0) nappe(t, acc.notes, 32 * pasSec + 0.3, 0.42 * niveau);

    // Basse
    if (boss) {
      if (p % 2 === 0) basse(t, acc.basse, pasSec * 1.5, p === 0 ? 0.3 : 0.22);
      if (p === 7 || p === 15) basse(t, acc.basse + 12, pasSec * 0.8, 0.12);
    } else {
      if (p % 4 === 0) basse(t, acc.basse, pasSec * 2.4, 0.2);
      if (p === 14) basse(t, acc.basse + 7, pasSec * 1.2, 0.14);
    }

    // Cuivres : accords qui claquent sur les temps forts
    if (boss) {
      if (p === 0) accord(t, acc.notes, pasSec * 6, 0.13);
      if (p === 8) accord(t, acc.notes, pasSec * 5, 0.12);
      if (p === 4 && m % 2 === 1) accord(t, acc.notes, pasSec * 2.5, 0.09);
      if (p === 12 && m % 2 === 1) accord(t, acc.notes, pasSec * 2.5, 0.09);
      if (dansPhrase >= 4 && p % 2 === 1) cuivres(t, acc.notes[(p >> 1) % 3] + 12, pasSec * 1.6, 0.06);
    } else {
      if (p === 0 && m % 4 === 0) accord(t, acc.notes, pasSec * 10, 0.1);
      if (p === 8 && m % 4 === 2) cuivres(t, acc.notes[0] + 12, pasSec * 6, 0.07);
    }

    // Percussions
    if (boss) {
      if (p === 0 || p === 8) tambour(t, (p === 0 ? 0.75 : 0.6) * niveau);
      if (p === 6 || p === 14) kick(t, 0.5);
      if (p === 4 || p === 12) caisse(t, 0.22);
      if (p % 2 === 0) hiHat(t, 0.03);
      if (dansPhrase === 7 && p >= 8 && p % 2 === 0) tambour(t, 0.35 + (p - 8) * 0.04);
    } else {
      if (p === 0 || p === 8) kick(t, 0.42);
      if (p === 4 || p === 12) caisse(t, 0.2);
      if (p % 2 === 0) hiHat(t, 0.02);
      if (dansPhrase === 7 && p >= 12) caisse(t, 0.1 + (p - 12) * 0.05);
    }
    if (p === 0 && dansPhrase === 0) crash(t, boss ? 0.16 : 0.1);
  }

  // ---- Ordonnancement ----
  function combatMusique() { return typeof userSettings === 'undefined' || userSettings.music !== false; }

  function tick() {
    if (!actif) return;
    const combatEnCours = typeof battle !== 'undefined' && battle.active;
    if (!combatEnCours || !combatMusique()) { arreter(); return; }
    try {
      if (prochain < ctx.currentTime) prochain = ctx.currentTime + 0.05; // onglet figé : on repart proprement
      while (prochain < ctx.currentTime + 0.25) {
        const p = pas % 16, m = Math.floor(pas / 16);
        if (modeDemande && p === 0 && m % 2 === 0) { mode = modeDemande; modeDemande = null; }
        jouerPas(prochain, p, m);
        prochain += 60 / TEMPO[mode] / 4;
        pas++;
      }
    } catch (erreur) {
      console.warn('Musique de combat indisponible :', erreur);
      arreter();
    }
  }

  function demarrer(cible) {
    if (!combatMusique() || !contexte()) return;
    if (actif) { modeDemande = cible === mode ? null : cible; return; } // changement de mode au prochain accord
    mode = cible; modeDemande = null;
    actif = true;
    pas = 0;
    const t = ctx.currentTime;
    prochain = t + 0.1;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(0, t);
    bus.gain.linearRampToValueAtTime(0.9, t + 1.5);
    if (window.MUSIQUE) MUSIQUE.piste.pause();
    clearInterval(minuterie);
    minuterie = setInterval(tick, 25);
    tick();
  }

  function arreter() {
    if (!actif) return;
    actif = false;
    clearInterval(minuterie);
    minuterie = null;
    const t = ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t);
    bus.gain.linearRampToValueAtTime(0, t + 1.2);
    setTimeout(reprendreAmbiance, 1300);
  }

  function reprendreAmbiance() {
    if (actif || !window.MUSIQUE || !combatMusique()) return;
    MUSIQUE.piste.play().catch(() => {});
  }

  // Accroche : chaque vague de combat (début de combat, boss, changement de vague)
  const chargerVague = window.loadCurrentWave;
  window.loadCurrentWave = function () {
    const resultat = chargerVague.apply(this, arguments);
    if (typeof battle !== 'undefined' && battle.active) {
      demarrer(battle.enemies.some(e => e.isBoss) ? 'boss' : 'normal');
    }
    return resultat;
  };

  window.MUSIQUE_COMBAT = { demarrer, arreter, analyseur: () => analyseur, mode: () => mode, actif: () => actif };
})();
