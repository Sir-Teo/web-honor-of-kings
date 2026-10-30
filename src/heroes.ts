/** Official names, art, and qualitative skill behavior: CAMP DOM snapshots in
 * public/reference/official-heroes/global-hero-facts.json (2026-10-27).
 * HP, physical attack and base cooldowns now use verified APK field units.
 * Remaining numbers and effective gameplay/rank formulas remain uncalibrated.
 */
import { NATIVE_HERO_MOVEMENT } from './native-movement-profile';
import { NATIVE_BASELINE } from './native-baseline';
import { NATIVE_HERO_ENERGY } from './native-hero-energy';
import { nativeSkillEnergyCost } from './native-skill-energy';

export type HeroId = 'arthur' | 'angela' | 'hou-yi';
export type SkillKind = 'valiant-charge' | 'whirling-strike' | 'excalibur' | 'scorching-barrage' | 'chaos-cinder' | 'blazing-brilliance' | 'arrow-volley' | 'afterglow' | 'burning-sun-arrow';
export interface SkillDefinition {
  name: string; icon: string; description: string; cooldown: number; mana: number; range: number; kind: SkillKind;
  numericalStatus: 'uncalibrated' | 'partial-source-values'; nativeSkillId?: number;
}
export interface HeroDefinition {
  id: HeroId; officialId: number; name: string; chineseName: string; title: string; role: string; lane: string;
  difficulty: number; color: string; accent: string; health: number; mana: number; /** Native raw movement speed; effective modifiers remain separate. */ speed: number; attack: number;
  attackRange: number; lore: string; portrait: string; render: string; splash: string;
  passive: { name: string; description: string; icon: string };
  skills: [SkillDefinition, SkillDefinition, SkillDefinition]; numericalStatus: 'uncalibrated' | 'partial-source-values'; source: string; resourceEvidence?: string;
}
const art = (id: HeroId, suffix: string) => `/assets/heroes/${id}-${suffix}`;
const skill = (id: HeroId, index: number, name: string, description: string, kind: SkillKind, range: number): SkillDefinition => {
  const native = NATIVE_BASELINE[id].skills[index - 1];
  return { name, description, kind, icon: art(id, `skill-${index}.png`), cooldown: native.cooldownSeconds, mana: nativeSkillEnergyCost(native.id, 1), range, nativeSkillId: native.id, numericalStatus: 'partial-source-values' };
};
export const HEROES: HeroDefinition[] = [
  {
    id: 'arthur', officialId: 166, name: 'Arthur', chineseName: '亚瑟', title: 'Clash Lane · Fighter', role: 'Fighter', lane: 'Clash Lane', difficulty: 1,
    color: '#e6ba57', accent: '#fff0b5', health: NATIVE_BASELINE.arthur.health, mana: NATIVE_HERO_ENERGY.heroes['166'].rawFields.iEnergy, speed: NATIVE_HERO_MOVEMENT.arthur.baseSpeedRaw, attack: NATIVE_BASELINE.arthur.attack, attackRange: 115,
    lore: 'Leader of the Knights of the Round Table, from Eventide Cathedral.',
    portrait: art('arthur', 'portrait-mobile.jpg'), render: art('arthur', 'render.png'), splash: art('arthur', 'splash.jpg'), numericalStatus: 'partial-source-values',
    source: 'https://camp.honorofkings.com/h5/hero-detail/index.html?lang=en&from=official&heroId=166',
    resourceEvidence: 'No MP bar in official global skill demonstration; China official page corroborates zero costs. The APK166 skill rows also retain zero energy cost; effective battle overrides remain unverified.',
    passive: { name: 'Holy Vanguard', description: 'Recovers Health every second. Health recovered is increased if his Movement Speed has been reduced.', icon: art('arthur', 'skill-0.png') },
    skills: [
      skill('arthur', 1, 'Valiant Charge', 'Gains Movement Speed and enhances his next Basic Attack to dash to the enemy in front, then damage and silence them.', 'valiant-charge', 300),
      skill('arthur', 2, 'Whirling Strike', 'Deals damage every second to enemies within range.', 'whirling-strike', 175),
      skill('arthur', 3, 'Might of Excalibur', 'Leaps to the target, damaging and launching them.', 'excalibur', 350),
    ],
  },
  {
    id: 'angela', officialId: 142, name: 'Angela', chineseName: '安琪拉', title: 'Mid Lane · Mage', role: 'Mage', lane: 'Mid Lane', difficulty: 2,
    color: '#ec714d', accent: '#ffe2b2', health: NATIVE_BASELINE.angela.health, mana: NATIVE_HERO_ENERGY.heroes['142'].rawFields.iEnergy, speed: NATIVE_HERO_MOVEMENT.angela.baseSpeedRaw, attack: NATIVE_BASELINE.angela.attack, attackRange: 355,
    lore: 'An enigmatic mage from Eventide Cathedral who wields sorcery.',
    portrait: art('angela', 'portrait-mobile.jpg'), render: art('angela', 'render.png'), splash: art('angela', 'splash.jpg'), numericalStatus: 'partial-source-values',
    source: 'https://camp.honorofkings.com/h5/hero-detail/index.html?lang=en&from=official&heroId=142',
    passive: { name: 'Flame Incantation', description: 'Hitting enemies with skills increases Movement Speed and damage.', icon: art('angela', 'skill-0.png') },
    skills: [
      skill('angela', 1, 'Scorching Barrage', 'Unleashes multiple fireballs, dealing multi-phase damage.', 'scorching-barrage', 620),
      skill('angela', 2, 'Chaos Cinder', 'Fires a large fireball in the target direction, dealing damage and inflicting stun and slow.', 'chaos-cinder', 560),
      skill('angela', 3, 'Blazing Brilliance', 'Channels a blazing beam in the target direction, dealing damage over time. Also gains a shield and crowd control immunity.', 'blazing-brilliance', 620),
    ],
  },
  {
    id: 'hou-yi', officialId: 169, name: 'Hou Yi', chineseName: '后羿', title: 'Farm Lane · Marksman', role: 'Marksman', lane: 'Farm Lane', difficulty: 2,
    color: '#e8c66e', accent: '#fff3bb', health: NATIVE_BASELINE['hou-yi'].health, mana: NATIVE_HERO_ENERGY.heroes['169'].rawFields.iEnergy, speed: NATIVE_HERO_MOVEMENT['hou-yi'].baseSpeedRaw, attack: NATIVE_BASELINE['hou-yi'].attack, attackRange: 410,
    lore: 'The Sun Tower’s enforcer, a marksman whose power grows with sustained attacks.',
    portrait: art('hou-yi', 'portrait-mobile.jpg'), render: art('hou-yi', 'render.png'), splash: art('hou-yi', 'splash.jpg'), numericalStatus: 'partial-source-values',
    source: 'https://camp.honorofkings.com/h5/hero-detail/index.html?lang=en&from=official&heroId=169',
    passive: { name: 'Chastising Shot', description: 'Each Basic Attack hit increases Attack Speed. When the effect is fully stacked, he shoots several shots with each Basic Attack.', icon: art('hou-yi', 'skill-0.png') },
    skills: [
      skill('hou-yi', 1, 'Arrow Volley', 'Increases Basic Attack damage and shoots extra arrows to hit multiple enemies.', 'arrow-volley', 410),
      skill('hou-yi', 2, 'Afterglow', 'Inflicts area damage and slow.', 'afterglow', 560),
      skill('hou-yi', 3, 'Burning Sun Arrow', 'Shoots a long-range explosive arrow that stuns the target on hit, dealing area damage and inflicting slow.', 'burning-sun-arrow', 3000),
    ],
  },
];
export function getHero(id: HeroId): HeroDefinition { return HEROES.find((hero) => hero.id === id) ?? HEROES[0]; }

/** Original native property-UI baseline. Items and effective battle overrides
 * remain separate; do not call these values a completed battle simulation. */
export function getHeroLevelBaseline(id: HeroId, level: number) {
  const native = NATIVE_BASELINE[id];
  const soulLevel = Math.max(1, Math.min(15, Math.trunc(level))), count = soulLevel - 1;
  const energy = NATIVE_HERO_ENERGY.heroes[native.id].rawFields;
  const energyLevel = energy.iEnergyGrowthLevelMax !== 0 && soulLevel > energy.iEnergyGrowthLevelMax ? energy.iEnergyGrowthLevelMax : soulLevel;
  return { health: native.health + Math.trunc(native.healthGrowthRaw * count / 10000),
    attack: native.attack + Math.trunc(native.attackGrowthRaw * count / 10000),
    physicalDefense: native.physicalDefense + Math.trunc(native.physicalDefenseGrowthRaw * count / 10000),
    magicalDefense: native.magicalDefense + Math.trunc(native.magicalDefenseGrowthRaw * count / 10000),
    mana: energy.iEnergy + Math.trunc(energy.iEnergyGrowth * (energyLevel - 1) / 10000) };
}
