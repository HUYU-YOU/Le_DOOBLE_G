// Musique d'ambiance (Slime Tactics) : boucle douce, lancée au premier toucher (règle des navigateurs mobiles).
// Réglage « Musique » dans ⚙️ Paramètres, mémorisé avec les autres réglages (userSettings.music).
(function () {
  // iPhone / iPad : le son du jeu se mélange aux autres audios (YouTube) au lieu de les couper.
  try { if ('audioSession' in navigator) navigator.audioSession.type = 'ambient'; } catch (e) { /* navigateur sans cette option */ }
  const piste = new Audio('assets/MAJ/musique_aventure_slime.mp3');
  piste.loop = true;
  piste.volume = 0.3;

  const active = () => userSettings.music !== false;

  function jouer() {
    if (!active() || !piste.paused) return;
    piste.play().catch(() => {}); // refusé tant que l'utilisateur n'a pas touché l'écran : on réessaiera
  }

  // Chrome n'accepte la lecture qu'après un geste « finalisé » : relâchement ou clic, pas seulement l'appui
  ['pointerdown', 'pointerup', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, jouer, { passive: true }));
  // Ne plus mettre la musique en pause quand on quitte le jeu (multitâche : vidéo YouTube, etc.).
  // Au retour sur le jeu, on relance seulement si la musique s'était arrêtée toute seule.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) jouer();
  });

  // Ligne « Musique » dans ⚙️ Paramètres, juste après « Effets sonores »
  function ajouterReglage() {
    const son = document.getElementById('btn-toggle-sound');
    if (!son || document.getElementById('btn-toggle-music')) return;
    const ligne = document.createElement('div');
    ligne.className = 'setting-item';
    ligne.innerHTML = '<span>Musique 🎵</span><button id="btn-toggle-music" class="btn-setting-toggle"></button>';
    son.closest('.setting-item').after(ligne);
    const bouton = ligne.querySelector('button');
    const affiche = () => { bouton.textContent = active() ? 'Activée' : 'Coupée'; bouton.classList.toggle('active', active()); };
    bouton.onclick = () => {
      userSettings.music = !active();
      saveSettings();
      affiche();
      if (active()) piste.play().catch(() => {}); else piste.pause();
    };
    affiche();
  }
  ajouterReglage();

  window.MUSIQUE = { piste, jouer };
})();
