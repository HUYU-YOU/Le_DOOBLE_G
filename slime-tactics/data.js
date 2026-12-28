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

// 4 emplacements de Runes par Slime
const RUNE_SETS = {
  swift:   { name: 'Vitesse',   req: 2, color: '#00d2d3', desc: '+20% SPD (2 pièces)' },
  fatal:   { name: 'Fatal',     req: 2, color: '#ff6b6b', desc: '+25% ATK (2 pièces)' },
  energy:  { name: 'Énergie',   req: 2, color: '#2ed573', desc: '+25% PV (2 pièces)' },
  violent: { name: 'Violent',   req: 4, color: '#e056fd', desc: '22% chance de rejouer un tour (4 pièces)' },
  despair: { name: 'Désespoir', req: 4, color: '#feca57', desc: '25% chance de Stun sur attaque (4 pièces)' }
};

// ==========================================
// BASE DES 10 SLIMES (AVEC PASSIFS)
// ==========================================
const SLIME_DB = [
  {
    id: 'zephyr', name: 'Slime Zéphyr', elem: 'wind', stars: 3, role: 'Booster ATB',
    hp: 920, atk: 105, def: 95, spd: 118,
    passive: { id: 'tailwind', name: 'Vent Porteur', desc: '+15% ATB au tout début du combat.' },
    skills: [
      { name: 'Baffe Rapide', cd: 0, type: 'single', mult: 1.0, desc: 'Frappe un ennemi.' },
      { name: 'Rafale', cd: 2, type: 'single', mult: 1.35, debuff: { id: 'defBreak', dur: 2, chance: 0.75 }, desc: 'Dégâts + 75% Break Def (2t).' },
      { name: 'Vent Gluant', cd: 4, type: 'allies', atbBoost: 30, buff: { id: 'spdUp', dur: 2 }, desc: '+30% ATB et Buff Vitesse (2t) à toute l’équipe.' }
    ]
  },
  {
    id: 'acide', name: 'Slime Acide', elem: 'water', stars: 4, role: 'Setup / Break Def',
    hp: 980, atk: 120, def: 100, spd: 109,
    passive: { id: 'corrosive', name: 'Gelée Corrosive', desc: '+15% de chance d’appliquer ses debuffs.' },
    skills: [
      { name: 'Crachat', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'defBreak', dur: 1, chance: 0.5 }, desc: '50% chance de Break Def (1t).' },
      { name: 'Jet Corrosif', cd: 2, type: 'single', mult: 1.4, atbDrain: 25, desc: 'Frappe et réduit l’ATB cible de 25%.' },
      { name: 'Pluie Corrosive', cd: 4, type: 'aoe', mult: 0.5, debuff: { id: 'defBreak', dur: 2, chance: 0.85 }, teamBuff: { id: 'atkUp', dur: 2 }, desc: 'Break Def de zone + Buff Atk alliés (2t).' }
    ]
  },
  {
    id: 'volcan', name: 'Slime Volcan', elem: 'fire', stars: 4, role: 'DPS Nuker',
    hp: 880, atk: 155, def: 85, spd: 103,
    passive: { id: 'molten', name: 'Cœur en Fusion', desc: '+20% de dégâts sur les cibles sous Break Def.' },
    skills: [
      { name: 'Boule Magma', cd: 0, type: 'single', mult: 1.1, desc: 'Gros coup de magma.' },
      { name: 'Cratère', cd: 2, type: 'single', mult: 1.75, desc: 'Lourds dégâts sur une cible.' },
      { name: 'Éruption', cd: 4, type: 'aoe', mult: 1.45, desc: 'Énormes dégâts de zone.' }
    ]
  },
  {
    id: 'gelee_royale', name: 'Slime Gelée Royale', elem: 'light', stars: 5, role: 'Support / Heal',
    hp: 1220, atk: 95, def: 125, spd: 107,
    passive: { id: 'royal_aura', name: 'Aura Royale', desc: 'Soigne l’allié le plus blessé de 12% au début de son tour.' },
    skills: [
      { name: 'Lueur Douce', cd: 0, type: 'single', mult: 0.95, desc: 'Frappe légère.' },
      { name: 'Goutte Vitale', cd: 2, type: 'allies', healPct: 0.25, desc: 'Soigne toute l’équipe de 25% PV.' },
      { name: 'Bain de Gelée', cd: 4, type: 'allies', healPct: 0.40, cleanse: true, buff: { id: 'immunity', dur: 2 }, desc: 'Cleanse + Soin 40% + Immunité (2t).' }
    ]
  },
  {
    id: 'ombre', name: 'Slime Ombre', elem: 'dark', stars: 5, role: 'Contrôle / Strip',
    hp: 1050, atk: 130, def: 105, spd: 112,
    passive: { id: 'shadow_step', name: 'Pas d’Ombre', desc: 'Gagne +15% ATB quand il subit une attaque.' },
    skills: [
      { name: 'Griffe Noire', cd: 0, type: 'single', mult: 1.05, desc: 'Frappe sombre.' },
      { name: 'Cauchemar', cd: 2, type: 'single', mult: 1.3, debuff: { id: 'stun', dur: 1, chance: 0.8 }, desc: '80% chance d’Étourdir (Stun).' },
      { name: 'Onde Visqueuse', cd: 4, type: 'aoe', mult: 0.95, strip: true, debuff: { id: 'stun', dur: 1, chance: 0.55 }, desc: 'Strip tous les buffs ennemis + 55% Stun.' }
    ]
  },
  {
    id: 'granit', name: 'Slime Granit', elem: 'wind', stars: 3, role: 'Tank / Stun',
    hp: 1250, atk: 90, def: 135, spd: 96,
    passive: { id: 'stone_skin', name: 'Peau de Pierre', desc: 'Réduit tous les dégâts subis de 20%.' },
    skills: [
      { name: 'Coup de Roc', cd: 0, type: 'single', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.3 }, desc: '30% chance de Stun.' },
      { name: 'Rempart', cd: 3, type: 'allies', buff: { id: 'immunity', dur: 1 }, healPct: 0.15, desc: 'Soin 15% + Immunité (1t).' },
      { name: 'Séisme', cd: 4, type: 'aoe', mult: 1.0, debuff: { id: 'stun', dur: 1, chance: 0.45 }, desc: 'Dégâts de zone + 45% Stun.' }
    ]
  },
  {
    id: 'bulle', name: 'Slime Bulle', elem: 'water', stars: 3, role: 'Healer',
    hp: 1080, atk: 88, def: 108, spd: 102,
    passive: { id: 'bubble_shield', name: 'Mousse Protectrice', desc: 'Commence le combat avec Immunité (1t).' },
    skills: [
      { name: 'Plouf', cd: 0, type: 'single', mult: 0.9, desc: 'Attaque d’eau.' },
      { name: 'Bulle Fraîche', cd: 3, type: 'allies', healPct: 0.30, desc: 'Soigne tous les alliés de 30%.' },
      { name: 'Vague Pure', cd: 4, type: 'allies', cleanse: true, atbBoost: 20, desc: 'Cleanse + 20% ATB à l’équipe.' }
    ]
  },
  {
    id: 'samourai', name: 'Slime Samouraï', elem: 'wind', stars: 4, role: 'DPS Critique',
    hp: 910, atk: 158, def: 90, spd: 110,
    passive: { id: 'blade_focus', name: 'Lame Affûtée', desc: '25% de chance de coup critique (+50% dégâts).' },
    skills: [
      { name: 'Entaille', cd: 0, type: 'single', mult: 1.1, desc: 'Coup de katana.' },
      { name: 'Brise-Armure', cd: 2, type: 'single', mult: 1.45, debuff: { id: 'defBreak', dur: 2, chance: 0.8 }, desc: 'Dégâts + 80% Break Def.' },
      { name: 'Tempête de Lames', cd: 4, type: 'aoe', mult: 1.4, desc: 'Coupe tous les ennemis.' }
    ]
  },
  {
    id: 'solaris', name: 'Roi Slime Solaire', elem: 'fire', stars: 5, role: 'Bruiser / Boss',
    hp: 1180, atk: 162, def: 118, spd: 108,
    passive: { id: 'solar_burn', name: 'Couronne Ardent', desc: 'Gagne +15% ATK si ses PV sont au-dessus de 50%.' },
    skills: [
      { name: 'Rayon', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe solaire.' },
      { name: 'Couronne de Feu', cd: 3, type: 'allies', buff: { id: 'atkUp', dur: 2 }, atbBoost: 25, desc: 'Buff Atk + 25% ATB équipe.' },
      { name: 'Supernova', cd: 4, type: 'aoe', mult: 1.6, strip: true, desc: 'Strip + Dégâts solaires de zone.' }
    ]
  },
  {
    id: 'neant', name: 'Slime Empereur', elem: 'dark', stars: 5, role: 'DPS / Execution',
    hp: 1020, atk: 170, def: 100, spd: 114,
    passive: { id: 'reaper', name: 'Moisson du Néant', desc: 'Gagne +50% ATB quand il élimine un ennemi.' },
    skills: [
      { name: 'Éclair Sombre', cd: 0, type: 'single', mult: 1.15, desc: 'Frappe obscure.' },
      { name: 'Faille', cd: 2, type: 'single', mult: 1.65, debuff: { id: 'defBreak', dur: 2, chance: 1.0 }, desc: '100% Break Def + lourds dégâts.' },
      { name: 'Cataclysme', cd: 4, type: 'aoe', mult: 1.55, desc: 'Dégâts de zone dévastateurs.' }
    ]
  }
];
