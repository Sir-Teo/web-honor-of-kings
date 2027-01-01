import {devaraActions} from './assets/devara-actions.js'
import {angelaActions} from './assets/angela-actions.js'
import {gaoActions} from './assets/gao-actions.js'
import {kaizerActions} from './assets/kaizer-actions.js'
import {groundReach} from './ground-range.js'
import {heroSkillStats} from './assets/hero-skill-stats.js'
import {dajiActions} from './assets/daji-actions.js'
import {houYiActions} from './assets/hou-yi-actions.js'
import {lubanActions} from './assets/luban-actions.js'
import {wukongActions} from './assets/wukong-actions.js'
import {luBuActions} from './assets/lu-bu-actions.js'
import {iceShots,iceContact,winterInterval} from './zhaojun-timing.js'
import {beamClips} from './beam.js'
import {chosenCard,paintingUrl} from './card-art.js'
import {movingCasts} from './assets/hero-transitions.js'

const {air,stats:{airSlow}}=lubanActions
const {brand,tempest,warrior}=kaizerActions
const {cinders,beam}=angelaActions
const {sling}=gaoActions
const grenadeDelay=(lubanActions.grenade.release+lubanActions.grenade.flight)/1000

export const heroes=[
  {id:166,name:'Arthur',role:'Fighter',lane:'Clash Lane',
   skills:[['Valiant Charge','Gain 30% speed for 3s. Attack to dash and silence for 1.25s. Mark heroes for 5s to deal bonus magic damage and speed up nearby allies. Aim to dash when no enemies are close.'],['Whirling Strike','Orbit holy shields for 5s. Each nearby enemy can take a hit every 0.9s.'],['Might of Excalibur','Leap to an enemy hero within 6 units for 16–24% of their max HP as magic damage. Launch nearby foes for 0.5s and burn the ground for 5s.']]},
  {id:142,name:'Angela',role:'Mage',lane:'Mid Lane',
   skills:[['Scorching Barrage','Aim close to spread five fireballs or farther to focus them. They pierce minions and stop at heroes. Repeated hits on one target deal 30% damage.'],['Chaos Cinders',`After ${cinders.release/1000}s, fire an orb that stuns the first enemy for ${cinders.stun/1000}s. At impact or max range, a vortex drifts forward for ${cinders.duration/1000}s. Each pulse damages and slows enemies for ${cinders.slow.duration/1000}s. Pulses repeat every ${cinders.interval/1000}s.`],['Blazing Brilliance',`Gain a shield for ${beam.shield.duration/1000}s. While it holds, you are immune to control. After ${beam.start/1000}s, steer the beam for up to ${beam.duration/beam.interval} hits in ${beam.duration/1000}s. Recast after ${beam.cancel/1000}s to stop firing and move. You keep the remaining shield.`]]},
  {id:169,name:'Hou Yi',role:'Marksman',lane:'Farm Lane',
   skills:[['Arrow Volley',`Enhance shots for 4s. Three basic hits unlock triple arrows. With both active, hit up to ${houYiActions.volley.targets} extra foes in a ${houYiActions.volley.degrees}° arc for half damage.`],['Afterglow',`Reveal an area up to ${groundReach(169,1)} units away, then deal magic damage and slow enemies. Both effects are halved at the edge.`],['Burning Sun Arrow','Draw for 0.3s, then fire across the map. Stun the first hero hit for up to 3.5s based on distance and slow nearby enemies.']]},
  {id:105,name:'Lian Po',role:'Tank',lane:'Roaming',
   skills:[['Burst Ram','Dash forward and launch foes in your path for 0.5s. Every third basic attack deals extra damage.'],['Magma Slam','Gain a shield for 5s. Slow foes and pull in minions. Slam after 1s for nearly double damage at the center. Nearby enemies immediately reset Burst Ram.'],['Tremor Smash',`Leap up to ${groundReach(105,2)} units. Steer or use Burst Ram between blows. The first two slow, the last launches, and all three deal extra damage at the center.`]]},
  {id:538,name:'Ying',role:'Fighter',lane:'Jungle',
   skills:[['Moonslash','Strike twice in a line. The first hit launches enemies for 0.5s.'],['Cloudchaser','Hold for up to 3s. Damage and reach peak at 1.5s, movement speed at 2s. Release to dash and slow foes.'],['Starburn','After 0.5s, launch foes on both passes and stab 4 times. Recast early to spin or on return to sweep a 120° fan. Both leave fire for 3s.']]},
  {id:174,name:'Consort Yu',role:'Marksman',lane:'Farm Lane',
   skills:[['Oak Bolt','Charge and fire a piercing bolt. Each enemy hit reduces damage by 15%, down to 40%. Attack speed shortens the charge.'],['Protecting Winds','Clear slows, resist control for 0.25s and block physical damage for 2s. Gain attack and movement speed. Your next attack within 5s fires an extra bolt.'],['Vaulting Shot','Leap to a hero and stun them for 0.5s. Fire 1–6 bolts based on attack speed as you flip back. The flip grants 20–40% attack speed for 4s.']]},
  {id:167,name:'Wukong',role:'Assassin',lane:'Jungle',
   skills:[['Protective Shroud',`Gain ${wukongActions.shroud.rate/100}% movement speed for ${wukongActions.shroud.haste/1000}s and empower your attack immediately. Block a skill within ${wukongActions.shroud.block/1000}s to gain ${wukongActions.shroud.guard/1000}s immunity and a ${wukongActions.shroud.shield/1000}s shield.`],['Furious Advance',`Dash up to ${wukongActions.advance.distance/1000} map units. On hit, vault for ${wukongActions.advance.vault/1000}s and gain ${wukongActions.advance.rate/100}% speed, fading over ${wukongActions.advance.haste/1000}s. Attack or cast to land early. Your double deals 25–50% more to Overlords and Tyrants and executes minions and non-boss monsters below 15% HP.`],['Golden Cudgel',`After ${((wukongActions.slam.release+wukongActions.slam.delay)/1000).toFixed(2)}s, launch enemies within ${wukongActions.slam.radius/1000} map units for ${wukongActions.slam.launch/1000}s. Each enemy gets three marks for 6s. Each basic hit consumes one for bonus damage.`]]},
  {id:106,name:'Xiao Qiao',role:'Mage',lane:'Mid Lane',
   skills:[['Blossoming Fan','Throw a returning fan for 585–835 damage (+80% magic attack). Each further hit loses 20% of base power, down to 50%. Move to redirect it.'],['Honeysweet Breeze',`Place a whirlwind up to ${groundReach(106,1)} units away. Launch enemies for 1.5s and deal 300–500 damage (+50% magic attack).`],['Meteor Storm','Gain 25% speed for 6s. Meteors favor heroes and deal 400–600 damage (+100% magic attack). Up to 4 hits per enemy, half damage after the first.']]},
  {id:109,name:'Daji',role:'Mage',lane:'Mid Lane',
   skills:[['Soul Impact','Fire a piercing wave for 570–895 magic damage (+120% magic attack).'],['Strike a Pose',`Target an enemy within ${dajiActions.charm.reach/1000} units. Stun for ${dajiActions.charm.stun/1000}s and deal 285–460 magic damage (+66% magic attack).`],['Heartbreaker',`Cast within ${dajiActions.hearts.reach/1000} units of an enemy. Each of ${dajiActions.hearts.count} hearts picks a random enemy within ${dajiActions.hearts.radius/1000} units and deals 325–485 magic damage (+75% magic attack). Repeat hits deal half damage.`]]},
  {id:152,name:'Wang Zhaojun',role:'Mage',lane:'Mid Lane',
   skills:[['Shattered Ice',`Aim up to ${groundReach(152,0)} units away. After ${iceContact[0]}s, deal 350–700 magic damage (+50% magic attack). Reveal the area and enemies hit for 2s.`],['Frigid Prison',`Aim up to ${groundReach(152,1)} units away. After ${iceContact[1]}s, freeze enemies for 2.5s. Your hits against frozen targets deal 150–300 extra magic damage (+20% magic attack).`],['Winter Is Here',`Burst and refresh Frozen Heart. Place a storm up to ${groundReach(152,2)} units away. After ${iceContact[2]}s, the storm deals 200–400 magic damage (+35% magic attack) every ${winterInterval}s for 5s.`]]},
  {id:123,name:'Lu Bu',role:'Fighter',lane:'Clash Lane',
   skills:[['Impaling Thrust',`Sweep a ${luBuActions.slash.degrees}° arc after ${(luBuActions.slash.contact/1000).toFixed(2)}s. Move or Flash during windup to shift the arc without turning. Hit a hero to enchant for 8s. A miss ends the enchantment.`],['Souleater',`Slow enemies in a square ahead for ${luBuActions.soul.slow.duration/1000}s. Up to three souls grant a ${luBuActions.soul.shield.duration/1000}s shield. Each second, spend 25% of the remaining shield to heal for half the amount.`],['Tremble, Mortals',`Leap up to ${groundReach(123,2)} units. Resist control during windup and become untargetable in the air. Launch enemies for 1s on landing. Move or Flash to shift the sweep. Gain 150–300 defenses inside the ring. Enemies touching the edge take damage and slow for 2s.`]]},
  {id:112,name:'Luban No.7',role:'Marksman',lane:'Farm Lane',
   skills:[['Blowfish Grenade',`Lob a grenade up to ${groundReach(112,0)} units. It explodes after ${grenadeDelay}s, slows foes and reveals the area for 2s.`],['Shark Cannon','After 0.2s, push back enemies ahead and fire. The first hero hit detonates the rocket, dealing physical damage and 5–10% of missing health as magic damage.'],['Air Support',`Scout for ${air.duration/1000}s. Scan every ${air.scan/1000}s. Each enemy can be marked once per ${air.repeat/1000}s. Bombs land after ${air.delay/1000}s and slow enemies by ${airSlow.base/100}–${(airSlow.base+2*airSlow.growth)/100}% for ${airSlow.duration/1000}s.`]]},
  {id:114,name:'Liu Shan',role:'Tank',lane:'Roaming',
   skills:[['Overcharge!','Gain a shield and fading speed for 3s. Attack within 5.5s to leap and launch nearby enemies for 1s.'],['Robo Smash','Claw a rectangular area in front of you for 400–800 damage plus 100% physical attack. Stun enemies for 1s.'],['Take It for a Spin','Wind up for 0.6s, then spin for 3s. Deal damage every 0.5s and slow nearby enemies every second. You can still use your other skills.']]},
  {id:117,name:'Wuyan',role:'Fighter',lane:'Clash Lane',
   skills:[['Storm and Stress','Dash forward, even while spinning. Attack within 4s to deal bonus damage and slow nearby enemies by 25–50% for 2s.'],['Shock and Awe','Slam your hammer for 700–1,400 damage plus 200% bonus attack. The center deals 50% more.'],['Hurricane Hammer','Spin for 3.2s. Hit every 0.4s for 50% more damage at the edge. Gain up to 4 stacks of shielding and speed.']]},
  {id:153,name:'Gao Changgong',role:'Assassin',lane:'Jungle',
   skills:[['Split','Slash nearby enemies. A shadow strikes again, prioritizing the hero with the least HP.'],['Sling',`Pierce minions and stop at the first hero. Mark enemies for ${sling.duration/1000}s and slow them by ${sling.slow.base/100}%, fading over ${sling.slow.duration/1000}s. A basic attack, Split or Strike triggers a ${sling.stun/1000}s stun and heals you once. The mark explodes on expiry, dealing more damage to wounded enemies.`],['Strike','Leave stealth and dash through enemies, dealing physical damage.']]},
  {id:129,name:'Dian Wei',role:'Fighter',lane:'Jungle',
   skills:[['Holding On to Sanity','Gain 60% speed that fades over 3s. Your next attack cleaves at maximum Rage range, charging if needed.'],['Outburst','Stomp after 0.26s to slow enemies. Gain attack speed and healing for 3s. Missing halves both bonuses.'],['Leap of Fury','Target an enemy within 6 units. Step back, leap and strike ahead. Gain one Rage per hero hit. Landing a hit grants 5s of extra true damage equal to 2% of enemy max HP.']]},
  {id:184,name:'Cai Yan',role:'Support',lane:'Roaming',
   skills:[['Healing Hymn','Gain 40% movement speed and heal allies within 4 units every half second for 3s. Allied minions receive half the healing.'],['Earworm','Hold to preview the hit order. The note stuns for 0.75s and bounces within 6 units for up to six hits, twice per enemy. Repeat hits deal 25% damage and stun for 25% of the duration.'],['Tune of Tranquility','Every half second for 5s, heal the ally within 5 units with the lowest health percentage and boost both defenses. Can target yourself.']]},
  {id:118,name:'Sun Bin',role:'Support',lane:'Roaming',
   skills:[['Time Bomb','Attach a bomb to the first enemy hit. It explodes after 3s or on death or cleanse, slowing nearby enemies for 2s.'],['Time Flux','Speed up yourself and nearby allies for 2s, then restore 25–50% of damage each took. Passively reduces your cooldowns.'],['Time Lapse','Launch a bomb that slows and silences foes for 1s on impact or at maximum range. The field explodes again after 5s.']]},
  {id:193,name:'Kaizer',role:'Fighter',lane:'Clash Lane',
   skills:[['Vortex Brand',`Slow the first enemy by ${brand.first.base/100}% for ${brand.first.duration/1000}s. The blade can bounce to ${brand.hits-1} more enemies, slowing each for ${brand.repeat.duration/1000}s. Catch the blade to heal, gain attack and movement speed for ${brand.haste.duration/1000}s and refund ${brand.refund/100}% cooldown.`],['Blade Tempest',`Slash twice while advancing. The second hit launches enemies for ${tempest.launch/1000}s. Attack within ${tempest.window/1000}s to dash to a target, or forward if none are in range. Both slashes and the dash deal ${(tempest.isolated-10000)/100}% more damage when they hit only one enemy. Out of combat, move faster and recover ${tempest.recoveryRate/100}% HP and MP per second.`],['Invincible Warrior',`After ${warrior.transform/1000}s, deal magic damage and equip armor for ${warrior.duration/1000}s. Gain HP, attack, ${warrior.move/10} movement speed and damage block. Burn nearby enemies every ${warrior.interval/1000}s.`]]},
  {id:110,name:'Garuda',role:'Mage',lane:'Mid Lane',
   skills:[['Arrows of Gold',`Place a formation up to ${groundReach(110,0)} units away. After 0.8s, it strikes five times at 0.5s intervals and slows enemies.`],['Golden Winged Blessing','Damage nearby enemies. Gain a shield until broken or replaced and extra movement speed that fades over 3s.'],['Wings of Judgment','Open your wings, then fire 90 arrows over 4.5s with 20% more movement speed. Cast again to scatter the rest in 12 directions. Burst deals magic damage nearby. Enemies flee briefly and lose physical attack from equipment for 2s.']]},
  {id:537,name:'Devara',role:'Fighter',lane:'Clash Lane',
   skills:[['Thunderblaze','Dash through enemies and gain a shield. Basic skills empower your next attack.'],['Divine Judgment','Launch lightning that explodes and knocks enemies back. Closer enemies are pushed farther.'],['Millennium Echo','Fly over walls for 1.5s with control immunity. Five bolts strike '+devaraActions.echo.interval/1000+'s apart, granting shields and Resolve on hit. Land to damage nearby enemies. For 8s, attacks grant 2 Resolve. Ranged attacks chain lightning. Ordinary bolts hit on release.']]}
].map(hero=>{
  const rows=heroSkillStats.heroes[hero.id].slice(0,hero.skills.length)
  const skills=hero.skills.map(([name,description],i)=>[name,rows[i].cooldown/1000,description])
  const {hp,regen,atk,move,mana}=heroSkillStats.attributes[hero.id].base
  const {reach,ranged}=heroSkillStats.attacks[hero.id]
  return {...hero,hp,regen,atk,move,mana,range:reach/1000,ranged,skills,cost:rows.map(row=>row.cost),costStep:rows.map(row=>row.increase),
    cdStep:rows.map(row=>-row.change/1000)}
})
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
  if(id===112)return u.barrageUntil&&t+1e-8>=u.barrageUntil?0:(u.hits||0)%2
  if(id===152)return iceShots(u,t)%3===1?1:0
  if(id===537)return u.thunderUntil>t?u.thunderStep:0
  if(u.attackAt==null||u.swing<0||t+1e-8>=u.comboUntil)return 0
  return (u.swing+1)%count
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
