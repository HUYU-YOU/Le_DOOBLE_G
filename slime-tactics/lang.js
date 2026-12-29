// Traduction FR -> EN : à charger tout en bas, après extensions.js
(function () {
  const lang = localStorage.getItem('slimeLang') || 'fr';

  const bouton = document.createElement('div');
  bouton.className = 'setting-item';
  bouton.innerHTML = `<span>Langue / Language 🌍</span><button class="btn-setting-toggle active">${lang === 'fr' ? 'Français' : 'English'}</button>`;
  bouton.querySelector('button').onclick = () => {
    saveState();
    localStorage.setItem('slimeLang', lang === 'fr' ? 'en' : 'fr');
    location.reload();
  };
  document.querySelector('.settings-content .setting-divider').before(bouton);
  if (lang !== 'en') return;

  // Format : français=anglais, une entrée par ligne
  const source = `
Paramètres=Settings
Effets sonores=Sound effects
Textes flottants (Dégâts / Soins)=Floating text (Damage / Heals)
Mode Plein Écran=Fullscreen
Activé=On
Désactivé=Off
Sauvegarde (copier-coller pour transférer)=Save (copy and paste to transfer)
Exporter=Export
Importer=Import
Réinitialisation totale=Full reset
Fermer=Close
Retour au Hub=Back to Hub
Sauvegarder=Save
Sauvegardé=Saved
Histoire=Story
Donjons & Éveil=Dungeons & Awakening
Tour de l'Épreuve=Trial Tower
Tour ennemi=Enemy turn
Tour=Tower
Invocations=Summons
Inventaire=Inventory
Slimes & Deck=Slimes & Deck
Campagne des Royaumes Gluants=Slime Kingdoms Campaign
Termine les chapitres en=Clear the chapters on
Difficile=Hard
Enfer=Hell
Chapitre=Chapter
Forêt de Gelée=Jelly Forest
Crête Volcanique=Volcanic Ridge
Temple des Abysses=Abyss Temple
Citadelle du Chasseur=Hunter's Citadel
Sanctuaire de Lumière=Sanctuary of Light
Progression=Progress
1ère victoire=First win
Terminé=Cleared
Rejouable=Replayable
Combattre=Fight
Verrouillé=Locked
Aperçu=Preview
Vague=Wave
Aucun Slime perdu=No Slime lost
actions maximum=actions max
Gagner=Win
Survie=Survival
record=best
Run élémentaire (finis le 5-4)=Elemental run (beat 5-4)
Abandonner=Give up
Étape suivante=Next stage
Niveau suivant=Next level
Étage=Floor
Étages=Floors
Lancer l'étage=Start floor
Prochain palier=Next milestone
Donjons de Runes=Rune Dungeons
Halls Élémentaires (Essences d'Éveil)=Elemental Halls (Awakening Essences)
Débloqué=Unlocked
Autel d'Invocation=Summoning Altar
Ouvrir=Open
Acheter=Buy
MYSTIQUE=MYSTIC
VÉLIN FEU=FIRE SCROLL
VÉLIN EAU=WATER SCROLL
VÉLIN VENT=WIND SCROLL
NOIR & BLANC=LIGHT & DARK
LÉGENDAIRE=LEGENDARY
Vélin Mystique=Mystic Scroll
Vélins=Scrolls
Vélin=Scroll
Mystique=Mystic
Légendaire=Legendary
Continuer=Continue
Tout voir=Show all
Nouveau=New
Coffre à Vélins=Scroll Chest
Objectifs=Goals
Missions à récompenses=Reward missions
Récompense=Reward
Récupérer=Claim
En cours=In progress
Fusionner=Merge
Utiliser=Use
Farmer=Farm
Gelée Royale=Royal Jelly
Potion d'XP=XP Potion
Gelée=Jelly
Bestiaire=Bestiary
Tous les Slimes=All Slimes
Tous=All
Débloqués=Unlocked
Manquants=Missing
Non découvert=Undiscovered
Ton Équipe Active=Your Active Team
Ta Collection=Your Collection
Puissance=Power
Équipe auto=Auto team
Doublons=Duplicates
Voir tout=Show all
Gérer=Manage
Retirer=Remove
Éveil=Awaken
Passif=Passive
Vide=Empty
Choisis un Slime=Choose a Slime
Sélectionne un Slime=Select a Slime
Inventaire des Runes (Équiper, améliorer ou vendre)=Rune inventory (equip, upgrade or sell)
Équiper=Equip
Aucun set actif=No active set
Sets actifs=Active sets
Quitter=Quit
Le combat commence !=The battle begins!
Combat=Battle
Journal=Log
Prêt=Ready
ennemis x2=enemies x2
VICTOIRE=VICTORY
DÉFAITE=DEFEAT
Rejouer=Replay
Retour=Back
Feu=Fire
Eau=Water
Vent=Wind
Lumière=Light
Ténèbres=Dark
Nv.=Lv.
Recrue=Recruit
Molosse=Hound
Crapaud=Toad
Tortue=Turtle
Gobelin=Goblin
Crabe=Crab
Mineur=Miner
Barde=Bard
Chauve-Souris=Bat
Voleur=Thief
Épouvantail=Scarecrow
Escargot=Snail
Sanglier=Boar`;

  const norme = t => t.replace(/’/g, "'");
  const dico = new Map(source.trim().split('\n').map(l => l.split('=')));
  const motif = [...dico.keys()].sort((a, b) => b.length - a.length)
    .map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]")).join('|');
  const regex = new RegExp(`(?<!\\p{L})(?:${motif})(?!\\p{L})`, 'gu');
  const tr = t => t.replace(regex, m => dico.get(norme(m)) ?? m);

  function traduire(n) {
    if (n.nodeType === 3) {
      const t = tr(n.nodeValue);
      if (t !== n.nodeValue) n.nodeValue = t;
    } else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName)) {
      n.childNodes.forEach(traduire);
    }
  }
  const alerte = window.alert.bind(window), demande = window.confirm.bind(window);
  window.alert = t => alerte(tr(String(t)));
  window.confirm = t => demande(tr(String(t)));

  document.documentElement.lang = 'en';
  traduire(document.body);
  new MutationObserver(liste => liste.forEach(m => {
    if (m.type === 'characterData') traduire(m.target);
    else m.addedNodes.forEach(traduire);
  })).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
