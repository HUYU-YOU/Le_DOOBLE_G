// Vidéos d'invocation de Slime Tactics (MAJ) : à charger APRÈS invocation.js
// Au lancement d'un tirage, la vidéo du meilleur éclat joue en plein écran :
// classique (3★), 4★ ou 5★. La révélation démarre à la fin de la vidéo,
// ou dès que le joueur touche « Passer la vidéo ».
// Si un fichier manque ou ne peut pas être lu, la révélation démarre tout de suite.
(function () {
  const DOSSIER = 'assets/MAJ/';
  const VIDEOS = {
    commun: DOSSIER + 'invocation_classique.mp4',
    4: DOSSIER + 'invocation_4etoiles.mp4',
    5: DOSSIER + 'invocation_5etoiles.mp4'
  };
  // Image affichée avant la première image de la vidéo : même décor que le fond de l'Autel
  const AFFICHE = DOSSIER + 'IMG_1077.jpeg';

  let ecran = null, video = null, suite = null, termine = true;
  let chien = null, derniere = -1, immobile = 0, debut = 0; // surveillance de la lecture

  function construire() {
    ecran = document.createElement('div');
    ecran.id = 'maj-video';
    ecran.innerHTML = `
      <video playsinline webkit-playsinline disablepictureinpicture preload="auto"></video>
      <button type="button" class="mv-passer">Passer la vidéo</button>`;
    document.body.appendChild(ecran);
    video = ecran.querySelector('video');
    ecran.querySelector('.mv-passer').addEventListener('click', e => { e.stopPropagation(); fin(); });
    video.addEventListener('ended', fin);
    video.addEventListener('error', fin); // fichier absent ou format refusé : on enchaîne sans vidéo
  }

  function fin() {
    if (termine) return;
    termine = true;
    clearInterval(chien);
    video.pause();
    ecran.classList.remove('visible');
    const apres = suite;
    suite = null;
    if (apres) apres();
  }

  // Sécurité : si la vidéo ne bouge plus (réseau coupé, lecteur bloqué, appli mise en veille),
  // on enchaîne toute seule après 5 s sans progression, et au plus tard après 20 s
  function surveiller() {
    clearInterval(chien);
    derniere = -1; immobile = 0; debut = Date.now();
    chien = setInterval(() => {
      if (termine) return clearInterval(chien);
      immobile = video.currentTime === derniere ? immobile + 1 : 0;
      derniere = video.currentTime;
      if (immobile >= 5 || Date.now() - debut > 20000) fin();
    }, 1000);
  }

  window.MAJ_VIDEO = {
    // Lance la vidéo correspondant au meilleur éclat du tirage.
    // Renvoie true si une vidéo démarre ; onFin est appelé une seule fois, à la fin.
    jouer(stars, onFin) {
      if (!ecran) construire();
      suite = onFin;
      termine = false;
      video.poster = AFFICHE;
      video.src = stars >= 5 ? VIDEOS[5] : stars === 4 ? VIDEOS[4] : VIDEOS.commun;
      video.muted = false;
      ecran.classList.add('visible');
      surveiller();
      const lecture = video.play();
      if (lecture && lecture.catch) {
        lecture.catch(() => {
          // lecture avec son refusée par le navigateur : on relance en muet
          video.muted = true;
          video.play().catch(fin);
        });
      }
      return true;
    }
  };
})();
