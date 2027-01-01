import {canUseCommon} from './common.js'
import {manualHero} from './difficulty.js'
import {advanceTime,tickRate} from './match-clock.js'
import {arrivalAt} from './travel-time.js'
import {speedToward} from './movement.js'
import {falconBusy} from './falcon.js'
import {nearestContender} from './river.js'
import {soloGoldScale} from './farming.js'
import {monsterReward} from './hunting.js'
import {endRecall} from './wukong.js'
import {dist} from './kits.js'
import {open} from './nav.js'
import {sideAnchors,escapeDistance,portalRadius} from './side-sites.js'
import {sideSites} from './assets/terrain/camps.js'
import {combatTables} from './assets/combat-tables.js'
import {baseReward,statsAt} from './unit-growth.js'
import {heroVoice} from './voices.js'
import {inSight} from './vision.js'
import {portalTowerLoss} from './portal-impact.js'
import {shotContact,exposedToShot} from './shot-danger.js'

// Personal rewards share normally. The Falcon team grant is independent
// of gear, last hit, position and whether a hero is waiting to respawn.
export function sideReward(unit,time){
  const {gold,xp}=baseReward(combatTables.objectives[unit.buff],time)
  return {gold:gold*soloGoldScale,xp,teamGold:unit.buff==='falcon'?20:0}
}

export function setupPortal(g){
  function objective(buff,name){
    const spawn={...sideAnchors[buff]},row=combatTables.objectives[buff]
    const first=sideSites[buff].start
    const {hp,attack}=statsAt(row,first)
    const unit=g.add(2,'neutral',spawn,hp,attack,0)
    return Object.assign(unit,{buff,spawn,hp:0,deadUntil:first,sideObjective:true,
      wild:{base:row.hp,name,pack:[unit]},speed:row.speed/1000})
  }
  g.falcon=objective('falcon','Fire Falcon')
  g.sprite=objective('sprite','Teleportation Sprite')
  g.portal={open:false,ready:0,owner:null,channel:null}
}

export function claimSide(g,u,v){
  v.aggro=null
  g.objectives.push({time:g.time,team:u.team,name:v.wild.name,by:u.hero.name})
  const {gold,xp,teamGold}=sideReward(v,g.time)
  monsterReward(g,u,v,gold,xp,teamGold)
  if(v===g.falcon){
    v.impact=null
    v.deadUntil=Infinity
    g.notice((u.team?'Red':'Blue')+' claimed Fire Falcon · +'+teamGold+'g each')
  }else{
    // InvalidTime ends the spawner without retiring a living Sprite.
    const next=advanceTime(g.time,sideSites.sprite.respawn)
    v.deadUntil=next<sideSites.sprite.until?next:Infinity
    g.portal.open=g.time<600
    g.notice('Clash Lane portal open')
  }
  if(u===g.player)g.cue(u,'gold')
}

// The Sprite must have left before a hit due at 10:00 can claim it.
export function sideSpawns(g){
  prepareSide(g,g.falcon)
  prepareSide(g,g.sprite)
}

function prepareSide(g,u){
  if(u===g.sprite&&g.time>=600){
    if(u.hp){u.hp=0;u.life++;u.burn=null;u.departedAt=600}
    return
  }
  if(!u.hp){
    if(g.time<u.deadUntil)return
    const {hp,attack,armor,resist}=statsAt(combatTables.objectives[u.buff],u.deadUntil)
    Object.assign(u,u.spawn,{hp,max:hp,atk:attack,baseDefense:{armor,resist},defeat:null,aggro:null})
    if(u===g.sprite)g.portal.open=false
  }
}

// The Falcon stays close to Farm Lane and stops to beat its wings.
export function sideTick(g,u,dt){
  prepareSide(g,u)
  if(!u.hp||u!==g.falcon)return
  const attacker=u.aggro
  if(attacker&&(!attacker.hp||dist(attacker,u.spawn)>13))u.aggro=null
  if(falconBusy(g,u))return
  if(u.aggro&&dist(u,attacker)<8){
    const d=dist(u,attacker)||1
    const away={x:(u.x-attacker.x)/d,y:(u.y-attacker.y)/d}
    const limit=escapeDistance(u,away)
    if(limit>1e-8)g.walk(u,away,dt,limit)
  }else if(!u.aggro&&dist(u,u.spawn)>.4){
    g.walkTo(u,u.spawn,dt)
  }
  // Once a stride interrupts recovery, don't resume the old wing beat.
  if(u.moving&&u.action==='Spell1')u.action='Run'
}

export function destination(u,v){
  return v.hp>0&&v.team===u.team&&(v.kind==='tower'||v.kind==='minion')
}
export const channelDuration=3,teleportDuration=2
export const portalProgress=(channel,t)=>Math.max(0,Math.min(1,1-(channel.end-t)/(channel.duration??channelDuration)))

export function beginPortal(g,u,v){
  const p=g.portal
  if(!p.open||p.owner!==u||p.channel||u.teleport||g.time<p.ready||g.time>=600||!u.hp||
    u.stun>g.time||u.busy>g.time||u.beam>g.time||dist(u,g.sprite.spawn)>portalRadius||
    !g.units.includes(v)||!destination(u,v))return false
  if(u===g.player){
    g.input.order=g.input.bufferedAttack=null
    g.recallHint=g.travelHint=null
  }
  endRecall(u)
  p.channel={u,v,end:advanceTime(g.time,channelDuration),x:u.x,y:u.y}
  return true
}
export function cancelPortal(g,u){
  if(g.portal.channel?.u===u)g.portal.channel=null
}

// The common skill can channel from anywhere. Only the lane portal uses
// the shared owner and 30-second lock. Multiple heroes may protect one unit.
export function teleportTarget(u,v){
  return v?.team===u.team&&(v.kind==='tower'||v.hp>0&&(v.kind==='minion'||v.kind==='base'))
}
export function beginTeleport(g,u,v,cancelDuration){
  if(u.teleport||!teleportTarget(u,v)||!g.units.includes(v))return false
  if(u===g.player){
    g.input.order=null
    g.input.bufferedAttack=null
    g.recallHint=g.travelHint=null
  }
  u.route=null
  u.moving=false
  const duration=teleportDuration
  u.teleport={u,v,start:g.time,end:advanceTime(g.time,duration),duration,cancelDuration,x:u.x,y:u.y}
  v.teleportGuards=(v.teleportGuards||0)+1
  return true
}
function releaseTeleport(u){
  u.teleport.v.teleportGuards--
  u.teleport=null
}
export function cancelTeleport(u){
  if(!u.teleport)return
  const {start,cancelDuration}=u.teleport
  releaseTeleport(u)
  u.commonDuration=cancelDuration
  u.commonReady=advanceTime(start,cancelDuration)
}
// Manual cancellation, damage and the final travel tick can coincide.
// Release a guard and record the reason only for a channel still in progress.
export function interruptTravel(g,u,reason){
  const spell=!!u.teleport
  if(spell)cancelTeleport(u)
  else if(g.portal.channel?.u===u)cancelPortal(g,u)
  else return
  if(u===manualHero(g)&&u.hp&&!g.replay)
    g.travelHint={spell,reason,life:u.life,until:advanceTime(g.time,1.5)}
}

export function travelBreak(g,u,spell){
  if(!u.hp)return 'Defeated'
  if(u.stun>g.time)return 'Stunned'
  if(spell&&u.silence>g.time)return 'Silenced'
  if(u.busy>g.time||!spell&&u.recall)return 'Interrupted'
  if(u===manualHero(g)){
    if(g.input.attack)return 'Attack'
    if(g.input.order||g.input.move.x||g.input.move.y)return 'Moved'
  }
}
export function teleportLanding(u,v){
  // Prefer the side facing the caster. Search around obstructions at a ruin.
  const angle=Math.atan2(u.y-v.y,u.x-v.x)
  for(let i=0;i<12;i++){
    const a=angle+i*Math.PI/6
    const x=v.x+Math.cos(a),y=v.y+Math.sin(a)
    if(open(x,y))return {x,y}
  }
  if(open(v.x,v.y))return v
}
function teleportTick(g,u){
  const c=u.teleport,t=g.time,{v}=c
  const reason=travelBreak(g,u,true)
  if(reason)return interruptTravel(g,u,reason)
  if(dist(u,c)>.1)return interruptTravel(g,u,'Moved')
  if(!teleportTarget(u,v)||!g.units.includes(v))return interruptTravel(g,u,'Target lost')
  if(t<c.end)return
  const point=teleportLanding(u,v)
  if(!point)return interruptTravel(g,u,'No landing')
  releaseTeleport(u)
  arrive(g,u,v,point)
}

export function portalTick(g){
  const p=g.portal,t=g.time
  for(const hero of g.heroes)if(hero.teleport)teleportTick(g,hero)
  if(t>=600)p.open=false
  if(!p.open||t<p.ready){
    if(p.channel)interruptTravel(g,p.channel.u,'Closed')
    p.owner=null
    return
  }
  if(!p.owner?.hp||dist(p.owner,g.sprite.spawn)>portalRadius)p.owner=nearestContender(g,g.sprite.spawn,portalRadius)
  const c=p.channel
  if(!c)return
  const {u,v}=c
  const reason=travelBreak(g,u,false)
  if(reason)return interruptTravel(g,u,reason)
  if(p.owner!==u||dist(u,c)>.1)return interruptTravel(g,u,'Moved')
  if(!destination(u,v)||!g.units.includes(v))return interruptTravel(g,u,'Target lost')
  if(t<c.end){
    // A fresh draw can invalidate an earlier decision. A player retains
    // control of their channel even with a lethal warning on screen.
    if(u!==manualHero(g)&&portalTowerLoss(g,v,c.end)){
      c.towerLost=true
      cancelPortal(g,u)
    }
    return
  }
  if(!open(v.x,v.y))return interruptTravel(g,u,'No landing')
  p.channel=null
  p.owner=null;p.ready=advanceTime(t,30)
  u.portalUsedAt=t
  arrive(g,u,v,v)
}
export function teleportTo(g,u,point){
  u.teleportedAt=g.time
  u.x=point.x;u.y=point.y;u.route=null
  heroVoice(g,u,'tp')
  const arrival=g.effect('ring',point,point,'#a9efff',.7,3)
  arrival.portalArrival=true
  arrival.portalTeam=u.team
  if(u.team===g.player.team||!g.concealed(u,g.player.team))g.notice(u.hero.name+' teleported')
}
function arrive(g,u,v,point){
  teleportTo(g,u,point)
  if(u!==manualHero(g)&&v.kind!=='base'){
    u.portalRotation={lane:u.lane,until:g.time+12}
    u.camp=null
    u.lane=v.lane;u.leg=null
    u.step=v.kind==='tower'?(u.team?8-v.tier:v.tier):v.step
  }
}

const threatened=(g,u,r)=>g.enemies(u,r).some(v=>v.hero&&!g.concealed(v,u.team))

// Only react to public damage or pressure the defending team can see.
// A routine wave at a healthy outer tower does not justify the spell.
export function teleportPressure(g,d){
  if(!d.hp||d.kind!=='tower'&&d.kind!=='base'||d.kind==='base'&&g.locked(d))return false
  if(threatened(g,d,d.range+2))return true
  if(d.kind==='tower'&&d.tier!==1&&!(d.hp<d.max*.4&&d.underAttackUntil>g.time))return false
  return d.underAttackUntil>g.time||g.units.some(m=>m.kind==='minion'&&m.team===1-d.team&&
    m.hp&&!m.flight&&dist(m,d)<=d.range&&!g.concealed(m,d.team))
}

// The arrow can be visible while its shooter is still in fog. Only the
// first hero is stunned, and a hit on the arrival tick resolves first.
export function travelArrow(g,u,end){
  let first
  for(const p of g.sunArrows){
    if(p.drawing||p.u.retired||p.u.team===u.team||!inSight(g,p,u.team,u))continue
    const hit=shotContact(g,p,false)
    if(hit?.first!==u||hit.at>end||!exposedToShot(u,hit)||u.indomitable>hit.at||u.shroud>hit.at)continue
    if(!first||hit.at<first)first=hit.at
  }
  return first
}

export function safeOrigin(g,u){
  return u.common==='teleport'&&!u.portalRotation&&!u.recall&&!u.retreat&&u.hp>=u.max*.5&&
    !(u.lastFight>g.time-3)&&canUseCommon(g,u)&&!threatened(g,u,12)&&
    !g.shots.some(s=>!s.done&&s.v===u&&s.life===u.life)&&
    !travelArrow(g,u,advanceTime(g.time,teleportDuration))
}

export function teleportResponder(g,u,d){
  return u.team===d.team&&dist(u,d)>30&&safeOrigin(g,u)&&teleportPressure(g,d)
}

// A reserve may be acting autonomously or following a high-ground
// order. Don't spend a second channel on a post already covered by a call.
function reserved(g,u,d,spell){
  const c=g.call
  return c?.defenseArrivals&&c.objective===d&&c.life===d.life&&g.time<c.until&&
    (c.responders.size||c.travelReserve?.size)&&(spell?c.teleportHelper:c.portalHelper)!==u
}

export function botTeleport(g,u,call){
  if(call?.defenseArrivals&&call.teleportHelper!==u)return false
  const target=call?.objective
  if(u.commonReady>g.time||!target&&u.teleportCheck>g.time||
    call&&(call.type!=='gather'||!target||target.team!==u.team))return false
  u.teleportCheck=g.time+.5
  if(!safeOrigin(g,u))return false
  // Prioritize the crystal, then high ground. Do not send another bot
  // down the same channel. The player can still request a reinforcement.
  let best
  for(const d of g.defenses){
    if(d.team!==u.team||target&&target!==d||dist(u,d)<=30||reserved(g,u,d,true)||!teleportPressure(g,d))continue
    if(d.teleportGuards&&g.heroes.some(h=>h!==manualHero(g)&&h.teleport?.v===d))continue
    if(!best||(d.tier??0)<(best.tier??0)||d.tier===best.tier&&d.hp/d.max<best.hp/best.max)best=d
  }
  return !!best&&g.useCommon(u,{destination:best})
}

export function portalReach(g,u){
  const p=g.portal
  if(!p.open||p.channel||p.owner&&p.owner!==u||g.time<p.ready||u.portalRotation||
    u.hp<u.max*.45||u.retreat||u.recall||u.stun>g.time||u.beam>g.time)return false
  const d=dist(u,g.sprite.spawn)
  return d<=10&&g.time+channelDuration+Math.max(0,d-portalRadius)/speedToward(g,u,g.sprite.spawn)<Math.min(600,g.sprite.deadUntil)&&
    !threatened(g,u,11)
}

// Claiming the circle follows the walk. A fresh owner can only
// channel on its next turn, after any current attack lock.
export function portalArrival(g,u,next=0){
  const t=g.time,spawn=g.sprite.spawn
  const ticks=seconds=>Math.ceil(seconds*tickRate-1e-8)
  const walk=dist(u,spawn)>portalRadius?ticks(arrivalAt(g,u,spawn,portalRadius)-t):g.portal.owner===u?0:1
  const start=Math.max(walk+next,ticks(Math.max(u.busy||0,u.moonUntil||0,u.shotReady||0)-t))
  return advanceTime(t,channelDuration+start/tickRate)
}

export function botPortal(g,u,dt=0,call=null){
  if(call?.defenseArrivals&&call.portalHelper!==u)return false
  const tower=v=>v?.kind==='tower'&&destination(u,v)&&v.lane!==u.lane&&!reserved(g,u,v,false)
  if(call&&!tower(call.objective)||!portalReach(g,u))return false
  // Portal has no target guard. Leave a doomed post to Teleport, or
  // route the visitor to the next threatened tower that can survive.
  const choices=call?[call.objective]:g.defenses.filter(v=>tower(v)&&threatened(g,v,v.range))
    .sort((a,b)=>a.tier-b.tier||a.hp/a.max-b.hp/b.max)
  if(!choices.length)return false
  const end=portalArrival(g,u)
  if(end>=Math.min(600,g.sprite.deadUntil))return false
  const target=choices.find(v=>!portalTowerLoss(g,v,end))
  if(!target)return false
  if(dist(u,g.sprite.spawn)>portalRadius)g.walkTo(u,g.sprite.spawn,dt)
  else if(g.portal.owner===u&&!(u.busy>g.time))return beginPortal(g,u,target)
  return true
}

export function returnToLane(g,u,home=false){
  const rotation=u.portalRotation
  if(!rotation)return
  if(!home&&u.hp&&(g.time<rotation.until||u.heroCombat>g.time-3||threatened(g,u,14)))return
  u.lane=rotation.lane
  u.portalRotation=u.route=u.leg=u.camp=null
  let step=1
  if(!home&&u.hp)for(const v of g.defenses){
    if(v.kind==='tower'&&v.hp&&v.team===u.team&&v.lane===u.lane)step=Math.max(step,v.tier)
  }
  u.step=u.team?8-step:step
}
