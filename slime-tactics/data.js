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
  violent: { name: 'Violent',   req: 4, color: '#e056fd', desc: '22% chance de rejouer un tour (4 pièces)' },
  despair: { name: 'Désespoir', req: 4, color: '#feca57', desc: '25% chance de Stun sur attaque (4 pièces)' }
};

const AWAKEN_COST = { 3: 10, 4: 25, 5: 50 };

// ==========================================
// 2. GÉNÉRATEUR DE FAMILLES 3★ (5 ÉLÉMENTS)
// ==========================================
// Génère automatiquement Feu, Eau, Vent, Lumière et Ténèbres pour chaque famille 3★ !
function build3StarFamily(family, baseName, arch) {
  const configs = {
    fire:  { role: 'DPS',         hp: 880,  atk: 138, def: 84,  spd: 105, passive: { id: 'blade_focus', name: 'Élan Ardent', desc: '25% chance de critique (+50% dégâts).' },
      s2: { name: 'Frappe Vive', cd: 2, type: 'single', mult: 1.55, desc: 'Lourds dégâts.' },
      s3: { name: 'Assaut Ardent', cd: 3, type: 'single', mult: 2.0, desc: 'Gros nuke mono-cible.' } },
    water: { role: 'Break Def',   hp: 1020, atk: 112, def: 104, spd: 106, passive: { id: 'corrosive', name: 'Précision', desc: '+15% chance d’appliquer ses debuffs.' },
      s2: { name: 'Brise-Garde', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'defBreak', dur: 2, chance: 0.8 }, desc: '80% Break Def (2t).' },
      s3: { name: 'Vague Acide', cd: 4, type: 'aoe', mult: 0.9, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: 'Break Def de zone (70%).' } },
    wind:  { role: 'Booster ATB', hp: 950,  atk: 106, def: 96,  spd: 114, passive: { id: 'tailwind', name: 'Vent Porteur', desc: '+15% ATB au début du combat.' },
      s2: { name: 'Coup Rapide', cd: 2, type: 'single', mult: 1.3, atbDrain: 25, desc: 'Drain 25% ATB.' },
      s3: { name: 'Souffle Vif', cd: 4, type: 'allies', atbBoost: 30, buff: { id: 'spdUp', dur: 2 }, desc: '+30% ATB + Buff Vitesse (2t).' } },
    light: { role: 'Support/Heal',hp: 1120, atk: 92,  def: 116, spd: 104, passive: { id: 'bubble_shield', name: 'Aura Claire', desc: 'Commence avec Immunité (1t).' },
      s2: { name: 'Soin Doux', cd: 3, type: 'allies', healPct: 0.28, desc: 'Soigne toute l’équipe (28%).' },
      s3: { name: 'Grâce', cd: 4, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité (2t).' } },
    dark:  { role: 'Contrôle',    hp: 960,  atk: 126, def: 94,  spd: 109, passive: { id: 'shadow_step', name: 'Pas d’Ombre', desc: '+15% ATB quand touché.' },
      s2: { name: 'Coup Sombre', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'stun', dur: 1, chance: 0.75 }, desc: '75% Stun.' },
      s3: { name: 'Onde Noire', cd: 4, type: 'aoe', mult: 0.95, strip: true, debuff: { id: 'stun', dur: 1, chance: 0.45 }, desc: 'Strip + 45% Stun de zone.' } }
  };

  return Object.entries(configs).map(([elem, c]) => ({
    id: `${family}_${elem}`,
    family,
    name: `${baseName} (${ELEMENTS[elem].name})`,
    elem,
    stars: 3,
    role: c.role,
    hp: c.hp + (arch.hp || 0), atk: c.atk + (arch.atk || 0),
    def: c.def + (arch.def || 0), spd: c.spd + (arch.spd || 0),
    passive: c.passive,
    skills: [
      { name: arch.s1, cd: 0, type: 'single', mult: 1.0, desc: 'Attaque de base.' },
      c.s2,
      c.s3
    ]
  }));
}

const FAMILIES_3_STARS = [
  ...build3StarFamily('recrue', 'Slime Recrue', { s1: 'Épée en Bois', hp: 40 }),
  ...build3StarFamily('molosse', 'Slime Molosse', { s1: 'Morsure', spd: 4 }),
  ...build3StarFamily('crapaud', 'Slime Crapaud', { s1: 'Coup de Langue', hp: 50 }),
  ...build3StarFamily('tortue', 'Slime Tortue', { s1: 'Coup de Carapace', hp: 140, def: 20, spd: -6 }),
  ...build3StarFamily('gobelin', 'Slime Gobelin', { s1: 'Gourdin', atk: 10 }),
  ...build3StarFamily('crabe', 'Slime Crabe', { s1: 'Pincement', def: 12 }),
  ...build3StarFamily('mineur', 'Slime Mineur', { s1: 'Coup de Pioche', hp: 60 }),
  ...build3StarFamily('barde', 'Slime Barde', { s1: 'Note de Luth', spd: 3 }),
  ...build3StarFamily('chauve_souris', 'Slime Chauve-Souris', { s1: 'Crocs', spd: 5 }),
  ...build3StarFamily('voleur', 'Slime Voleur', { s1: 'Dague', atk: 8, spd: 4 }),
  ...build3StarFamily('epouvantail', 'Slime Épouvantail', { s1: 'Coup de Paille', hp: 40 }),
  ...build3StarFamily('cactus', 'Slime Cactus', { s1: 'Épines', def: 15 }),
  ...build3StarFamily('escargot', 'Slime Escargot', { s1: 'Coquille', hp: 120, def: 18, spd: -5 }),
  ...build3StarFamily('viking', 'Slime Viking', { s1: 'Hachette', atk: 8, hp: 40 }),
  ...build3StarFamily('sanglier', 'Slime Sanglier', { s1: 'Charge', atk: 10, hp: 30 })
];

// ==========================================
// 3. SLIMES UNIQUES 4★ & 5★
// ==========================================
const UNIQUE_4_5_STARS = [
  // FEU
  { id: 'bombe_fire', family: 'bombe', name: 'Slime Bombe', elem: 'fire', stars: 4, role: 'DPS Zone', hp: 910, atk: 156, def: 88, spd: 105,
    passive: { id: 'molten', name: 'Détonation', desc: '+20% dégâts sur Break Def.' },
    skills: [
      { name: 'Étincelle', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
      { name: 'Mèche Courte', cd: 2, type: 'single', mult: 1.65, desc: 'Gros dégâts.' },
      { name: 'Méga-Boom', cd: 4, type: 'aoe', mult: 1.5, desc: 'Explosion de zone.' }
    ]},
  { id: 'oni_feu_fire', family: 'oni_feu', name: 'Slime Samouraï Ardent', elem: 'fire', stars: 4, role: 'DPS Critique', hp: 940, atk: 160, def: 92, spd: 109,
    passive: { id: 'blade_focus', name: 'Katana Ardent', desc: '25% critique (+50% dégâts).' },
    skills: [
      { name: 'Entaille', cd: 0, type: 'single', mult: 1.1, desc: 'Coup de lame.' },
      { name: 'Brise-Armure', cd: 2, type: 'single', mult: 1.45, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, desc: '85% Break Def.' },
      { name: 'Tempête de Feu', cd: 4, type: 'aoe', mult: 1.45, desc: 'Coupe tous les ennemis.' }
    ]},
  { id: 'phenix_fire', family: 'phenix', name: 'Slime Phénix', elem: 'fire', stars: 5, role: 'Nuker / Support', hp: 1180, atk: 168, def: 115, spd: 110,
    passive: { id: 'royal_aura', name: 'Flammes de Vie', desc: 'Soigne un allié (12%) à son tour.' },
    skills: [
      { name: 'Plume Ardente', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe.' },
      { name: 'Ailes Solaires', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, atbBoost: 25, desc: 'Buff Atk + 25% ATB.' },
      { name: 'Supernova', cd: 4, type: 'aoe', mult: 1.65, strip: true, desc: 'Strip + Dégâts massifs de zone.' }
    ]},
  { id: 'dragon_feu_fire', family: 'dragon_feu', name: 'Slime Dragon', elem: 'fire', stars: 5, role: 'Bruiser / Boss', hp: 1240, atk: 165, def: 125, spd: 108,
    passive: { id: 'solar_burn', name: 'Écailles de Magma', desc: '+15% ATK si PV > 50%.' },
    skills: [
      { name: 'Griffe', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe.' },
      { name: 'Souffle', cd: 2, type: 'single', mult: 1.7, debuff: { id: 'defBreak', dur: 2, chance: 1.0 }, desc: '100% Break Def.' },
      { name: 'Cataclysme', cd: 4, type: 'aoe', mult: 1.6, desc: 'Dégâts de zone massifs.' }
    ]},

  // EAU
  { id: 'pirate_water', family: 'pirate', name: 'Slime Pirate', elem: 'water', stars: 4, role: 'Setup / Break Def', hp: 990, atk: 125, def: 100, spd: 110,
    passive: { id: 'corrosive', name: 'Coup de Canon', desc: '+15% chance debuffs.' },
    skills: [
      { name: 'Sabre', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.5 }, desc: '50% Break Def.' },
      { name: 'Abordage', cd: 2, type: 'single', mult: 1.4, atbDrain: 30, desc: 'Drain 30% ATB.' },
      { name: 'Pillage !', cd: 4, type: 'aoe', mult: 0.6, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, teamBuff: { id: 'atkUp', dur: 2 }, desc: 'Break Def zone + Buff Atk équipe.' }
    ]},
  { id: 'glacier_water', family: 'glacier', name: 'Slime Glacier', elem: 'water', stars: 4, role: 'Contrôle', hp: 1100, atk: 118, def: 115, spd: 105,
    passive: { id: 'stone_skin', name: 'Armure de Glace', desc: '-18% dégâts subis.' },
    skills: [
      { name: 'Glaçon', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
      { name: 'Givre', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'stun', dur: 1, chance: 0.8 }, desc: '80% Stun.' },
      { name: 'Blizzard', cd: 4, type: 'aoe', mult: 1.05, debuff: { id: 'stun', dur: 1, chance: 0.55 }, desc: '55% Stun de zone.' }
    ]},
  { id: 'kraken_water', family: 'kraken', name: 'Slime Kraken', elem: 'water', stars: 5, role: 'Bruiser / Contrôle', hp: 1280, atk: 152, def: 128, spd: 106,
    passive: { id: 'stone_skin', name: 'Abysses', desc: '-20% dégâts subis.' },
    skills: [
      { name: 'Tentacule', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe.' },
      { name: 'Étreinte', cd: 2, type: 'single', mult: 1.5, debuff: { id: 'stun', dur: 1, chance: 0.85 }, desc: '85% Stun.' },
      { name: 'Maelström', cd: 4, type: 'aoe', mult: 1.4, atbDrain: 30, desc: 'Zone + Drain 30% ATB.' }
    ]},

  // VENT
  { id: 'foudre_wind', family: 'foudre', name: 'Slime Foudre', elem: 'wind', stars: 4, role: 'Booster / DPS', hp: 940, atk: 142, def: 92, spd: 118,
    passive: { id: 'tailwind', name: 'Éclair', desc: '+15% ATB au début.' },
    skills: [
      { name: 'Décharge', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
      { name: 'Surcharge', cd: 3, type: 'allies', atbBoost: 30, buff: { id: 'spdUp', dur: 2 }, desc: '+30% ATB + Buff Vitesse.' },
      { name: 'Orage', cd: 4, type: 'aoe', mult: 1.35, debuff: { id: 'stun', dur: 1, chance: 0.45 }, desc: 'Zone + 45% Stun.' }
    ]},
  { id: 'druide_wind', family: 'druide', name: 'Slime Druide', elem: 'wind', stars: 5, role: 'Support / Heal', hp: 1260, atk: 100, def: 126, spd: 109,
    passive: { id: 'royal_aura', name: 'Sève Sacrée', desc: 'Soigne un allié (12%) à son tour.' },
    skills: [
      { name: 'Ronce', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
      { name: 'Pluie de Vie', cd: 3, type: 'allies', healPct: 0.35, cleanse: true, desc: 'Cleanse + Soin 35%.' },
      { name: 'Sanctuaire', cd: 4, type: 'allies', healPct: 0.25, buff: { id: 'immunity', dur: 2 }, atbBoost: 20, desc: 'Soin + Immunité + 20% ATB.' }
    ]},

  // LUMIÈRE & TÉNÈBRES (VÉLINS NOIR & BLANC)
  { id: 'paladin_light', family: 'paladin', name: 'Slime Paladin', elem: 'light', stars: 4, role: 'Tank / Immunité', hp: 1220, atk: 102, def: 132, spd: 104,
    passive: { id: 'bubble_shield', name: 'Foi Pure', desc: 'Immunité 1t au début.' },
    skills: [
      { name: 'Bouclier', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.35 }, desc: '35% Stun.' },
      { name: 'Protection', cd: 3, type: 'allies', healPct: 0.25, buff: { id: 'immunity', dur: 2 }, desc: 'Soin 25% + Immunité (2t).' },
      { name: 'Jugement', cd: 4, type: 'aoe', mult: 1.2, strip: true, desc: 'Strip + Dégâts de zone.' }
    ]},
  { id: 'ange_light', family: 'ange', name: 'Slime Ange', elem: 'light', stars: 5, role: 'Healer Suprême', hp: 1280, atk: 98, def: 130, spd: 111,
    passive: { id: 'royal_aura', name: 'Grâce Céleste', desc: 'Soigne l’allié le plus blessé (12%) à son tour.' },
    skills: [
      { name: 'Lueur', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
      { name: 'Bénédiction', cd: 2, type: 'allies', healPct: 0.30, desc: 'Soin équipe 30%.' },
      { name: 'Miracle', cd: 4, type: 'allies', healPct: 0.45, cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Soin 45% + Immunité.' }
    ]},
  { id: 'sorciere_dark', family: 'sorciere', name: 'Slime Sorcière', elem: 'dark', stars: 4, role: 'Strip / Contrôle', hp: 1020, atk: 134, def: 102, spd: 112,
    passive: { id: 'corrosive', name: 'Maléfice', desc: '+15% chance debuffs.' },
    skills: [
      { name: 'Éclair Noir', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
      { name: 'Malédiction', cd: 2, type: 'single', mult: 1.4, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, desc: '85% Break Def.' },
      { name: 'Sortilège', cd: 4, type: 'aoe', mult: 1.0, strip: true, debuff: { id: 'stun', dur: 1, chance: 0.55 }, desc: 'Strip + 55% Stun.' }
    ]},
  { id: 'faucheur_dark', family: 'faucheur', name: 'Slime Faucheur', elem: 'dark', stars: 5, role: 'DPS / Execution', hp: 1060, atk: 175, def: 104, spd: 115,
    passive: { id: 'reaper', name: 'Moisson', desc: '+50% ATB quand il élimine un ennemi.' },
    skills: [
      { name: 'Faux', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe.' },
      { name: 'Sentence', cd: 2, type: 'single', mult: 1.7, debuff: { id: 'defBreak', dur: 2, chance: 1.0 }, desc: '100% Break Def + lourds dégâts.' },
      { name: 'Faucheuse', cd: 4, type: 'aoe', mult: 1.6, desc: 'Dégâts de zone dévastateurs.' }
    ]}
];

const SLIME_DB = [...FAMILIES_3_STARS, ...UNIQUE_4_5_STARS];

// ==========================================
// 4. DONJONS DE BOSS & 5 HALLS D'ESSENCES
// ==========================================
function makeEssenceDungeon(elem, name, dropLabel) {
  return {
    id: `hall_${elem}`, name, elem, essenceDrop: elem,
    desc: `Drop : ${dropLabel} pour éveiller tes Slimes ${ELEMENTS[elem].name}.`,
    boss: {
      id: `guard_${elem}`, family: `guard_${elem}`, name: `GARDIEN ${ELEMENTS[elem].name.toUpperCase()}`,
      elem, stars: 5, hp: 2800, atk: 135, def: 115, spd: 98,
      passive: { id: 'stone_skin', name: 'Garde Élémentaire', desc: '-15% dégâts subis.' },
      skills: [
        { name: 'Frappe Pure', cd: 0, type: 'single', mult: 1.2, desc: 'Frappe élémentaire.' },
        { name: 'Vague Élémentaire', cd: 3, type: 'aoe', mult: 1.25, desc: 'Dégâts de zone.' },
        { name: 'Jugement', cd: 4, type: 'aoe', mult: 1.4, debuff: { id: 'defBreak', dur: 2, chance: 0.5 }, desc: 'Zone + Break Def.' }
      ]
    },
    crystals: [
      {
        id: 'crys_heal', family: 'crystal', name: 'Cristal Vital', elem, stars: 3,
        hp: 1200, atk: 50, def: 95, spd: 90, passive: { id: 'none', name: 'Cristal', desc: 'Soigne le Gardien.' },
        skills: [
          { name: 'Soin', cd: 0, type: 'allies', healPct: 0.15, desc: 'Soigne 15%.' },
          { name: 'Soin', cd: 0, type: 'allies', healPct: 0.15, desc: 'Soigne 15%.' },
          { name: 'Soin', cd: 0, type: 'allies', healPct: 0.15, desc: 'Soigne 15%.' }
        ]
      },
      {
        id: 'crys_atb', family: 'crystal', name: 'Cristal d’Élan', elem, stars: 3,
        hp: 1200, atk: 55, def: 95, spd: 94, passive: { id: 'none', name: 'Cristal', desc: 'Boost le Gardien.' },
        skills: [
          { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' },
          { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' },
          { name: 'Élan', cd: 0, type: 'allies', atbBoost: 25, desc: '+25% ATB.' }
        ]
      }
    ]
  };
}

const DUNGEONS = {
  giant: {
    id: 'giant', name: '🗿 Repaire du Géant Gluant', elem: 'water',
    drops: ['swift', 'despair', 'energy'],
    desc: 'Drop : Vitesse, Désespoir, Énergie • Boss : Contre-attaque tous les 5 coups.',
    boss: {
      id: 'boss_giant', family: 'boss_giant', name: 'GÉANT SLIME (BOSS)', elem: 'water', stars: 5,
      hp: 3600, atk: 145, def: 130, spd: 92,
      passive: { id: 'giant_counter', name: 'Colère du Géant', desc: 'Contre-attaque toute l’équipe tous les 5 coups reçus.' },
      skills: [
        { name: 'Écrasement', cd: 0, type: 'single', mult: 1.25, desc: 'Frappe lourde.' },
        { name: 'Séisme Gluant', cd: 3, type: 'aoe', mult: 1.15, desc: 'Dégâts de zone.' },
        { name: 'Tremblement', cd: 4, type: 'aoe', mult: 1.35, debuff: { id: 'defBreak', dur: 2, chance: 0.6 }, desc: 'Zone + Break Def.' }
      ]
    },
    crystals: [
      { id: 'crys_atk', family: 'crystal', name: 'Cristal de Force', elem: 'light', stars: 3, hp: 1400, atk: 60, def: 100, spd: 88, passive: { id: 'none', name: 'Cristal', desc: 'Soutient le Boss.' },
        skills: [
          { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk au Boss.' },
          { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk au Boss.' },
          { name: 'Surcharge', cd: 0, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk au Boss.' }
        ]},
      { id: 'crys_def', family: 'crystal', name: 'Cristal Brise-Armure', elem: 'dark', stars: 3, hp: 1400, atk: 70, def: 100, spd: 95, passive: { id: 'none', name: 'Cristal', desc: 'Affaiblit tes Slimes.' },
        skills: [
          { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def de zone.' },
          { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def de zone.' },
          { name: 'Onde Acide', cd: 0, type: 'aoe', mult: 0.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def de zone.' }
        ]}
    ]
  },
  dragon: {
    id: 'dragon', name: '🐉 Antre du Dragon Magma', elem: 'fire',
    drops: ['violent', 'fatal'],
    desc: 'Drop : Violent, Fatal • Boss : Protégé par un Cristal d’Immunité.',
    boss: {
      id: 'boss_dragon', family: 'boss_dragon', name: 'DRAGON SLIME (BOSS)', elem: 'fire', stars: 5,
      hp: 3400, atk: 165, def: 120, spd: 102,
      passive: { id: 'solar_burn', name: 'Fureur Draconique', desc: '+15% ATK si PV > 50%.' },
      skills: [
        { name: 'Griffe de Lave', cd: 0, type: 'single', mult: 1.3, desc: 'Frappe brûlante.' },
        { name: 'Souffle Magma', cd: 3, type: 'aoe', mult: 1.35, desc: 'Dégâts de feu de zone.' },
        { name: 'Apocalypse', cd: 4, type: 'aoe', mult: 1.55, desc: 'Énormes dégâts de zone.' }
      ]
    },
    crystals: [
      { id: 'crys_imm', family: 'crystal', name: 'Cristal d’Immunité', elem: 'light', stars: 3, hp: 1500, atk: 50, def: 110, spd: 105, passive: { id: 'none', name: 'Cristal', desc: 'Protège le Dragon.' },
        skills: [
          { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' },
          { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' },
          { name: 'Voile Pur', cd: 0, type: 'allies', cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Immunité.' }
        ]},
      { id: 'crys_spd', family: 'crystal', name: 'Cristal de Hâte', elem: 'wind', stars: 3, hp: 1400, atk: 60, def: 100, spd: 96, passive: { id: 'none', name: 'Cristal', desc: 'Accélère le Dragon.' },
        skills: [
          { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB au Boss.' },
          { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB au Boss.' },
          { name: 'Impulsion', cd: 0, type: 'allies', atbBoost: 30, desc: '+30% ATB au Boss.' }
        ]}
    ]
  },
  hall_fire:  makeEssenceDungeon('fire',  '🔥 Hall du Feu',       'Essences de Feu'),
  hall_water: makeEssenceDungeon('water', '💧 Hall de l’Eau',     'Essences d’Eau'),
  hall_wind:  makeEssenceDungeon('wind',  '🍃 Hall du Vent',      'Essences de Vent'),
  hall_light: makeEssenceDungeon('light', '✨ Hall de Lumière',   'Essences de Lumière'),
  hall_dark:  makeEssenceDungeon('dark',  '🌑 Hall des Ténèbres', 'Essences de Ténèbres')
};
