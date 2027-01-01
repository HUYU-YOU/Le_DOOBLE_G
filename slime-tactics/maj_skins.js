// Correctifs des skins (chargé après game.js, avant lang.js).
// 1) Les 50 skins éveillés 4★/5★ sont rattachés à leurs fichiers réels (IMG_xxxx.jpeg dans assets/).
// 2) 13 images sont tronquées sur GitHub (fichier coupé en plein milieu) : leur version complète
//    se place dans assets/corriges/ avec le MÊME nom. L'original reste en place (rien n'est effacé).
// 3) Chaque skin essaie sa version corrigée, puis l'original, puis le dessin de secours (gelée).
(function () {
  // Éveils 4★/5★ : nom de clé du jeu -> fichier réel
  const EVEILS = {
  mimic_dark: 'IMG_0973.jpeg',
  corail_water: 'IMG_0975.jpeg',
  kraken_water: 'IMG_0976.jpeg',
  squelette_dark: 'IMG_0977.jpeg',
  trou_noir_dark: 'IMG_0978.jpeg',
  vampire_dark: 'IMG_0979.jpeg',
  sorciere_dark: 'IMG_0980.jpeg',
  loup_dark: 'IMG_0981.jpeg',
  faucheur_dark: 'IMG_1019.jpeg',
  demon_dark: 'IMG_0982.jpeg',
  fantome_dark: 'IMG_0983.jpeg',
  araignee_dark: 'IMG_0984.jpeg',
  archer_wind: 'IMG_0985.jpeg',
  abeille_wind: 'IMG_0986.jpeg',
  bambou_wind: 'IMG_0987.jpeg',
  druide_wind: 'IMG_0988.jpeg',
  champi_wind: 'IMG_0989.jpeg',
  griffon_wind: 'IMG_0990.jpeg',
  foudre_wind: 'IMG_0991.jpeg',
  feuille_wind: 'IMG_1020.jpeg',
  etoile_light: 'IMG_0992.jpeg',
  tornade_wind: 'IMG_0993.jpeg',
  venin_wind: 'IMG_0994.jpeg',
  valkyrie_light: 'IMG_1021.jpeg',
  paladin_light: 'IMG_0995.jpeg',
  pretre_light: 'IMG_0996.jpeg',
  miroir_light: 'IMG_0997.jpeg',
  licorne_light: 'IMG_0998.jpeg',
  mecha_light: 'IMG_1022.jpeg',
  horloge_light: 'IMG_0999.jpeg',
  ange_light: 'IMG_1001.jpeg',
  cristal_light: 'IMG_1002.jpeg',
  oni_feu_fire: 'IMG_1003.jpeg',
  phenix_fire: 'IMG_1004.jpeg',
  piment_fire: 'IMG_1005.jpeg',
  meteore_fire: 'IMG_1006.jpeg',
  forge_fire: 'IMG_1007.jpeg',
  dragon_feu_fire: 'IMG_1008.jpeg',
  braise_fire: 'IMG_1023.jpeg',
  chef_feu_fire: 'IMG_1009.jpeg',
  lanterne_fire: 'IMG_1010.jpeg',
  bombe_fire: 'IMG_1011.jpeg',
  pirate_water: 'IMG_1012.jpeg',
  poseidon_water: 'IMG_1013.jpeg',
  perle_water: 'IMG_1014.jpeg',
  meduse_water: 'IMG_1015.jpeg',
  ninja_eau_water: 'IMG_1016.jpeg',
  glacier_water: 'IMG_1017.jpeg',
  flocon_water: 'IMG_1018.jpeg',
  alchimiste_water: 'IMG_1024.jpeg'
  };
  // Images à remplacer par une version complète dans assets/corriges/
  const CORRIGES = new Set([
  'Automate ancien.png',
  'Eau — Slime Flocon.png',
  'Eau — Slime Pirate.png',
  'Feu — Slime Piment.png',
  'Lumière — Slime Cristal.png',
  'Lumière — Slime Miroir.png',
  'Lumière — Slime Étoile.png',
  'Ténèbres — Slime Fantôme.png',
  'Ténèbres — Slime Mimic.png',
  'Ténèbres — Slime Trou Noir.png',
  'Vent — Slime Bambou.png',
  'Vent — Slime Feuille.png',
  'Vent — Slime Venin.png'
  ]);
  Object.assign(AWAKENED_ASSETS, EVEILS);

  // 14 anciens 5★ redessinés (base + éveil, détourés depuis la planche reçue).
  // Ce sont des fichiers 5etoiles_v2_* ajoutés ; les anciens fichiers restent dans assets/.
  Object.assign(BASE_ASSETS, {
    phenix_fire: '5etoiles_v2_phenix_fire_base.png',
    dragon_feu_fire: '5etoiles_v2_dragon_feu_fire_base.png',
    meteore_fire: '5etoiles_v2_meteore_fire_base.png',
    kraken_water: '5etoiles_v2_kraken_water_base.png',
    poseidon_water: '5etoiles_v2_poseidon_water_base.png',
    tornade_wind: '5etoiles_v2_tornade_wind_base.png',
    druide_wind: '5etoiles_v2_druide_wind_base.png',
    ange_light: '5etoiles_v2_ange_light_base.png',
    valkyrie_light: '5etoiles_v2_valkyrie_light_base.png',
    horloge_light: '5etoiles_v2_horloge_light_base.png',
    mecha_light: '5etoiles_v2_mecha_light_base.png',
    faucheur_dark: '5etoiles_v2_faucheur_dark_base.png',
    demon_dark: '5etoiles_v2_demon_dark_base.png',
    trou_noir_dark: '5etoiles_v2_trou_noir_dark_base.png'
  });
  Object.assign(AWAKENED_ASSETS, {
    phenix_fire: '5etoiles_v2_phenix_fire_eveil.png',
    dragon_feu_fire: '5etoiles_v2_dragon_feu_fire_eveil.png',
    meteore_fire: '5etoiles_v2_meteore_fire_eveil.png',
    kraken_water: '5etoiles_v2_kraken_water_eveil.png',
    poseidon_water: '5etoiles_v2_poseidon_water_eveil.png',
    tornade_wind: '5etoiles_v2_tornade_wind_eveil.png',
    druide_wind: '5etoiles_v2_druide_wind_eveil.png',
    ange_light: '5etoiles_v2_ange_light_eveil.png',
    valkyrie_light: '5etoiles_v2_valkyrie_light_eveil.png',
    horloge_light: '5etoiles_v2_horloge_light_eveil.png',
    mecha_light: '5etoiles_v2_mecha_light_eveil.png',
    faucheur_dark: '5etoiles_v2_faucheur_dark_eveil.png',
    demon_dark: '5etoiles_v2_demon_dark_eveil.png',
    trou_noir_dark: '5etoiles_v2_trou_noir_dark_eveil.png'
  });

  // 5 skins de la liste des 10 nouveaux 5★ (Forgeron Infernal, Astronome, Peintre, Archiviste, Lotus) :
  // nouvelles bases (grille reçue) et éveils (grands visuels reçus). Les anciennes bases restent dans assets/.
  Object.assign(BASE_ASSETS, {
    forgeron_infernal_fire: 'nouveaux5_base_forgeron_infernal_fire.png',
    astronome_dark: 'nouveaux5_base_astronome_dark.png',
    peintre_light: 'nouveaux5_base_peintre_light.png',
    archiviste_light: 'nouveaux5_base_archiviste_light.png',
    lotus_wind: 'nouveaux5_base_lotus_wind.png'
  });
  Object.assign(AWAKENED_ASSETS, {
    forgeron_infernal_fire: 'nouveaux5_eveil_forgeron_infernal_fire.png',
    astronome_dark: 'nouveaux5_eveil_astronome_dark.png',
    peintre_light: 'nouveaux5_eveil_peintre_light.png',
    archiviste_light: 'nouveaux5_eveil_archiviste_light.png',
    lotus_wind: 'nouveaux5_eveil_lotus_wind.png'
  });

  // Nouveaux 4★ : 60 personnages (base + éveil), images détourées sur fond transparent
  // 5★ : 29 planches reçues (base + éveil, détourées sur fond transparent).
  // 13 skins 5★ mis à jour, 5 unités qui n'avaient pas de dessin, 11 nouvelles unités.
  // Les fichiers 5etoiles_v2_* et nouveaux5_* restent dans assets/ : rien n'est effacé.
  Object.assign(BASE_ASSETS, {
    horloge_light: '5etoiles_v3_horloge_light_base.png',
    faucheur_dark: '5etoiles_v3_faucheur_dark_base.png',
    phenix_fire: '5etoiles_v3_phenix_fire_base.png',
    dragon_feu_fire: '5etoiles_v3_dragon_feu_fire_base.png',
    poseidon_water: '5etoiles_v3_poseidon_water_base.png',
    trou_noir_dark: '5etoiles_v3_trou_noir_dark_base.png',
    demon_dark: '5etoiles_v3_demon_dark_base.png',
    meteore_fire: '5etoiles_v3_meteore_fire_base.png',
    kraken_water: '5etoiles_v3_kraken_water_base.png',
    valkyrie_light: '5etoiles_v3_valkyrie_light_base.png',
    tornade_wind: '5etoiles_v3_tornade_wind_base.png',
    druide_wind: '5etoiles_v3_druide_wind_base.png',
    mecha_light: '5etoiles_v3_mecha_light_base.png',
    harpiste_lunaire_light: '5etoiles_v3_harpiste_lunaire_light_base.png',
    joaillier_light: '5etoiles_v3_joaillier_light_base.png',
    grand_alchimiste_water: '5etoiles_v3_grand_alchimiste_water_base.png',
    virtuose_wind: '5etoiles_v3_virtuose_wind_base.png',
    arlequin_dark: '5etoiles_v3_arlequin_dark_base.png',
    capitaine_nautile_water: '5etoiles_v3_capitaine_nautile_water_base.png',
    genie_wind: '5etoiles_v3_genie_wind_base.png',
    centaure_fire: '5etoiles_v3_centaure_fire_base.png',
    ninja_faucon_wind: '5etoiles_v3_ninja_faucon_wind_base.png',
    morse_viking_water: '5etoiles_v3_morse_viking_water_base.png',
    minotaure_fire: '5etoiles_v3_minotaure_fire_base.png',
    lion_danse_fire: '5etoiles_v3_lion_danse_fire_base.png',
    koi_torii_water: '5etoiles_v3_koi_torii_water_base.png',
    anubis_dark: '5etoiles_v3_anubis_dark_base.png',
    grue_origami_wind: '5etoiles_v3_grue_origami_wind_base.png',
    devoreur_dark: '5etoiles_v3_devoreur_dark_base.png'
  });
  Object.assign(AWAKENED_ASSETS, {
    horloge_light: '5etoiles_v3_horloge_light_eveil.png',
    faucheur_dark: '5etoiles_v3_faucheur_dark_eveil.png',
    phenix_fire: '5etoiles_v3_phenix_fire_eveil.png',
    dragon_feu_fire: '5etoiles_v3_dragon_feu_fire_eveil.png',
    poseidon_water: '5etoiles_v3_poseidon_water_eveil.png',
    trou_noir_dark: '5etoiles_v3_trou_noir_dark_eveil.png',
    demon_dark: '5etoiles_v3_demon_dark_eveil.png',
    meteore_fire: '5etoiles_v3_meteore_fire_eveil.png',
    kraken_water: '5etoiles_v3_kraken_water_eveil.png',
    valkyrie_light: '5etoiles_v3_valkyrie_light_eveil.png',
    tornade_wind: '5etoiles_v3_tornade_wind_eveil.png',
    druide_wind: '5etoiles_v3_druide_wind_eveil.png',
    mecha_light: '5etoiles_v3_mecha_light_eveil.png',
    harpiste_lunaire_light: '5etoiles_v3_harpiste_lunaire_light_eveil.png',
    joaillier_light: '5etoiles_v3_joaillier_light_eveil.png',
    grand_alchimiste_water: '5etoiles_v3_grand_alchimiste_water_eveil.png',
    virtuose_wind: '5etoiles_v3_virtuose_wind_eveil.png',
    arlequin_dark: '5etoiles_v3_arlequin_dark_eveil.png',
    capitaine_nautile_water: '5etoiles_v3_capitaine_nautile_water_eveil.png',
    genie_wind: '5etoiles_v3_genie_wind_eveil.png',
    centaure_fire: '5etoiles_v3_centaure_fire_eveil.png',
    ninja_faucon_wind: '5etoiles_v3_ninja_faucon_wind_eveil.png',
    morse_viking_water: '5etoiles_v3_morse_viking_water_eveil.png',
    minotaure_fire: '5etoiles_v3_minotaure_fire_eveil.png',
    lion_danse_fire: '5etoiles_v3_lion_danse_fire_eveil.png',
    koi_torii_water: '5etoiles_v3_koi_torii_water_eveil.png',
    anubis_dark: '5etoiles_v3_anubis_dark_eveil.png',
    grue_origami_wind: '5etoiles_v3_grue_origami_wind_eveil.png',
    devoreur_dark: '5etoiles_v3_devoreur_dark_eveil.png'
  });

  Object.assign(BASE_ASSETS, {
    locomotive_fire: '4etoiles_v3_locomotive_fire_base.png',
    scorpion_fire: '4etoiles_v3_scorpion_fire_base.png',
    bouffon_fire: '4etoiles_v3_bouffon_fire_base.png',
    salamandre_fire: '4etoiles_v3_salamandre_fire_base.png',
    tambour_fire: '4etoiles_v3_tambour_fire_base.png',
    belier_fire: '4etoiles_v3_belier_fire_base.png',
    coccinelle_fire: '4etoiles_v3_coccinelle_fire_base.png',
    catapulte_fire: '4etoiles_v3_catapulte_fire_base.png',
    danseuse_fire: '4etoiles_v3_danseuse_fire_base.png',
    kitsune_fire: '4etoiles_v3_kitsune_fire_base.png',
    verrier_fire: '4etoiles_v3_verrier_fire_base.png',
    cactus_cowboy_fire: '4etoiles_v3_cactus_cowboy_fire_base.png',
    parapluie_water: '4etoiles_v3_parapluie_water_base.png',
    tortue_phare_water: '4etoiles_v3_tortue_phare_water_base.png',
    requin_marteau_water: '4etoiles_v3_requin_marteau_water_base.png',
    hippocampe_water: '4etoiles_v3_hippocampe_water_base.png',
    scaphandrier_water: '4etoiles_v3_scaphandrier_water_base.png',
    orque_water: '4etoiles_v3_orque_water_base.png',
    raie_water: '4etoiles_v3_raie_water_base.png',
    lavandiere_water: '4etoiles_v3_lavandiere_water_base.png',
    narval_water: '4etoiles_v3_narval_water_base.png',
    pecheur_water: '4etoiles_v3_pecheur_water_base.png',
    patineuse_water: '4etoiles_v3_patineuse_water_base.png',
    grenouille_water: '4etoiles_v3_grenouille_water_base.png',
    flutiste_wind: '4etoiles_v3_flutiste_wind_base.png',
    cameleon_wind: '4etoiles_v3_cameleon_wind_base.png',
    dirigeable_wind: '4etoiles_v3_dirigeable_wind_base.png',
    cerf_volant_wind: '4etoiles_v3_cerf_volant_wind_base.png',
    mante_wind: '4etoiles_v3_mante_wind_base.png',
    pissenlit_wind: '4etoiles_v3_pissenlit_wind_base.png',
    ecureuil_wind: '4etoiles_v3_ecureuil_wind_base.png',
    moulin_wind: '4etoiles_v3_moulin_wind_base.png',
    colibri_wind: '4etoiles_v3_colibri_wind_base.png',
    samare_wind: '4etoiles_v3_samare_wind_base.png',
    paresseux_wind: '4etoiles_v3_paresseux_wind_base.png',
    toupie_wind: '4etoiles_v3_toupie_wind_base.png',
    sablier_light: '4etoiles_v3_sablier_light_base.png',
    paon_light: '4etoiles_v3_paon_light_base.png',
    nenuphar_light: '4etoiles_v3_nenuphar_light_base.png',
    scarabee_sacre_light: '4etoiles_v3_scarabee_sacre_light_base.png',
    lyre_light: '4etoiles_v3_lyre_light_base.png',
    pion_light: '4etoiles_v3_pion_light_base.png',
    girafe_light: '4etoiles_v3_girafe_light_base.png',
    couturiere_light: '4etoiles_v3_couturiere_light_base.png',
    carillon_light: '4etoiles_v3_carillon_light_base.png',
    cygne_light: '4etoiles_v3_cygne_light_base.png',
    observateur_light: '4etoiles_v3_observateur_light_base.png',
    mais_light: '4etoiles_v3_mais_light_base.png',
    eclipse_dark: '4etoiles_v3_eclipse_dark_base.png',
    phalene_dark: '4etoiles_v3_phalene_dark_base.png',
    phonographe_dark: '4etoiles_v3_phonographe_dark_base.png',
    encrier_dark: '4etoiles_v3_encrier_dark_base.png',
    cobra_dark: '4etoiles_v3_cobra_dark_base.png',
    marionnette_dark: '4etoiles_v3_marionnette_dark_base.png',
    hibou_dark: '4etoiles_v3_hibou_dark_base.png',
    croupier_dark: '4etoiles_v3_croupier_dark_base.png',
    rosier_dark: '4etoiles_v3_rosier_dark_base.png',
    taupe_dark: '4etoiles_v3_taupe_dark_base.png',
    comedien_dark: '4etoiles_v3_comedien_dark_base.png',
    geolier_dark: '4etoiles_v3_geolier_dark_base.png',
  });
  Object.assign(AWAKENED_ASSETS, {
    locomotive_fire: '4etoiles_v3_locomotive_fire_eveil.png',
    scorpion_fire: '4etoiles_v3_scorpion_fire_eveil.png',
    bouffon_fire: '4etoiles_v3_bouffon_fire_eveil.png',
    salamandre_fire: '4etoiles_v3_salamandre_fire_eveil.png',
    tambour_fire: '4etoiles_v3_tambour_fire_eveil.png',
    belier_fire: '4etoiles_v3_belier_fire_eveil.png',
    coccinelle_fire: '4etoiles_v3_coccinelle_fire_eveil.png',
    catapulte_fire: '4etoiles_v3_catapulte_fire_eveil.png',
    danseuse_fire: '4etoiles_v3_danseuse_fire_eveil.png',
    kitsune_fire: '4etoiles_v3_kitsune_fire_eveil.png',
    verrier_fire: '4etoiles_v3_verrier_fire_eveil.png',
    cactus_cowboy_fire: '4etoiles_v3_cactus_cowboy_fire_eveil.png',
    parapluie_water: '4etoiles_v3_parapluie_water_eveil.png',
    tortue_phare_water: '4etoiles_v3_tortue_phare_water_eveil.png',
    requin_marteau_water: '4etoiles_v3_requin_marteau_water_eveil.png',
    hippocampe_water: '4etoiles_v3_hippocampe_water_eveil.png',
    scaphandrier_water: '4etoiles_v3_scaphandrier_water_eveil.png',
    orque_water: '4etoiles_v3_orque_water_eveil.png',
    raie_water: '4etoiles_v3_raie_water_eveil.png',
    lavandiere_water: '4etoiles_v3_lavandiere_water_eveil.png',
    narval_water: '4etoiles_v3_narval_water_eveil.png',
    pecheur_water: '4etoiles_v3_pecheur_water_eveil.png',
    patineuse_water: '4etoiles_v3_patineuse_water_eveil.png',
    grenouille_water: '4etoiles_v3_grenouille_water_eveil.png',
    flutiste_wind: '4etoiles_v3_flutiste_wind_eveil.png',
    cameleon_wind: '4etoiles_v3_cameleon_wind_eveil.png',
    dirigeable_wind: '4etoiles_v3_dirigeable_wind_eveil.png',
    cerf_volant_wind: '4etoiles_v3_cerf_volant_wind_eveil.png',
    mante_wind: '4etoiles_v3_mante_wind_eveil.png',
    pissenlit_wind: '4etoiles_v3_pissenlit_wind_eveil.png',
    ecureuil_wind: '4etoiles_v3_ecureuil_wind_eveil.png',
    moulin_wind: '4etoiles_v3_moulin_wind_eveil.png',
    colibri_wind: '4etoiles_v3_colibri_wind_eveil.png',
    samare_wind: '4etoiles_v3_samare_wind_eveil.png',
    paresseux_wind: '4etoiles_v3_paresseux_wind_eveil.png',
    toupie_wind: '4etoiles_v3_toupie_wind_eveil.png',
    sablier_light: '4etoiles_v3_sablier_light_eveil.png',
    paon_light: '4etoiles_v3_paon_light_eveil.png',
    nenuphar_light: '4etoiles_v3_nenuphar_light_eveil.png',
    scarabee_sacre_light: '4etoiles_v3_scarabee_sacre_light_eveil.png',
    lyre_light: '4etoiles_v3_lyre_light_eveil.png',
    pion_light: '4etoiles_v3_pion_light_eveil.png',
    girafe_light: '4etoiles_v3_girafe_light_eveil.png',
    couturiere_light: '4etoiles_v3_couturiere_light_eveil.png',
    carillon_light: '4etoiles_v3_carillon_light_eveil.png',
    cygne_light: '4etoiles_v3_cygne_light_eveil.png',
    observateur_light: '4etoiles_v3_observateur_light_eveil.png',
    mais_light: '4etoiles_v3_mais_light_eveil.png',
    eclipse_dark: '4etoiles_v3_eclipse_dark_eveil.png',
    phalene_dark: '4etoiles_v3_phalene_dark_eveil.png',
    phonographe_dark: '4etoiles_v3_phonographe_dark_eveil.png',
    encrier_dark: '4etoiles_v3_encrier_dark_eveil.png',
    cobra_dark: '4etoiles_v3_cobra_dark_eveil.png',
    marionnette_dark: '4etoiles_v3_marionnette_dark_eveil.png',
    hibou_dark: '4etoiles_v3_hibou_dark_eveil.png',
    croupier_dark: '4etoiles_v3_croupier_dark_eveil.png',
    rosier_dark: '4etoiles_v3_rosier_dark_eveil.png',
    taupe_dark: '4etoiles_v3_taupe_dark_eveil.png',
    comedien_dark: '4etoiles_v3_comedien_dark_eveil.png',
    geolier_dark: '4etoiles_v3_geolier_dark_eveil.png',
  });
  // Adresses à essayer, dans l'ordre, pour un skin donné
  function adresses(id, eveil) {
    const fichier = (eveil && AWAKENED_ASSETS[id]) ? AWAKENED_ASSETS[id] : BASE_ASSETS[id];
    if (!fichier) return [];
    const liste = [];
    // Miniature légère (256 px, assets/thumbs/) : elle s'affiche tout de suite, même en combat à x3 et sur réseau lent.
    // Les 13 fichiers tronqués n'ont pas de miniature : ils gardent corriges/ puis l'original.
    if (!CORRIGES.has(fichier)) {
      liste.push('assets/thumbs/' + fichier.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') + '.webp');
    } else {
      liste.push('assets/corriges/' + encodeURIComponent(fichier));
    }
    liste.push('assets/' + encodeURIComponent(fichier));
    return liste;
  }

  // Appelée par l'attribut onerror : essaie l'adresse suivante, sinon affiche le dessin de secours
  window.gemErreur = function (img) {
    const reste = (img.dataset.suite || '').split('|').filter(Boolean);
    const suivante = reste.shift();
    if (suivante) { img.dataset.suite = reste.join('|'); img.src = suivante; return; }
    img.style.display = 'none';
    if (img.nextElementSibling) img.nextElementSibling.style.display = 'block';
  };

  renderGemVisual = function (unitData, awakened = false, extraClass = '') {
    const liste = adresses(unitData.id, awakened);
    const col = ELEMENTS[unitData.elem]?.color || '#7c5cff';
    const svg = `
      <svg style="${liste.length ? 'display:none;' : ''}" width="80%" height="80%" viewBox="0 0 92 92" xmlns="http://www.w3.org/2000/svg">
        <path d="M16,66 C16,38 28,24 46,24 C64,24 76,38 76,66 C76,76 64,79 46,79 C28,79 16,76 16,66 Z" fill="${col}"/>
        <circle cx="35" cy="54" r="5" fill="#111"/><circle cx="57" cy="54" r="5" fill="#111"/>
        <path d="M40,63 Q46,68 52,63" stroke="#111" stroke-width="2.5" fill="none"/>
      </svg>`;
    const img = liste.length
      ? `<img src="${liste[0]}" alt="${unitData.name}" loading="eager" decoding="async" data-suite="${liste.slice(1).join('|')}" onerror="gemErreur(this)" />`
      : '';
    return `
    <div class="gem-frame ${awakened ? 'awakened-aura' : ''} ${extraClass}">
      <div class="gem-inner">${img}${svg}</div>
    </div>`;
  };
})();
