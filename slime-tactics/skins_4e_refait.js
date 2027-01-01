// Anciens 4★ refaits (36 unités, base + éveil, 512 px), chargé après maj_skins.js :
// ces fichiers remplacent les anciens pour ces unités. Les anciens fichiers restent dans assets/.
(function () {
  const REFAITS = {
    // Feu
    feu: ['bombe_fire', 'braise_fire', 'chef_feu_fire', 'forge_fire', 'lanterne_fire', 'oni_feu_fire', 'piment_fire'],
    // Eau
    eau: ['alchimiste_water', 'corail_water', 'flocon_water', 'glacier_water', 'meduse_water', 'ninja_eau_water', 'perle_water', 'pirate_water'],
    // Vent
    vent: ['abeille_wind', 'archer_wind', 'bambou_wind', 'champi_wind', 'feuille_wind', 'foudre_wind', 'griffon_wind', 'venin_wind'],
    // Lumière
    lumiere: ['cristal_light', 'etoile_light', 'licorne_light', 'miroir_light', 'paladin_light', 'pretre_light'],
    // Ténèbres
    tenebres: ['araignee_dark', 'fantome_dark', 'loup_dark', 'mimic_dark', 'sorciere_dark', 'squelette_dark', 'vampire_dark'],
  };
  Object.values(REFAITS).flat().forEach(id => {
    BASE_ASSETS[id] = id + '.png';
    AWAKENED_ASSETS[id] = id + '_eveil.png';
  });
})();
