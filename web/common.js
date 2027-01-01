import {zhaojunActions} from './assets/zhaojun-actions.js'
import {magicDamage} from './effect-values.js'
import {advanceTime} from './match-clock.js'
import {enemyDistance,objectiveMonster,targetable} from './targeting.js'
import {commonActions} from './assets/common-actions.js'
import {bossMultiplier} from './river-rewards.js'
import {bootScale} from './boots.js'
import {open,clearLine} from './nav.js'
import {canPetrify,iceArmorGrant,visibleIceAbsorption} from './contact-control.js'
import {controlLock} from './control.js'
import {dist,shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
const executeText=seconds=>`Deal 16% of nearby enemy heroes’ missing HP as true damage. A kill cuts the cooldown to ${seconds}s.`
const teleportText=seconds=>`Select an allied minion, tower, ruin or crystal. Protect it for 2s, then arrive beside it. Cancel or cast within 30s of portal travel for a ${seconds}s cooldown.`
export const commonSkills={
  flash:{reach:commonActions.flash.reach/1000,arrival:commonActions.flash.arrival/1000,audio:true,name:'Flash',cd:120,description:'Blink a short distance. Drag to aim, or tap to use your Flash direction setting.'},
  smite:{timer:'smiteSpeed',duration:2,radius:7,audio:true,name:'Smite',cd:30,description:'Deal 1,500–2,200 true damage to a nearby monster or minion and stun non-bosses for 1s. Hunting Knife upgrades it to Smite Aura, which can also steal speed from heroes.'},
  heal:{radius:commonActions.heal.radius/1000,audio:true,name:'Heal',cd:120,description:'Restore 15% max health to yourself and nearby allied heroes. Gain 15% movement speed for 2 seconds.'},
  execute:{audio:true,name:'Execute',cd:60,reducedCd:6,radius:commonActions.execute.radius/1000,description:executeText(6)},
  sprint:{timer:'sprintUntil',duration:10,audio:true,name:'Sprint',cd:90,radius:2,description:'Clear slows. Gain 30% speed for 10s and halve new slows. Gain another 20% speed out of combat.'},
  stun:{audio:true,name:'Stun',cd:90,radius:commonActions.stun.radius/1000,duration:.75,slow:1,description:'Stun nearby enemies for 0.75s and slow them for 1s.'},
  frenzy:{timer:'rageUntil',duration:7,audio:true,name:'Frenzy',cd:60,radius:2,description:'Gain 10% damage, 15% control resistance, 20% physical and 30% magical lifesteal for 7s.'},
  intimidate:{audio:true,name:'Intimidate',cd:90,radius:commonActions.intimidate.radius/1000,duration:commonActions.intimidate.active/1000,repeat:5,penalty:.25,
    description:'Take 20% less damage for 4s. Enemies caught in your moving circle deal 25% less damage until it ends. A repeat cast within 5s reduces the penalty to 12.5%.'},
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

// A Smart Flash correction may turn the shot, but it must preserve
// travel distance and the side of the wall chosen by the direct ray.
export function flashTurn(u,landing,v){
  const point=flashLanding(u,v)
  if(point&&Math.abs(dist(u,point)-dist(u,landing))<1e-8&&clearLine(landing,point))return point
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
export const healAmount=u=>.15*u.max
export function healTargets(g,u){
  return g.heroes.filter(v=>v.hp>0&&v.team===u.team&&Math.hypot(v.x-u.x,v.y-u.y)<=commonSkills.heal.radius)
}
export function smiteTarget(g,u,aim){
  const range=commonSkills.smite.radius
  const distance=Math.min(range,aim?.distance??(aim?.fraction||0)*range)
  const x=u.x+(aim?.x||0)*distance,y=u.y+(aim?.y||0)*distance
  // Honor a deliberate monster lock inside Smite range. Read it without
  // clearing a stale lock while the HUD is forecasting the next tap.
  const lock=!distance&&!aim?.smiteUnit&&u===g.player&&!g.botPlayer&&g.input?.lock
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
    if(lock?.target===v&&lock.life===v.life&&objectiveMonster(v)&&g.canLock(v,lock.source))return v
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
    u.teleport||g.portal.channel?.u===u||u.busy>t||u.chargingAt!=null||u.volley||
    u.mechSpin||u.mechJump||u.claw||u.hurricane||u.hammerDash||u.quake||u.tremor||u.magma||u.rising>t||
    u.leap||u.windup||u.flight||u.nimbus)
}

// Share cast restrictions with the action bar. Teleport has its own picker
// and extra movement restrictions. Keep cooldown feedback ahead of a dash.
export function commonActionLock(u,t){
  const reason=controlLock(u,t,'common')
  if(reason||u.common==='teleport'||u.commonReady>t)return reason
  if(u.beam>t&&u.common!=='cleanse')return 'Channeling'
  return movingCast(u,t,u.common==='flash')?'Skill in progress':''
}

export function canUseCommon(g,u){
  const t=g.time
  if(u.commonReady>t)return false
  if(u.common==='teleport')return canTeleport(g,u)
  if(g.winner!==null||u.hp<=0)return false
  return !commonActionLock(u,t)
}

const executeRate=.16
export const executeDamage=v=>executeRate*(v.max-v.hp)
export const prisonBonus=(rank,ap)=>magicDamage(zhaojunActions.prison.bonus,rank,ap)
export const frozenBonus=(u,v,t)=>u.hero?.id===152&&v.frozen>t&&u.ranks[1]?prisonBonus(u.ranks[1]-1,u.magic||0):0
export const smiteThreshold=(u,v,t)=>smiteDamage(u,v)*bossMultiplier(u,v,t)+frozenBonus(u,v,t)

// True damage bypasses magic-only shields. Destiny clamps the hit
// before Sanctuary can trigger. Neither protection earns a kill refund.
function resolveHit(target,damage,t,shield){
  const absorbed=Math.min(damage,shield)
  const left=target.hp-(damage-absorbed)
  let remaining=Math.max(0,left),protection
  if(left<=0){
    if(curtainReady(target,t)){
      remaining=1
      protection='Destiny'
    }else if(sanctuaryReady(target,t))protection='Revive'
  }else if(absorbed===damage)protection='Shielded'
  return {target,damage,shield,absorbed,remaining,protection,lethal:!remaining&&!protection}
}

// Only spend an Ice Armor grant when control precedes this hit. Other
// barriers already on the bar are consumed in Match.hurt's layer order.
function heroHit(u,target,damage,t){
  const shield=shieldTotal(target,t)
  const grant=iceArmorGrant(target,t)
  if(!(grant&&canPetrify(u,target,t)))return resolveHit(target,damage,t,shield)
  const previous=target.iceUntil>t?target.iceBarrier:0
  const total=shield+grant-previous
  const hit=resolveHit(target,damage,t,total)
  hit.iceGrant=grant
  hit.visibleAbsorbed=visibleIceAbsorption(target,t,grant,damage,hit.absorbed)
  hit.withoutIce=resolveHit(target,damage,t,shield)
  return hit
}

export function hitOutcome(hit){
  if(hit.withoutIce&&!hit.lethal){
    const other=hit.withoutIce
    if(other.lethal)return 'KO possible'
    if(other.protection!==hit.protection)return hitOutcome(other)+' / '+(hit.protection||Math.ceil(hit.remaining)+' HP')
    if(!hit.protection&&Math.ceil(other.remaining)!==Math.ceil(hit.remaining))
      return Math.ceil(other.remaining)+'–'+Math.ceil(hit.remaining)+' HP'
  }
  if(hit.protection)return hit.protection
  return hit.lethal?'KO':Math.ceil(hit.remaining)+' HP left'
}

// Resolve the same tap or drag target as the cast. Keep hidden targets
// out of the button and reticle even when a blind cast could connect.
export function smitePreview(g,u,aim){
  if(u.common!=='smite'||!canUseCommon(g,u))return null
  const target=smiteTarget(g,u,aim)
  if(!target||g.concealed(target,u.team))return null
  const damage=smiteThreshold(u,target,g.time)
  return target.hero?heroHit(u,target,damage,g.time):{target,damage,lethal:target.hp<=damage}
}
export {shieldTotal}

export function areaImmune(key,v,t){
  return v.invulnerable>t||key==='stun'&&(v.boss||v.indomitable>t)
}

// Area damage may catch concealed units. Only expose visible recipients
// while aiming, without changing which units get hit on release.
export function areaTargets(g,u,preview=false,key=u.common){
  return g.enemies(u,commonSkills[key].radius).filter(v=>{
    if(v.kind==='tower'||v.kind==='base'||areaImmune(key,v,g.time))return false
    if(preview&&g.concealed(v,u.team))return false
    if(key==='execute')return !!v.hero&&v.hp<v.max
    return key==='stun'||key==='intimidate'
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

// The bar's breakpoint is useful outside cast range. Only an injured,
// visible hero inside the actual circle can light the button or get a label.
export function executePreview(g,v,u=g.player){
  const t=g.time
  if(u.common!=='execute'||!v.hero||v.team===u.team||!targetable(v,t)||v.invulnerable>t||
    !canUseCommon(g,u)||g.concealed(v,u.team))return null
  const inRange=v.hp<v.max&&Math.hypot(u.x-v.x,u.y-v.y)<=commonSkills.execute.radius
  if(g.damageBlocked(v,false)){
    return {target:v,inRange,damage:0,absorbed:0,remaining:v.hp,lethal:false,protection:'Guarded',limit:0}
  }
  const bonus=frozenBonus(u,v,t)
  const damage=executeDamage(v)+bonus,hit=heroHit(u,v,damage,t)
  hit.inRange=inRange
  hit.limit=(executeRate*v.max+bonus-hit.shield)/(1+executeRate)
  hit.lethal=inRange&&hit.lethal
  if(hit.withoutIce)hit.withoutIce.lethal=inRange&&hit.withoutIce.lethal
  return hit
}

export function executeMarker(g,v,u=g.player){
  const hit=executePreview(g,v,u)
  return hit?.limit>0?hit:null
}

export function executeTargets(g,u=g.player){
  const hits=[]
  for(const v of g.heroes){
    if(v.team===u.team||v.hp>=v.max)continue
    const hit=executePreview(g,v,u)
    if(hit?.inRange)hits.push(hit)
  }
  return hits
}
