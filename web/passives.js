import {angelaActions} from './assets/angela-actions.js'
import {kaizerActions} from './assets/kaizer-actions.js'
import {lubanActions} from './assets/luban-actions.js'
import {wukongActions} from './assets/wukong-actions.js'

// Shared by the library, team draft and pause menu. Describe the behavior
// of the browser simulation, including its own timings and stacking rules.
export const passives={
  166:['Holy Vanguard','Heal every 2s. Healing doubles while slowed or stunned. Bonus health increases the amount restored.'],
  142:['Flame Incantation',`Skill hits add Burning to the target and give you ${angelaActions.burning.speed/100}% movement speed per stack. Each Burning stack adds damage to your next skill hits. Both effects stack up to ${angelaActions.burning.limit} times and last ${angelaActions.burning.duration/1000}s.`],
  169:['Chastising Shot','Basic hits build attack speed. At 3 stacks, each attack fires three arrows for 20% more total damage.'],
  105:["Warrior's Soul",'Resist control while casting. Battle Spirit reduces damage by up to 20% and grants 30% attack speed at full charge. It heals you outside combat.'],
  538:['Spear Will – Sweeping Fire','Each cast adds a stack and resets the 5s timer. Tap Attack, even without a target, to spend all stacks and cut both basic skill cooldowns by 1.5s.'],
  174:['Blessing of the Dryads','Basic attacks have a 25% chance to fire an extra bolt. It slows enemies for 2s by 10–20.08% per stack, up to 2 stacks.'],
  167:['The Great Sage',`Attack within ${wukongActions.staff.window/1000}s of a skill to leap to your target and deal 475–615 extra physical damage. Start with 20% critical chance and 150% critical damage. Tap Recall twice to fly home on a Nimbus Cloud.`],
  106:['Encouraging Thoughts','Hitting an enemy with a skill grants 25% movement speed for 2s. Keep moving between casts.'],
  109:['Captivate','Each skill hit lowers magic defense by 36–72 for 3s, based on your level. Stacks up to 3 times.'],
  152:['Frozen Heart','Refresh your shield after 5s out of combat. It chills physical attackers and bursts for magic damage when broken. Chain three attacks less than 5s apart to fire three icicles. Chill from skills, icicles and bursts reduces movement speed by 25% and attack speed by 25–53% with level. Both fade over 2s.'],
  123:['Bloodthirsty Ancestry','Gain 35% physical pierce. Hit a hero with a sweep to turn the blade red for 8s. Attacks and skills then deal true damage. Basic hits restore 80–160 HP plus 1.3% extra health. Item damage stays unchanged.'],
  112:['Suppressive Fire',`Chain four attacks less than ${lubanActions.chainWindow/1000}s apart or cast a skill. Attack within ${lubanActions.barrageWindow/1000}s to fire three piercing shots. Moving or casting interrupts the barrage. Each shot deals 70–140 damage plus 4.5% of a hero’s max HP, with another 1% per 100 bonus physical attack.`],
  114:['Magnetic Barrier','Damaging a structure with a skill restores 280–672 health based on level. Control skills disable structures for 1.2s.'],
  117:['Petrifying Strike','Hits have a 50% chance to petrify an enemy hero for 0.75s. Each hero can be petrified once every 8s. Every 3s, gain a shield for 300–600 plus 8% bonus health.'],
  153:['Secret Skill – Rush','Move 15–30% faster toward nearby visible enemy heroes. The bonus grows with your level.'],
  129:['Mounting Rage','All skills cleanse control. Gain 2 Rage per hard control and 1 per slow. Each stack adds 15–29 attack and 0.35 range for 6s, up to 6 stacks.'],
  184:["Can't Touch This",'Losing HP to a hit grants a fading speed boost for 2s. Heal after 1s and again after 2s. Triggers once every 10s.'],
  118:['Hourglass of Time','Casting a skill grants 65–130 movement speed for 2s, based on your level.'],
  193:['Demon Soul',`Basic attacks and Blade Tempest deal ${(kaizerActions.tempest.isolated-10000)/100}% more damage when they hit only one enemy.`],
  110:['Keen Feathers','Basic attacks pierce enemies in a line and deal magic damage. They deal half damage to structures.'],
  537:['Wish of the Living','Fast punches grant Resolve. Spend 6 to reuse a basic skill on cooldown. Basic skills empower your next attack to hit an area and heal you once. At range, the wave lingers for 0.3s and deals 75% damage to other targets without on-hit effects.']
}

export function passiveIcon(h){
  return `<img src="assets/skills/${h.id}-passive.png" alt="">`
}
