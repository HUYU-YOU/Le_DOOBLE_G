// ==========================================
// 1. ÉLÉMENTS, RUNES & COÛTS D'ÉVEIL
// ==========================================
const ELEMENTS = {
  fire:  { name: 'Feu',      color: '#ff5252', beats: 'wind' },
  wind:  { name: 'Vent',     color: '#2ed573', beats: 'water' },
  water: { name: 'Eau',      color: '#1e90ff', beats: 'fire' },
  light: { name: 'Lumière',  color: '#ffd32a', beats: 'dark' },
  dark:  { name: 'Ténèbres', color: '#a55eea', beats: 'light' }
};

const RUNE_SETS = {
  swift:   { name: 'Vitesse',   req: 2, color: '#00d2d3', desc: '+20% SPD (2 pièces)' },
  fatal:   { name: 'Fatal',     req: 2, color: '#ff6b6b', desc: '+25% ATK (2 pièces)' },
  energy:  { name: 'Énergie',   req: 2, color: '#2ed573', desc: '+25% PV (2 pièces)' },
  violent: { name: 'Violent',   req: 4, color: '#e056fd', desc: '22% chance de rejouer (4 pièces)' },
  despair: { name: 'Désespoir', req: 4, color: '#feca57', desc: '25% chance de Stun (4 pièces)' }
};

const AWAKEN_COST = { 3: 10, 4: 25, 5: 50 };

// ==========================================
// 2. FAMILLES 3★ (63 SLIMES TOUS ILLUSTRÉS)
// ==========================================
function build3StarFamily(family, baseName, arch, includeLD = true) {
  const configs = {
    fire:  { role: 'DPS', hp: 880, atk: 138, def: 84, spd: 105, passive: { id: 'blade_focus', name: 'Élan Ardent', desc: '25% critique (+50% dégâts).' },
      s2: { name: 'Frappe Vive', cd: 2, type: 'single', mult: 1.55, desc: 'Lourds dégâts.' },
      s3: { name: 'Assaut Ardent', cd: 3, type: 'single', mult: 2.0, desc: 'Gros nuke mono-cible.' } },
    water: { role: 'Break Def', hp: 1020, atk: 112, def: 104, spd: 106, passive: { id: 'corrosive', name: 'Précision', desc: '+15% chance sur ses debuffs.' },
      s2: { name: 'Brise-Garde', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'defBreak', dur: 2, chance: 0.8 }, desc: '80% Break Def (2t).' },
      s3: { name: 'Vague Acide', cd: 4, type: 'aoe', mult: 0.9, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: 'Break Def de zone (70%).' } },
    wind:  { role: 'Booster ATB', hp: 950, atk: 106, def: 96, spd: 114, passive: { id: 'tailwind', name: 'Vent Porteur', desc: '+15% ATB au début.' },
      s2: { name: 'Coup Rapide', cd: 2, type: 'single', mult: 1.3, atbDrain: 25, desc: 'Drain 25% ATB.' },
      s3: { name: 'Souffle Vif', cd: 4, type: 'allies', atbBoost: 30, buff: { id: 'spdUp', dur: 2 }, desc: '+30% ATB + Buff Vitesse.' } },
    light: { role: 'Support/Heal', hp: 1120, atk: 92, def: 116, spd: 104, passive: { id: 'bubble_shield', name: 'Aura Claire', desc: 'Immunité (1t) au début.' },
      s2: { name: 'Soin Doux', cd: 3, type: 'allies', healPct: 0.28, desc: 'Soigne l’équipe (28%).' },
      s3: { name: 'Grâce', cd: 4, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité (2t).' } },
    dark:  { role: 'Contrôle', hp: 960, atk: 126, def: 94, spd: 109, passive: { id: 'shadow_step', name: 'Pas d’Ombre', desc: '+15% ATB quand touché.' },
      s2: { name: 'Coup Sombre', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'stun', dur: 1, chance: 0.75 }, desc: '75% Stun.' },
      s3: { name: 'Onde Noire', cd: 4, type: 'aoe', mult: 0.95, strip: true, debuff: { id: 'stun', dur: 1, chance: 0.45 }, desc: 'Strip + 45% Stun.' } }
  };

  const elems = includeLD ? ['fire', 'water', 'wind', 'light', 'dark'] : ['fire', 'water', 'wind'];
  return elems.map(elem => {
    const c = configs[elem];
    return {
      id: `${family}_${elem}`, family, name: `${baseName} (${ELEMENTS[elem].name})`, elem, stars: 3, role: c.role,
      hp: c.hp + (arch.hp || 0), atk: c.atk + (arch.atk || 0), def: c.def + (arch.def || 0), spd: c.spd + (arch.spd || 0),
      passive: c.passive,
      skills: [{ name: arch.s1, cd: 0, type: 'single', mult: 1.0, desc: 'Attaque de base.' }, c.s2, c.s3]
    };
  });
}

const FAMILIES_3_STARS = [
  ...build3StarFamily('recrue', 'Slime Recrue', { s1: 'Épée en Bois', hp: 40 }, true),
  ...build3StarFamily('molosse', 'Slime Molosse', { s1: 'Morsure', spd: 4 }, true),
  ...build3StarFamily('crapaud', 'Slime Crapaud', { s1: 'Coup de Langue', hp: 50 }, true),
  ...build3StarFamily('tortue', 'Slime Tortue', { s1: 'Carapace', hp: 140, def: 20, spd: -6 }, true),
  ...build3StarFamily('gobelin', 'Slime Gobelin', { s1: 'Gourdin', atk: 10 }, true),
  ...build3StarFamily('crabe', 'Slime Crabe', { s1: 'Pincement', def: 12 }, true),
  ...build3StarFamily('mineur', 'Slime Mineur', { s1: 'Pioche', hp: 60 }, true),
  ...build3StarFamily('barde', 'Slime Barde', { s1: 'Note de Luth', spd: 3 }, true),
  ...build3StarFamily('chauve_souris', 'Slime Chauve-Souris', { s1: 'Crocs', spd: 5 }, true),
  // Familles Feu/Eau/Vent uniquement pour l'instant (tu pourras passer false -> true quand tu feras leurs L&D)
  ...build3StarFamily('voleur', 'Slime Voleur', { s1: 'Dague', atk: 8, spd: 4 }, false),
  ...build3StarFamily('epouvantail', 'Slime Épouvantail', { s1: 'Coup de Paille', hp: 40 }, false),
  ...build3StarFamily('cactus', 'Slime Cactus', { s1: 'Épines', def: 15 }, false),
  ...build3StarFamily('escargot', 'Slime Escargot', { s1: 'Coquille', hp: 120, def: 18, spd: -5 }, false),
  ...build3StarFamily('viking', 'Slime Viking', { s1: 'Hachette', atk: 8, hp: 40 }, false),
  ...build3StarFamily('sanglier', 'Slime Sanglier', { s1: 'Charge', atk: 10, hp: 30 }, false)
];

// ==========================================
// 3. TES 50 SLIMES UNIQUES (4★ & 5★)
// ==========================================
const ARCHETYPES = {
  nuker:   { passive: { id: 'molten', name: 'Impact Fatal', desc: '+20% dégâts sur Break Def.' },
    skills: [ { name: 'Frappe', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe puissante.' },
              { name: 'Coup Critique', cd: 2, type: 'single', mult: 1.75, desc: 'Lourds dégâts mono-cible.' },
              { name: 'Cataclysme', cd: 4, type: 'aoe', mult: 1.55, desc: 'Énormes dégâts de zone.' } ] },
  crit:    { passive: { id: 'blade_focus', name: 'Lame Affûtée', desc: '25% critique (+50% dégâts).' },
    skills: [ { name: 'Entaille', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe vive.' },
              { name: 'Brise-Armure', cd: 2, type: 'single', mult: 1.5, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, desc: '85% Break Def.' },
              { name: 'Tempête', cd: 4, type: 'aoe', mult: 1.45, desc: 'Dégâts de zone.' } ] },
  exec:    { passive: { id: 'reaper', name: 'Moisson', desc: '+50% ATB quand il élimine un ennemi.' },
    skills: [ { name: 'Coup Rapide', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe rapide.' },
              { name: 'Sentence', cd: 2, type: 'single', mult: 1.65, debuff: { id: 'defBreak', dur: 2, chance: 0.9 }, desc: '90% Break Def + dégâts.' },
              { name: 'Exécution', cd: 3, type: 'single', mult: 2.25, desc: 'Nuke mono-cible dévastateur.' } ] },
  setup:   { passive: { id: 'corrosive', name: 'Gelée Corrosive', desc: '+15% chance sur ses debuffs.' },
    skills: [ { name: 'Jet Acide', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.5 }, desc: '50% Break Def.' },
              { name: 'Drain', cd: 2, type: 'single', mult: 1.35, atbDrain: 30, desc: 'Drain 30% ATB.' },
              { name: 'Assaut Combiné', cd: 4, type: 'aoe', mult: 0.65, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, teamBuff: { id: 'atkUp', dur: 2 }, desc: 'Break Def zone + Buff Atk alliés.' } ] },
  control: { passive: { id: 'shadow_step', name: 'Réflexe', desc: '+15% ATB quand touché.' },
    skills: [ { name: 'Onde', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.35 }, desc: '35% Stun.' },
              { name: 'Paralysie', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'stun', dur: 1, chance: 0.85 }, desc: '85% Stun.' },
              { name: 'Tempête de Stun', cd: 4, type: 'aoe', mult: 1.05, debuff: { id: 'stun', dur: 1, chance: 0.6 }, desc: '60% Stun de zone.' } ] },
  strip:   { passive: { id: 'corrosive', name: 'Rupture', desc: '+15% chance sur ses debuffs.' },
    skills: [ { name: 'Dissipation', cd: 0, type: 'single', mult: 1.0, strip: true, desc: 'Strip la cible.' },
              { name: 'Brèche', cd: 2, type: 'single', mult: 1.4, atbDrain: 35, desc: 'Drain 35% ATB.' },
              { name: 'Purge Totale', cd: 4, type: 'aoe', mult: 1.15, strip: true, debuff: { id: 'stun', dur: 1, chance: 0.5 }, desc: 'Strip + 50% Stun de zone.' } ] },
  booster: { passive: { id: 'tailwind', name: 'Élan Fulgurant', desc: '+15% ATB au début.' },
    skills: [ { name: 'Éclair', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe vive.' },
              { name: 'Impulsion', cd: 3, type: 'allies', atbBoost: 35, buff: { id: 'spdUp', dur: 2 }, desc: '+35% ATB + Buff Vitesse.' },
              { name: 'Rafale', cd: 4, type: 'aoe', mult: 1.25, atbDrain: 25, desc: 'Zone + Drain 25% ATB.' } ] },
  healer:  { passive: { id: 'royal_aura', name: 'Aura Vitale', desc: 'Soigne le plus blessé (12%) à son tour.' },
    skills: [ { name: 'Lueur', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe douce.' },
              { name: 'Soin Majeur', cd: 2, type: 'allies', healPct: 0.32, desc: 'Soigne toute l’équipe (32%).' },
              { name: 'Miracle', cd: 4, type: 'allies', healPct: 0.42, cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Soin 42% + Immunité.' } ] },
  tank:    { passive: { id: 'stone_skin', name: 'Forteresse', desc: '-20% dégâts subis.' },
    skills: [ { name: 'Heurt', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.35 }, desc: '35% Stun.' },
              { name: 'Rempart', cd: 3, type: 'allies', healPct: 0.22, buff: { id: 'immunity', dur: 2 }, desc: 'Soin 22% + Immunité (2t).' },
              { name: 'Onde de Choc', cd: 4, type: 'aoe', mult: 1.2, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: 'Zone + 70% Break Def.' } ] },
  bruiser: { passive: { id: 'solar_burn', name: 'Puissance Royale', desc: '+15% ATK si PV > 50%.' },
    skills: [ { name: 'Frappe Royale', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe lourde.' },
              { name: 'Aura Guerrière', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, atbBoost: 25, desc: 'Buff Atk + 25% ATB.' },
              { name: 'Supernova', cd: 4, type: 'aoe', mult: 1.6, strip: true, desc: 'Strip + Dégâts massifs de zone.' } ] }
};

function makeUnique(family, name, elem, stars, role, archKey, hp, atk, def, spd) {
  const a = ARCHETYPES[archKey];
  return {
    id: `${family}_${elem}`, family, name, elem, stars, role, hp, atk, def, spd,
    passive: a.passive, skills: a.skills
  };
}

const UNIQUE_4_5_STARS = [
  // FEU (10)
  makeUnique('braise', 'Slime Braise', 'fire', 4, 'DPS Rapide', 'exec', 900, 154, 86, 113),
  makeUnique('forge', 'Slime Forge', 'fire', 4, 'Tank / Stun', 'tank', 1240, 108, 134, 96),
  makeUnique('piment', 'Slime Piment', 'fire', 4, 'Debuffer', 'setup', 960, 132, 94, 111),
  makeUnique('bombe', 'Slime Bombe', 'fire', 4, 'DPS Zone', 'nuker', 910, 158, 88, 105),
  makeUnique('oni_feu', 'Slime Samouraï Ardent', 'fire', 4, 'DPS Critique', 'crit', 940, 162, 92, 109),
  makeUnique('lanterne', 'Slime Lanterne', 'fire', 4, 'Support / Heal', 'healer', 1140, 98, 114, 106),
  makeUnique('chef_feu', 'Slime Chef', 'fire', 4, 'Buffer', 'bruiser', 1100, 126, 110, 108),
  makeUnique('phenix', 'Slime Phénix', 'fire', 5, 'Nuker / Support', 'bruiser', 1200, 170, 118, 111),
  makeUnique('dragon_feu', 'Slime Dragon', 'fire', 5, 'Bruiser / Boss', 'nuker', 1260, 172, 126, 108),
  makeUnique('meteore', 'Slime Météore', 'fire', 5, 'Nuker Cosmique', 'nuker', 1060, 180, 102, 109),

  // EAU (10)
  makeUnique('corail', 'Slime Corail', 'water', 4, 'Support', 'healer', 1180, 96, 120, 105),
  makeUnique('pirate', 'Slime Pirate', 'water', 4, 'Setup / Break Def', 'setup', 990, 128, 100, 110),
  makeUnique('glacier', 'Slime Glacier', 'water', 4, 'Contrôle', 'control', 1100, 118, 115, 105),
  makeUnique('meduse', 'Slime Méduse', 'water', 4, 'Contrôle / Stun', 'control', 1040, 122, 102, 111),
  makeUnique('perle', 'Slime Perle', 'water', 4, 'Healer', 'healer', 1200, 94, 124, 104),
  makeUnique('ninja_eau', 'Slime Ninja', 'water', 4, 'DPS Rapide', 'exec', 910, 160, 88, 117),
  makeUnique('alchimiste', 'Slime Alchimiste', 'water', 4, 'Strip / Debuff', 'strip', 1020, 124, 104, 112),
  makeUnique('flocon', 'Slime Flocon', 'water', 4, 'Tank / Contrôle', 'tank', 1150, 106, 118, 106),
  makeUnique('kraken', 'Slime Kraken', 'water', 5, 'Bruiser Abyssal', 'tank', 1320, 156, 132, 106),
  makeUnique('poseidon', 'Slime Poséidon', 'water', 5, 'Roi des Mers', 'strip', 1220, 162, 120, 110),

  // VENT (10)
  makeUnique('feuille', 'Slime Feuille', 'wind', 4, 'Healer', 'healer', 1160, 96, 112, 106),
  makeUnique('archer', 'Slime Archer', 'wind', 4, 'DPS Critique', 'crit', 890, 164, 86, 113),
  makeUnique('foudre', 'Slime Foudre', 'wind', 4, 'Booster / DPS', 'booster', 950, 144, 92, 118),
  makeUnique('champi', 'Slime Champignon', 'wind', 4, 'Tank / Stun', 'control', 1260, 102, 128, 98),
  makeUnique('abeille', 'Slime Abeille', 'wind', 4, 'DPS Rapide', 'exec', 880, 156, 84, 119),
  makeUnique('bambou', 'Slime Bambou', 'wind', 4, 'Tank / Bruiser', 'tank', 1240, 126, 126, 102),
  makeUnique('griffon', 'Slime Griffon', 'wind', 4, 'Booster ATB', 'booster', 1040, 118, 108, 120),
  makeUnique('venin', 'Slime Venin', 'wind', 4, 'Nuker Toxique', 'nuker', 960, 150, 94, 108),
  makeUnique('tornade', 'Slime Tornade', 'wind', 5, 'Strip / Booster', 'booster', 1140, 142, 110, 122),
  makeUnique('druide', 'Slime Druide', 'wind', 5, 'Support Suprême', 'healer', 1280, 104, 128, 110),

  // LUMIÈRE (10 — Vélins Noir & Blanc)
  makeUnique('paladin', 'Slime Paladin', 'light', 4, 'Tank / Immunité', 'tank', 1240, 104, 134, 104),
  makeUnique('cristal', 'Slime Cristal', 'light', 4, 'Tank Prismatique', 'tank', 1260, 108, 136, 102),
  makeUnique('etoile', 'Slime Étoile', 'light', 4, 'Booster ATB', 'booster', 980, 118, 102, 119),
  makeUnique('pretre', 'Slime Prêtre', 'light', 4, 'Healer / Cleanse', 'healer', 1180, 94, 118, 107),
  makeUnique('miroir', 'Slime Miroir', 'light', 4, 'Contrôle / Strip', 'strip', 1060, 126, 112, 111),
  makeUnique('licorne', 'Slime Licorne', 'light', 4, 'Support / Immunité', 'healer', 1160, 102, 120, 112),
  makeUnique('ange', 'Slime Ange', 'light', 5, 'Healer Céleste', 'healer', 1300, 102, 132, 112),
  makeUnique('valkyrie', 'Slime Valkyrie', 'light', 5, 'Bruiser Divin', 'bruiser', 1240, 168, 122, 112),
  makeUnique('horloge', 'Slime Horloge', 'light', 5, 'Maître du Temps', 'booster', 1160, 136, 118, 124),
  makeUnique('mecha', 'Slime Mecha', 'light', 5, 'Nuker Cyber', 'nuker', 1120, 178, 114, 113),

  // TÉNÈBRES (10 — Vélins Noir & Blanc)
  makeUnique('fantome', 'Slime Fantôme', 'dark', 4, 'Debuffer', 'setup', 980, 128, 96, 113),
  makeUnique('vampire', 'Slime Vampire', 'dark', 4, 'DPS / Execution', 'exec', 960, 158, 94, 112),
  makeUnique('sorciere', 'Slime Sorcière', 'dark', 4, 'Strip / Contrôle', 'strip', 1020, 134, 102, 113),
  makeUnique('squelette', 'Slime Squelette', 'dark', 4, 'Tank Mort-Vivant', 'tank', 1250, 112, 130, 98),
  makeUnique('araignee', 'Slime Araignée', 'dark', 4, 'Contrôle / Stun', 'control', 1040, 124, 102, 112),
  makeUnique('loup', 'Slime Loup-Garou', 'dark', 4, 'DPS Critique', 'crit', 1020, 156, 98, 114),
  makeUnique('mimic', 'Slime Mimic', 'dark', 4, 'Bruiser Piège', 'bruiser', 1160, 140, 114, 104),
  makeUnique('faucheur', 'Slime Faucheur', 'dark', 5, 'Execution Ultime', 'exec', 1080, 178, 104, 116),
  makeUnique('demon', 'Slime Démon', 'dark', 5, 'Nuker Abyssal', 'nuker', 1140, 182, 108, 112),
  makeUnique('trou_noir', 'Slime Trou Noir', 'dark', 5, 'Contrôle Cosmique', 'strip', 1200, 152, 118, 118)
];

const SLIME_DB = [...FAMILIES_3_STARS, ...UNIQUE_4_5_STARS];

// ==========================================
// 4. MOBS DES VAGUES 1 & 2 + 7 DONJONS
// ==========================================
const DUNGEON_MOBS = {
  golem:    { id: 'mob_golem', name: 'Golem de Cristal', elem: 'water', stars: 3, hp: 1050, atk: 98, def: 115, spd: 92, passive: { id: 'stone_skin', name: 'Roc', desc: '-15% dégâts subis.' },
    skills: [ { name: 'Poing de Pierre', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' }, { name: 'Choc', cd: 3, type: 'single', mult: 1.3, debuff: { id: 'stun', dur: 1, chance: 0.4 }, desc: 'Stun.' }, { name: 'Choc', cd: 3, type: 'single', mult: 1.3, desc: 'Frappe.' } ] },
  armure:   { id: 'mob_armure', name: 'Armure Hantée', elem: 'dark', stars: 4, hp: 1120, atk: 112, def: 118, spd: 96, passive: { id: 'none', name: 'Vide', desc: '' },
    skills: [ { name: 'Coup de Bouclier', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' }, { name: 'Brise-Garde', cd: 3, type: 'single', mult: 1.25, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, desc: 'Break Def.' }, { name: 'Coup', cd: 3, type: 'single', mult: 1.2, desc: 'Frappe.' } ] },
  gargouille:{ id: 'mob_gargouille', name: 'Gargouille', elem: 'wind', stars: 3, hp: 920, atk: 118, def: 94, spd: 108, passive: { id: 'none', name: 'Vol', desc: '' },
    skills: [ { name: 'Griffe', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' }, { name: 'Piqué', cd: 2, type: 'single', mult: 1.35, desc: 'Frappe rapide.' }, { name: 'Cri', cd: 4, type: 'aoe', mult: 0.9, desc: 'Zone.' } ] },
  oeil:     { id: 'mob_oeil', name: 'Œil Runique', elem: 'light', stars: 4, hp: 960, atk: 105, def: 96, spd: 105, passive: { id: 'none', name: 'Regard', desc: '' },
    skills: [ { name: 'Rayon', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' }, { name: 'Regard Fixe', cd: 3, type: 'single', mult: 1.1, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: 'Break Def.' }, { name: 'Lumière', cd: 4, type: 'allies', healPct: 0.18, desc: 'Soin.' } ] },
  automate: { id: 'mob_automate', name: 'Automate Ancien', elem: 'fire', stars: 4, hp: 1080, atk: 115, def: 112, spd: 98, passive: { id: 'none', name: 'Engrenage', desc: '' },
    skills: [ { name: 'Tir', cd: 0, type: 'single', mult: 1.05, desc: 'Tir.' }, { name: 'Salve', cd: 3, type: 'aoe', mult: 1.0, desc: 'Zone.' }, { name: 'Surcharge', cd: 4, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk.' } ] },
  chasseur: { id: 'mob_chasseur', name: 'Chasseur de Slimes', elem: 'dark', stars: 5, hp: 1950, atk: 138, def: 115, spd: 104, isBoss: true, passive: { id: 'corrosive', name: 'Capture', desc: '+15% chance debuffs.' },
    skills: [ { name: 'Aspiration', cd: 0, type: 'single', mult: 1.1, atbDrain: 20, desc: 'Drain ATB.' }, { name: 'Fiole Acide', cd: 3, type: 'aoe', mult: 1.0, debuff: { id: 'defBreak', dur: 2, chance: 0.65 }, desc: 'Break Def zone.' }, { name: 'Filet Gluant', cd: 4, type: 'aoe', mult: 1.1, debuff: { id: 'stun', dur: 1, chance: 0.4 }, desc: 'Zone + Stun.' } ] }
};

function makeEssenceDungeon(elem, name, dropLabel) {
  return {
    id: `hall_${elem}`, name, elem, essenceDrop: elem,
    desc: `3 Vagues • Drop : ${dropLabel} pour éveiller tes Slimes ${ELEMENTS[elem].name}.`,
    wave1: [DUNGEON_MOBS.golem, DUNGEON_MOBS.gargouille, DUNGEON_MOBS.automate],
    wave2: [DUNGEON_MOBS.oeil, DUNGEON_MOBS.chasseur, DUNGEON_MOBS.armure],
    boss: {
      id: `guard_${elem}`, name: `Gardien ${ELEMENTS[elem].name}`, elem, stars: 5, isBoss: true,
      hp: 2900, atk: 135, def: 115, spd: 98,
      passive: { id: 'stone_skin', name: 'Garde Élémentaire', desc: '-15% dégâts subis.' },
      skills: [
        { name: 'Frappe Pure', cd: 0, type: 'single', mult: 1.2, desc: 'Frappe.' },
        { name: 'Vague Élémentaire', cd: 3, type: 'aoe', mult: 1.25, desc: 'Zone.' },
        { name: 'Jugement', cd: 4, type: 'aoe', mult: 1.4, debuff: { id: 'defBreak', dur: 2, chance: 0.5 }, desc: 'Zone + Break Def.' }
      ]
    },
    crystals: [
      { id: 'crys_heal', name: 'Cristal Vital', elem, stars: 3, hp: 1200, atk: 50, def: 95, spd: 90, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Soin', cd: 0, type: 'allies', healPct: 0.15, desc: 'Soin.' }, { name: 'Soin', cd: 0, type: 'allies', healPct: 0.15, desc: 'Soin.' }, { name: 'Soin', cd: 0, type: 'allies', healPct: 0.15, desc: 'Soin.' } ] },
      { id: 'crys_spd', name: 'Cristal Hâte', elem, stars: 3, hp: 1200, atk: 55, def: 95, spd: 94, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' }, { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' }, { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' } ] }
    ]
  };
}

const DUNGEONS = {
  giant: {
    id: 'giant', name: '🗿 Géant des Abysses', elem: 'water',
    drops: ['swift', 'despair', 'energy'],
    desc: '3 Vagues • Drop : Vitesse, Désespoir, Énergie • Boss : Contre-attaque tous les 5 coups.',
    wave1: [DUNGEON_MOBS.golem, DUNGEON_MOBS.armure, DUNGEON_MOBS.golem],
    wave2: [DUNGEON_MOBS.oeil, DUNGEON_MOBS.chasseur, DUNGEON_MOBS.gargouille],
    boss: {
      id: 'boss_giant', name: 'Géant des Abysses', elem: 'water', stars: 5, isBoss: true,
      hp: 3600, atk: 145, def: 130, spd: 92,
      passive: { id: 'giant_counter', name: 'Colère du Géant', desc: 'Contre-attaque toute l’équipe tous les 5 coups reçus.' },
      skills: [
        { name: 'Écrasement', cd: 0, type: 'single', mult: 1.25, desc: 'Frappe lourde.' },
        { name: 'Séisme', cd: 3, type: 'aoe', mult: 1.15, desc: 'Zone.' },
        { name: 'Tremblement', cd: 4, type: 'aoe', mult: 1.35, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, desc: 'Zone + Break Def.' }
      ]
    },
    crystals: [
      { id: 'crys_atk', name: 'Cristal Force', elem: 'light', stars: 3, hp: 1400, atk: 60, def: 100, spd: 88, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk.' }, { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk.' }, { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk.' } ] },
      { id: 'crys_def', name: 'Cristal Brise-Armure', elem: 'dark', stars: 3, hp: 1400, atk: 70, def: 100, spd: 95, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def.' }, { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def.' }, { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def.' } ] }
    ]
  },
  dragon: {
    id: 'dragon', name: '🐉 Dragon Magma', elem: 'fire',
    drops: ['violent', 'fatal'],
    desc: '3 Vagues • Drop : Violent, Fatal • Boss : Protégé par le Cristal d’Immunité.',
    wave1: [DUNGEON_MOBS.automate, DUNGEON_MOBS.gargouille, DUNGEON_MOBS.automate],
    wave2: [DUNGEON_MOBS.armure, DUNGEON_MOBS.chasseur, DUNGEON_MOBS.oeil],
    boss: {
      id: 'boss_dragon', name: 'Dragon Magma', elem: 'fire', stars: 5, isBoss: true,
      hp: 3400, atk: 165, def: 120, spd: 102,
      passive: { id: 'solar_burn', name: 'Fureur Draconique', desc: '+15% ATK si PV > 50%.' },
      skills: [
        { name: 'Griffe de Lave', cd: 0, type: 'single', mult: 1.3, desc: 'Frappe brûlante.' },
        { name: 'Souffle Magma', cd: 3, type: 'aoe', mult: 1.35, desc: 'Zone.' },
        { name: 'Apocalypse', cd: 4, type: 'aoe', mult: 1.55, desc: 'Zone massive.' }
      ]
    },
    crystals: [
      { id: 'crys_imm', name: 'Cristal Immunité', elem: 'light', stars: 3, hp: 1500, atk: 50, def: 110, spd: 105, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' }, { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' }, { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' } ] },
      { id: 'crys_spd', name: 'Cristal Hâte', elem: 'wind', stars: 3, hp: 1400, atk: 60, def: 100, spd: 96, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB.' }, { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB.' }, { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB.' } ] }
    ]
  },
  hall_fire:  makeEssenceDungeon('fire',  '🔥 Hall du Feu',       'Essences de Feu'),
  hall_water: makeEssenceDungeon('water', '💧 Hall de l’Eau',     'Essences d’Eau'),
  hall_wind:  makeEssenceDungeon('wind',  '🍃 Hall du Vent',      'Essences de Vent'),
  hall_light: makeEssenceDungeon('light', '✨ Hall de Lumière',   'Essences de Lumière'),
  hall_dark:  makeEssenceDungeon('dark',  '🌑 Hall des Ténèbres', 'Essences de Ténèbres')
};
