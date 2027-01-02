// ==========================================
// 1. ÉLÉMENTS, RUNES, ÉVEIL & CONSOMMABLES
// ==========================================
const ELEMENTS = {
  fire:  { name: 'Feu',      color: '#ff5252', beats: 'wind' },
  wind:  { name: 'Vent',     color: '#2ed573', beats: 'water' },
  water: { name: 'Eau',      color: '#38bdf8', beats: 'fire' },
  light: { name: 'Lumière',  color: '#fff8d6', beats: 'dark' },
  dark:  { name: 'Ténèbres', color: '#c084fc', beats: 'light' }
};

const RUNE_SETS = {
  swift:   { name: 'Ressort',   req: 2, color: '#38bdf8', desc: '+20% SPD (2 pièces)' },
  fatal:   { name: 'Dard',      req: 2, color: '#fb7185', desc: '+25% ATK (2 pièces)' },
  energy:  { name: 'Sève',      req: 2, color: '#4ade80', desc: '+25% PV (2 pièces)' },
  gardien: { name: 'Carapace',  req: 2, color: '#cbd5e1', desc: '+25% DEF (2 pièces)' },
  violent: { name: 'Frénésie',  req: 4, color: '#e879f9', desc: '22% chance de rejouer (4 pièces)' },
  despair: { name: 'Torpeur',   req: 4, color: '#facc15', desc: '25% chance de Stun (4 pièces)' },
  vampire: { name: 'Sangsue',   req: 4, color: '#fb923c', desc: '12% de vol de vie sur ses dégâts (4 pièces)' }
};

// Raretés, fixées au drop : sous-stats, multiplicateur du stat principal, revente de base.
const RUNE_RARITY = {
  commune:    { name: 'Commune',    stars: 1, color: '#cbd5e1', subs: 0, mainMult: 1.00, sell: 45 },
  rare:       { name: 'Rare',       stars: 2, color: '#7dd3fc', subs: 1, mainMult: 1.15, sell: 70 },
  epique:     { name: 'Épique',     stars: 3, color: '#e9a8ff', subs: 2, mainMult: 1.30, sell: 110 },
  legendaire: { name: 'Légendaire', stars: 4, color: '#fde68a', subs: 3, mainMult: 1.50, sell: 170 }
};
const RUNE_RARITY_RANK = { commune: 0, rare: 1, epique: 2, legendaire: 3 };

// Sous-stats : tirées au hasard, jamais le même stat que le principal. CRIT = % de chance de coup critique (+50 % dégâts).
const RUNE_SUBS = {
  hp:   { label: 'PV',   min: 40, max: 70 },
  atk:  { label: 'ATK',  min: 5,  max: 8 },
  def:  { label: 'DEF',  min: 4,  max: 7 },
  spd:  { label: 'SPD',  min: 2,  max: 4 },
  crit: { label: 'CRIT', min: 3,  max: 5, pct: true }
};

const AWAKEN_COST = { 3: 10, 4: 25, 5: 50 };
const MAX_RUNE_LEVEL = 12;
// Donjons de runes : chance de rune par victoire. La 1re victoire de chaque étage en donne toujours une (voir endBattle).
const RUNE_DROP_CHANCE = 0.10;
// Halls d'Éveil : chance d'obtenir des essences d'éveil par victoire (la quantité reste 2 + étage × 0,95).
const ESSENCE_DROP_CHANCE = 0.30;
// Niveau max des slimes selon leurs étoiles : 3★ → 20, 4★ → 30, 5★ → 40, 6★ → 50.
// Sans étoile reconnue, on garde SLIME_LEVEL_CAP.
const SLIME_LEVEL_CAP = 10;
const SLIME_LEVEL_CAP_PAR_ETOILE = { 3: 20, 4: 30, 5: 40, 6: 50 };

const SCROLL_TYPES = {
  classic: {
    id: 'classic', stateKey: 'boosters', icon: '🧪', name: 'Vélin Mystique',
    elems: ['fire', 'water', 'wind'], cost: 400, minStars: 3,
    rates: { r5: 0.005, r4: 0.10 }, usesPity: true,
    desc: 'Invoque un Slime Feu, Eau ou Vent (3★ à 5★).'
  },
  fire: {
    id: 'fire', stateKey: 'fireScrolls', icon: '🔥', name: 'Vélin Feu',
    elems: ['fire'], cost: 500, minStars: 3,
    rates: { r5: 0.005, r4: 0.10 }, usesPity: true,
    desc: 'Invoque uniquement un Slime Feu (3★ à 5★).'
  },
  water: {
    id: 'water', stateKey: 'waterScrolls', icon: '💧', name: 'Vélin Eau',
    elems: ['water'], cost: 500, minStars: 3,
    rates: { r5: 0.005, r4: 0.10 }, usesPity: true,
    desc: 'Invoque uniquement un Slime Eau (3★ à 5★).'
  },
  wind: {
    id: 'wind', stateKey: 'windScrolls', icon: '🍃', name: 'Vélin Vent',
    elems: ['wind'], cost: 500, minStars: 3,
    rates: { r5: 0.005, r4: 0.10 }, usesPity: true,
    desc: 'Invoque uniquement un Slime Vent (3★ à 5★).'
  },
  ld: {
    id: 'ld', stateKey: 'ldBoosters', icon: '☯️', name: 'Vélin Noir & Blanc',
    elems: ['light', 'dark'], cost: 800, minStars: 3,
    rates: { r5: 0.005, r4: 0.10 }, usesPity: true,
    desc: 'Invoque un Slime Lumière ou Ténèbres (3★ à 5★).'
  },
  legend: {
    id: 'legend', stateKey: 'legendScrolls', icon: '🌟', name: 'Vélin Légendaire',
    elems: ['fire', 'water', 'wind'], cost: null, minStars: 4,
    rates: { r5: 0.08, r4: 0.92 }, usesPity: false,
    desc: 'Garantit un Slime 4★ (90%) ou 5★ (10%) !'
  }
};

const FRAGMENT_RECIPES = {
  ldPieces:     { req: 50,  resultKey: 'ldBoosters',    icon: '☯️', name: 'Fragments Noir & Blanc', resultLabel: '1 Vélin Noir & Blanc' },
  legendPieces: { req: 100, resultKey: 'legendScrolls', icon: '🌟', name: 'Fragments Légendaires',  resultLabel: '1 Vélin Légendaire' }
};

// ==========================================
// 2. FAMILLES 3★ (63 SLIMES ILLUSTRÉS + ÉVEIL)
// ==========================================
function build3StarFamily(family, baseName, arch, includeLD = true, elemsChoisis = null) {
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

  const elems = elemsChoisis || (includeLD ? ['fire', 'water', 'wind', 'light', 'dark'] : ['fire', 'water', 'wind']);
  return elems.map(elem => {
    const c = configs[elem];
    return {
      id: `${family}_${elem}`, family, name: `${baseName} (${ELEMENTS[elem].name})`, elem, stars: 3, role: c.role, attaquant: c.role === 'DPS',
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
  ...build3StarFamily('voleur', 'Slime Voleur', { s1: 'Dague', atk: 8, spd: 4 }, true),
  ...build3StarFamily('epouvantail', 'Slime Épouvantail', { s1: 'Coup de Paille', hp: 40 }, true),
  ...build3StarFamily('cactus', 'Slime Cactus', { s1: 'Épines', def: 15 }, true),
  ...build3StarFamily('escargot', 'Slime Escargot', { s1: 'Coquille', hp: 120, def: 18, spd: -5 }, true),
  ...build3StarFamily('viking', 'Slime Viking', { s1: 'Hachette', atk: 8, hp: 40 }, true),
  ...build3StarFamily('sanglier', 'Slime Sanglier', { s1: 'Charge', atk: 10, hp: 30 }, true),
  ...build3StarFamily('renard', 'Slime Renard', { s1: 'Coup de Queue', spd: 4 }, true),
  ...build3StarFamily('ecureuil3', 'Slime Écureuil', { s1: 'Lancer de Noisette', spd: 5 }, true),
  ...build3StarFamily('hibou3', 'Slime Hibou', { s1: 'Coup de Bec', atk: 8 }, true),
  ...build3StarFamily('faon', 'Slime Faon', { s1: 'Coup de Bois', hp: 50 }, true),
  ...build3StarFamily('phoque', 'Slime Phoque', { s1: 'Claque Nageoire', hp: 60, def: 8 }, true),
  ...build3StarFamily('phoque_plume', 'Slime Phoque Plume', { s1: 'Bourrasque', spd: 3 }, true),
  ...build3StarFamily('axolotl', 'Slime Axolotl', { s1: 'Coup de Branchies', hp: 30 }),
  ...build3StarFamily('messager', 'Slime Messager', { s1: 'Pli Urgent', spd: 3 }),
  ...build3StarFamily('herisson', 'Slime Hérisson', { s1: 'Piquants', def: 10 }),
  ...build3StarFamily('scarabee', 'Slime Scarabée', { s1: 'Coup de Corne', atk: 8 }),
  ...build3StarFamily('pecheur3', 'Slime Pêcheur', { s1: 'Ligne Piquante', hp: 30 }),
  ...build3StarFamily('lapin', 'Slime Lapin', { s1: 'Coup de Patte', spd: 5 }),
  ...build3StarFamily('danseur', 'Slime Danseur', { s1: 'Pirouette', spd: 4 }),
  ...build3StarFamily('cameleon3', 'Slime Caméléon', { s1: 'Langue Collante', atk: 4 }),
  ...build3StarFamily('apiculteur', 'Slime Apiculteur', { s1: 'Pique-Abeille', atk: 6 }),
  ...build3StarFamily('pingouin', 'Slime Pingouin', { s1: 'Glissade', hp: 40 }),
  ...build3StarFamily('jongleur', 'Slime Jongleur', { s1: 'Balle Rebondissante', spd: 3 }),
  ...build3StarFamily('raie_manta', 'Slime Raie Manta', { s1: 'Coup d’Aile', def: 6, spd: 2 }),
  ...build3StarFamily('jardinier', 'Slime Jardinier', { s1: 'Arrosage', hp: 40 }),
  ...build3StarFamily('raton_laveur', 'Slime Raton laveur', { s1: 'Griffade', atk: 6, spd: 2 }),
  ...build3StarFamily('astronome3', 'Slime Astronome', { s1: 'Rayon Stellaire', atk: 6 })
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
  tank:    { passive: { id: 'stone_skin', name: 'Forteresse', desc: '-18% dégâts subis.' },
    skills: [ { name: 'Heurt', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.35 }, desc: '35% Stun.' },
              { name: 'Rempart', cd: 3, type: 'allies', healPct: 0.22, buff: { id: 'immunity', dur: 2 }, desc: 'Soin 22% + Immunité (2t).' },
              { name: 'Onde de Choc', cd: 4, type: 'aoe', mult: 1.2, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: 'Zone + 70% Break Def.' } ] },
  bruiser: { passive: { id: 'solar_burn', name: 'Puissance Royale', desc: '+15% ATK si PV > 50%.' },
    skills: [ { name: 'Frappe Royale', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe lourde.' },
              { name: 'Aura Guerrière', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, atbBoost: 25, desc: 'Buff Atk + 25% ATB.' },
              { name: 'Supernova', cd: 4, type: 'aoe', mult: 1.6, strip: true, desc: 'Strip + Dégâts massifs de zone.' } ] }
};

// Archétype des poissons venin (4★) : dégâts sur la durée en % des PV max via le statut VENIN.
ARCHETYPES.poison = {
  passive: { id: 'peau_toxique', name: 'Peau Toxique', desc: 'Empoisonne l’attaquant (1 pile, 2 tours) quand il la frappe.' },
  skills: [
    { name: 'Piqûre', cd: 0, type: 'single', mult: 0.9, debuff: { id: 'venin', dur: 3, chance: 0.9 }, desc: '90 % de VENIN (1 pile).' },
    { name: 'Dard Toxique', cd: 2, type: 'single', mult: 1.0, debuff: { id: 'venin', dur: 3, chance: 1, piles: 2 }, desc: '2 piles de VENIN.' },
    { name: 'Marée Toxique', cd: 4, type: 'aoe', mult: 0.6, debuff: { id: 'venin', dur: 3, chance: 0.9 }, desc: 'Zone : 90 % de VENIN (1 pile) sur chaque ennemi.' } ]
};


// Archétypes d'attaque : l'attaque de base rend 10 % d'ATB et le 3e sort donne ATK+ (voir executeSkill, game.js).
const ARCH_ATTAQUANTS = ['exec', 'nuker', 'crit'];

function makeUnique(family, name, elem, stars, role, archKey, hp, atk, def, spd) {
  const a = ARCHETYPES[archKey];
  return {
    id: `${family}_${elem}`, family, name, elem, stars, role, hp, atk, def, spd,
    passive: a.passive, skills: a.skills, attaquant: ARCH_ATTAQUANTS.includes(archKey)
  };
}

const UNIQUE_4_5_STARS = [
  makeUnique('braise', 'Slime Braise', 'fire', 4, 'DPS Rapide', 'exec', 900, 154, 86, 113),
  makeUnique('forge', 'Slime Forge', 'fire', 4, 'Tank / Stun', 'tank', 1240, 108, 134, 96),
  makeUnique('piment', 'Slime Piment', 'fire', 4, 'Debuffer', 'setup', 960, 132, 94, 111),
  makeUnique('bombe', 'Slime Bombe', 'fire', 4, 'DPS Zone', 'nuker', 910, 158, 88, 105),
  makeUnique('oni_feu', 'Slime Samouraï Ardent', 'fire', 4, 'DPS Critique', 'crit', 940, 162, 92, 109),
  makeUnique('lanterne', 'Slime Lanterne', 'fire', 4, 'Support / Heal', 'healer', 1140, 98, 114, 106),
  makeUnique('chef_feu', 'Slime Chef', 'fire', 4, 'Buffer', 'bruiser', 1100, 126, 110, 108),
  makeUnique('locomotive', 'Slime Locomotive', 'fire', 4, 'Tank Vapeur', 'tank', 1240, 116, 132, 98),
  makeUnique('scorpion', 'Slime Scorpion', 'fire', 4, 'Exécuteur Brûlant', 'exec', 950, 162, 96, 112),
  makeUnique('bouffon', 'Slime Bouffon', 'fire', 4, 'Setup Farce', 'setup', 980, 128, 96, 111),
  makeUnique('salamandre', 'Slime Salamandre', 'fire', 4, 'Nuker Braise', 'nuker', 930, 150, 90, 109),
  makeUnique('tambour', 'Slime Tambour', 'fire', 4, 'Booster Rythme', 'booster', 1100, 118, 114, 110),
  makeUnique('belier', 'Slime Bélier', 'fire', 4, 'Bruiser Choc', 'bruiser', 1200, 134, 122, 100),
  makeUnique('coccinelle', 'Slime Coccinelle', 'fire', 4, 'Nuker Points', 'nuker', 950, 156, 88, 112),
  makeUnique('catapulte', 'Slime Catapulte', 'fire', 4, 'Tank Siège', 'tank', 1230, 120, 130, 98),
  makeUnique('danseuse', 'Slime Danseuse', 'fire', 4, 'Contrôle Danse', 'control', 1020, 118, 110, 110),
  makeUnique('kitsune', 'Slime Kitsune', 'fire', 4, 'Critique Renard', 'crit', 940, 160, 90, 112),
  makeUnique('verrier', 'Slime Verrier', 'fire', 4, 'Booster Verre', 'booster', 1060, 124, 118, 108),
  makeUnique('cactus_cowboy', 'Slime Cactus Cowboy', 'fire', 4, 'Bruiser Désert', 'bruiser', 1150, 140, 116, 104),
  makeUnique('phenix', 'Slime Phénix', 'fire', 5, 'Nuker / Support', 'bruiser', 1200, 170, 118, 111),
  makeUnique('dragon_feu', 'Slime Dragon', 'fire', 5, 'Bruiser / Boss', 'nuker', 1260, 172, 126, 108),
  makeUnique('meteore', 'Slime Météore', 'fire', 5, 'Nuker Cosmique', 'nuker', 1060, 180, 102, 109),

  makeUnique('corail', 'Slime Corail', 'water', 4, 'Support', 'healer', 1180, 96, 120, 105),
  makeUnique('pirate', 'Slime Pirate', 'water', 4, 'Setup / Break Def', 'setup', 990, 128, 100, 110),
  makeUnique('glacier', 'Slime Glacier', 'water', 4, 'Contrôle', 'control', 1100, 118, 115, 105),
  makeUnique('meduse', 'Slime Méduse', 'water', 4, 'Contrôle / Stun', 'control', 1040, 122, 102, 111),
  makeUnique('perle', 'Slime Perle', 'water', 4, 'Healer', 'healer', 1200, 94, 124, 104),
  makeUnique('ninja_eau', 'Slime Ninja', 'water', 4, 'DPS Rapide', 'exec', 910, 160, 88, 117),
  makeUnique('alchimiste', 'Slime Alchimiste', 'water', 4, 'Strip / Debuff', 'strip', 1020, 124, 104, 112),
  makeUnique('flocon', 'Slime Flocon', 'water', 4, 'Tank / Contrôle', 'tank', 1150, 106, 118, 106),
  makeUnique('parapluie', 'Slime Parapluie', 'water', 4, 'Support Abri', 'healer', 1160, 96, 122, 106),
  makeUnique('tortue_phare', 'Slime Tortue-Phare', 'water', 4, 'Tank Phare', 'tank', 1200, 100, 124, 104),
  makeUnique('requin_marteau', 'Slime Requin-Marteau', 'water', 4, 'Bruiser Marteau', 'bruiser', 1140, 150, 116, 112),
  makeUnique('hippocampe', 'Slime Hippocampe', 'water', 4, 'Booster Courant', 'booster', 1000, 120, 104, 117),
  makeUnique('scaphandrier', 'Slime Scaphandrier', 'water', 4, 'Contrôle Plongée', 'control', 1120, 124, 116, 105),
  makeUnique('orque', 'Slime Orque', 'water', 4, 'Critique Sonar', 'crit', 980, 158, 92, 116),
  makeUnique('raie', 'Slime Raie', 'water', 4, 'Contrôle Onde', 'control', 1070, 110, 112, 108),
  makeUnique('lavandiere', 'Slime Lavandière', 'water', 4, 'Support Lessive', 'healer', 1130, 98, 118, 106),
  makeUnique('narval', 'Slime Narval', 'water', 4, 'Bruiser Corne', 'bruiser', 1150, 146, 110, 112),
  makeUnique('pecheur', 'Slime Pêcheur', 'water', 4, 'Strip Filet', 'strip', 1010, 126, 104, 110),
  makeUnique('patineuse', 'Slime Patineuse', 'water', 4, 'Exécuteur Glisse', 'exec', 920, 154, 90, 115),
  makeUnique('grenouille', 'Slime Grenouille', 'water', 4, 'Tank Marais', 'tank', 1200, 104, 124, 104),
  makeUnique('poisson_pierre', 'Slime Poisson-Pierre', 'water', 4, 'DoT Venin', 'poison', 1080, 124, 110, 106),
  makeUnique('rascasse', 'Slime Rascasse', 'water', 4, 'DoT Venin Rapide', 'poison', 1010, 136, 98, 110),
  makeUnique('murene', 'Slime Murène', 'water', 4, 'DoT Venin Tenace', 'poison', 1120, 118, 104, 104),
  makeUnique('kraken', 'Slime Kraken', 'water', 5, 'Bruiser Abyssal', 'tank', 1320, 156, 132, 106),
  makeUnique('poseidon', 'Slime Poséidon', 'water', 5, 'Roi des Mers', 'strip', 1220, 162, 120, 110),

  makeUnique('feuille', 'Slime Feuille', 'wind', 4, 'Healer', 'healer', 1160, 96, 112, 106),
  makeUnique('archer', 'Slime Archer', 'wind', 4, 'DPS Critique', 'crit', 890, 164, 86, 113),
  makeUnique('foudre', 'Slime Foudre', 'wind', 4, 'Booster / DPS', 'booster', 950, 144, 92, 118),
  makeUnique('champi', 'Slime Champignon', 'wind', 4, 'Tank / Stun', 'control', 1260, 102, 128, 98),
  makeUnique('abeille', 'Slime Abeille', 'wind', 4, 'DPS Rapide', 'exec', 880, 156, 84, 119),
  makeUnique('bambou', 'Slime Bambou', 'wind', 4, 'Tank / Bruiser', 'tank', 1240, 126, 126, 102),
  makeUnique('griffon', 'Slime Griffon', 'wind', 4, 'Booster ATB', 'booster', 1040, 118, 108, 120),
  makeUnique('venin', 'Slime Venin', 'wind', 4, 'Nuker Toxique', 'nuker', 960, 150, 94, 108),
  makeUnique('flutiste', 'Slime Flûtiste', 'wind', 4, 'Support Mélodique', 'healer', 1120, 108, 116, 110),
  makeUnique('cameleon', 'Slime Caméléon', 'wind', 4, 'Strip Camouflage', 'strip', 960, 136, 100, 116),
  makeUnique('dirigeable', 'Slime Dirigeable', 'wind', 4, 'Nuker Aérien', 'nuker', 1100, 150, 112, 104),
  makeUnique('cerf_volant', 'Slime Cerf-volant', 'wind', 4, 'Critique Éolien', 'crit', 920, 160, 88, 118),
  makeUnique('mante', 'Slime Mante', 'wind', 4, 'Exécuteur Fauche', 'exec', 900, 158, 90, 117),
  makeUnique('pissenlit', 'Slime Pissenlit', 'wind', 4, 'Contrôle Duvet', 'control', 1180, 100, 120, 104),
  makeUnique('ecureuil', 'Slime Écureuil', 'wind', 4, 'Exécuteur Glands', 'exec', 900, 152, 88, 118),
  makeUnique('moulin', 'Slime Moulin', 'wind', 4, 'Tank Meule', 'tank', 1240, 110, 126, 98),
  makeUnique('colibri', 'Slime Colibri', 'wind', 4, 'Booster Nectar', 'booster', 950, 140, 90, 120),
  makeUnique('samare', 'Slime Samare', 'wind', 4, 'Critique Hélice', 'crit', 930, 158, 92, 116),
  makeUnique('paresseux', 'Slime Paresseux', 'wind', 4, 'Support Sieste', 'healer', 1200, 100, 120, 102),
  makeUnique('toupie', 'Slime Toupie', 'wind', 4, 'Nuker Rotation', 'nuker', 1010, 160, 96, 112),
  makeUnique('tornade', 'Slime Tornade', 'wind', 5, 'Strip / Booster', 'booster', 1140, 142, 110, 122),
  makeUnique('druide', 'Slime Druide', 'wind', 5, 'Support Suprême', 'healer', 1280, 104, 128, 110),

  makeUnique('paladin', 'Slime Paladin', 'light', 4, 'Tank / Immunité', 'tank', 1240, 104, 134, 104),
  makeUnique('cristal', 'Slime Cristal', 'light', 4, 'Tank Prismatique', 'tank', 1260, 108, 136, 102),
  makeUnique('etoile', 'Slime Étoile', 'light', 4, 'Booster ATB', 'booster', 980, 118, 102, 119),
  makeUnique('pretre', 'Slime Prêtre', 'light', 4, 'Healer / Cleanse', 'healer', 1180, 94, 118, 107),
  makeUnique('miroir', 'Slime Miroir', 'light', 4, 'Contrôle / Strip', 'strip', 1060, 126, 112, 111),
  makeUnique('licorne', 'Slime Licorne', 'light', 4, 'Support / Immunité', 'healer', 1160, 102, 120, 112),
  makeUnique('sablier', 'Slime Sablier', 'light', 4, 'Booster Temporel', 'booster', 1100, 112, 124, 110),
  makeUnique('paon', 'Slime Paon', 'light', 4, 'Critique Plumage', 'crit', 1040, 124, 110, 112),
  makeUnique('nenuphar', 'Slime Nénuphar', 'light', 4, 'Support Floral', 'healer', 1200, 102, 132, 108),
  makeUnique('scarabee_sacre', 'Slime Scarabée Sacré', 'light', 4, 'Tank Sacré', 'tank', 1240, 104, 134, 104),
  makeUnique('lyre', 'Slime Lyre', 'light', 4, 'Booster Mélodie', 'booster', 1060, 116, 108, 116),
  makeUnique('pion', 'Slime Pion', 'light', 4, 'Bruiser Échiquier', 'bruiser', 1180, 124, 120, 104),
  makeUnique('girafe', 'Slime Girafe', 'light', 4, 'Support Hauteur', 'healer', 1100, 102, 120, 108),
  makeUnique('couturiere', 'Slime Couturière', 'light', 4, 'Strip Couture', 'strip', 1040, 114, 114, 110),
  makeUnique('carillon', 'Slime Carillon', 'light', 4, 'Contrôle Cloche', 'control', 1180, 104, 124, 104),
  makeUnique('cygne', 'Slime Cygne', 'light', 4, 'Critique Élégance', 'crit', 1020, 124, 106, 116),
  makeUnique('observateur', 'Slime Observateur', 'light', 4, 'Booster Vigilance', 'booster', 1090, 110, 116, 112),
  makeUnique('mais', 'Slime Maïs', 'light', 4, 'Tank Épi', 'tank', 1200, 96, 134, 102),
  makeUnique('ange', 'Slime Ange', 'light', 5, 'Healer Céleste', 'healer', 1300, 102, 132, 112),
  makeUnique('valkyrie', 'Slime Valkyrie', 'light', 5, 'Bruiser Divin', 'bruiser', 1240, 168, 122, 112),
  makeUnique('horloge', 'Slime Horloge', 'light', 5, 'Maître du Temps', 'booster', 1160, 136, 118, 124),
  makeUnique('mecha', 'Slime Mecha', 'light', 5, 'Nuker Cyber', 'nuker', 1120, 178, 114, 113),

  makeUnique('fantome', 'Slime Fantôme', 'dark', 4, 'Debuffer', 'setup', 980, 128, 96, 113),
  makeUnique('vampire', 'Slime Vampire', 'dark', 4, 'DPS / Execution', 'exec', 960, 158, 94, 112),
  makeUnique('sorciere', 'Slime Sorcière', 'dark', 4, 'Strip / Contrôle', 'strip', 1020, 134, 102, 113),
  makeUnique('squelette', 'Slime Squelette', 'dark', 4, 'Tank Mort-Vivant', 'tank', 1250, 112, 130, 98),
  makeUnique('araignee', 'Slime Araignée', 'dark', 4, 'Contrôle / Stun', 'control', 1040, 124, 102, 112),
  makeUnique('loup', 'Slime Loup-Garou', 'dark', 4, 'DPS Critique', 'crit', 1020, 156, 98, 114),
  makeUnique('mimic', 'Slime Mimic', 'dark', 4, 'Bruiser Piège', 'bruiser', 1160, 140, 114, 104),
  makeUnique('eclipse', 'Slime Éclipse', 'dark', 4, 'Contrôle Éclipse', 'control', 1000, 136, 110, 110),
  makeUnique('phalene', 'Slime Phalène', 'dark', 4, 'Setup Obscur', 'setup', 1010, 122, 104, 113),
  makeUnique('phonographe', 'Slime Phonographe', 'dark', 4, 'Nuker Sonore', 'nuker', 980, 152, 100, 106),
  makeUnique('encrier', 'Slime Encrier', 'dark', 4, 'Strip Encre', 'strip', 1040, 126, 110, 108),
  makeUnique('cobra', 'Slime Cobra', 'dark', 4, 'Exécuteur Venin', 'exec', 960, 156, 98, 110),
  makeUnique('marionnette', 'Slime Marionnette', 'dark', 4, 'Contrôle Fils', 'control', 1100, 126, 112, 104),
  makeUnique('hibou', 'Slime Hibou', 'dark', 4, 'Setup Nocturne', 'setup', 1000, 120, 104, 114),
  makeUnique('croupier', 'Slime Croupier', 'dark', 4, 'Strip Dés', 'strip', 1040, 132, 110, 110),
  makeUnique('rosier', 'Slime Rosier', 'dark', 4, 'Contrôle Épines', 'control', 1120, 124, 120, 102),
  makeUnique('taupe', 'Slime Taupe', 'dark', 4, 'Bruiser Galerie', 'bruiser', 1150, 140, 118, 100),
  makeUnique('comedien', 'Slime Comédien', 'dark', 4, 'Critique Masque', 'crit', 970, 156, 96, 111),
  makeUnique('geolier', 'Slime Geôlier', 'dark', 4, 'Contrôle Clés', 'control', 1200, 120, 128, 104),
  makeUnique('faucheur', 'Slime Faucheur', 'dark', 5, 'Execution Ultime', 'exec', 1080, 178, 104, 116),
  makeUnique('demon', 'Slime Démon', 'dark', 5, 'Nuker Abyssal', 'nuker', 1140, 182, 108, 112),
  makeUnique('trou_noir', 'Slime Trou Noir', 'dark', 5, 'Contrôle Cosmique', 'strip', 1200, 152, 118, 118),

  // 10 nouveaux 5★ (dessins reçus)
  makeUnique('forgeron_infernal', 'Slime Forgeron Infernal', 'fire', 5, 'Exécution Brûlante', 'exec', 1090, 174, 108, 115),
  makeUnique('grand_alchimiste', 'Slime Grand Alchimiste', 'water', 5, 'Setup / Corrosion', 'setup', 1140, 142, 112, 112),
  makeUnique('virtuose', 'Slime Virtuose', 'wind', 5, 'Nuker Orageux', 'nuker', 1090, 176, 106, 112),
  makeUnique('lotus', 'Slime Lotus', 'wind', 5, 'Contrôle Floral', 'control', 1200, 126, 122, 110),
  makeUnique('archiviste', 'Slime Archiviste', 'light', 5, 'Strip / Savoir', 'strip', 1220, 152, 122, 112),
  makeUnique('joaillier', 'Slime Joaillier', 'light', 5, 'Crit Précieux', 'crit', 1100, 170, 104, 114),
  makeUnique('harpiste_lunaire', 'Slime Harpiste Lunaire', 'light', 5, 'Healer Lunaire', 'healer', 1270, 106, 128, 113),
  makeUnique('peintre', 'Slime Peintre', 'light', 5, 'Tank Chromatique', 'tank', 1300, 148, 128, 107),
  makeUnique('astronome', 'Slime Astronome', 'dark', 5, 'Booster Stellaire', 'booster', 1140, 134, 114, 121),
  makeUnique('arlequin', 'Slime Arlequin', 'dark', 5, 'Strip / Illusion', 'strip', 1180, 150, 116, 115),
  makeUnique('capitaine_nautile', 'Slime Capitaine Nautile', 'water', 5, 'Tank Capitaine / Boost DEF', 'tank', 1300, 118, 130, 104),
  makeUnique('morse_viking', 'Slime Morse Viking', 'water', 5, 'Bruiser Bouclier / Boost DEF', 'bruiser', 1230, 158, 120, 108),
  makeUnique('koi_torii', 'Slime Koï Torii', 'water', 5, 'Contrôle Anti-Sorts', 'control', 1240, 128, 118, 112),
  makeUnique('poisson_lion', 'Slime Poisson-Lion', 'water', 5, 'DoT Zone / Venin', 'poison', 1260, 150, 118, 108),
  makeUnique('baudroie', 'Slime Baudroie', 'water', 5, 'DoT Amorce / Drain', 'poison', 1200, 156, 112, 112),
  makeUnique('poisson_globe', 'Slime Poisson-Globe', 'water', 5, 'Tank Toxique', 'poison', 1320, 122, 132, 102),
  makeUnique('genie', 'Slime Génie', 'wind', 5, 'Booster Lampe', 'booster', 1120, 140, 108, 120),
  makeUnique('ninja_faucon', 'Slime Ninja Faucon', 'wind', 5, 'Crit Anti-Soin', 'crit', 1060, 170, 104, 116),
  makeUnique('grue_origami', 'Slime Grue Origami', 'wind', 5, 'Healer Origami', 'healer', 1250, 104, 124, 110),
  makeUnique('centaure', 'Slime Centaure Ardent', 'fire', 5, 'Nuker Cavalerie', 'nuker', 1100, 176, 106, 108),
  makeUnique('minotaure', 'Slime Minotaure', 'fire', 5, 'Tank Colonnes', 'tank', 1320, 124, 132, 102),
  makeUnique('lion_danse', 'Slime Lion Danse', 'fire', 5, 'Booster Rythme', 'booster', 1150, 150, 114, 118),
  makeUnique('anubis', 'Slime Anubis', 'dark', 5, 'Setup Anti-Soin', 'setup', 1200, 140, 118, 110),
  makeUnique('devoreur', 'Slime Dévoreur Cosmique', 'dark', 5, 'Strip Anti-Sorts', 'strip', 1280, 146, 122, 104)
];

// Passif propre à chaque famille de 3★ (avant : un seul passif par élément, identique pour toutes les familles).
// Ce sont des mécanismes déjà présents dans le combat : seul le choix par famille change.
const PASSIFS_3_STARS = {
  recrue:        { id: 'blade_focus',    name: 'Élan Ardent',          desc: '25% de critique (+50% dégâts).' },
  molosse:       { id: 'tailwind',       name: 'Vent Porteur',         desc: '+15% ATB au début du combat.' },
  crapaud:       { id: 'corrosive',      name: 'Gelée Gluante',        desc: '+15% de chance sur ses propres debuffs.' },
  tortue:        { id: 'stone_skin',     name: 'Carapace Dure',        desc: '-18% dégâts subis.' },
  gobelin:       { id: 'reaper',         name: 'Pillage',              desc: '+50% ATB quand il élimine un ennemi.' },
  crabe:         { id: 'molten',         name: 'Pinces Brisantes',     desc: '+20% dégâts sur une cible BRK DEF.' },
  mineur:        { id: 'solar_burn',     name: 'Filon Doré',           desc: '+15% ATK tant qu’il a plus de 50% PV.' },
  barde:         { id: 'royal_aura',     name: 'Chant Vital',          desc: 'À son tour : soigne l’allié le plus blessé (12% PV max).' },
  chauve_souris: { id: 'mist_dodge',     name: 'Vol Brumeux',          desc: '15% de chance d’esquiver une attaque.' },
  voleur:        { id: 'shadow_step',    name: 'Pas d’Ombre',          desc: '+15% ATB quand il est touché.' },
  epouvantail:   { id: 'hunter_eye',     name: 'Regard Terrifiant',    desc: 'Cible l’ennemi avec le moins de PV.' },
  cactus:        { id: 'quartz_reflect', name: 'Épines Vives',         desc: 'Renvoie 10% des dégâts subis à l’attaquant.' },
  escargot:      { id: 'bubble_shield',  name: 'Coquille Protectrice', desc: 'Immunité (1 tour) au début du combat.' },
  viking:        { id: 'broken_wrath',   name: 'Rage Viking',          desc: '+40% ATK sous 50% PV.' },
  sanglier:      { id: 'tailwind',       name: 'Charge Initiale',      desc: '+15% ATB au début du combat.' }
};
FAMILIES_3_STARS.forEach(u => { if (PASSIFS_3_STARS[u.family]) u.passive = PASSIFS_3_STARS[u.family]; });

// ==========================================
// 3b. KITS DES 5★ : chacun a ses compétences et son passif (plus de copies d'un même archétype)
// Champs propres aux kits : defScale (dégâts selon la DÉFENSE du lanceur), hpPct (soin selon SES PV actuels),
// lifesteal (vol de vie), vsDebuffed (× si la cible a un malus), vsLow {below, mult} (× si la cible est sous below),
// type 'self' (buff pour le lanceur seul). Les types shieldLow, healLow, revive et taunt existent déjà.
// ==========================================
const PASSIFS_MOTEUR = {
  tailwind:       { id: 'tailwind', name: 'Élan Fulgurant', desc: '+15% ATB au début.' },
  bubble_shield:  { id: 'bubble_shield', name: 'Coquille Protectrice', desc: 'Immunité (1 tour) au début du combat.' },
  royal_aura:     { id: 'royal_aura', name: 'Aura Vitale', desc: 'Soigne le plus blessé (12%) à son tour.' },
  hunter_eye:     { id: 'hunter_eye', name: 'Regard Terrifiant', desc: 'Cible l’ennemi avec le moins de PV.' },
  mist_dodge:     { id: 'mist_dodge', name: 'Vol Brumeux', desc: '15% de chance d’esquiver une attaque.' },
  solar_burn:     { id: 'solar_burn', name: 'Puissance Royale', desc: '+15% ATK si PV > 50%.' },
  broken_wrath:   { id: 'broken_wrath', name: 'Rage Viking', desc: '+40% ATK sous 50% PV.' },
  molten:         { id: 'molten', name: 'Impact Fatal', desc: '+20% dégâts sur Break Def.' },
  blade_focus:    { id: 'blade_focus', name: 'Lame Affûtée', desc: '25% critique (+50% dégâts).' },
  stone_skin:     { id: 'stone_skin', name: 'Forteresse', desc: '-18% dégâts subis.' },
  quartz_reflect: { id: 'quartz_reflect', name: 'Épines Vives', desc: 'Renvoie 10% des dégâts subis à l’attaquant.' },
  reaper:         { id: 'reaper', name: 'Moisson', desc: '+50% ATB quand il élimine un ennemi.' },
  shadow_step:    { id: 'shadow_step', name: 'Réflexe', desc: '+15% ATB quand touché.' },
  corrosive:      { id: 'corrosive', name: 'Gelée Corrosive', desc: '+15% chance sur ses debuffs.' },
  peau_toxique: { id: 'peau_toxique', name: 'Peau Toxique', desc: 'Empoisonne l’attaquant (1 pile, 2 tours) quand il la frappe.' },
  ouverture_venimeuse: { id: 'ouverture_venimeuse', name: 'Dard d’Ouverture', desc: 'Empoisonne tous les ennemis (1 pile, 3 tours) au début de chaque vague.' }
};

const KITS_5_STARS = {
  // FEU
  phenix_fire: { passive: 'solar_burn', skills: [
    { name: 'Braise Royale', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe de braise.' },
    { name: 'Renaissance', cd: 2, type: 'allies', hpPct: 0.30, cleanse: true, desc: 'Soin 30 % de SES PV actuels + purifie l’équipe.' },
    { name: 'Supernova', cd: 4, type: 'aoe', mult: 1.45, strip: true, debuff: { id: 'burn', dur: 2, chance: 0.7 }, desc: 'Zone + Brûlure ; retire les buffs ennemis.' } ] },
  dragon_feu_fire: { passive: 'molten', skills: [
    { name: 'Griffe de Lave', cd: 0, type: 'single', mult: 1.0, defScale: 1.05, desc: 'Frappe selon sa DÉFENSE.' },
    { name: 'Cuirasse de Magma', cd: 2, type: 'self', buff: { id: 'defUp', dur: 2 }, desc: 'Se couvre : DEF +50 % (2 tours).' },
    { name: 'Cataclysme Draconique', cd: 4, type: 'aoe', mult: 1.0, defScale: 1.3, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, desc: 'Zone selon sa DÉFENSE + Break Def.' } ] },
  meteore_fire: { passive: 'hunter_eye', skills: [
    { name: 'Pluie d’Astéroïdes', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe rapide.' },
    { name: 'Impact Stellaire', cd: 2, type: 'single', mult: 1.45, vsDebuffed: 1.6, desc: '×1,6 dégâts si la cible a un malus.' },
    { name: 'Chute Cosmique', cd: 4, type: 'aoe', mult: 1.5, debuff: { id: 'defDown', dur: 2, chance: 0.6 }, teamBuff: { id: 'atkUp', dur: 2 }, desc: 'Zone + DEF- ; ATK+ pour l’équipe.' } ] },
  forgeron_infernal_fire: { passive: 'reaper', skills: [
    { name: 'Coup de Marteau', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe lourde.' },
    { name: 'Trempe', cd: 2, type: 'single', mult: 1.25, vsLow: { below: 0.5, mult: 1.6 }, desc: '×1,6 contre une cible sous 50 % PV.' },
    { name: 'Forge Ardente', cd: 4, type: 'single', mult: 2.1, vsLow: { below: 0.35, mult: 2 }, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Exécution : ×2 sous 35 % PV. DEF équipe +50 %.' } ] },
  centaure_fire: { passive: 'blade_focus', skills: [
    { name: 'Charge', cd: 0, type: 'single', mult: 1.1, desc: 'Charge de cavalerie.' },
    { name: 'Galop Sauvage', cd: 2, type: 'single', mult: 1.2, lifesteal: 0.25, desc: 'Vol de vie 25 % des dégâts.' },
    { name: 'Tempête de Sabots', cd: 4, type: 'aoe', mult: 1.35, pierce: 0.3, desc: 'Zone ; ignore 30 % de la DEF.' } ] },
  minotaure_fire: { passive: 'stone_skin', skills: [
    { name: 'Cornes', cd: 0, type: 'single', mult: 1.0, defScale: 1.15, desc: 'Frappe selon sa DÉFENSE.' },
    { name: 'Mur de Pierre', cd: 2, type: 'self', buff: { id: 'defUp', dur: 2 }, desc: 'DEF +50 % pour lui (2 tours).' },
    { name: 'Charge Titanesque', cd: 4, type: 'single', mult: 1.0, defScale: 1.6, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: 'Grosse frappe selon sa DÉFENSE + Break Def.' } ] },
  lion_danse_fire: { passive: 'tailwind', skills: [
    { name: 'Griffe Rythmée', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe en mesure.' },
    { name: 'Rythme', cd: 3, type: 'allies', atbBoost: 30, desc: '+30 % ATB pour l’équipe.' },
    { name: 'Danse du Lion', cd: 4, type: 'aoe', mult: 1.2, teamBuff: { id: 'atkUp', dur: 2 }, desc: 'Zone ; ATK+ pour toute l’équipe (2 tours).' } ] },
  // EAU
  kraken_water: { passive: 'mist_dodge', skills: [
    { name: 'Tentacule', cd: 0, type: 'single', mult: 1.0, defScale: 1.05, desc: 'Frappe selon sa DÉFENSE.' },
    { name: 'Poids Abyssal', cd: 3, type: 'aoe', mult: 1.0, defScale: 1.2, debuff: { id: 'defDown', dur: 2, chance: 0.7 }, desc: 'Zone selon sa DÉFENSE ; DEF ennemie -40 %.' },
    { name: 'Engloutissement', cd: 4, type: 'single', mult: 1.6, lifesteal: 0.25, desc: 'Grosse frappe ; vol de vie 25 %.' } ] },
  poseidon_water: { passive: 'corrosive', skills: [
    { name: 'Trident', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe de trident.' },
    { name: 'Marée Royale', cd: 2, type: 'aoe', mult: 1.0, debuff: { id: 'defDown', dur: 2, chance: 0.6 }, desc: 'Zone + DEF- (2 tours).' },
    { name: 'Raz de Marée', cd: 4, type: 'single', mult: 1.6, strip: true, desc: 'Grosse frappe ; retire les buffs de la cible.' } ] },
  grand_alchimiste_water: { passive: 'bubble_shield', skills: [
    { name: 'Jet Acide', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defDown', dur: 2, chance: 0.6 }, desc: 'DEF- sur la cible.' },
    { name: 'Élixir Fortifiant', cd: 3, type: 'allies', healPct: 0.10, buff: { id: 'defUp', dur: 2 }, desc: 'Soin 10 % + DEF+ pour toute l’équipe.' },
    { name: 'Transmutation', cd: 4, type: 'aoe', mult: 0.7, vsDebuffed: 1.6, teamBuff: { id: 'atkUp', dur: 2 }, desc: 'Zone ×1,6 sur les cibles affaiblies ; ATK+ équipe.' } ] },
  capitaine_nautile_water: { passive: 'quartz_reflect', skills: [
    { name: 'Heurt Coquillage', cd: 0, type: 'single', mult: 1.0, defScale: 1.0, desc: 'Frappe selon sa DÉFENSE.' },
    { name: 'Bouclier Nacré', cd: 3, type: 'shieldLow', shieldPct: 0.20, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Bouclier 20 % PV max au plus blessé ; DEF équipe +50 %.' },
    { name: 'Ancre Provocante', cd: 4, type: 'taunt', dur: 2, desc: 'Attire tous les coups pendant 2 tours.' } ] },
  morse_viking_water: { passive: 'broken_wrath', skills: [
    { name: 'Hache Nordique', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe de hache.' },
    { name: 'Bouclier Runique', cd: 2, type: 'self', buff: { id: 'defUp', dur: 2 }, desc: 'DEF +50 % pour lui (2 tours).' },
    { name: 'Hurlement Nordique', cd: 4, type: 'aoe', mult: 1.0, defScale: 1.25, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Zone selon sa DÉFENSE + Break Def ; DEF équipe +50 %.' } ] },
  koi_torii_water: { passive: 'shadow_step', skills: [
    { name: 'Onde', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.35 }, desc: '35 % Stun.' },
    { name: 'Paralysie', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'stun', dur: 1, chance: 0.85 }, desc: '85 % Stun.' },
    { name: 'Sceau Muet', cd: 4, type: 'aoe', mult: 0.7, debuff: { id: 'silence', dur: 2, chance: 0.85 }, desc: 'Zone + SILENCE (2 tours) : attaque de base seulement.' } ] },
  // VENT
  tornade_wind: { passive: 'shadow_step', skills: [
    { name: 'Éclair', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe vive.' },
    { name: 'Souffle Porteur', cd: 3, type: 'allies', atbBoost: 35, desc: '+35 % ATB pour l’équipe.' },
    { name: 'Ouragan', cd: 4, type: 'aoe', mult: 1.2, strip: true, atbDrain: 25, desc: 'Zone ; retire les buffs et draine 25 % ATB.' } ] },
  druide_wind: { passive: 'royal_aura', skills: [
    { name: 'Lueur', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe douce.' },
    { name: 'Racines Vitales', cd: 2, type: 'allies', hpPct: 0.30, desc: 'Soin 30 % de SES PV actuels à l’équipe.' },
    { name: 'Forêt Sacrée', cd: 4, type: 'allies', hpPct: 0.40, cleanse: true, desc: 'Soin 40 % de SES PV actuels + purifie l’équipe.' } ] },
  virtuose_wind: { passive: 'molten', skills: [
    { name: 'Vibrato', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe de vibrato.' },
    { name: 'Crescendo', cd: 2, type: 'single', mult: 1.3, vsLow: { below: 0.6, mult: 1.3 }, desc: '×1,3 contre une cible sous 60 % PV.' },
    { name: 'Coupe-Souffle', cd: 4, type: 'single', mult: 1.5, atbDrain: 35, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Grosse frappe ; draine 35 % ATB ; DEF équipe +50 %.' } ] },
  lotus_wind: { passive: 'mist_dodge', skills: [
    { name: 'Onde Florale', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe douce.' },
    { name: 'Pollen Engourdissant', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'stun', dur: 1, chance: 0.6 }, desc: '60 % Stun.' },
    { name: 'Tempête de Pétales', cd: 4, type: 'aoe', mult: 1.05, debuff: { id: 'stun', dur: 1, chance: 0.5 }, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Zone + 50 % Stun ; DEF équipe +50 %.' } ] },
  genie_wind: { passive: 'tailwind', skills: [
    { name: 'Étincelle', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe magique.' },
    { name: 'Vœu', cd: 3, type: 'allies', buff: { id: 'spdUp', dur: 2 }, atbBoost: 20, desc: 'SPD+ et +20 % ATB pour l’équipe.' },
    { name: 'Trois Souhaits', cd: 4, type: 'allies', buff: { id: 'atkUp', dur: 2 }, healPct: 0.15, cleanse: true, desc: 'ATK+ et soin 15 % pour l’équipe ; purifie.' } ] },
  ninja_faucon_wind: { passive: 'blade_focus', skills: [
    { name: 'Entaille', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe vive.' },
    { name: 'Brise-Armure', cd: 2, type: 'single', mult: 1.5, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, desc: '60 % Break Def.' },
    { name: 'Sceau Anti-Soin', cd: 4, type: 'aoe', mult: 0.7, debuff: { id: 'noHeal', dur: 2, chance: 0.9 }, desc: 'Zone + ANTI-SOIN (2 tours) : aucun soin reçu.' } ] },
  grue_origami_wind: { passive: 'bubble_shield', skills: [
    { name: 'Pli Léger', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe de papier.' },
    { name: 'Pli Réparateur', cd: 2, type: 'healLow', healPct: 0.35, desc: 'Soin 35 % au plus blessé.' },
    { name: 'Envol', cd: 4, type: 'revive', revivePct: 0.35, desc: 'Relève un allié tombé (35 % PV), une fois par combat.' } ] },
  // LUMIÈRE
  ange_light: { passive: 'royal_aura', skills: [
    { name: 'Lueur Céleste', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe douce.' },
    { name: 'Halo Protecteur', cd: 3, type: 'shieldLow', shieldPct: 0.25, desc: 'Bouclier 25 % PV max au plus blessé.' },
    { name: 'Miracle', cd: 4, type: 'allies', hpPct: 0.40, cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Soin 40 % de SES PV + purifie + immunité (2 tours).' } ] },
  valkyrie_light: { passive: 'solar_burn', skills: [
    { name: 'Lance Sacrée', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe sacrée.' },
    { name: 'Charge Divine', cd: 2, type: 'single', mult: 1.4, lifesteal: 0.25, desc: 'Vol de vie 25 %.' },
    { name: 'Jugement Céleste', cd: 4, type: 'aoe', mult: 1.4, vsDebuffed: 1.5, desc: 'Zone ; ×1,5 sur les cibles affaiblies.' } ] },
  horloge_light: { passive: 'tailwind', skills: [
    { name: 'Tic-Tac', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe rapide.' },
    { name: 'Rembobinage', cd: 3, type: 'allies', atbBoost: 35, desc: '+35 % ATB pour l’équipe.' },
    { name: 'Arrêt du Temps', cd: 4, type: 'aoe', mult: 0.9, debuff: { id: 'stun', dur: 1, chance: 0.6 }, desc: 'Zone + 60 % Stun.' } ] },
  mecha_light: { passive: 'molten', skills: [
    { name: 'Laser', cd: 0, type: 'single', mult: 1.1, desc: 'Tir laser.' },
    { name: 'Surchauffe', cd: 2, type: 'single', mult: 1.6, vsDebuffed: 1.3, desc: '×1,3 si la cible a un malus.' },
    { name: 'Salve de Missiles', cd: 4, type: 'aoe', mult: 1.5, desc: 'Zone de missiles.' } ] },
  archiviste_light: { passive: 'corrosive', skills: [
    { name: 'Page Volante', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defDown', dur: 2, chance: 0.5 }, desc: '50 % DEF-.' },
    { name: 'Annotation', cd: 2, type: 'single', mult: 1.2, strip: true, desc: 'Retire les buffs de la cible.' },
    { name: 'Bibliothèque Interdite', cd: 4, type: 'aoe', mult: 1.1, strip: true, debuff: { id: 'silence', dur: 2, chance: 0.6 }, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Zone + retire les buffs + SILENCE ; DEF équipe +50 %.' } ] },
  joaillier_light: { passive: 'blade_focus', skills: [
    { name: 'Entaille Précieuse', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe de cristal.' },
    { name: 'Éclat Fracassant', cd: 2, type: 'single', mult: 1.5, debuff: { id: 'defBreak', dur: 2, chance: 0.5 }, desc: '50 % Break Def.' },
    { name: 'Diamant Tranchant', cd: 4, type: 'single', mult: 1.6, pierce: 0.35, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Ignore 35 % de la DEF ; DEF équipe +50 %.' } ] },
  harpiste_lunaire_light: { passive: 'royal_aura', skills: [
    { name: 'Accord', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe douce.' },
    { name: 'Berceuse', cd: 2, type: 'allies', hpPct: 0.25, atbBoost: 20, desc: 'Soin 25 % de SES PV + 20 % ATB.' },
    { name: 'Lune Mélodique', cd: 4, type: 'allies', hpPct: 0.35, buff: { id: 'atkUp', dur: 2 }, desc: 'Soin 35 % de SES PV + ATK+ (2 tours).' } ] },
  peintre_light: { passive: 'stone_skin', skills: [
    { name: 'Pinceau Lourd', cd: 0, type: 'single', mult: 1.0, defScale: 1.05, desc: 'Frappe selon sa DÉFENSE.' },
    { name: 'Toile Protectrice', cd: 3, type: 'shieldLow', shieldPct: 0.30, desc: 'Bouclier 30 % PV max au plus blessé.' },
    { name: 'Tableau Vivant', cd: 4, type: 'aoe', mult: 1.0, defScale: 1.25, debuff: { id: 'defDown', dur: 2, chance: 0.6 }, desc: 'Zone selon sa DÉFENSE + DEF-.' } ] },
  // TÉNÈBRES
  faucheur_dark: { passive: 'reaper', skills: [
    { name: 'Coup Rapide', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe rapide.' },
    { name: 'Fauche', cd: 2, type: 'single', mult: 1.2, lifesteal: 0.30, desc: 'Vol de vie 30 %.' },
    { name: 'Moisson Noire', cd: 4, type: 'single', mult: 1.6, vsDebuffed: 1.5, desc: '×1,5 sur une cible affaiblie.' } ] },
  demon_dark: { passive: 'molten', skills: [
    { name: 'Griffe Infernale', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe de griffe.' },
    { name: 'Curée', cd: 2, type: 'single', mult: 1.3, vsLow: { below: 0.5, mult: 1.5 }, desc: '×1,5 contre une cible sous 50 % PV.' },
    { name: 'Cataclysme Abyssal', cd: 4, type: 'aoe', mult: 1.5, debuff: { id: 'burn', dur: 2, chance: 0.6 }, desc: 'Zone + Brûlure.' } ] },
  trou_noir_dark: { passive: 'shadow_step', skills: [
    { name: 'Spaghettification', cd: 0, type: 'single', mult: 1.0, atbDrain: 15, desc: 'Draine 15 % ATB.' },
    { name: 'Gravité', cd: 2, type: 'single', mult: 1.2, atbDrain: 30, desc: 'Draine 30 % ATB.' },
    { name: 'Éclipse Totale', cd: 4, type: 'aoe', mult: 1.1, strip: true, atbDrain: 25, desc: 'Zone ; retire les buffs, draine 25 % ATB.' } ] },
  astronome_dark: { passive: 'tailwind', skills: [
    { name: 'Constellation', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe d’étoile.' },
    { name: 'Alignement', cd: 3, type: 'allies', atbBoost: 25, desc: '+25 % ATB pour l’équipe.' },
    { name: 'Pluie d’Étoiles', cd: 4, type: 'aoe', mult: 1.3, debuff: { id: 'defDown', dur: 2, chance: 0.5 }, teamBuff: { id: 'spdUp', dur: 2 }, desc: 'Zone + DEF- ; SPD+ pour l’équipe.' } ] },
  arlequin_dark: { passive: 'mist_dodge', skills: [
    { name: 'Farce', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe de farce.' },
    { name: 'Masque', cd: 2, type: 'single', mult: 1.1, debuff: { id: 'silence', dur: 1, chance: 0.5 }, desc: '50 % SILENCE.' },
    { name: 'Tour de Cartes', cd: 4, type: 'aoe', mult: 1.0, strip: true, vsDebuffed: 1.3, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Zone + retire les buffs ; ×1,3 sur les cibles affaiblies ; DEF équipe +50 %.' } ] },
  anubis_dark: { passive: 'corrosive', skills: [
    { name: 'Jet Funèbre', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defDown', dur: 2, chance: 0.5 }, desc: '50 % DEF-.' },
    { name: 'Drain Funéraire', cd: 2, type: 'single', mult: 1.35, lifesteal: 0.20, desc: 'Vol de vie 20 %.' },
    { name: 'Momie Maudite', cd: 4, type: 'aoe', mult: 0.7, debuff: { id: 'noHeal', dur: 2, chance: 0.9 }, desc: 'Zone + ANTI-SOIN (2 tours).' } ] },
  devoreur_dark: { passive: 'corrosive', skills: [
    { name: 'Dissipation', cd: 0, type: 'single', mult: 1.0, strip: true, desc: 'Retire les buffs de la cible.' },
    { name: 'Brèche', cd: 2, type: 'single', mult: 1.4, debuff: { id: 'defBreak', dur: 2, chance: 0.5 }, desc: '50 % Break Def.' },
    { name: 'Vide Silencieux', cd: 4, type: 'aoe', mult: 0.7, debuff: { id: 'silence', dur: 2, chance: 0.85 }, desc: 'Zone + SILENCE (2 tours).' } ] },
  // EAU : poissons venin (5★). Chacun a son propre kit.
  poisson_lion_water: { passive: 'peau_toxique', skills: [
    { name: 'Piqûre Lion', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'venin', dur: 3, chance: 1 }, desc: 'Frappe + 1 pile de VENIN (3 tours).' },
    { name: 'Éventail Venimeux', cd: 2, type: 'aoe', mult: 0.7, debuff: { id: 'venin', dur: 3, chance: 0.9 }, desc: 'Zone + 1 pile de VENIN (90 %) sur chaque ennemi.' },
    { name: 'Marée Toxique', cd: 4, type: 'aoe', mult: 0.9, debuff: { id: 'venin', dur: 3, chance: 1, piles: 2 }, desc: 'Zone + 2 piles de VENIN sur chaque ennemi.' } ] },
  baudroie_water: { passive: 'ouverture_venimeuse', skills: [
    { name: 'Leurre', cd: 0, type: 'single', mult: 0.9, debuff: { id: 'venin', dur: 3, chance: 0.85 }, desc: '85 % de VENIN (1 pile).' },
    { name: 'Appât Mortel', cd: 2, type: 'single', mult: 1.2, atbDrain: 30, debuff: { id: 'venin', dur: 3, chance: 1, piles: 2 }, desc: '2 piles de VENIN + draine 30 % de l’ATB.' },
    { name: 'Gouffre Toxique', cd: 4, type: 'aoe', mult: 0.6, debuff: { id: 'venin', dur: 3, chance: 0.9, piles: 2 }, desc: 'Zone + 2 piles de VENIN (90 %).' } ] },
  poisson_globe_water: { passive: 'corrosive', skills: [
    { name: 'Pointe Toxique', cd: 0, type: 'single', mult: 1.05, debuff: { id: 'venin', dur: 3, chance: 0.7 }, desc: '70 % de VENIN (1 pile).' },
    { name: 'Gonflement', cd: 2, type: 'self', buff: { id: 'defUp', dur: 2 }, desc: 'Se gonfle : DEF +50 % (2 tours).' },
    { name: 'Explosion Toxique', cd: 4, type: 'aoe', mult: 1.1, debuff: { id: 'venin', dur: 3, chance: 0.9, piles: 2 }, desc: 'Zone + 2 piles de VENIN (90 %).' } ] }
};

// Chaque 5★ reçoit son kit ; les 4★ et 3★ gardent leur archétype.
UNIQUE_4_5_STARS.forEach(u => {
  const kit = KITS_5_STARS[u.id];
  if (!kit) return;
  u.passive = PASSIFS_MOTEUR[kit.passive];
  u.skills = kit.skills.map(s => ({ ...s }));
});

const SLIME_DB = [...FAMILIES_3_STARS, ...UNIQUE_4_5_STARS];

// ==========================================
// 4. MOBS, CAMPAGNE HISTOIRE & 7 DONJONS
// ==========================================
const DUNGEON_MOBS = {
  golem:    { id: 'mob_golem', name: 'Golem de Cristal', elem: 'water', stars: 3, hp: 920, atk: 92, def: 108, spd: 90, passive: { id: 'stone_skin', name: 'Roc', desc: '-18% dégâts subis.' },
    skills: [ { name: 'Poing de Pierre', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
      { name: 'Choc Sismique', cd: 3, type: 'single', mult: 1.25, debuff: { id: 'stun', dur: 1, chance: 0.35 }, desc: 'Frappe + 35 % Stun.' },
      { name: 'Carapace Vivante', cd: 4, type: 'allies', buff: { id: 'defUp', dur: 2 }, desc: 'DEF équipe +50 % (2 tours).' } ] },
  armure:   { id: 'mob_armure', name: 'Armure Hantée', elem: 'dark', stars: 4, hp: 1020, atk: 108, def: 112, spd: 95, passive: { id: 'none', name: 'Vide', desc: '' },
    skills: [ { name: 'Bouclier', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe.' },
      { name: 'Brise-Garde', cd: 3, type: 'single', mult: 1.25, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, desc: 'Frappe + Break Def.' },
      { name: 'Aura Hantée', cd: 4, type: 'allies', atbBoost: 25, buff: { id: 'defUp', dur: 2 }, desc: '+25 % ATB et DEF équipe +50 % (2 tours).' } ] },
  gargouille:{ id: 'mob_gargouille', name: 'Gargouille', elem: 'wind', stars: 3, hp: 850, atk: 112, def: 90, spd: 106, passive: { id: 'none', name: 'Vol', desc: '' },
    skills: [ { name: 'Griffe', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
      { name: 'Cri Strident', cd: 3, type: 'aoe', mult: 0.9, atbDrain: 15, desc: 'Zone + jauge ralentie.' },
      { name: 'Envol', cd: 4, type: 'allies', atbBoost: 30, buff: { id: 'spdUp', dur: 2 }, desc: '+30 % ATB et SPD +30 % (2 tours).' } ] },
  oeil:     { id: 'mob_oeil', name: 'Œil Runique', elem: 'light', stars: 4, hp: 890, atk: 100, def: 92, spd: 104, passive: { id: 'none', name: 'Regard', desc: '' },
    skills: [ { name: 'Rayon', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
      { name: 'Regard Fixe', cd: 3, type: 'single', mult: 1.1, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: 'Frappe + Break Def.' },
      { name: 'Lumière', cd: 4, type: 'healLow', healPct: 0.12, desc: 'Soigne l’allié le plus blessé (12 %).' } ] },
  automate: { id: 'mob_automate', name: 'Automate Ancien', elem: 'fire', stars: 4, hp: 980, atk: 110, def: 106, spd: 96, passive: { id: 'none', name: 'Engrenage', desc: '' },
    skills: [ { name: 'Tir', cd: 0, type: 'single', mult: 1.05, desc: 'Tir.' },
      { name: 'Salve', cd: 3, type: 'aoe', mult: 0.95, debuff: { id: 'stun', dur: 1, chance: 0.3 }, desc: 'Zone + 30 % Stun.' },
      { name: 'Surchauffe', cd: 4, type: 'allies', atbBoost: 25, buff: { id: 'atkUp', dur: 2 }, desc: '+25 % ATB et ATK +50 % (2 tours).' } ] },
  chasseur: { id: 'mob_chasseur', name: 'Chasseur de Slimes', elem: 'dark', stars: 5, hp: 1850, atk: 132, def: 110, spd: 102, isBoss: true, passive: { id: 'corrosive', name: 'Capture', desc: '+15% chance debuffs.' },
    skills: [ { name: 'Aspiration', cd: 0, type: 'single', mult: 1.1, atbDrain: 20, debuff: { id: 'defBreak', dur: 2, chance: 0.5 }, desc: 'Drain ATB + 50 % Break Def.' },
      { name: 'Cri de Chasse', cd: 3, type: 'allies', atbBoost: 25, buff: { id: 'defUp', dur: 2 }, desc: '+25 % ATB et DEF équipe +50 % (2 tours).' },
      { name: 'Filet Gluant', cd: 4, type: 'aoe', mult: 1.1, debuff: { id: 'stun', dur: 1, chance: 0.4 }, desc: 'Zone + Stun.' } ] },

  /* ---- 10 ennemis basiques ajoutés (vague 2). Stats calées sur les basiques existants (PV ~900, ATK ~100, DEF ~100). ---- */
  gargouillePierre: { id: 'mob_gargouille_pierre', name: 'Gargouille de Pierre', elem: 'light', stars: 3, hp: 1050, atk: 96, def: 124, spd: 86,
    passive: { id: 'rune_guard', name: 'Garde Runique', desc: 'Début du combat : −35 % dégâts subis jusqu’à son premier tour.' },
    skills: [ { name: 'Griffe de Pierre', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
      { name: 'Coup de Roc', cd: 3, type: 'single', mult: 1.2, debuff: { id: 'stun', dur: 1, chance: 0.25 }, desc: 'Frappe lourde + 25 % Stun.' },
      { name: 'Éboulement', cd: 4, type: 'aoe', mult: 0.8, debuff: { id: 'defDown', dur: 2, chance: 0.35 }, desc: 'Zone + DEF −.' } ] },
  acolyte: { id: 'mob_acolyte_runique', name: 'Acolyte Runique', elem: 'dark', stars: 3, hp: 800, atk: 92, def: 94, spd: 110,
    passive: { id: 'none', name: 'Runes', desc: '' },
    skills: [ { name: 'Murmure Runique', cd: 0, type: 'single', mult: 0.7, debuff: { id: 'defDown', dur: 2, chance: 0.45 }, desc: 'Frappe + DEF −.' },
      { name: 'Encens Bénit', cd: 3, type: 'allies', atbBoost: 20, desc: '+20 % ATB pour les alliés.' },
      { name: 'Sceau Maudit', cd: 4, type: 'single', mult: 0.8, debuff: { id: 'defDown', dur: 2, chance: 0.7 }, desc: 'Frappe + DEF −.' } ] },
  guepe: { id: 'mob_guepe_braise', name: 'Guêpe de Braise', elem: 'fire', stars: 4, hp: 830, atk: 124, def: 86, spd: 116,
    passive: { id: 'none', name: 'Cendres', desc: '' },
    skills: [ { name: 'Dard', cd: 0, type: 'single', mult: 0.9, desc: 'Frappe rapide.' },
      { name: 'Piqûre Ardente', cd: 2, type: 'single', mult: 1.1, debuff: { id: 'burn', dur: 2, chance: 0.5 }, desc: 'Frappe + brûlure.' },
      { name: 'Vrombissement', cd: 4, type: 'allies', atbBoost: 30, buff: { id: 'spdUp', dur: 2 }, desc: '+30 % ATB et SPD +30 % (2 tours).' } ] },
  meduse: { id: 'mob_meduse_brume', name: 'Méduse de Brume', elem: 'water', stars: 3, hp: 920, atk: 98, def: 100, spd: 100,
    passive: { id: 'mist_dodge', name: 'Voile de Brume', desc: '15 % d’esquiver une attaque.' },
    skills: [ { name: 'Tentacule', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
      { name: 'Filament', cd: 3, type: 'single', targetRandom: true, mult: 0.7, debuff: { id: 'stun', dur: 1, chance: 0.3 }, desc: 'Cible au hasard + Stun.' },
      { name: 'Nuée Protectrice', cd: 4, type: 'allies', healPct: 0.08, buff: { id: 'defUp', dur: 2 }, desc: 'Soin 8 % + DEF équipe +50 % (2 tours).' } ] },
  sentinelle: { id: 'mob_sentinelle_brisee', name: 'Sentinelle Brisée', elem: 'fire', stars: 4, hp: 1000, atk: 108, def: 108, spd: 94,
    passive: { id: 'broken_wrath', name: 'Colère Brisée', desc: '+40 % ATK quand PV < 50 %.' },
    skills: [ { name: 'Charge Brisée', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
      { name: 'Lame Arcanique', cd: 3, type: 'single', mult: 1.2, debuff: { id: 'defDown', dur: 2, chance: 0.4 }, desc: 'Frappe + DEF −.' },
      { name: 'Fracas des Ruines', cd: 4, type: 'aoe', mult: 0.85, debuff: { id: 'stun', dur: 1, chance: 0.3 }, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Zone + 30 % Stun · DEF équipe +50 % (2 tours).' } ] },
  fee: { id: 'mob_fee_rosee', name: 'Fée de Rosée', elem: 'water', stars: 3, hp: 800, atk: 80, def: 96, spd: 108,
    passive: { id: 'none', name: 'Rosée', desc: '' },
    skills: [ { name: 'Pétale Froid', cd: 0, type: 'single', mult: 0.75, desc: 'Frappe légère.' },
      { name: 'Nectar Vital', cd: 3, type: 'healLow', healPct: 0.14, cleanse: true, desc: 'Soigne l’allié le plus blessé + purifie.' },
      { name: 'Pollen Protecteur', cd: 4, type: 'allies', atbBoost: 25, buff: { id: 'defUp', dur: 2 }, desc: '+25 % ATB et DEF équipe +50 % (2 tours).' } ] },
  chaman: { id: 'mob_chaman_mycelium', name: 'Chaman de Mycélium', elem: 'dark', stars: 4, hp: 860, atk: 88, def: 100, spd: 98,
    passive: { id: 'none', name: 'Mycélium', desc: '' },
    skills: [ { name: 'Bâton Sporé', cd: 0, type: 'single', mult: 0.85, desc: 'Frappe.' },
      { name: 'Spores Régénérantes', cd: 3, type: 'allies', atbBoost: 15, buff: { id: 'regen', dur: 2 }, desc: '+15 % ATB et régénération (2 tours).' },
      { name: 'Résurrection', cd: 4, type: 'revive', revivePct: 0.3, desc: 'Relève un allié (1 fois).' } ] },
  scarabee: { id: 'mob_scarabee_obsidienne', name: 'Scarabée Obsidienne', elem: 'light', stars: 4, hp: 1120, atk: 92, def: 128, spd: 84,
    passive: { id: 'stone_skin', name: 'Carapace', desc: '-18 % dégâts subis.' },
    skills: [ { name: 'Coup de Carapace', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
      { name: 'Provocation', cd: 3, type: 'taunt', dur: 2, desc: 'Force tes unités à le cibler.' },
      { name: 'Carapace Commune', cd: 4, type: 'allies', healPct: 0.06, buff: { id: 'defUp', dur: 2 }, desc: 'Soin 6 % + DEF équipe +50 % (2 tours).' } ] },
  archere: { id: 'mob_archere_spectrale', name: 'Archère Spectrale', elem: 'wind', stars: 4, hp: 760, atk: 124, def: 84, spd: 110,
    passive: { id: 'hunter_eye', name: 'Œil de Chasse', desc: 'Vise l’unité qui a le moins de PV.' },
    skills: [ { name: 'Flèche d’Ombre', cd: 0, type: 'single', mult: 1.0, pierce: 0.35, desc: 'Ignore 35 % de DEF.' },
      { name: 'Tir Spectral', cd: 3, type: 'single', mult: 1.3, pierce: 0.5, desc: 'Ignore 50 % de DEF.' },
      { name: 'Pluie d’Âmes', cd: 4, type: 'aoe', mult: 0.75, pierce: 0.25, debuff: { id: 'stun', dur: 1, chance: 0.25 }, desc: 'Zone, ignore 25 % de DEF + 25 % Stun.' } ] },
  quartz: { id: 'mob_golem_quartz', name: 'Golem de Quartz', elem: 'light', stars: 4, hp: 980, atk: 104, def: 114, spd: 92,
    passive: { id: 'quartz_reflect', name: 'Facettes', desc: 'Renvoie 10 % des dégâts subis.' },
    skills: [ { name: 'Éclat Cristallin', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
      { name: 'Bouclier Cristallin', cd: 3, type: 'shieldLow', shieldPct: 0.15, desc: 'Bouclier sur l’allié le plus blessé.' },
      { name: 'Choc Cristallin', cd: 4, type: 'single', mult: 1.2, teamBuff: { id: 'defUp', dur: 2 }, desc: 'Frappe lourde · DEF équipe +50 % (2 tours).' } ] }
};

const STORY_DIFFS = {
  normal: { label: 'Normal',    mult: 0.62, goldMult: 1.0, scrollBonus: 1, bossLD: 0, bossLegend: 0 },
  hard:   { label: 'Difficile', mult: 1.25, goldMult: 1.7, scrollBonus: 2, bossLD: 1, bossLegend: 0 },
  hell:   { label: 'Enfer',     mult: 2.10, goldMult: 2.8, scrollBonus: 3, bossLD: 1, bossLegend: 1 }
};

const CAMPAIGN_ZONES = [
  {
    id: 'z3', name: 'Chapitre 1 — Temple des Abysses', elem: 'water', desc: 'Les ruines englouties où veillent les Yeux Runiques.',
    stages: [
      { id: '1', name: '1-1 Récif Souterrain', scale: 1.65, waves: [[DUNGEON_MOBS.meduse, DUNGEON_MOBS.oeil], [DUNGEON_MOBS.golem, DUNGEON_MOBS.quartz, DUNGEON_MOBS.armure]],
        firstReward: { gold: 320, boosters: 1, xpPotion: 2 } },
      { id: '2', name: '1-2 Galerie des Miroirs', scale: 1.8, waves: [[DUNGEON_MOBS.quartz, DUNGEON_MOBS.armure, DUNGEON_MOBS.archere], [DUNGEON_MOBS.oeil, DUNGEON_MOBS.armure, DUNGEON_MOBS.meduse]],
        firstReward: { gold: 380, boosters: 1, legendPieces: 20 } },
      { id: '3', name: '1-3 BOSS : Œil Souverain', scale: 1.95, isBossStage: true, waves: [[DUNGEON_MOBS.meduse, DUNGEON_MOBS.oeil], [DUNGEON_MOBS.armure, { ...DUNGEON_MOBS.oeil, name: 'Œil Souverain', hp: 2350, isBoss: true }, DUNGEON_MOBS.scarabee]],
        firstReward: { gold: 550, boosters: 2, waterScrolls: 1 } }
    ]
  },
  {
    id: 'z2', name: 'Chapitre 2 — Crête Volcanique', elem: 'fire', desc: 'Les forges antiques protégées par des Automates de feu.',
    stages: [
      { id: '1', name: '2-1 Sentier de Braise', scale: 1.25, waves: [[DUNGEON_MOBS.automate, DUNGEON_MOBS.guepe], [DUNGEON_MOBS.automate, DUNGEON_MOBS.automate, DUNGEON_MOBS.armure]],
        firstReward: { gold: 240, boosters: 1, xpPotion: 1 } },
      { id: '2', name: '2-2 Cœur de Lave', scale: 1.4, waves: [[DUNGEON_MOBS.sentinelle, DUNGEON_MOBS.armure], [DUNGEON_MOBS.quartz, DUNGEON_MOBS.automate, DUNGEON_MOBS.armure]],
        firstReward: { gold: 300, boosters: 1, legendPieces: 15 } },
      { id: '3', name: '2-3 BOSS : Titan Mécanique', scale: 1.55, isBossStage: true, waves: [[DUNGEON_MOBS.sentinelle, DUNGEON_MOBS.guepe], [DUNGEON_MOBS.quartz, { ...DUNGEON_MOBS.automate, name: 'Automate Suprême', hp: 2050, isBoss: true }, DUNGEON_MOBS.armure]],
        firstReward: { gold: 450, boosters: 2, fireScrolls: 1 } }
    ]
  },
  {
    id: 'z1', name: 'Chapitre 3 — Forêt de Gelée', elem: 'wind', desc: 'Les premiers sentiers envahis par les Gargouilles et Golems.',
    stages: [
      { id: '1', name: '3-1 Orée du Bois', scale: 0.85, waves: [[DUNGEON_MOBS.gargouille, DUNGEON_MOBS.meduse], [DUNGEON_MOBS.gargouille, DUNGEON_MOBS.gargouille, DUNGEON_MOBS.golem]],
        firstReward: { gold: 150, boosters: 1, xpPotion: 1 } },
      { id: '2', name: '3-2 Clairière Runique', scale: 1.0, waves: [[DUNGEON_MOBS.meduse, DUNGEON_MOBS.oeil], [DUNGEON_MOBS.guepe, DUNGEON_MOBS.quartz, DUNGEON_MOBS.golem]],
        firstReward: { gold: 200, boosters: 2 } },
      { id: '3', name: '3-3 BOSS : Gardien Vert', scale: 1.15, isBossStage: true, waves: [[DUNGEON_MOBS.gargouille, DUNGEON_MOBS.golem], [DUNGEON_MOBS.guepe, { ...DUNGEON_MOBS.golem, name: 'Golem Ancien', hp: 1750, isBoss: true }, DUNGEON_MOBS.quartz]],
        firstReward: { gold: 320, boosters: 1, windScrolls: 1, royalJelly: 1 } }
    ]
  },
  {
    id: 'z4', name: 'Chapitre 4 — Citadelle du Chasseur', elem: 'dark', desc: 'Le repaire du grand ennemi qui capture les Slimes !',
    stages: [
      { id: '1', name: '4-1 Porte d’Obsidienne', scale: 2.05, waves: [[DUNGEON_MOBS.armure, DUNGEON_MOBS.guepe], [DUNGEON_MOBS.armure, DUNGEON_MOBS.sentinelle, DUNGEON_MOBS.oeil]],
        firstReward: { gold: 420, boosters: 2, xpPotion: 2 } },
      { id: '2', name: '4-2 Laboratoire Secret', scale: 2.25, waves: [[DUNGEON_MOBS.automate, DUNGEON_MOBS.quartz, DUNGEON_MOBS.armure], [DUNGEON_MOBS.meduse, DUNGEON_MOBS.armure, DUNGEON_MOBS.chaman]],
        firstReward: { gold: 500, boosters: 2, legendPieces: 25 } },
      { id: '3', name: '4-3 BOSS : Chasseur de Slimes', scale: 2.45, isBossStage: true, ldBoss: true, waves: [[DUNGEON_MOBS.armure, DUNGEON_MOBS.gargouillePierre], [DUNGEON_MOBS.armure, DUNGEON_MOBS.chasseur, DUNGEON_MOBS.oeil]],
        firstReward: { gold: 800, boosters: 2, ldBoosters: 1, royalJelly: 1 } }
    ]
  }
];

// Première vague des Halls : un ennemi de l'élément du Hall est remplacé par un nouveau monstre de cet élément.
const HALL_WAVE1 = {
  fire:  [DUNGEON_MOBS.golem, DUNGEON_MOBS.guepe, DUNGEON_MOBS.automate],
  water: [DUNGEON_MOBS.meduse, DUNGEON_MOBS.gargouille, DUNGEON_MOBS.automate],
  wind:  [DUNGEON_MOBS.golem, DUNGEON_MOBS.archere, DUNGEON_MOBS.automate],
  light: [DUNGEON_MOBS.golem, DUNGEON_MOBS.quartz, DUNGEON_MOBS.automate],
  dark:  [DUNGEON_MOBS.golem, DUNGEON_MOBS.chaman, DUNGEON_MOBS.automate]
};

function makeEssenceDungeon(elem, name, dropLabel) {
  return {
    id: `hall_${elem}`, category: 'hall', name, elem, essenceDrop: elem,
    desc: `Étages B1 à B10 · ${ELEMENTS[elem].name}.`,
    wave1: HALL_WAVE1[elem],
    wave2: [DUNGEON_MOBS.oeil, DUNGEON_MOBS.chasseur, DUNGEON_MOBS.armure],
    boss: {
      id: `guard_${elem}`, name: `Gardien ${ELEMENTS[elem].name}`, elem, stars: 5, isBoss: true,
      hp: 2600, atk: 128, def: 110, spd: 96,
      passive: { id: 'stone_skin', name: 'Garde Élémentaire', desc: '-18% dégâts subis.' },
      skills: [
        { name: 'Frappe Pure', cd: 0, type: 'single', mult: 1.2, desc: 'Frappe.' },
        { name: 'Vague Élémentaire', cd: 3, type: 'aoe', mult: 1.25, desc: 'Zone.' },
        { name: 'Jugement', cd: 4, type: 'aoe', mult: 1.4, debuff: { id: 'defBreak', dur: 2, chance: 0.5 }, desc: 'Zone + Break Def.' }
      ]
    },
    crystals: [
      { id: 'crys_heal', name: 'Cristal Vital', elem, stars: 3, hp: 1100, atk: 50, def: 92, spd: 88, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Soin', cd: 0, type: 'allies', healPct: 0.14, desc: 'Soin.' }, { name: 'Soin', cd: 0, type: 'allies', healPct: 0.14, desc: 'Soin.' }, { name: 'Soin', cd: 0, type: 'allies', healPct: 0.14, desc: 'Soin.' } ] },
      { id: 'crys_spd', name: 'Cristal Hâte', elem, stars: 3, hp: 1100, atk: 55, def: 92, spd: 92, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' }, { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' }, { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' } ] }
    ]
  };
}

const DUNGEONS = {
  giant: {
    id: 'giant', category: 'rune', name: '🗿 Géant des Abysses', elem: 'water',
    drops: ['swift', 'despair', 'energy', 'gardien'],
    desc: 'Drop : Runes Ressort, Torpeur, Sève, Carapace • Contre-attaque tous les 5 coups.',
    wave1: [DUNGEON_MOBS.golem, DUNGEON_MOBS.armure, DUNGEON_MOBS.meduse],
    wave2: [DUNGEON_MOBS.oeil, DUNGEON_MOBS.chasseur, DUNGEON_MOBS.acolyte],
    boss: {
      id: 'boss_giant', name: 'Géant des Abysses', elem: 'water', stars: 5, isBoss: true,
      hp: 3400, atk: 140, def: 124, spd: 92,
      passive: { id: 'giant_counter', name: 'Colère du Géant', desc: 'Contre-attaque toute l’équipe tous les 5 coups reçus.' },
      skills: [
        { name: 'Écrasement', cd: 0, type: 'single', mult: 1.25, desc: 'Frappe lourde.' },
        { name: 'Séisme', cd: 3, type: 'aoe', mult: 1.15, desc: 'Zone.' },
        { name: 'Tremblement', cd: 4, type: 'aoe', mult: 1.35, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, desc: 'Zone + Break Def.' }
      ]
    },
    crystals: [
      { id: 'crys_atk', name: 'Cristal Force', elem: 'light', stars: 3, hp: 1300, atk: 60, def: 96, spd: 88, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk.' }, { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk.' }, { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk.' } ] },
      { id: 'crys_def', name: 'Cristal Brise-Armure', elem: 'dark', stars: 3, hp: 1300, atk: 68, def: 96, spd: 94, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def.' }, { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def.' }, { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def.' } ] }
    ]
  },
  dragon: {
    id: 'dragon', category: 'rune', name: '🐉 Dragon Magma', elem: 'fire',
    drops: ['violent', 'fatal', 'vampire'],
    desc: 'Drop : Runes Frénésie, Dard, Sangsue • Protégé par le Cristal d’Immunité.',
    wave1: [DUNGEON_MOBS.sentinelle, DUNGEON_MOBS.guepe, DUNGEON_MOBS.automate],
    wave2: [DUNGEON_MOBS.armure, DUNGEON_MOBS.chasseur, DUNGEON_MOBS.oeil],
    boss: {
      id: 'boss_dragon', name: 'Dragon Magma', elem: 'fire', stars: 5, isBoss: true,
      hp: 3200, atk: 158, def: 118, spd: 100,
      passive: { id: 'solar_burn', name: 'Fureur Draconique', desc: '+15% ATK si PV > 50%.' },
      skills: [
        { name: 'Griffe de Lave', cd: 0, type: 'single', mult: 1.3, desc: 'Frappe brûlante.' },
        { name: 'Souffle Magma', cd: 3, type: 'aoe', mult: 1.35, desc: 'Zone.' },
        { name: 'Apocalypse', cd: 4, type: 'aoe', mult: 1.55, desc: 'Zone massive.' }
      ]
    },
    crystals: [
      { id: 'crys_imm', name: 'Cristal Immunité', elem: 'light', stars: 3, hp: 1400, atk: 50, def: 105, spd: 102, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' }, { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' }, { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' } ] },
      { id: 'crys_spd', name: 'Cristal Hâte', elem: 'wind', stars: 3, hp: 1300, atk: 60, def: 96, spd: 95, passive: { id: 'none', name: 'Cristal', desc: '' },
        skills: [ { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB.' }, { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB.' }, { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB.' } ] }
    ]
  },
  hall_fire:  makeEssenceDungeon('fire',  '🔥 Hall du Feu',       'Essences de Feu'),
  hall_water: makeEssenceDungeon('water', '💧 Hall de l’Eau',     'Essences d’Eau'),
  hall_wind:  makeEssenceDungeon('wind',  '🍃 Hall du Vent',      'Essences de Vent'),
  hall_light: makeEssenceDungeon('light', '✨ Hall de Lumière',   'Essences de Lumière'),
  hall_dark:  makeEssenceDungeon('dark',  '🌑 Hall des Ténèbres', 'Essences de Ténèbres')
};

// ==========================================
// 5. TOUR DE L'ÉPREUVE (50 ÉTAGES / 10 PALIERS)
// ==========================================
const TOWER_MILESTONES = {
  5:  { label: '🎴 +1 Mystique • 🧪 +1 XP',      reward: { gold: 250, boosters: 1, xpPotion: 1 } },
  10: { label: '🔥 +1 Feu • ☯️ +15 frag.',       reward: { gold: 400, fireScrolls: 1, ldPieces: 15 } },
  15: { label: '👑 +1 Gelée Royale • 🟡 +500',   reward: { gold: 500, royalJelly: 1, boosters: 1 } },
  20: { label: '☯️ +1 Noir & Blanc • 🟡 +650',   reward: { gold: 650, ldBoosters: 1 } },
  25: { label: '💧 +1 Eau • 🌟 +25 frag.',       reward: { gold: 750, waterScrolls: 1, legendPieces: 25 } },
  30: { label: '🌟 +1 Légendaire • 👑 +1 Royale',reward: { gold: 950, legendScrolls: 1, royalJelly: 1 } },
  35: { label: '🍃 +1 Vent • ☯️ +25 frag.',      reward: { gold: 1100, windScrolls: 1, ldPieces: 25 } },
  40: { label: '☯️ +1 Noir & Blanc • 👑 +2 Roy.',reward: { gold: 1300, ldBoosters: 1, royalJelly: 2 } },
  45: { label: '🎴 +3 Mystiques • 🌟 +35 frag.', reward: { gold: 1600, boosters: 3, legendPieces: 35 } },
  50: { label: '🌟 +1 Lég. • ☯️ +1 L&D • 👑 +2', reward: { gold: 2500, legendScrolls: 1, ldBoosters: 1, royalJelly: 2 } }
};

// Boss de la tour : un tous les 10 étages (10, 20, 30, 40, 50). Chacun a sa skin et l'élément
// du palier où il se trouve (voir themes plus bas), pour que l'arène colle au boss.
const TOWER_BOSSES = {
  10: { ...DUNGEONS.giant.boss, id: 'boss_tour_dragon_eau', name: "Dragon d'Eau", elem: 'water' },
  20: { ...DUNGEONS.hall_light.boss, id: 'boss_tour_roi_singe', name: 'Roi Singe Doré', elem: 'light' },
  30: { ...DUNGEONS.hall_wind.boss, id: 'boss_tour_cerf', name: 'Cerf des Forêts', elem: 'wind' },
  40: { ...DUNGEONS.dragon.boss, id: 'boss_tour_phenix', name: 'Phénix de Braise', elem: 'fire' },
  50: { ...DUNGEON_MOBS.chasseur, id: 'boss_tour_loup', name: 'Loup des Ténèbres', elem: 'dark' }
};

// Sommet (étage 51) : les 5 boss ensemble dans une seule vague. Leurs PV sont réduits (hpMult) pour que les cinq ne pèsent pas cinq fois un boss seul.
const TOWER_SOMMET = {
  floor: 51, elem: 'light', hpMult: 0.5,
  reward: { gold: 4000, legendScrolls: 2, ldBoosters: 2, royalJelly: 4 }
};

// Courbe de difficulté EXPONENTIELLE : chaque étage de Tour ou chaque Hall multiplie la force des ennemis
// (PV, ATK, DEF) par un même facteur. game.js divise ce facteur par le ×3 du mode : la force finale est celle de la courbe.
// Tour : départ ×1,2 à l'étage 1, ×1,05 à chaque étage. Halls : départ ×0,8 au Hall 1, ×1,25 à chaque Hall.
const COURBE = { tour: { depart: 1.2, croissance: 1.05 }, hall: { depart: 0.8, croissance: 1.25 } };
const multTour = f => COURBE.tour.depart * Math.pow(COURBE.tour.croissance, f - 1);
const multHall = n => COURBE.hall.depart * Math.pow(COURBE.hall.croissance, n - 1);

function getTowerFloorConfig(floor) {
  const f = Math.max(1, Math.min(TOWER_SOMMET.floor, floor));
  const isBoss = f % 10 === 0;
  const themes = ['wind', 'water', 'fire', 'light', 'dark'];
  const elem = themes[Math.floor((f - 1) / 5) % themes.length];
  const spdBonus = Math.floor(f * 0.45);
  const mult = multTour(f);
  // PV totaux de l'étage (affichage) : PV de base des monstres × multiplicateur
  const pvDe = vagues => Math.round(vagues.flat().reduce((s, t) => s + t.hp, 0) * mult);

  if (f === TOWER_SOMMET.floor) {
    const bosses = [Object.values(TOWER_BOSSES).map(t => ({ ...t, hp: Math.round(t.hp * TOWER_SOMMET.hpMult) }))];
    return {
      floor: f, elem: TOWER_SOMMET.elem, isBoss: true, summit: true, spdBonus, mult, pv: pvDe(bosses),
      waves: bosses, gold: 70 + f * 22, xp: 40 + f * 12, milestone: null
    };
  }
  const mobPool = [DUNGEON_MOBS.golem, DUNGEON_MOBS.armure, DUNGEON_MOBS.gargouille, DUNGEON_MOBS.oeil, DUNGEON_MOBS.automate,
    DUNGEON_MOBS.gargouillePierre, DUNGEON_MOBS.acolyte, DUNGEON_MOBS.guepe, DUNGEON_MOBS.meduse, DUNGEON_MOBS.sentinelle,
    DUNGEON_MOBS.fee, DUNGEON_MOBS.chaman, DUNGEON_MOBS.scarabee, DUNGEON_MOBS.archere, DUNGEON_MOBS.quartz];

  const pick = (offset) => mobPool[(f * 3 + offset) % mobPool.length];
  const wave1 = [pick(0), pick(1), pick(2)];

  let wave2;
  if (isBoss) {
    const bossTpl = { ...TOWER_BOSSES[f], isBoss: true };
    wave2 = [pick(3), bossTpl, pick(4)];
  } else {
    wave2 = [pick(2), pick(3), pick(4)];
  }

  return {
    floor: f,
    elem,
    isBoss,
    mult,
    pv: pvDe([wave1, wave2]),
    spdBonus,
    summit: false,
    waves: [wave1, wave2],
    gold: 70 + f * 22,
    xp: 40 + f * 12,
    milestone: TOWER_MILESTONES[f] || null
  };
}

// ==========================================
// 6. MISSIONS (VOIE DE L'INVOCATEUR)
// ==========================================
const MISSIONS_DEF = [
  { id: 'm_summon_10', icon: '🎴', title: 'Première salve', desc: 'Effectuer 10 invocations', target: 10,
    progress: (s) => s.totalSummons || 0,
    reward: { boosters: 2, xpPotion: 2 } },
  { id: 'm_summon_25', icon: '🔥', title: 'Trio élémentaire', desc: 'Effectuer 25 invocations', target: 25,
    progress: (s) => s.totalSummons || 0,
    reward: { fireScrolls: 1, waterScrolls: 1, windScrolls: 1 } },
  { id: 'm_summon_50', icon: '☯️', title: 'Invocateur confirmé', desc: 'Effectuer 50 invocations', target: 50,
    progress: (s) => s.totalSummons || 0,
    reward: { ldBoosters: 1, royalJelly: 1 } },
  { id: 'm_wins_20', icon: '⚔️', title: 'Vétéran des arènes', desc: 'Remporter 20 combats', target: 20,
    progress: (s) => s.totalWins || 0,
    reward: { gold: 400, boosters: 2 } },
  { id: 'm_story_z1', icon: '🗺️', title: 'Gardien de la Forêt', desc: 'Terminer le Chapitre 3 (Normal)', target: 1,
    progress: (s) => s.storyCleared?.normal_z1_3 ? 1 : 0,
    reward: { gold: 300, boosters: 2 } },
  { id: 'm_story_z4', icon: '🏴', title: 'Chasseur chassé', desc: 'Terminer le Chapitre 4 (Normal)', target: 1,
    progress: (s) => s.storyCleared?.normal_z4_3 ? 1 : 0,
    reward: { ldBoosters: 1, ldPieces: 25 } },
  { id: 'm_story_hard_z4', icon: '🔥', title: 'Maître de la Campagne', desc: 'Terminer le Chapitre 4 (Difficile)', target: 1,
    progress: (s) => s.storyCleared?.hard_z4_3 ? 1 : 0,
    reward: { legendScrolls: 1, royalJelly: 1 } },
  { id: 'm_story_hell_z4', icon: '💀', title: 'Légende des Enfers', desc: 'Terminer le Chapitre 4 (Enfer)', target: 1,
    progress: (s) => s.storyCleared?.hell_z4_3 ? 1 : 0,
    reward: { legendScrolls: 1, ldBoosters: 1, royalJelly: 2 } },
  { id: 'm_giant_5', icon: '🗿', title: 'Dompteur du Géant', desc: 'Vaincre le Géant des Abysses B5', target: 1,
    progress: (s) => (s.dungeonProgress?.giant || 1) >= 6 ? 1 : 0,
    reward: { boosters: 2, xpPotion: 2 } },
  { id: 'm_dragon_5', icon: '🐉', title: 'Tueur de Dragon', desc: 'Vaincre le Dragon Magma B5', target: 1,
    progress: (s) => (s.dungeonProgress?.dragon || 1) >= 6 ? 1 : 0,
    reward: { fireScrolls: 1, royalJelly: 1 } },
  { id: 'm_awaken_1', icon: '✨', title: 'Premier Éveil', desc: 'Éveiller 1 Slime', target: 1,
    progress: (s) => (s.collection || []).filter(c => c.awakened).length,
    reward: { waterScrolls: 1, xpPotion: 1 } },
  { id: 'm_awaken_5', icon: '💜', title: 'Équipe Éveillée', desc: 'Éveiller 5 Slimes', target: 5,
    progress: (s) => (s.collection || []).filter(c => c.awakened).length,
    reward: { ldBoosters: 1, legendPieces: 50 } },
  { id: 'm_runes_4', icon: '💎', title: 'Runage complet', desc: 'Équiper 4 runes sur un même Slime', target: 4,
    progress: (s) => Math.max(0, ...(s.collection || []).map(c => (c.runes || []).filter(Boolean).length)),
    reward: { boosters: 1, gold: 300 } },
  { id: 'm_rune_up', icon: '🔨', title: 'Forge Runique', desc: 'Améliorer une rune au niveau +3', target: 3,
    progress: (s) => s.maxRuneLvl || 0,
    reward: { boosters: 1, xpPotion: 1 } },
  { id: 'm_tower_10', icon: '🗼', title: 'Ascension Débutante', desc: 'Terminer l’étage 10 de la Tour', target: 10,
    progress: (s) => s.towerMaxCleared || 0,
    reward: { windScrolls: 1, ldPieces: 25 } },
  { id: 'm_tower_30', icon: '🌠', title: 'Sommet Intermédiaire', desc: 'Terminer l’étage 30 de la Tour', target: 30,
    progress: (s) => s.towerMaxCleared || 0,
    reward: { legendScrolls: 1, royalJelly: 1 } },
  { id: 'm_tower_50', icon: '👑', title: 'Conquérant de la Tour', desc: 'Terminer l’étage 50 de la Tour', target: 50,
    progress: (s) => s.towerMaxCleared || 0,
    reward: { legendScrolls: 1, ldBoosters: 1, royalJelly: 2 } },
  { id: 'm_hall_fire_10', icon: '🔥', title: 'Maître du Hall du Feu', desc: 'Terminer l’étage B10 du Hall du Feu', target: 1,
    progress: (s) => (s.dungeonFloor10Cleared?.hall_fire ? 1 : 0),
    reward: { legendScrolls: 1 } },
  { id: 'm_hall_water_10', icon: '💧', title: 'Maître du Hall de l’Eau', desc: 'Terminer l’étage B10 du Hall de l’Eau', target: 1,
    progress: (s) => (s.dungeonFloor10Cleared?.hall_water ? 1 : 0),
    reward: { legendScrolls: 1 } },
  { id: 'm_hall_wind_10', icon: '🍃', title: 'Maître du Hall du Vent', desc: 'Terminer l’étage B10 du Hall du Vent', target: 1,
    progress: (s) => (s.dungeonFloor10Cleared?.hall_wind ? 1 : 0),
    reward: { legendScrolls: 1 } },
  { id: 'm_hall_light_10', icon: '✨', title: 'Maître du Hall de Lumière', desc: 'Terminer l’étage B10 du Hall de Lumière', target: 1,
    progress: (s) => (s.dungeonFloor10Cleared?.hall_light ? 1 : 0),
    reward: { legendScrolls: 1 } },
  { id: 'm_hall_dark_10', icon: '🌑', title: 'Maître du Hall des Ténèbres', desc: 'Terminer l’étage B10 du Hall des Ténèbres', target: 1,
    progress: (s) => (s.dungeonFloor10Cleared?.hall_dark ? 1 : 0),
    reward: { legendScrolls: 1 } },
  { id: 'm_giant_10', icon: '🗿', title: 'Maître du Géant', desc: 'Terminer l’étage B10 du Géant des Abysses', target: 1,
    progress: (s) => (s.dungeonFloor10Cleared?.giant ? 1 : 0),
    reward: { legendScrolls: 1 } },
  { id: 'm_dragon_10', icon: '🐉', title: 'Maître du Dragon', desc: 'Terminer l’étage B10 du Dragon Magma', target: 1,
    progress: (s) => (s.dungeonFloor10Cleared?.dragon ? 1 : 0),
    reward: { legendScrolls: 1 } },
  { id: 'm_donjons_10', icon: '🏰', title: 'Maître des Donjons', desc: 'Terminer l’étage B10 des 5 Halls, du Géant et du Dragon', target: 7,
    progress: (s) => ['hall_fire', 'hall_water', 'hall_wind', 'hall_light', 'hall_dark', 'giant', 'dragon'].filter(k => s.dungeonFloor10Cleared?.[k]).length,
    reward: { legendScrolls: 1 } }
];

// ==========================================
// 7. PALIERS DU SLIDEX (BESTIAIRE)
// ==========================================
const SLIDEX_MILESTONES = [
  { id: 'slidex_25',  pct: 25,  title: 'Collectionneur (25%)',  reward: { gold: 500, boosters: 3, fireScrolls: 1, waterScrolls: 1, windScrolls: 1 } },
  { id: 'slidex_50',  pct: 50,  title: 'Archiviste (50%)',      reward: { gold: 1000, ldBoosters: 1, royalJelly: 2 } },
  { id: 'slidex_75',  pct: 75,  title: 'Maître Slime (75%)',    reward: { gold: 2000, legendScrolls: 1, ldBoosters: 1, royalJelly: 2 } },
  { id: 'slidex_100', pct: 100, title: 'Panthéon (100%)',       reward: { gold: 5000, legendScrolls: 2, ldBoosters: 2, royalJelly: 5 } }
];
