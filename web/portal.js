import {advanceTime} from './match-clock.js'
import {speedToward} from './movement.js'
import {falconBusy} from './falcon.js'
import {monsterReward} from './hunting.js'
import {endRecall} from './wukong.js'
import {dist} from './kits.js'
import {open} from './nav.js'
import {heroVoice} from './voices.js'

// Personal rewards share normally. The Falcon team grant is independent
// of gear, last hit, position and whether a hero is waiting to respawn.
export const sideRewards={
  falcon:{gold:55,xp:90,teamGold:20},
  sprite:{gold:63,xp:100,teamGold:0}
}

export function setupPortal(g){
  function objective(buff,name,x,y,base,first){
    const spawn={x,y},unit=g.add(2,'neutral',spawn,base,0,0)
    return Object.assign(unit,{buff,spawn,hp:0,deadUntil:first,sideObjective:true,
      wild:{base,name,pack:[unit]},speed:4.8})
  }
  g.falcon=objective('falcon','Fire Falcon',76,79,2100,30)
  g.sprite=objective('sprite','Teleportation Sprite',12,12,1900,60)
  g.portal={open:false,ready:0,owner:null,channel:null}
}

export function claimSide(g,u,v){
  v.aggro=null
  g.objectives.push({time:g.time,team:u.team,name:v.wild.name,by:u.hero.name})
  const {gold,xp,teamGold}=sideRewards[v.buff]
  monsterReward(g,u,v,gold,xp,teamGold)
  if(v===g.falcon){
    v.impact=null
    v.deadUntil=Infinity
    g.notice((u.team?'Red':'Blue')+' claimed Fire Falcon · +'+teamGold+'g each')
  }else{
    v.deadUntil=g.time+60
    g.portal.open=g.time<600
    g.notice('Clash Lane portal open')
  }
  if(u===g.player)g.cue(u,'gold')
}

// The Falcon stays close to Farm Lane and stops to beat its wings.
export function sideTick(g,u,dt){
  if(u===g.sprite&&g.time>=600){
    if(u.hp){u.hp=0;u.life++;u.burn=null;u.departedAt=600}
    return
  }
  if(!u.hp){
    if(g.time<u.deadUntil)return
    u.max=u.wild.base+150*Math.floor(g.time/60)
    Object.assign(u,u.spawn,{hp:u.max,defeat:null,aggro:null})
    if(u===g.sprite)g.portal.open=false
  }
  if(u!==g.falcon)return
  const attacker=u.aggro
  if(attacker&&(!attacker.hp||dist(attacker,u.spawn)>13))u.aggro=null
  if(falconBusy(g,u))return
  if(u.aggro&&dist(u,attacker)<8&&dist(u,u.spawn)<3){
    const d=dist(u,attacker)||1
    g.walk(u,{x:(u.x-attacker.x)/d,y:(u.y-attacker.y)/d},dt)
  }else if(!u.aggro&&dist(u,u.spawn)>.4){
    g.walkTo(u,u.spawn,dt)
  }
}

export function destination(u,v){
  return v.hp>0&&v.team===u.team&&(v.kind==='tower'||v.kind==='minion')
}
const channelDuration=3
export const portalProgress=(channel,t)=>Math.max(0,Math.min(1,1-(channel.end-t)/(channel.duration??channelDuration)))

export function beginPortal(g,u,v){
  const p=g.portal
  if(!p.open||p.owner!==u||p.channel||u.teleport||g.time<p.ready||g.time>=600||!u.hp||
    u.stun>g.time||u.busy>g.time||u.beam>g.time||dist(u,g.sprite.spawn)>3||
    !g.units.includes(v)||!destination(u,v))return false
  if(u===g.player)g.input.order=null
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
  }
  u.route=null
  u.moving=false
  const duration=2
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
function landing(u,v){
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
  if(!u.hp||u.stun>t||u.silence>t||u.busy>t||dist(u,c)>.1||!teleportTarget(u,v)||
     !g.units.includes(v)||u===g.player&&(g.input.attack||g.input.order||g.input.move.x||g.input.move.y)){
    cancelTeleport(u)
    return
  }
  if(t<c.end)return
  const point=landing(u,v)
  if(!point)return cancelTeleport(u)
  releaseTeleport(u)
  arrive(g,u,v,point)
}

export function portalTick(g){
  const p=g.portal,t=g.time
  for(const hero of g.heroes)if(hero.teleport)teleportTick(g,hero)
  if(t>=600)p.open=false
  const inside=h=>h.hp&&dist(h,g.sprite.spawn)<=3
  if(!p.open||t<p.ready){p.owner=p.channel=null;return}
  if(!p.owner||!inside(p.owner))p.owner=g.heroes.find(inside)||null
  const c=p.channel
  if(!c)return
  const {u,v}=c
  if(p.owner!==u||!destination(u,v)||!g.units.includes(v)||u.stun>t||u.busy>t||u.recall||
    dist(u,c)>.1||u===g.player&&(g.input.attack||g.input.order||g.input.move.x||g.input.move.y)){
    p.channel=null;return
  }
  if(t<c.end)return
  p.channel=null
  if(!open(v.x,v.y))return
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
  if(u!==g.player&&v.kind!=='base'){
    u.portalRotation={lane:u.lane,until:g.time+12}
    u.camp=null
    u.lane=v.lane;u.leg=null
    u.step=v.kind==='tower'?(u.team?8-v.tier:v.tier):v.step
  }
}

const threatened=(g,u,r)=>g.enemies(u,r).some(v=>v.hero&&!g.concealed(v,u.team))

export function botTeleport(g,u,call){
  if(u.commonReady>g.time||u.teleportCheck>g.time||u.portalRotation||u.recall||u.retreat||
     u.hp<u.max*.5||u.lastFight>g.time-3||call&&!(call.type==='gather'&&call.objective?.kind==='tower'))return false
  u.teleportCheck=g.time+.5
  if(threatened(g,u,12))return false
  const towers=g.defenses.filter(v=>v.kind==='tower'&&destination(u,v)&&dist(u,v)>30&&(!call||call.objective===v))
  const target=towers.filter(v=>threatened(g,v,v.range+2))
    .sort((a,b)=>a.tier-b.tier||a.hp/a.max-b.hp/b.max)[0]
  return !!target&&g.useCommon(u,{destination:target})
}

export function portalReach(g,u){
  const p=g.portal
  if(!p.open||p.channel||p.owner&&p.owner!==u||g.time<p.ready||u.portalRotation||
    u.hp<u.max*.45||u.retreat||u.recall||u.stun>g.time||u.beam>g.time)return false
  const d=dist(u,g.sprite.spawn)
  return d<=10&&g.time+channelDuration+Math.max(0,d-3)/speedToward(g,u,g.sprite.spawn)<Math.min(600,g.sprite.deadUntil)&&
    !threatened(g,u,11)
}

export function botPortal(g,u,dt=0,call=null){
  const tower=v=>v?.kind==='tower'&&destination(u,v)&&v.lane!==u.lane
  if(call&&!tower(call.objective)||!portalReach(g,u))return false
  const target=call?.objective||g.defenses.filter(v=>tower(v)&&threatened(g,v,v.range))
    .sort((a,b)=>a.tier-b.tier||a.hp/a.max-b.hp/b.max)[0]
  if(!target)return false
  if(dist(u,g.sprite.spawn)>3)g.walkTo(u,g.sprite.spawn,dt)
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
