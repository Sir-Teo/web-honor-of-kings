import {advanceTime} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {movementScale} from './movement.js'
import {bossMultiplier} from './river-rewards.js'
import {bootScale} from './boots.js'
import {open} from './nav.js'
import {controlLock} from './control.js'
import {shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
const executeText=seconds=>`Deal 16% of nearby enemy heroes’ missing HP as true damage. A kill cuts the cooldown to ${seconds}s.`
const teleportText=seconds=>`Select an allied minion, tower, ruin or crystal. Protect it for 2s, then arrive beside it. Cancel or cast within 30s of portal travel for a ${seconds}s cooldown.`
export const commonSkills={
  flash:{reach:400/movementScale,audio:true,name:'Flash',cd:120,description:'Blink a short distance. Drag to aim, or tap to use your Flash direction setting.'},
  smite:{timer:'smiteSpeed',duration:2,radius:7,audio:true,name:'Smite',cd:30,description:'Deal 1,500–2,200 true damage to a nearby monster or minion and stun non-bosses for 1s. Hunting Knife upgrades it to Smite Aura, which can also steal speed from heroes.'},
  heal:{radius:9,audio:true,name:'Heal',cd:120,description:'Restore 15% max health to yourself and nearby allied heroes. Gain 15% movement speed for 2 seconds.'},
  execute:{audio:true,name:'Execute',cd:60,reducedCd:6,radius:5,description:executeText(6)},
  sprint:{timer:'sprintUntil',duration:10,audio:true,name:'Sprint',cd:90,radius:2,description:'Clear slows. Gain 30% speed for 10s and halve new slows. Gain another 20% speed out of combat.'},
  stun:{audio:true,name:'Stun',cd:90,radius:5,description:'Stun nearby enemies for 0.75s and slow them for 1s.'},
  frenzy:{timer:'rageUntil',duration:7,audio:true,name:'Frenzy',cd:60,radius:2,description:'Gain 10% damage, 15% control resistance, 20% physical and 30% magical lifesteal for 7s.'},
  intimidate:{audio:true,name:'Intimidate',cd:90,radius:6,description:'Reduce nearby enemies’ damage by 25% and your damage taken by 20% for 4s.'},
  disrupt:{name:'Disrupt',cd:90,radius:10,description:'Silence a nearby enemy structure for 2–5s, or protect an allied one and double its attack speed for 4s.'},
  cleanse:{timer:'purifyUntil',duration:1.5,audio:true,name:'Purify',cd:120,description:'Clear debuffs and gain crowd control immunity for 1.5 seconds. Can be used while stunned.'},
  teleport:{name:'Teleport',cd:75,reducedCd:50,radius:0,description:teleportText(50)}
}
// Flash can cross a wall. Search only the landing cells, starting at
// maximum range and stepping back until the hero has room to land.
export function flashLanding(u,aim){
  const v=aim&&(aim.x||aim.y)?aim:u.face
  const length=Math.hypot(v.x,v.y)
  if(!length)return null
  const face={x:v.x/length,y:v.y/length}
  for(let d=commonSkills.flash.reach;d>=.5;d-=.25){
    const x=u.x+face.x*d,y=u.y+face.y*d
    if(open(x,y)&&Math.hypot(x-u.x,y-u.y)>.25)return {x,y,face}
  }
  return null
}

export const recommended=h=>h.lane==='Jungle'?'smite':h.lane==='Roaming'?'heal':'flash'

export function selectedSpell(hero,spells){
  const key=spells?.[hero.id]
  return typeof key==='string'&&Object.hasOwn(commonSkills,key)?key:recommended(hero)
}

const smiteHeroDamage=u=>200+15*(u.level-1)
export const smiteDamage=(u,target)=>target?.hero?smiteHeroDamage(u):
  u.jungle?1600+100*(u.level-1):1500+50*(u.level-1)

// A shortened cooldown is fixed at cast time, including a cancelled Teleport.
const scaledSeconds=(u,seconds)=>seconds*(u.boots===1423?1-.1*bootScale(u):1)
export function commonCooldown(u,t,reduced=false){
  const skill=commonSkills[u.common]
  const short=reduced||u.common==='teleport'&&u.portalUsedAt!=null&&advanceTime(u.portalUsedAt,30)>t
  return scaledSeconds(u,short?skill.reducedCd:skill.cd)
}

export function equippedSpell(u){
  const base=commonSkills[u.common]
  const spell=u.boots===1423?{...base,cd:+scaledSeconds(u,base.cd).toFixed(2)}:base
  if(spell!==base&&base.reducedCd){
    spell.reducedCd=+scaledSeconds(u,base.reducedCd).toFixed(2)
    spell.description=(u.common==='execute'?executeText:teleportText)(spell.reducedCd)
  }
  if(u.common!=='smite'||!u.jungle)return spell
  return {...spell,name:'Smite Aura',
    description:`Deal ${smiteDamage(u)} true damage to a monster or minion and stun non-bosses for 1s. Aim at a hero to deal ${smiteHeroDamage(u)} true damage and steal 30% movement speed for 2s. Tap prioritizes monsters.`}
}
export function healTargets(g,u){
  return g.heroes.filter(v=>v.hp>0&&v.team===u.team&&Math.hypot(v.x-u.x,v.y-u.y)<=commonSkills.heal.radius)
}
export function smiteTarget(g,u,aim){
  const range=commonSkills.smite.radius
  const distance=Math.min(range,aim?.distance??(aim?.fraction||0)*range)
  const x=u.x+(aim?.x||0)*distance,y=u.y+(aim?.y||0)*distance
  let best=null,score=Infinity
  // A live Smite button checks every draw. Filter in place and reuse
  // the range check's distance when choosing the nearest tap target.
  for(const v of g.units){
    if(aim?.smiteUnit&&aim.smiteUnit!==v)continue
    if(v.hero?!u.jungle:!v.buff&&v.kind!=='minion')continue
    const gap=enemyDistance(u,v,u,range,g.time)
    if(gap<0||g.damageBlocked(v,false))continue
    if((v.hero||aim?.smiteUnit)&&g.concealed(v,u.team))continue
    if(aim?.smiteUnit)return v
    // Keep a tap safe for securing monsters even when a hero dives the pit.
    const priority=v.buff?0:v.hero?(distance?0:20):40
    const cost=priority+(distance?Math.hypot(v.x-x,v.y-y):gap)
    if(cost<score){best=v;score=cost}
  }
  return best
}

function movingCast(u,t,flash=false){
  return u.lightningDash||u.dianMotion||u.excalibur||u.chargeDash||u.sweepDash||u.tempestDash||u.staffDash||u.strike||u.halberd||u.vault||u.oak&&!flash||u.star?.returnAt>t||
    // The rest of these leaps would carry the hero back from a Flash.
    flash&&(u.leap||u.tremor&&!u.tremor.landed)
}

// The training map shares Teleport's movement restrictions independently
// of which common skill the player equipped or its cooldown.
export function canTeleport(g,u){
  const t=g.time
  return g.winner===null&&u.hp>0&&!controlLock(u,t,'teleport')&&!(u.beam>t||movingCast(u,t)||
    u.teleport||g.portal.channel?.u===u||u.busy>t||u.chargingAt!=null||
    u.mechSpin||u.mechJump||u.claw||u.hurricane||u.hammerDash||u.quake||u.tremor||u.magma||u.rising>t||
    u.leap||u.windup||u.flight||u.nimbus)
}

export function canUseCommon(g,u){
  const t=g.time
  if(u.commonReady>t)return false
  if(u.common==='teleport')return canTeleport(g,u)
  if(g.winner!==null||u.hp<=0||movingCast(u,t,u.common==='flash'))return false
  return !controlLock(u,t,'common')&&(u.common==='cleanse'||!(u.beam>t))
}

const executeRate=.16
export const executeDamage=v=>executeRate*(v.max-v.hp)
export const frozenBonus=(u,v,t)=>u.hero?.id===152&&v.frozen>t&&u.ranks[1]?120+30*u.ranks[1]+.2*(u.magic||0):0
export const smiteThreshold=(u,v,t)=>smiteDamage(u,v)*bossMultiplier(u,v,t)+frozenBonus(u,v,t)
// Resolve the same tap or drag target as the cast. Keep hidden targets
// out of the button and reticle even when a blind cast could connect.
export function smitePreview(g,u,aim){
  if(u.common!=='smite'||!canUseCommon(g,u))return null
  const target=smiteTarget(g,u,aim)
  if(!target||g.concealed(target,u.team))return null
  const damage=smiteThreshold(u,target,g.time)
  const lethal=target.hero?target.hp+shieldTotal(target,g.time)<=damage&&
    !curtainReady(target,g.time)&&!sanctuaryReady(target,g.time):target.hp<=damage
  return {target,damage,lethal}
}
export {shieldTotal}

// Area damage may catch concealed units. Only expose visible recipients
// while aiming, without changing which units get hit on release.
export function areaTargets(g,u,preview=false){
  const key=u.common
  return g.enemies(u,commonSkills[key].radius).filter(v=>{
    if(v.kind==='tower'||v.kind==='base'||v.invulnerable>g.time)return false
    if(preview&&g.concealed(v,u.team))return false
    if(key==='execute')return !!v.hero&&v.hp<v.max
    if(key==='stun')return !v.boss&&!(v.indomitable>g.time)
    return key==='intimidate'
  })
}

export function disruptTarget(g,u){
  return g.defenses.filter(v=>v.hp>0&&Math.hypot(v.x-u.x,v.y-u.y)<=commonSkills.disrupt.radius)
    .sort((a,b)=>Math.hypot(a.x-u.x,a.y-u.y)-Math.hypot(b.x-u.x,b.y-u.y))[0]
}

export function disruptDuration(g,u,d){
  if(d.disruptUntil>g.time)return 1
  if(d.team===u.team)return 4
  return g.time<240?2:g.time<600?3.5:5
}

export function disruptHint(g,u){
  const d=disruptTarget(g,u)
  if(!d)return 'No structure in range'
  const action=d.team===u.team?'Fortify allied':'Disable enemy'
  return action+' '+(d.kind==='base'?'crystal':'tower')+' · '+disruptDuration(g,u,d)+'s'
}

// At the breakpoint, missing-HP damage plus any frozen bonus equals HP plus shields.
export function executeMarker(g,v,u=g.player){
  const t=g.time
  if(u.common!=='execute'||!v.hero||v.team===u.team||v.hp<=0||v.invulnerable>t||!canUseCommon(g,u)||g.concealed(v,u.team))return null
  const bonus=frozenBonus(u,v,t),shield=shieldTotal(v,t)
  const limit=(executeRate*v.max+bonus-shield)/(1+executeRate)
  if(limit<=0)return null
  const lethal=!curtainReady(v,t)&&!sanctuaryReady(v,t)&&v.hp<v.max&&executeDamage(v)+bonus>=v.hp+shield&&Math.hypot(u.x-v.x,u.y-v.y)<=commonSkills.execute.radius
  return {limit,lethal}
}
