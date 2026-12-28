// ==========================================
// ÉLÉMENTS & SETS DE RUNES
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

// ==========================================
// GÉNÉRATEUR DE FAMILLES (FEU / EAU / VENT)
// ==========================================
function buildFamily(family, baseName, stars, variants) {
  return Object.entries(variants).map(([elem, v]) => ({
    id: `${family}_${elem}`,
    family,
    name: `${baseName} (${ELEMENTS[elem].name})`,
    elem,
    stars,
    role: v.role,
    hp: v.hp, atk: v.atk, def: v.def, spd: v.spd,
    passive: v.passive,
    skills: v.skills
  }));
}

// ==========================================
// 15 FAMILLES 3★ (45 SLIMES)
// ==========================================
const THREE_STAR_FAMILIES = [
  ...buildFamily('recrue', 'Slime Recrue', 3, {
    fire:  { role: 'DPS', hp: 880, atk: 130, def: 85, spd: 102, passive: { id: 'blade_focus', name: 'Coup Chanceux', desc: '20% chance de critique (+50% dégâts).' },
      skills: [
        { name: 'Coup de Bois', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe basique.' },
        { name: 'Charge', cd: 2, type: 'single', mult: 1.45, desc: 'Frappe puissante.' },
        { name: 'Assaut Ardent', cd: 3, type: 'single', mult: 1.9, desc: 'Gros coup mono-cible.' }
      ]},
    water: { role: 'Tank', hp: 1180, atk: 88, def: 122, spd: 96, passive: { id: 'stone_skin', name: 'Casque-Seau', desc: 'Réduit les dégâts subis de 15%.' },
      skills: [
        { name: 'Coup de Bois', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe basique.' },
        { name: 'Garde', cd: 3, type: 'allies', healPct: 0.15, buff: { id: 'immunity', dur: 1 }, desc: 'Soin 15% + Immunité (1t).' },
        { name: 'Choc d’Eau', cd: 3, type: 'single', mult: 1.35, debuff: { id: 'stun', dur: 1, chance: 0.65 }, desc: '65% chance de Stun.' }
      ]},
    wind:  { role: 'Bruiser', hp: 1020, atk: 112, def: 105, spd: 105, passive: { id: 'tailwind', name: 'Élan', desc: '+15% ATB au début du combat.' },
      skills: [
        { name: 'Coup de Bois', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe basique.' },
        { name: 'Entaille', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'defBreak', dur: 2, chance: 0.65 }, desc: '65% Break Def (2t).' },
        { name: 'Tourbillon', cd: 4, type: 'aoe', mult: 1.15, desc: 'Dégâts de zone.' }
      ]}
  }),

  ...buildFamily('molosse', 'Slime Molosse', 3, {
    fire:  { role: 'DPS Rapide', hp: 840, atk: 142, def: 80, spd: 114, passive: { id: 'blade_focus', name: 'Crocs Vifs', desc: '25% chance de critique.' },
      skills: [
        { name: 'Morsure', cd: 0, type: 'single', mult: 1.05, desc: 'Mord la cible.' },
        { name: 'Meute', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk équipe (2t).' },
        { name: 'Double Croc', cd: 3, type: 'single', mult: 2.0, desc: 'Nuke rapide.' }
      ]},
    water: { role: 'Break Def', hp: 940, atk: 118, def: 95, spd: 110, passive: { id: 'corrosive', name: 'Flair', desc: '+15% chance sur ses debuffs.' },
      skills: [
        { name: 'Morsure', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.5 }, desc: '50% Break Def.' },
        { name: 'Ruée', cd: 2, type: 'single', mult: 1.35, atbDrain: 25, desc: 'Réduit l’ATB de 25%.' },
        { name: 'Hurlement', cd: 4, type: 'aoe', mult: 0.85, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Break Def de zone (75%).' }
      ]},
    wind:  { role: 'Booster ATB', hp: 910, atk: 105, def: 92, spd: 118, passive: { id: 'tailwind', name: 'Course Folle', desc: '+15% ATB au début du combat.' },
      skills: [
        { name: 'Morsure', cd: 0, type: 'single', mult: 1.0, desc: 'Mord la cible.' },
        { name: 'Coup de Patte', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'defBreak', dur: 2, chance: 0.7 }, desc: '70% Break Def.' },
        { name: 'Vent de Meute', cd: 4, type: 'allies', atbBoost: 30, buff: { id: 'spdUp', dur: 2 }, desc: '+30% ATB + Buff Vitesse.' }
      ]}
  }),

  ...buildFamily('crapaud', 'Slime Crapaud', 3, {
    fire:  { role: 'Debuffer', hp: 980, atk: 115, def: 95, spd: 104, passive: { id: 'corrosive', name: 'Bave Chaude', desc: '+15% précision debuffs.' },
      skills: [
        { name: 'Coup de Langue', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Crachat', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: '75% Break Def.' },
        { name: 'Coassement', cd: 4, type: 'aoe', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.4 }, desc: 'Zone + 40% Stun.' }
      ]},
    water: { role: 'Strip', hp: 1020, atk: 105, def: 105, spd: 108, passive: { id: 'bubble_shield', name: 'Peau Glissante', desc: 'Immunité 1t au début.' },
      skills: [
        { name: 'Coup de Langue', cd: 0, type: 'single', mult: 0.95, strip: true, desc: 'Retire les buffs cible.' },
        { name: 'Bond', cd: 2, type: 'single', mult: 1.3, atbDrain: 30, desc: 'Drain 30% ATB.' },
        { name: 'Mare Visqueuse', cd: 4, type: 'aoe', mult: 0.9, strip: true, desc: 'Strip de zone.' }
      ]},
    wind:  { role: 'Contrôle', hp: 1040, atk: 102, def: 102, spd: 106, passive: { id: 'shadow_step', name: 'Saut Réflexe', desc: '+15% ATB quand touché.' },
      skills: [
        { name: 'Coup de Langue', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Langue Collante', cd: 2, type: 'single', mult: 1.25, debuff: { id: 'stun', dur: 1, chance: 0.75 }, desc: '75% Stun.' },
        { name: 'Pluie de Marais', cd: 4, type: 'aoe', mult: 0.95, debuff: { id: 'stun', dur: 1, chance: 0.45 }, desc: '45% Stun de zone.' }
      ]}
  }),

  ...buildFamily('tortue', 'Slime Tortue', 3, {
    fire:  { role: 'Bruiser', hp: 1180, atk: 110, def: 128, spd: 92, passive: { id: 'stone_skin', name: 'Carapace', desc: '-15% dégâts subis.' },
      skills: [
        { name: 'Coup de Tête', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Roulade', cd: 2, type: 'single', mult: 1.45, desc: 'Charge lourde.' },
        { name: 'Impact Magma', cd: 4, type: 'aoe', mult: 1.2, desc: 'Dégâts de zone.' }
      ]},
    water: { role: 'Tank', hp: 1320, atk: 82, def: 140, spd: 90, passive: { id: 'stone_skin', name: 'Blindage', desc: '-20% dégâts subis.' },
      skills: [
        { name: 'Coup de Tête', cd: 0, type: 'single', mult: 0.9, debuff: { id: 'stun', dur: 1, chance: 0.25 }, desc: '25% Stun.' },
        { name: 'Refuge', cd: 3, type: 'allies', healPct: 0.2, buff: { id: 'immunity', dur: 1 }, desc: 'Soin 20% + Immunité.' },
        { name: 'Raz-de-Marée', cd: 4, type: 'aoe', mult: 0.95, atbDrain: 20, desc: 'Zone + Drain 20% ATB.' }
      ]},
    wind:  { role: 'Tank / Soin', hp: 1260, atk: 88, def: 132, spd: 94, passive: { id: 'royal_aura', name: 'Mousse Douce', desc: 'Soigne un allié (10%) à son tour.' },
      skills: [
        { name: 'Coup de Tête', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
        { name: 'Repos', cd: 3, type: 'allies', healPct: 0.25, desc: 'Soin équipe 25%.' },
        { name: 'Séisme', cd: 4, type: 'aoe', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.4 }, desc: 'Zone + 40% Stun.' }
      ]}
  }),

  ...buildFamily('gobelin', 'Slime Gobelin', 3, {
    fire:  { role: 'DPS', hp: 850, atk: 140, def: 80, spd: 108, passive: { id: 'molten', name: 'Coup Bas', desc: '+20% dégâts sur Break Def.' },
      skills: [
        { name: 'Gourdin', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
        { name: 'Coup Vicieux', cd: 2, type: 'single', mult: 1.6, desc: 'Lourds dégâts.' },
        { name: 'Embuscade', cd: 3, type: 'single', mult: 2.05, desc: 'Gros nuke.' }
      ]},
    water: { role: 'Debuffer', hp: 930, atk: 115, def: 92, spd: 109, passive: { id: 'corrosive', name: 'Ruse', desc: '+15% chance debuffs.' },
      skills: [
        { name: 'Gourdin', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Piège', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'defBreak', dur: 2, chance: 0.8 }, desc: '80% Break Def.' },
        { name: 'Sabotage', cd: 4, type: 'aoe', mult: 0.9, atbDrain: 25, desc: 'Zone + Drain 25% ATB.' }
      ]},
    wind:  { role: 'DPS Rapide', hp: 870, atk: 136, def: 84, spd: 115, passive: { id: 'reaper', name: 'Pillage', desc: '+50% ATB sur un K.O.' },
      skills: [
        { name: 'Gourdin', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
        { name: 'Ruée', cd: 2, type: 'single', mult: 1.5, desc: 'Frappe rapide.' },
        { name: 'Frénésie', cd: 4, type: 'aoe', mult: 1.3, desc: 'Dégâts de zone.' }
      ]}
  }),

  ...buildFamily('crabe', 'Slime Crabe', 3, {
    fire:  { role: 'DPS', hp: 920, atk: 138, def: 96, spd: 101, passive: { id: 'blade_focus', name: 'Pince Dure', desc: '25% critique.' },
      skills: [
        { name: 'Pincement', cd: 0, type: 'single', mult: 1.05, desc: 'Pince la cible.' },
        { name: 'Brise-Os', cd: 2, type: 'single', mult: 1.4, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: '75% Break Def.' },
        { name: 'Guillotine', cd: 3, type: 'single', mult: 2.0, desc: 'Énorme coup de pince.' }
      ]},
    water: { role: 'Tank / Break Def', hp: 1120, atk: 105, def: 120, spd: 99, passive: { id: 'stone_skin', name: 'Coquille', desc: '-15% dégâts subis.' },
      skills: [
        { name: 'Pincement', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.5 }, desc: '50% Break Def.' },
        { name: 'Bulle', cd: 3, type: 'allies', healPct: 0.2, desc: 'Soin 20%.' },
        { name: 'Pince Broyeuse', cd: 3, type: 'single', mult: 1.5, debuff: { id: 'defBreak', dur: 2, chance: 1.0 }, desc: '100% Break Def.' }
      ]},
    wind:  { role: 'Bruiser', hp: 1050, atk: 122, def: 112, spd: 103, passive: { id: 'shadow_step', name: 'Pas Latéral', desc: '+15% ATB quand touché.' },
      skills: [
        { name: 'Pincement', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Double Pince', cd: 2, type: 'single', mult: 1.55, desc: 'Double coup.' },
        { name: 'Tempête', cd: 4, type: 'aoe', mult: 1.25, desc: 'Dégâts de zone.' }
      ]}
  }),

  ...buildFamily('barde', 'Slime Barde', 3, {
    fire:  { role: 'Buffer Atk', hp: 960, atk: 105, def: 96, spd: 110, passive: { id: 'tailwind', name: 'Tempo', desc: '+15% ATB au début.' },
      skills: [
        { name: 'Fausse Note', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
        { name: 'Chant Guerrier', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, atbBoost: 20, desc: 'Buff Atk + 20% ATB.' },
        { name: 'Solo Ardent', cd: 4, type: 'aoe', mult: 1.15, desc: 'Dégâts de zone.' }
      ]},
    water: { role: 'Healer', hp: 1090, atk: 88, def: 106, spd: 105, passive: { id: 'bubble_shield', name: 'Sérénade', desc: 'Immunité 1t au début.' },
      skills: [
        { name: 'Fausse Note', cd: 0, type: 'single', mult: 0.9, desc: 'Frappe.' },
        { name: 'Ballade', cd: 3, type: 'allies', healPct: 0.30, desc: 'Soin équipe 30%.' },
        { name: 'Hymne Pur', cd: 4, type: 'allies', cleanse: true, healPct: 0.20, buff: { id: 'immunity', dur: 1 }, desc: 'Cleanse + Soin + Immunité.' }
      ]},
    wind:  { role: 'Buffer Spd', hp: 980, atk: 95, def: 98, spd: 114, passive: { id: 'tailwind', name: 'Allegro', desc: '+15% ATB au début.' },
      skills: [
        { name: 'Fausse Note', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
        { name: 'Rythme Vif', cd: 3, type: 'allies', buff: { id: 'spdUp', dur: 2 }, atbBoost: 25, desc: 'Buff Vitesse + 25% ATB.' },
        { name: 'Berceuse', cd: 4, type: 'aoe', mult: 0.8, debuff: { id: 'stun', dur: 1, chance: 0.45 }, desc: '45% Stun de zone.' }
      ]}
  }),

  ...buildFamily('mineur', 'Slime Mineur', 3, {
    fire:  { role: 'Stun', hp: 1020, atk: 120, def: 108, spd: 98, passive: { id: 'stone_skin', name: 'Casque Dur', desc: '-15% dégâts subis.' },
      skills: [
        { name: 'Coup de Pioche', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Dynamite', cd: 3, type: 'aoe', mult: 1.2, debuff: { id: 'stun', dur: 1, chance: 0.4 }, desc: 'Zone + 40% Stun.' },
        { name: 'Assommoir', cd: 3, type: 'single', mult: 1.4, debuff: { id: 'stun', dur: 1, chance: 0.85 }, desc: '85% Stun.' }
      ]},
    water: { role: 'Support', hp: 1080, atk: 98, def: 112, spd: 101, passive: { id: 'royal_aura', name: 'Gourde', desc: 'Soigne un allié (10%) à son tour.' },
      skills: [
        { name: 'Coup de Pioche', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe.' },
        { name: 'Pause', cd: 3, type: 'allies', healPct: 0.25, cleanse: true, desc: 'Cleanse + Soin 25%.' },
        { name: 'Éboulement', cd: 4, type: 'aoe', mult: 1.0, atbDrain: 20, desc: 'Zone + Drain 20% ATB.' }
      ]},
    wind:  { role: 'Break Def', hp: 990, atk: 118, def: 102, spd: 103, passive: { id: 'corrosive', name: 'Pioche Aiguisée', desc: '+15% chance debuffs.' },
      skills: [
        { name: 'Coup de Pioche', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.5 }, desc: '50% Break Def.' },
        { name: 'Fissure', cd: 2, type: 'single', mult: 1.4, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, desc: '85% Break Def.' },
        { name: 'Forage', cd: 3, type: 'single', mult: 1.8, desc: 'Gros dégâts.' }
      ]}
  }),

  ...buildFamily('voleur', 'Slime Voleur', 3, {
    fire:  { role: 'DPS', hp: 830, atk: 144, def: 78, spd: 113, passive: { id: 'blade_focus', name: 'Point Faible', desc: '25% critique.' },
      skills: [
        { name: 'Dague', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
        { name: 'Coup dans le Dos', cd: 2, type: 'single', mult: 1.65, desc: 'Gros dégâts.' },
        { name: 'Exécution', cd: 3, type: 'single', mult: 2.1, desc: 'Nuke mono-cible.' }
      ]},
    water: { role: 'Strip', hp: 890, atk: 122, def: 86, spd: 115, passive: { id: 'tailwind', name: 'Main Leste', desc: '+15% ATB au début.' },
      skills: [
        { name: 'Dague', cd: 0, type: 'single', mult: 1.0, strip: true, desc: 'Strip la cible.' },
        { name: 'Pickpocket', cd: 2, type: 'single', mult: 1.35, atbDrain: 35, desc: 'Drain 35% ATB.' },
        { name: 'Fumigène', cd: 4, type: 'aoe', mult: 0.9, strip: true, desc: 'Strip de zone.' }
      ]},
    wind:  { role: 'DPS Rapide', hp: 860, atk: 138, def: 82, spd: 117, passive: { id: 'reaper', name: 'Fuite', desc: '+50% ATB sur K.O.' },
      skills: [
        { name: 'Dague', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
        { name: 'Coup Rapide', cd: 2, type: 'single', mult: 1.5, desc: 'Frappe vive.' },
        { name: 'Pluie de Dagues', cd: 4, type: 'aoe', mult: 1.3, desc: 'Dégâts de zone.' }
      ]}
  }),

  ...buildFamily('viking', 'Slime Viking', 3, {
    fire:  { role: 'DPS', hp: 960, atk: 136, def: 96, spd: 102, passive: { id: 'solar_burn', name: 'Rage', desc: '+15% ATK si PV > 50%.' },
      skills: [
        { name: 'Hachette', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe.' },
        { name: 'Cri Nordique', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, desc: 'Buff Atk équipe.' },
        { name: 'Fendoir', cd: 3, type: 'single', mult: 1.95, desc: 'Gros dégâts.' }
      ]},
    water: { role: 'Bruiser', hp: 1100, atk: 115, def: 112, spd: 100, passive: { id: 'stone_skin', name: 'Bouclier Rond', desc: '-15% dégâts subis.' },
      skills: [
        { name: 'Hachette', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Coup de Bouclier', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'stun', dur: 1, chance: 0.7 }, desc: '70% Stun.' },
        { name: 'Vague Nordique', cd: 4, type: 'aoe', mult: 1.15, desc: 'Dégâts de zone.' }
      ]},
    wind:  { role: 'Break Def', hp: 1020, atk: 124, def: 100, spd: 105, passive: { id: 'molten', name: 'Brutalité', desc: '+20% dégâts sur Break Def.' },
      skills: [
        { name: 'Hachette', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.45 }, desc: '45% Break Def.' },
        { name: 'Brise-Garde', cd: 2, type: 'single', mult: 1.45, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, desc: '85% Break Def.' },
        { name: 'Tornade', cd: 4, type: 'aoe', mult: 1.25, desc: 'Dégâts de zone.' }
      ]}
  })
];

// ==========================================
// 4★ ET 5★ (POUR LES BOOSTERS)
// ==========================================
const HIGH_RARITY_SLIMES = [
  ...buildFamily('acide', 'Slime Acide', 4, {
    water: { role: 'Setup / Break Def', hp: 980, atk: 120, def: 100, spd: 109, passive: { id: 'corrosive', name: 'Gelée Corrosive', desc: '+15% chance debuffs.' },
      skills: [
        { name: 'Crachat', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.5 }, desc: '50% Break Def.' },
        { name: 'Jet Corrosif', cd: 2, type: 'single', mult: 1.4, atbDrain: 25, desc: 'Drain 25% ATB.' },
        { name: 'Pluie Corrosive', cd: 4, type: 'aoe', mult: 0.5, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, teamBuff: { id: 'atkUp', dur: 2 }, desc: 'Break Def zone + Buff Atk alliés.' }
      ]},
    fire:  { role: 'DPS Nuker', hp: 900, atk: 158, def: 88, spd: 104, passive: { id: 'molten', name: 'Fusion', desc: '+20% dégâts sur Break Def.' },
      skills: [
        { name: 'Magma', cd: 0, type: 'single', mult: 1.1, desc: 'Frappe.' },
        { name: 'Cratère', cd: 2, type: 'single', mult: 1.75, desc: 'Lourds dégâts.' },
        { name: 'Éruption', cd: 4, type: 'aoe', mult: 1.5, desc: 'Énormes dégâts de zone.' }
      ]},
    wind:  { role: 'Contrôle', hp: 1050, atk: 122, def: 108, spd: 110, passive: { id: 'shadow_step', name: 'Vapeur', desc: '+15% ATB quand touché.' },
      skills: [
        { name: 'Nuage', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe.' },
        { name: 'Gaz Somnifère', cd: 3, type: 'aoe', mult: 0.9, debuff: { id: 'stun', dur: 1, chance: 0.55 }, desc: '55% Stun de zone.' },
        { name: 'Purge', cd: 4, type: 'aoe', mult: 1.0, strip: true, atbDrain: 25, desc: 'Strip + Drain 25% ATB.' }
      ]}
  }),

  {
    id: 'gelee_royale_light', family: 'gelee_royale', name: 'Slime Gelée Royale', elem: 'light', stars: 5, role: 'Support / Heal',
    hp: 1240, atk: 95, def: 128, spd: 108,
    passive: { id: 'royal_aura', name: 'Aura Royale', desc: 'Soigne l’allié le plus blessé (12%) à son tour.' },
    skills: [
      { name: 'Lueur Douce', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe légère.' },
      { name: 'Goutte Vitale', cd: 2, type: 'allies', healPct: 0.25, desc: 'Soin équipe 25%.' },
      { name: 'Bain de Gelée', cd: 4, type: 'allies', healPct: 0.40, cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Soin 40% + Immunité (2t).' }
    ]
  },
  {
    id: 'ombre_dark', family: 'ombre', name: 'Slime Ombre', elem: 'dark', stars: 5, role: 'Contrôle / Strip',
    hp: 1080, atk: 135, def: 108, spd: 113,
    passive: { id: 'shadow_step', name: 'Pas d’Ombre', desc: '+15% ATB quand il subit une attaque.' },
    skills: [
      { name: 'Griffe Noire', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe sombre.' },
      { name: 'Cauchemar', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'stun', dur: 1, chance: 0.85 }, desc: '85% Stun.' },
      { name: 'Onde Visqueuse', cd: 4, type: 'aoe', mult: 1.0, strip: true, debuff: { id: 'stun', dur: 1, chance: 0.6 }, desc: 'Strip + 60% Stun de zone.' }
    ]
  },
  {
    id: 'solaris_fire', family: 'solaris', name: 'Roi Slime Solaire', elem: 'fire', stars: 5, role: 'Bruiser / Boss',
    hp: 1200, atk: 165, def: 120, spd: 109,
    passive: { id: 'solar_burn', name: 'Couronne Ardente', desc: '+15% ATK si PV > 50%.' },
    skills: [
      { name: 'Rayon', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe solaire.' },
      { name: 'Couronne de Feu', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, atbBoost: 25, desc: 'Buff Atk + 25% ATB.' },
      { name: 'Supernova', cd: 4, type: 'aoe', mult: 1.65, strip: true, desc: 'Strip + Dégâts massifs de zone.' }
    ]
  },
  {
    id: 'neant_dark', family: 'neant', name: 'Slime Empereur', elem: 'dark', stars: 5, role: 'DPS / Execution',
    hp: 1040, atk: 172, def: 102, spd: 115,
    passive: { id: 'reaper', name: 'Moisson du Néant', desc: '+50% ATB quand il élimine un ennemi.' },
    skills: [
      { name: 'Éclair Sombre', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe obscure.' },
      { name: 'Faille', cd: 2, type: 'single', mult: 1.65, debuff: { id: 'defBreak', dur: 2, chance: 1.0 }, desc: '100% Break Def + dégâts.' },
      { name: 'Cataclysme', cd: 4, type: 'aoe', mult: 1.6, desc: 'Dégâts de zone dévastateurs.' }
    ]
  }
];

const SLIME_DB = [...THREE_STAR_FAMILIES, ...HIGH_RARITY_SLIMES];
