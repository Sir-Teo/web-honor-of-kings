import {fork} from './unit.js'
import {attackBoundary} from './attack-limits.js'
import {skillCost} from './skill-mana.js'
import {shape,indicatorSlot,targetedLeap} from './aim.js'
import {controlLock} from './control.js'
import {basicReady} from './attack-speed.js'
import {targetable} from './targeting.js'
import {advanceTime,impactTime} from './match-clock.js'
import {dist} from './kits.js'
import {startCountersiege} from './countersiege.js'
import {bloodFury,startImpact,impactDelay} from './defensive-actives.js'
import {endRecall,staffReach,slamRadius,approachDelay,approachDuration,vaultReach,leapPoint,vaultPath} from './wukong.js'
import {chargeRange} from './dian-wei.js'
import {dashGuide,directionalDash} from './dash.js'
import {lapseReach} from './time-aim.js'
import {volleyRecovery,volleyReach} from './garuda-motion.js'
import {barrageShape} from './luban.js'
import {timeBomb} from './projectiles.js'
import {splitRadius,slingReach,strikeFront,strikeWidth} from './gao-motion.js'
import {coversStrike} from './strike-shapes.js'
import {whirl} from './arthur-timing.js'
import {chargeReach} from './arthur.js'
import {brandReach,blastRadius} from './kaizer-motion.js'
import {tempestDrill,tempestPlan} from './tempest-contacts.js'
import {tempestReach} from './kaizer.js'
import {starburn,starMode,sweep,moonslash,chase} from './ying-timing.js'
import {spearCount,spearForms} from './ying.js'
import {dashDuration} from './devara-motion.js'
import {magmaRadius} from './lian-po-timing.js'
import {stompRadius} from './dian-motion.js'

export const castInterval=6
// Early, middle and late recasts all leave time for Burst to finish
// before the six-second repeat. The last arrow would fire at 5.3s.
export const burstDelays=[volleyRecovery,3,5]

// The dash can hand off to a skill on landing, before basic attacks recover.
export const moonFollow={value:'moon',name:'Moonslash',delay:impactTime(0,chase.travel)}

// Spin on the first tick at the tip, or Sweep on the landing tick.
export const starEndings=[
  {value:'full',name:'Full',delay:0},
  {value:'spin',name:'Spin',delay:impactTime(0,starburn.out)},
  {value:'sweep',name:'Sweep',delay:impactTime(0,starburn.duration)}
]

export const drillItems=[1341,1351,1350,1327]
const drillItem=i=>drillItems.includes(i)

export function castAim(hero,i){
  if(drillItem(i))return i===1327?'counter':i===1350?'phantom':'impact'
  if(indicatorSlot(hero.id)===i||targetedLeap(hero.id,i)||hero.id===109&&i===2)return 'target'
  return shape(hero,i).kind==='self'?'self':'aim'
}

// Only measure stationary attacks. A dash can change the separation
// before the follow-up, and a self-buff's visual radius is not its reach.
export function drillRange(g,i,attack,ending){
  const [p,u]=g.heroes,id=u.hero.id
  let reach,action
  if(castAim(u.hero,i)==='target'){
    reach=shape(u.hero,i).reach
    action='Cast'
  }else if(id===123&&i===0){
    reach=shape(u.hero,i).reach
    action='Impaling Thrust'
  }else if(id===538&&i===0){
    reach=moonslash.hi
    action='Moonslash'
  }else if(id===538&&i===2&&ending==='sweep'){
    // Sweep fires from the original spot after the return.
    reach=sweep.radius
    action='Sweep'
  }else if(id===110&&i===2){
    reach=volleyReach
    action='Volley'
  }else if(id===110&&attack&&i===1){
    reach=g.attackReach(u)
    action='Feather'
  }else if(id===112&&attack&&!drillItem(i)){
    reach=barrageShape.reach
    action='Strafe'
  }else if(id===105&&i===1){
    reach=magmaRadius
    action='Magma Slam'
  }else if(id===166&&i===1){
    reach=whirl.radius
    action='Whirl'
  }else if(id===193&&i===0){
    reach=brandReach(u,g.time,advanceTime(g.time,1))
    action='Direct hit'
  }else if(id===193&&i===2){
    reach=blastRadius
    action='Armor blast'
  }else if(id===184&&i===1){
    reach=shape(u.hero,i).reach
    action='Direct hit'
  }else if(id===118&&i!==1){
    reach=i===2?lapseReach:timeBomb.reach
    action=i===2?'Time Lapse':'Time Bomb'
  }else if(id===153&&i===0){
    reach=splitRadius
    action='Split'
  }else if(id===153&&i===1){
    reach=slingReach
    action='Sling'
  }else if(id===129&&i===1){
    reach=stompRadius
    action='Stomp'
  }else if(id===167&&i===2&&!attack){
    reach=slamRadius
    action='Cudgel'
  }else if(attack&&(id===129&&i===0||id===167&&(i===0||i===2))){
    reach=id===129?chargeRange(u):staffReach
    action=id===129?'Cleave':'Staff'
  }else return
  if(g.concealed(u,p.team))return
  const gap=dist(p,u)-reach
  return {action,reach,closer:gap>1e-8?Math.ceil(gap*10-1e-8)/10:0}
}

function aimAt(u,target,distance=dist(u,target)){
  return distance?{x:(target.x-u.x)/distance,y:(target.y-u.y)/distance,distance}:{...u.face,distance}
}

// Assume both heroes stay put until release. A short dash can overshoot
// the player, so measuring just the starting distance can give bad advice.
export function drillLanding(g,i,attack,moon=false){
  const [p,u]=g.heroes,id=u.hero.id,t=advanceTime(g.time,1)
  const chain=moon&&id===538&&i===1&&u.ranks[0]>0
  if(!directionalDash(u,i,g.time)||!attack&&!chain&&id!==153&&id!==167&&id!==193||id===538&&i===2||
     g.concealed(u,p.team)||g.concealed(p,u.team))return
  // Starting a drill cancels a held Cloudchaser.
  const caster=u.chargingAt==null?u:Object.assign(fork(u),{chargingAt:null})
  const aim=aimAt(u,p),path=id===167?vaultPath(g,u,aim,{start:t,viewer:p}):dashGuide(g,caster,i,aim,true)
  let end=path?.end??u
  if(path?.victim){
    // Staff cancels a vault on the first playable tick. The leap has
    // already moved a fraction of a step by the time Attack is checked.
    const delay=approachDelay+approachDuration*path.approach/vaultReach
    const leap={...path.contact,v:aim,start:t+delay}
    end=leapPoint(leap,path.at)
  }
  const tempest=id===193&&tempestPlan(g,t,u,aim,path)
  if(tempest?.stop)end=tempest.stop.point
  const gap=dist(p,end)
  let reach=g.attackReach(u,t)
  if(id===537){
    const at=advanceTime(t,dashDuration)
    reach=g.attackReach(Object.assign(fork(u),{thunderHit:Infinity}),at)
  }
  if(id===117)reach=g.attackReach(Object.assign(fork(u),{hammer:Infinity}),t)
  if(id===166)reach=chargeReach
  if(id===167)reach=staffReach
  if(id===193)reach=tempestReach
  const form=id===538&&spearForms[Math.min(3,spearCount(u,t)+(chain?2:1))]
  if(form)reach=form.reach
  const result={gap,reach,inRange:gap<=attackBoundary(reach)}
  if(chain){
    result.moon=gap<=moonslash.hi+1e-8
    result.form=form.name
  }
  if(id===167)result.advance=path.victim===p?(path.at-t).toFixed(2)+'s':path.victim?'blocked':'miss'
  if(id===193)result.tempest=tempestDrill(tempest,t,p,aim)
  if(path?.sweep){
    const {origin,v,left}=path.sweep
    result.strike=coversStrike({lo:0,hi:left+strikeFront,width:strikeWidth},origin,v,p)
  }
  return result
}

export function idleOpponent(g){
  const enemy=g.heroes[1]
  delete g.practice.patrol
  g.practice.ai=false
  if(enemy.recall)endRecall(enemy)
  enemy.chargingAt=null
  enemy.route=null
  enemy.moving=false
}

export function startEnemyCast(g,i,repeat=false,fixed=false,attack=false,recast=false,burstDelay=volleyRecovery){
  if(!g.practice||g.winner!==null||!Number.isInteger(i)||i<0||i>2&&!drillItem(i))return false
  const [p,u]=g.heroes
  if(!p.hp||!u.hp||!drillItem(i)&&!u.ranks[i])return false
  idleOpponent(g)
  const kind=castAim(u.hero,i)
  const point=kind==='aim'&&fixed?{x:p.x,y:p.y}:null
  const burst=recast===true&&i===2&&u.hero.id===110
  g.practice.enemyCast={i,repeat,kind,point,attack,burst,at:advanceTime(g.time,1),life:u.life,playerLife:p.life}
  if(i===2&&u.hero.id===538){
    const ending=starEndings.find(e=>e.value===recast)
    if(ending?.delay)g.practice.enemyCast.ending=ending
  }
  if(i===1&&u.hero.id===538&&recast===moonFollow.value&&u.ranks[0])g.practice.enemyCast.ending=moonFollow
  if(burst)g.practice.enemyCast.burstDelay=burstDelays.includes(burstDelay)?burstDelay:volleyRecovery
  return true
}

function attempt(g,u,p,{i,point,kind}){
  if(drillItem(i)){
    // Borrow the cast only. Leave equipment, stats and shared cooldowns
    // untouched so that the drill works with every enemy loadout.
    const active=kind==='counter'?u.counterUntil>g.time:kind==='phantom'?u.phantomUntil>g.time||u.bloodConversion:u.impactField
    if(active||u.teleport||g.portal.channel?.u===u)return 'Enemy busy'
    if(controlLock(u,g.time,'item',i))return 'Enemy interrupted'
    endRecall(u)
    if(kind==='counter')startCountersiege(g,u)
    else if(kind==='phantom')bloodFury(g,u,true)
    else startImpact(g,u,i===1351)
    return
  }
  const target=point||p
  if(!point&&kind!=='self'&&g.concealed(p,u.team))return 'Out of sight'
  const distance=dist(u,target)
  const aim=kind==='self'?null:aimAt(u,target,distance)
  if(kind==='target'){
    if(distance>shape(u.hero,i).reach)return 'Out of range'
    if(p.invulnerable>g.time)return 'Target unavailable'
    // A soldier must not inherit a failed leap or charm.
    if(!(u.hero.id===109&&i===2)&&g.resolveCast(u,i,aim).target!==p)return 'Target unavailable'
  }
  // A previous channel or follow-up is still live. Don't convert the
  // requested opening cast into a beam cancel, scatter or return sweep.
  if(u.beam>g.time||i===2&&u.volley||g.portal.channel?.u===u)return 'Enemy busy'
  const ready=u.cd[i],mana=u.mana
  u.cd[i]=0
  u.mana=Math.max(mana,skillCost(u,i))
  if(!g.canRecast(u,i)&&g.cast(u,i,aim)){
    // Keep a fixed practice beam on the line the player chose. The
    // single-cast order may be gone before the first pulse lands.
    if(point&&u.hero.id===142&&i===2)u.beamShot.fixed=true
    return
  }
  u.cd[i]=ready
  u.mana=mana
  return 'Enemy interrupted'
}

// Wait for the actual attack recovery, including channels and dashes.
// Make one attempt from the landing point without chasing or retargeting.
function followUp(g,u,p,d){
  const t=g.time
  // The late Burst starts at the usual follow-up deadline. Let it
  // recover, but never delay the next cast to finish an attack.
  if(controlLock(u,t,'attack')||t>=(d.burst?d.at:d.at-1))return 'Enemy interrupted'
  if(!basicReady(u,t)||u.beam>t||u.shotReady>t||u.vault||u.tremor||u.magma||u.star?.returnAt>t)return
  if(!targetable(p,t,d.playerLife)||g.concealed(p,u.team))return 'Out of sight'
  if(dist(u,p)>attackBoundary(g.attackReach(u)))return 'Out of range'
  g.attack(u,p)
  if(u.attackAt===t)return true
}

// Never consume a replacement cast or turn an interrupted recast into
// a fresh ultimate. Moonslash is a separate skill and uses the same
// cooldown and mana rules as any other scheduled practice cast.
function finishCast(g,u,p,d){
  if(d.ending?.value===moonFollow.value){
    const dash=u.cloudStrike
    if(!dash||dash.wave.start!==d.recastStart||u.walkFrom!==dash.end)return 'Enemy interrupted'
    return attempt(g,u,p,{...d,i:0})
  }
  if(!g.canRecast(u,2))return 'Enemy interrupted'
  let aim
  if(d.burst){
    if(u.volley?.start!==d.recastStart)return 'Enemy interrupted'
  }else{
    const spin=d.ending.value==='spin'
    if(u.star?.start!==d.recastStart||starMode(u.star,g.time)!==(spin?'circle':'sweep'))return 'Enemy interrupted'
    if(!spin){
      if(!d.point&&g.concealed(p,u.team))return 'Out of sight'
      aim=aimAt(u,d.point||p)
    }
  }
  if(!g.cast(u,2,aim))return 'Enemy interrupted'
}

// Run once at the end of a simulation step. A missed beat is skipped,
// never buffered until the player has stopped dodging or stunning.
export function tickEnemyCast(g){
  const mode=g.practice,d=mode.enemyCast
  if(!d)return
  const [p,u]=g.heroes
  if(mode.ai||g.winner!==null||!u.hp||!p.hp||u.life!==d.life||p.life!==d.playerLife){
    mode.enemyCast=null
    return
  }
  if(d.recastAt!=null){
    if(g.time<d.recastAt)return
    d.recastAt=null
    const error=finishCast(g,u,p,d)
    if(error)g.notice((d.ending?.name??'Burst')+' skipped · '+error)
    else if(d.attack){
      d.follow=true
      d.followAt=g.time
    }
    if(!d.repeat&&!d.follow)mode.enemyCast=null
    return
  }
  if(d.follow){
    if(g.time<d.followAt)return
    const result=followUp(g,u,p,d)
    if(!result)return
    if(result!==true)g.notice('Attack skipped · '+result)
    d.follow=false
    if(!d.repeat){mode.enemyCast=null;return}
  }
  if(g.time<d.at)return
  const error=attempt(g,u,p,d)
  if(error)g.notice('Cast skipped · '+error)
  else if(d.burst||d.ending){
    d.recastStart=g.time
    d.recastAt=advanceTime(g.time,d.ending?.delay??d.burstDelay)
  }else if(d.attack){
    d.follow=true
    d.followAt=d.kind==='impact'?advanceTime(g.time,impactDelay):g.time
  }
  if(d.repeat||d.follow||d.recastAt!=null)d.at=advanceTime(g.time,castInterval)
  else mode.enemyCast=null
}
