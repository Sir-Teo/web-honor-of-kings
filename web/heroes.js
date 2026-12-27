import {lubanActions} from './assets/luban-actions.js'
import {wukongActions} from './assets/wukong-actions.js'
import {luBuActions} from './assets/lu-bu-actions.js'
import {iceContact,winterInterval} from './zhaojun-timing.js'
import {beamClips} from './beam.js'
import {movementScale} from './movement.js'
import {chosenCard,paintingUrl} from './card-art.js'
import {movingCasts} from './assets/hero-transitions.js'

// Published basic attack distances use the same units as a second of
// walking. Barrages and empowered attacks apply their own reach in Match.
const grenadeDelay=(lubanActions.grenade.release+lubanActions.grenade.flight)/1000
const marksmanRange=825/movementScale
const casterRange=650/movementScale

export const heroes=[
  {id:166,cdStep:[0.6, 0.6, 7],mana:0,cost:[0, 0, 0],name:'Arthur',role:'Fighter',lane:'Clash Lane',hp:3628,regen:55,atk:175,move:385,range:3.2,
   skills:[['Valiant Charge',8,'Gain 30% speed for 3s. Attack to dash and silence for 1.25s. Mark heroes for 5s to deal bonus magic damage and speed up nearby allies. Aim to dash when no enemies are close.'],['Whirling Strike',12,'Orbit holy shields for 5s. Each nearby enemy can take a hit every 0.9s.'],['Might of Excalibur',42,'Leap to an enemy hero for 16–24% of their max HP as magic damage. Launch nearby foes for 0.5s and burn the ground for 5s.']]},
  {id:142,cdStep:[0.2, 0.4, 2.5],mana:640,cost:[40, 60, 90],name:'Angela',role:'Mage',lane:'Mid Lane',hp:3328,regen:47,atk:172,move:360,range:casterRange,
   skills:[['Scorching Barrage',5,'Aim close to spread five fireballs or farther to focus them. They pierce minions and stop at heroes. Repeated hits on one target deal 30% damage.'],['Chaos Cinders',10,'Stun the first enemy hit for 1s. On impact or at max range, create a vortex that drifts forward for 3s. It damages and slows every 0.5s, even after defeat.'],['Blazing Brilliance',25,'After 0.3s, steer with the mouse or joystick for up to 12 hits in 3s. Recast after 0.5s to move. The remaining shield still blocks control effects.']]},
  {id:169,cdStep:[0, 0.3, 5],mana:600,cost:[50, 40, 130],name:'Hou Yi',role:'Marksman',lane:'Farm Lane',hp:3362,regen:41,atk:166,move:370,range:marksmanRange,
   skills:[['Arrow Volley',10,'Enhance shots for 4s. Three basic hits unlock triple arrows. While both effects last, hit two more foes ahead for half damage.'],['Afterglow',7,'Reveal an area, then deal magic damage and slow enemies. The outer edge has half the effect.'],['Burning Sun Arrow',45,'Draw for 0.3s, then fire across the map. Stun the first hero hit for up to 3.5s based on distance and slow nearby enemies.']]},
  {id:105,cdStep:[0.4, 0.4, 5],mana:0,cost:[0, 0, 0],name:'Lian Po',role:'Tank',lane:'Roaming',hp:3675,regen:78,atk:198,move:375,range:3.2,
   skills:[['Burst Ram',10,'Dash forward and launch foes in your path for 0.5s. Every third basic attack deals extra damage.'],['Magma Slam',10,'Gain a shield for 5s. Slow foes and pull in minions. Slam after 1s for up to double damage at the center. Nearby enemies immediately reset Burst Ram.'],['Tremor Smash',50,'Steer between blows. Hit the center for extra damage. The first two slow enemies and the last launches them. Burst Ram can reposition you mid-combo.']]},
  {id:538,cdStep:[0.4, 0.4, 4],mana:580,cost:[40, 40, 80],name:'Ying',role:'Fighter',lane:'Jungle',hp:3394,regen:49,atk:173,move:380,range:4,
   skills:[['Moonslash',10,'Strike twice in a line. The first hit launches enemies for 0.5s.'],['Cloudchaser',10,'Hold to build speed and double damage. Release to dash and slow foes. Dash automatically at 3s.'],['Starburn',40,'After 0.5s, launch foes on both passes and stab 4 times. Recast early to spin or on return to sweep a 120° fan. Both leave fire for 3s.']]},
  {id:174,cdStep:[0.3, 0.5, 2.5],mana:600,cost:[40, 80, 100],name:'Consort Yu',role:'Marksman',lane:'Farm Lane',hp:3234,regen:36,atk:167,move:370,range:marksmanRange,
   skills:[['Oak Bolt',6.5,'Charge and fire a piercing bolt. Each enemy hit reduces damage by 15%, down to 40%. Attack speed shortens the charge.'],['Protecting Winds',12.5,'Clear slows, resist control for 0.25s and block physical damage for 2s. Gain attack and movement speed. Your next attack within 5s fires an extra bolt.'],['Vaulting Shot',25,'Leap to a hero and stun them for 0.5s. Fire 1–6 bolts based on attack speed as you flip back. Landing grants 20% attack speed for 4s.']]},
  {id:167,cdStep:[0.4, 0.2, 5],mana:560,cost:[65, 45, 100],name:'Wukong',role:'Assassin',lane:'Jungle',hp:3334,regen:50,atk:173,move:385,range:3.2,
   skills:[['Protective Shroud',12,`Gain 40% movement speed for ${wukongActions.shroud.haste/1000}s and empower your attack immediately. Block a skill within ${wukongActions.shroud.block/1000}s to gain 0.2s immunity and a ${wukongActions.shroud.shield/1000}s shield.`],['Furious Advance',6,`Dash up to ${wukongActions.advance.distance/1000} map units. On contact, leave a double and vault for ${wukongActions.advance.vault/1000}s. Attack or cast to land early. Executes minions and non-boss monsters below 15% HP.`],['Golden Cudgel',40,`After ${((wukongActions.slam.release+wukongActions.slam.delay)/1000).toFixed(2)}s, launch enemies within ${wukongActions.slam.radius/1000} map units for 1s. Your next three attacks against each marked enemy deal bonus damage for 6s.`]]},
  {id:106,cdStep:[.2,.4,3.5],mana:640,cost:[30,70,120],name:'Xiao Qiao',role:'Mage',lane:'Mid Lane',hp:3200,regen:44,atk:163,move:365,range:casterRange,
   skills:[['Blossoming Fan',5,'Throw a returning fan for 585–835 damage (+80% magic attack). Each further hit loses 20% of base power, down to 50%. Move to redirect it.'],['Honeysweet Breeze',10,'Launch enemies in a whirlwind for 1.5s and deal 300–500 damage (+50% magic attack).'],['Meteor Storm',35,'Gain 25% speed for 6s. Meteors favor heroes and deal 400–600 damage (+100% magic attack). Up to 4 hits per enemy, half damage after the first.']]},
  {id:109,cdStep:[.2,.4,1.5],mana:640,cost:[40,70,120],name:'Daji',role:'Mage',lane:'Mid Lane',hp:3295,regen:46,atk:172,move:360,range:casterRange,
   skills:[['Soul Impact',5,'Fire a piercing wave for 570–895 magic damage (+120% magic attack).'],['Strike a Pose',10,'Send a heart that stuns for 1.5s and deals 285–460 magic damage (+66% magic attack).'],['Heartbreaker',15,'Fire 5 hearts at random nearby enemies for 325–485 magic damage (+75% magic attack) each. Repeat hits deal half damage.']]},
  {id:152,cdStep:[.2,.4,4],mana:640,cost:[30,60,100],name:'Wang Zhaojun',role:'Mage',lane:'Mid Lane',hp:3206,regen:44,atk:166,move:365,range:casterRange,
   skills:[['Shattered Ice',5,`After ${iceContact[0]}s, deal 350–700 magic damage (+50% magic attack). Reveal the area and enemies hit for 2s.`],['Frigid Prison',9,`After ${iceContact[1]}s, freeze for 2.5s. Your hits against frozen targets deal 150–300 extra magic damage (+20% magic attack).`],['Winter Is Here',40,`Burst and refresh Frozen Heart. After ${iceContact[2]}s, the storm deals 200–400 magic damage (+35% magic attack) every ${winterInterval}s for 5s.`]]},
  {id:123,cdStep:[0,.3,5],mana:0,cost:[0,0,0],name:'Lu Bu',role:'Fighter',lane:'Clash Lane',hp:3587,regen:54,atk:182,move:380,range:4,
   skills:[['Impaling Thrust',5,`Sweep a ${luBuActions.slash.degrees}° arc after ${(luBuActions.slash.contact/1000).toFixed(2)}s. Move or Flash during windup to shift the arc without turning. Hit a hero to enchant for 8s. A miss ends the enchantment.`],['Souleater',8.5,'Slow enemies in a square ahead for 3s. Gain a shield for up to three souls. Each second, convert 25% of the remaining shield into health at half value.'],['Tremble, Mortals',50,'Resist control during windup. Become untargetable in the air. Launch enemies for 1s on landing. Move or Flash to shift the sweep. Gain 150–300 defenses inside the ring. Enemies touching the edge take damage and slow for 2s.']]},
  {id:112,cdStep:[.3,.6,7.5],mana:600,cost:[40,70,80],name:'Luban No.7',role:'Marksman',lane:'Farm Lane',hp:3366,regen:42,atk:174,move:370,range:marksmanRange,
   skills:[['Blowfish Grenade',7.5,'Lob a grenade that explodes after '+grenadeDelay+'s. It slows foes and reveals the area for 2s.'],['Shark Cannon',12,'After 0.2s, push back enemies ahead and fire. The first hero hit detonates the rocket, dealing physical damage and 5–10% of missing health as magic damage.'],['Air Support',35,'Scout a moving area for 14s. Bombs land on enemy positions, slowing targets by 25–35% for 1s.']]},
  {id:114,cdStep:[.4,.3,5],mana:600,cost:[50,40,100],name:'Liu Shan',role:'Tank',lane:'Roaming',hp:3539,regen:84,atk:180,move:375,range:3.4,
   skills:[['Overcharge!',9,'Gain a shield and fading speed for 3s. Attack within 5.5s to leap and launch nearby enemies for 1s.'],['Robo Smash',7.5,'Claw a rectangular area in front of you for 400–800 damage plus 100% physical attack. Stun enemies for 1s.'],['Take It for a Spin',40,'Wind up for 0.6s, then spin for 3s. Deal damage every 0.5s and slow nearby enemies every second. You can still use your other skills.']]},
  {id:117,cdStep:[.2,.3,5],mana:580,cost:[30,40,70],name:'Wuyan',role:'Fighter',lane:'Clash Lane',hp:3582,regen:48,atk:178,move:380,range:3.5,
   skills:[['Storm and Stress',5,'Dash forward, even while spinning. Attack within 4s to deal bonus damage and slow nearby enemies by 25–50% for 2s.'],['Shock and Awe',7,'Slam your hammer for 700–1,400 damage plus 200% bonus attack. The center deals 50% more.'],['Hurricane Hammer',40,'Spin for 3.2s. Hit every 0.4s for 50% more damage at the edge. Gain up to 4 stacks of shielding and speed.']]},
  {id:153,cdStep:[.2,.3,2.5],mana:560,cost:[30,60,80],name:'Gao Changgong',role:'Assassin',lane:'Jungle',hp:3340,regen:52,atk:173,move:390,range:3.3,
   skills:[['Split',5,'Slash nearby enemies. A shadow strikes again, prioritizing the hero with the least HP.'],['Sling',8,'Pierce minions up to the first hero. Slow for 2s and mark for 3s. Hit again to stun for 1s and heal. Marks explode based on missing HP.'],['Strike',24,'Leave stealth and dash through enemies, dealing physical damage.']]},
  {id:129,cdStep:[.3,.4,5],mana:580,cost:[50,40,90],name:'Dian Wei',role:'Fighter',lane:'Jungle',hp:3475,regen:52,atk:171,move:385,range:3.2,
   skills:[['Holding On to Sanity',8,'Gain 60% speed that fades over 3s. Your next attack cleaves at maximum Rage range, charging if needed.'],['Outburst',7,'Stomp after 0.26s to slow enemies. Gain attack speed and healing for 3s. Missing halves both bonuses.'],['Leap of Fury',30,'Step back, leap and strike ahead. Gain one Rage per hero hit. Landing a hit grants 5s of extra true damage equal to 2% of enemy max HP.']]},
  {id:184,cdStep:[.6,.4,6],mana:620,cost:[75,50,120],name:'Cai Yan',role:'Support',lane:'Roaming',hp:3314,regen:38,atk:167,move:365,range:casterRange,
   skills:[['Healing Hymn',15,'Gain 40% movement speed and heal allies within 4 units every half second for 3s. Allied minions receive half the healing.'],['Earworm',10,'Hold to preview the hit order. The note stuns for 0.75s and bounces within 6 units for up to six hits, twice per enemy. Repeat hits deal 25% damage and stun for 25% of the duration.'],['Tune of Tranquility',60,'Every half second for 5s, heal the ally within 5 units with the lowest health percentage and boost both defenses. Can target yourself.']]},
  {id:118,cdStep:[.3,.5,5],mana:620,cost:[40,55,100],name:'Sun Bin',role:'Support',lane:'Roaming',hp:3348,regen:45,atk:177,move:360,range:casterRange,
   skills:[['Time Bomb',7.5,'Attach a bomb to the first enemy hit. It explodes after 3s or on death or cleanse, slowing nearby enemies for 2s.'],['Time Flux',12.5,'Speed up yourself and nearby allies for 2s, then restore 25–50% of damage each took. Passively reduces your cooldowns.'],['Time Lapse',45,'Launch a bomb that slows and silences foes for 1s on impact or at maximum range. The field explodes again after 5s.']]},
  {id:193,cdStep:[.4,.2,5],mana:580,cost:[40,35,120],name:'Kaizer',role:'Fighter',lane:'Clash Lane',hp:3476,regen:44,atk:178,move:385,range:3.5,
   skills:[['Vortex Brand',9,'Slow up to four enemies. Catch the returning blade to heal, gain attack and movement speed for 3s and refund 30% cooldown.'],['Blade Tempest',6,'Step forward twice and slash. The second hit launches enemies for 1s. Attack within 5s to dash to a target. With none in range, tap Attack to dash forward. Out of combat, move faster and recover 1% HP and MP per second.'],['Invincible Warrior',60,'After 1 second, equip armor for 8 seconds to gain health, attack, speed and damage block. Burn nearby enemies.']]},
  {id:110,cdStep:[.3,.4,3.5],mana:640,cost:[60,40,100],name:'Garuda',role:'Mage',lane:'Mid Lane',hp:3270,regen:44,atk:167,move:360,range:casterRange,
   skills:[['Arrows of Gold',8.5,'After 0.8s, strike five times at 0.5s intervals and slow enemies in the formation.'],['Golden Winged Blessing',10,'Gain a shield and a burst of speed while damaging nearby enemies.'],['Wings of Judgment',35,'Open your wings, then fire 90 arrows over 4.5s with 20% more movement speed. Cast again to scatter the rest in 12 directions. Nearby enemies flee briefly and lose physical attack from equipment for 2s.']]},
  {id:537,cdStep:[.3,.3,6],mana:0,cost:[0,0,0],name:'Devara',role:'Fighter',lane:'Clash Lane',hp:3376,regen:50,atk:172,move:370,range:8,
   skills:[['Thunderblaze',8,'Dash through enemies and gain a shield. Basic skills empower your next attack.'],['Divine Judgment',8,'Launch lightning that explodes and knocks enemies back. Closer enemies are pushed farther.'],['Millennium Echo',60,'Fly over walls for 1.5s with control immunity. Five bolts grant shields and Resolve on hit. Land to damage nearby enemies. For 8s, attacks grant 2 Resolve and ranged attacks chain lightning.']]}
]
export function draftPool(random=Math.random){
  const pool=heroes.slice()
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1))
    const h=pool[i];pool[i]=pool[j];pool[j]=h
  }
  return pool
}
export function teamFor(pick,pool=heroes){
  const roster=new Map([[pick.lane,pick]])
  for(const h of pool)if(h.id!==pick.id&&!roster.has(h.lane))roster.set(h.lane,h)
  return [...roster.values()]
}
// Six heroes also have full-height loading art at the original URL.
const paintedCards=new Set([105,142,166,169,174,538])
export const art=h=>'./assets/'+(paintedCards.has(h.id)?'heads/':'')+h.id+'.png'
export function matchTeams(pick,pool){
  const allies=teamFor(pick,pool)
  const opponents=pool.filter(h=>!allies.some(a=>a.id===h.id))
  return [allies,teamFor(opponents.find(h=>h.lane==='Farm Lane'),opponents)]
}

// Exchange heroes in place. The lane belongs to the slot, including bench
// slots, so unrelated picks and the order of both teams stay unchanged.
function exchange(pool,a,b){
  if(!a||!b||a===b)return pool
  const place=(hero,lane)=>{
    if(hero.lane===lane)return hero
    const original=heroes.find(h=>h.id===hero.id)
    return original.lane===lane?original:{...original,lane}
  }
  return pool.map(h=>h===a?place(b,a.lane):h===b?place(a,b.lane):h)
}

export function replaceBot(pick,pool,team,lane,id){
  const current=matchTeams(pick,pool)[team]?.find(h=>h.lane===lane)
  if(current?.id===pick.id||id===pick.id)return pool
  return exchange(pool,current,pool.find(h=>h.id===id))
}

export function swapBotLanes(pick,pool,team,from,to){
  const side=matchTeams(pick,pool)[team]
  const a=side?.find(h=>h.lane===from),b=side?.find(h=>h.lane===to)
  if(a?.id===pick.id||b?.id===pick.id)return pool
  return exchange(pool,a,b)
}

// Keep the circular minimap icons separate from the taller loading portraits.
export const cardArt=h=>cardPreview(h,chosenCard(h.id))
export function cardPreview(h,card){
  if(card)return paintingUrl(card)
  if(h.id===110||h.id===537)return './assets/'+h.id+'-card.png'
  return paintedCards.has(h.id)?'./assets/'+h.id+'.png':null
}
// Atk2 has a separate combat meaning for Hou Yi and Devara. Lian Po
// switches to a separate heavy clip on every third landed strike.
const mechClips=['Spell1_idle','Spell1_run','Spell1_atk']
export const thunderClips=Array.from({length:8},(_,i)=>'Atk'+(i+1))
export function basicAttacks(id){
  if(id===537)return thunderClips
  if(id===169)return ['Atk1']
  if(id===152)return ['Atk1','Atk2']
  // The hammer slam uses Atk3. Atk4 carries the ordinary attack event.
  if(id===117)return ['Atk1','Atk2','Atk4']
  return id===166?['Atk1','Atk2']:['Atk1','Atk2','Atk3']
}
// Keep special strikes out of the ordinary combo rotation.
export const criticalClips=new Set([117,118,123,184,193])
// Luban reserves his third clip for barrage. Zhaojun's third hit
// replaces a shot without consuming the next ordinary pose.
export function nextSwing(u,t,sequence=basicAttacks(u.hero.id)){
  const id=u.hero.id,count=sequence.length
  if(id===112)return (u.hits||0)%2
  if(id===152&&u.hits)return (u.hits-Math.floor(u.hits/3))%count
  return u.attackAt!=null&&t-u.attackAt<2?(u.swing+1)%count:0
}
export function attackClips(id){
  if(id===117||id===152)return ['Atk1','Atk2','Atk3','Atk4']
  const base=basicAttacks(id)
  if(id===169)return [...base,'Atk2']
  if(id===105)return [...base,'Atk1_Suit','Atk_Suit']
  if(criticalClips.has(id)||id===174)return [...base,'Atk4']
  return base
}
export const action=(h,i)=>h.id===114&&i===0?'Spell1_start':h.id===167&&i===1?'Spell2_1':[110,123,142].includes(h.id)&&i===2?'Spell3_1':h.id===105&&i>0?'Spell'+(i+1)+'_Suit':'Spell'+(i+1)

const followUps={
  110:{2:['Spell3_2','Spell3_3']},
  114:{0:mechClips},
  117:{0:['Atk3']},
  123:{2:['Spell3_2']},
  142:{2:[...Array(beamClips.length-2).fill('Spell3_2'),'Spell3_3']},
  166:{0:['Spell1_Idle']},
  167:{1:['Spell2_2']},
  169:{0:['Atk2']},
  537:{1:['Spell2_1']}
}
export function previewClips(hero,slot,suit=false){
  if(hero.id===129&&slot===0)return ['Run2','Spell1']
  if(hero.id===193&&slot===1)return suit?['Spell2_Suit','Spell2_1_Suit']:['Spell2','Spell2_1']
  if(hero.id===153&&slot===2)return ['Spell3_1','Spell3_2']
  if(hero.id===538&&slot===1)return ['Spell2_1','Spell2_2']
  if(hero.id===538&&slot===2)return ['Spell3','Spell3_1','Spell3_2']
  const name=action(hero,slot)
  const standing=movingCasts[hero.id]?.[name]?.[0]??name
  return [standing+(suit?'_Suit':''),...(followUps[hero.id]?.[slot]||[])]
}


// Reuse APK effects where dedicated skill icons are unavailable.
const arthurIcons=['arthur-charge','skills/166-1','arthur-seal']
const kaizerIcons=['blade','arc','burst']
export const dajiEffects=['soul-blast','charm','heart']
export function skillImage(h,i,form){
  if(form?.icon)return form.icon
  if(h.id===106&&i===0)return 'assets/blossoming-fan.png'
  if(h.id===166)return 'assets/'+arthurIcons[i]+'.png'
  if(h.id===193)return 'assets/kaizer-'+kaizerIcons[i]+'.png'
  if(h.id===109)return 'assets/'+dajiEffects[i]+'.png'
  return 'assets/skills/'+h.id+'-'+i+'.png'
}
export function skillIcon(h,i,form){
  return `<img src="${skillImage(h,i,form)}" alt="">`
}
