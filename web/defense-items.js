import {advanceTime} from './match-clock.js'
import {restore,applyImperil} from './kits.js'
import {itemHeal,tickItemHeal} from './item-healing.js'
import {controlDuration} from './boots.js'

export const defenseItems=[
  [1331,'Blazing Cape',2040,{armor:150,resist:150,health:1100},[1325,1323]],
  [1332,"Overlord's Platemail",2450,{armor:180,resist:90,health:1800},[1321,1325,1313]],
  [1333,'Ominous Premonition',2020,{armor:300,health:1200},[1325,1321]],
  [1334,'Eye of the Phoenix',2020,{armor:90,resist:180,health:1350},[1323,1321]],
  [1335,'Succubus Cloak',2020,{resist:300,health:1100},[1323,1321]],
  [1336,'Glacial Buckler',2040,{cdr:20,armor:240,health:600},[1324,1325]],
  [1338,'Cuirass of Savagery',2050,{attack:35,armor:210,health:900},[1122,1325]],
  [1347,'Longnight Guardian',2020,{armor:90,resist:180,health:900,swift:7.5},[1323,13211,1312]],
  [1337,"Sage's Sanctuary",2280,{cdr:5,armor:150,resist:150,health:900}]
]
const iceArmor='Gain 10% resistance. Hard control grants a 10% max HP shield for 5s. Cooldown 15s.'
const iceNote='Ice Armor · '+iceArmor+' '
const bloodNote='Trade 30% of current HP over 4s for a shield worth '
export const defenseEffects={
  1328:bloodNote+'40% max HP. Cooldown 75s.',
  1350:bloodNote+'50% max HP. Deal 4% max HP as magic damage nearby each second, capped at 200 against monsters. Cooldown 75s.',
  1341:iceArmor,1351:iceArmor
}
export const defenseNotes={
  1327:'Countersiege · For 3s reflect 35% of damage taken as true damage. Reflection falls to half at long range. Cooldown 75s.',
  13310:'Savagery · After a skill, your next basic hit within 5s deals 210–420 extra physical damage in an area and slows by 15–30% for 0.5s, halved for ranged heroes. Cooldown 1.2s.',
  1353:'Firstlight · Hitting a hero shields you and the nearby ally with the lowest HP for 250–500 plus 4% max HP for 3s. Gain 50% more alone. Cooldown 10s melee or 12.5s ranged.',
  1534:'Devastating Blow · Hits deal 7% max HP to minions and monsters, restoring half the damage dealt. Divine Power deals 3.5% max HP to heroes and towers. Ranged damage halved. Separate 2s cooldowns.',
  1328:'Apoplexy · Basic attacks add 1.5% max HP as physical damage, increased by 25–50% below half HP. Blood Fury · '+defenseEffects[1328],
  1350:'Apoplexy · Basic attacks add 1.5% max HP as physical damage, increased by 37.5–75% below half HP. Blood Fury · '+defenseEffects[1350],
  1341:iceNote+'Impact · Slow enemies within 450 by 30–60%. After 0.75s, deal 100–200 magic damage and freeze for 0.75s. Cooldown 75s.',
  1351:iceNote+'Impact · Slow enemies within 600 by 90%. After 0.75s, deal 100–200 magic damage and freeze for 0.75s. Cooldown 75s.',
  1349:'Upgrade component · Available at 20:00 or from the second revival of Sage’s Sanctuary.',
  1331:'Conflagration · Burn nearby foes for 1.5% of your max HP each second, doubled against monsters and minions. Cut healing by 35% for 2.5s.',
  1332:'Fated · Gain 4% max HP. Restore 0.5% max HP per second, doubled after 3s without taking hero or tower damage.',
  1333:'Cold Steel · Slow attackers by 7.5–15% and reduce attack speed by 20–40% for 2.5s. Each attacker has a 3s cooldown.',
  1334:'Bloodline · Gain 5% more healing per 10% missing HP.',
  1335:'Mist Veil · Every 15s, shield against 400–800 magic damage plus 7% bonus HP. Gain armor equal to 15% of bonus magic defense.',
  1336:'Frost Shock · Lose 10% of current HP in one hit to blast nearby enemies for 130–260 magic damage. Slow by 15–30% and reduce attack speed by 15% for 2s. Cooldown 2s.',
  1337:'Revive · Return where you fell after 2s with 2,000–3,000 HP. Cooldown 150s. Two revives per match, shared across copies.',
  1338:'Fearless · Hits grant 1% damage and movement speed for 3s, twice as much from heroes. Stacks up to 10 times.',
  1347:'Guardian · Lose over 30% max HP in 3s to heal 320 + 8% max HP over 3s. Cooldown 7s.'
}

export function equipDefense(u,ids,total){
  const gear=new Set(ids.filter(id=>defenseNotes[id]))
  u.defenseItems=gear.size?gear:null
  u.iceArmor=gear.has(1341)||gear.has(1351)
  if(gear.has(1335))total.armor=(total.armor||0)+Math.round(total.resist*.15)
  else u.veil=0
  if(!gear.has(1331))u.capeAt=null
  if(!gear.has(1338))u.fearlessUntil=0
  if(!gear.has(1347)){u.guardHits=null;u.guardHeal=null}
}

export function resetDefense(u){
  u.lightUntil=u.counterUntil=u.traceUntil=u.traceBreak=u.traceRegen=u.tempestUntil=u.scarSlow=0
  u.lightSource=u.recentLoss=null
  u.guardHits=u.guardHeal=u.capeAt=null
  if(u.impactField)u.impactField.warning.duration=0
  u.bloodConversion=u.impactField=null
  u.bloodUntil=u.furyShield=u.iceUntil=u.iceBarrier=u.impactSlow=0
  u.fearlessUntil=u.coldUntil=u.shockUntil=u.imperil=u.veil=0
  u.imperilItem=null
}
const scale=u=>1+(u.level-1)/14
export const fearless=(u,t)=>u.fearlessUntil>t?u.fearless*.01:0
export const armorSlow=(u,t)=>Math.max(u.coldUntil>t?u.coldRate:0,u.shockUntil>t?u.shockRate:0)
export const attackSlow=(u,t)=>Math.max(u.coldUntil>t?u.coldAttack:0,u.shockUntil>t?.15:0)
const units=(g,u,r)=>g.enemies(u,r).filter(e=>e.kind!=='tower'&&e.kind!=='base')

// A magic hit may arrive in the same tick as the barrier refresh, before
// the defender's own update. Use the same capacity for contact detection.
export function veilBeforeHit(u,t){
  return u.defenseItems?.has(1335)&&!(u.veilReady>t)?
    Math.round(400*scale(u)+.07*(u.bonus.health||0)):u.veil
}

export const veilCooldown=15
export function refreshVeil(u,t){
  if(u.defenseItems?.has(1335)&&!(u.veilReady>t)){
    u.veil=veilBeforeHit(u,t)
    u.veilReady=advanceTime(t,veilCooldown)
  }
}

export function defenseHit(g,u,attacker,lost){
  const t=g.time,gear=u.defenseItems
  if(attacker.hero||attacker.kind==='tower')u.plateHit=t
  if(!gear)return
  if(gear.has(1338)){
    u.fearless=Math.min(10,(u.fearlessUntil>t?u.fearless:0)+(attacker.hero?2:1))
    u.fearlessUntil=advanceTime(t,3)
  }
  if(gear.has(1333)&&attacker.hero&&!(attacker.indomitable>t)){
    const ready=u.steelReady??=new WeakMap()
    if(!(ready.get(attacker)>t)){
      ready.set(attacker,advanceTime(t,3))
      attacker.coldUntil=advanceTime(t,2.5*controlDuration(attacker,t))
      attacker.coldRate=.075*scale(u)
      attacker.coldAttack=.2*scale(u)
    }
  }
  if(gear.has(1336)&&lost>=.1*(u.hp+lost)&&!(u.shockReady>t)){
    u.shockReady=advanceTime(t,2)
    // Resolve after the incoming hit. Two bucklers cannot recurse.
    g.later(u,0,()=>{
      const radius=5
      g.effect('frost',u,u,'#8addff',.8,radius).frostItem='shock'
      for(const e of units(g,u,radius)){
        if(!(e.indomitable>g.time)){
          e.shockUntil=advanceTime(g.time,2*controlDuration(e,g.time))
          e.shockRate=.15*scale(u)
        }
        g.hurt(u,e,130*scale(u),true,false,true,'Frost Shock')
      }
    })
  }
  if(gear.has(1347))guardianHit(u,t,lost)
}

export function guardianHit(u,t,lost){
  if(!(u.guardReady>t)){
    const hits=u.guardHits??=[],since=advanceTime(t,-3)
    while(hits.length&&hits[0].at<since)hits.shift()
    hits.push({at:t,lost})
    if(hits.reduce((sum,h)=>sum+h.lost,0)>u.max*.3){
      u.guardHits=null
      u.guardReady=advanceTime(t,7)
      u.guardHeal=itemHeal(t,3,320+.08*u.max)
    }
  }
}

export function defenseTick(g,u,dt){
  const t=g.time,gear=u.defenseItems
  refreshVeil(u,t)
  if(gear.has(1332))restore(g,u,dt*u.max*(u.plateHit>advanceTime(t,-3)?.005:.01),null,false)
  if(u.guardHeal)u.guardHeal=tickItemHeal(g,u,u.guardHeal,dt)
  if(gear.has(1331)){
    u.capeAt??=t-dt+1
    if(t+1e-8<u.capeAt)return
    u.capeAt+=1
    const nearby=units(g,u,3.75)
    if(nearby.length)g.effect('ring',u,u,'#ff9842',.35,3.75)
    for(const e of nearby){
      if(e.invulnerable>t)continue
      applyImperil(e,t,1331)
      g.hurt(u,e,u.max*(e.hero?.015:.03),true,false,true,'Conflagration')
    }
  }
}
