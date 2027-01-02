import {fork} from './unit.js'
import {turn,facing,windows,contains} from './aim-windows.js'
import {shape} from './aim.js'
import {clawArea,clawShape,clawContact,slamContact} from './mech-timing.js'
import {arenaRadius,halberdInterrupt,halberdLandingPoint,halberdPosition,halberdPoint,slashArea,slashContact,soulArea,souleaterBox,soulShield} from './lu-bu.js'
import {returnContact} from './ying-contacts.js'
import {moonslash,sweepArea,sweepShape,sweep,sweepOrigin} from './ying-timing.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {impactTime,tickRate,advanceTime} from './match-clock.js'
import {flashLanding,flashTurn} from './common.js'
import {previewWait} from './skill-buffer.js'
import {farmHits} from './counter-contacts.js'
import {projectSpellSequence} from './team-aid.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {steerBefore,steeringInput,steering} from './ground-steering.js'
import {blastPoint,walkPending,maxStrideSpeed} from './stride.js'
import {nimbusBefore,recallTick} from './wukong.js'
import {targetable} from './targeting.js'

// Match by shape identity. A Starburn dash or early spin must never
// inherit the sweep's aim, even though all three share a button.
export function strikeArea(u,spec){
  if(spec===souleaterBox)return soulArea
  if(spec===clawShape)return clawArea
  if(spec===sweepShape)return sweepArea
  if(spec!==shape(u.hero,0))return
  if(u.hero.id===123)return slashArea
  if(u.hero.id===538)return moonslash
}

// Two heroes can stand at exactly the same point. A zero vector
// collapses both box axes and would turn a forward swing into a circle.
export function strikeFacing(u,v){
  if(v.x||v.y)return v
  if(u.face.x||u.face.y)return {x:u.face.x,y:u.face.y}
  return {x:u.team?-1:1,y:0}
}

function contactTime(area,t,u){
  if(area===soulArea)return t
  if(area===sweepArea&&u.star?.returnAt>t)t=impactTime(t,u.star.returnAt-t)
  const delay=area===slashArea?slashContact:area===clawArea?clawContact:
    area===sweepArea?sweep.hit:moonslash.hits[0]
  return impactTime(t,delay)
}

function eligible(e,area,at){
  if(e.invulnerable>at||e.shroud>at)return false
  // Lu Bu enchants himself on hero contact. Souleater collects a
  // soul even if physical immunity prevents the damage.
  return !(e.immune>at)||area===slashArea||area===soulArea
}

// Keep contact rings on the projected feet, including a dash whose
// shield absorbs the full impact. Only visible trails reach this stage.
export function strikeCaption(view){
  const misses=[]
  let moved=false
  for(const trail of view.trails){
    const {target,p,inside}=trail
    if(!strikeDash(target)||Math.hypot(p.x-target.x,p.y-target.y)<1e-8)continue
    if(!inside)misses.push(trail)
    else{
      const hit=view.contacts.get(target)
      if(!hit)continue
      hit.position=p
      moved=true
    }
  }
  if(moved)view.description+=' · Dash path'
  if(misses.length){
    const text=misses[0].target.hero.name+' dashes clear'
    view.misses=misses
    view.description+=' · '+text
    if(!view.contacts.size)view.hint=text
  }
  return view
}

// Nimbus moves later, so only its last completed step counts.
// The walking lead preference does not affect these paths.
export function strikePoint(g,e,at,u=g.player,lead=g.settings.leadAim){
  // Liu Shan's fist and rotor scan just before Storm and Stress moves.
  if(e.halberd||strikeDash(e))return strikeDashPoint(g,e,at,u.hero.id===114&&e.hammerDash)
  if(e.nimbus){
    const steps=Math.round((at-g.time)*tickRate)+(walkPending(g,e)?1:0)
    return steps>1?nimbusBefore(e,g.time,steps):e
  }
  return lead?blastPoint(g,u,e,at-g.time):e
}

// A visible arena launches before a reservation can fire. Once a
// swing has started the launch stops steering, not the committed hit.
export function strikeLaunch(g,hidden,at,position){
  const u=g.player
  for(const e of g.heroes){
    if(!e.halberd||e.team===u.team||!e.hp||e.retired||hidden.has(e))continue
    const launch=halberdInterrupt(g,u,e,at)
    if(!launch)continue
    const p=position(launch.at)
    if(Math.hypot(p.x-launch.center.x,p.y-launch.center.y)<=arenaRadius+1e-8)
      return {...launch,point:p}
  }
}

const leftBefore=(g,e,at)=>e.recall>g.time&&recallTick(e,g.time)<at-1e-8

function candidates(g,u,area,origin,hidden,predict,at=contactTime(area,g.time,u),includeExits=false){
  const result=[],radius=strikeRange(area)+1e-8
  const lead=area===slashArea?maxStrideSpeed*(at-g.time):9
  // Only Souleater benefits from adding soldiers and jungle monsters.
  const pool=area===soulArea?(predict?g.units:g.enemies(u,radius,origin)):g.heroes
  for(const e of pool){
    if(e.team===u.team||e.retired||e.returning||e.kind==='tower'||e.kind==='base'||
      !targetable(e,halberdLandingPoint(e,at)?at:g.time))continue
    if(!(predict&&(e.nimbus||strikeDash(e)||e.halberd))&&Math.hypot(e.x-origin.x,e.y-origin.y)>radius+(predict?lead:0))continue
    if(hidden(e)||!eligible(e,area,at)||(area===slashArea||area===clawArea)&&leftBefore(g,e,at))continue
    const p=predict&&(e.hero||area===soulArea)?predict(e):e
    if(!p)continue
    if(predict&&!includeExits&&Math.hypot(p.x-origin.x,p.y-origin.y)>radius)continue
    result.push({e,p})
  }
  return result
}

export function strikeAim(g,u,area,target,original,predict,{origin,at}={}){
  origin??=(area===sweepArea&&sweepOrigin(u,2))||u
  const contacts=candidates(g,u,area,origin,e=>g.concealed(e,u.team),predict,at)
  if(contacts.length<2)return
  const primary=contacts.find(c=>c.e===target)
  if(!primary||!coversStrike(area,origin,original,primary.p))return
  // Preserve a hit on a stopped primary when turning for extra heroes.
  const retain=area!==soulArea&&!strikeDash(target)&&predict&&coversStrike(area,origin,original,target)
  const cuts=[]
  for(const c of contacts)c.ranges=windows(cuts,area,origin,c.p)
  const stopped=retain&&windows(cuts,area,origin,target)
  if(!cuts.length||!primary.ranges.length)return
  function score(angle){
    let heroes=0,hits=0
    for(const {e,p,ranges} of contacts){
      const hit=angle==null?coversStrike(area,origin,original,p):contains(ranges,angle)
      if(!hit)continue
      hits++
      if(e.hero)heroes++
    }
    // One more hero always outweighs topping up the three-soul shield.
    return heroes*4+(area===soulArea?Math.min(3,hits):0)
  }
  let best=score(),room=0,alignment=-Infinity,result
  cuts.sort((a,b)=>a-b)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<1e-8)continue
    const angle=(cuts[i]+width/2)%turn
    if(!contains(primary.ranges,angle)||stopped&&!contains(stopped,angle))continue
    const v=facing(angle)
    const rank=score(angle),dot=v.x*original.x+v.y*original.y
    if(rank>best||result&&rank===best&&(width>room+1e-8||Math.abs(width-room)<1e-8&&dot>alignment)){
      best=rank
      room=width
      alignment=dot
      result=v
    }
  }
  return result
}

function soulPoint(g,e,at){
  if(leftBefore(g,e,at))return
  return strikePoint(g,e,at)
}

// The preceding Thrust or arena sweep resolves first even on a tie.
// A visible hero inside the swing enchants it against the whole wave.
function soulLosses(g,release,origin){
  const {player:u,time:t}=g,swing=u.halberdSlash
  const at=impactTime(t,swing.at-t)
  const point=at===release?origin:steering(g,u)?steerBefore(g,u,at):u
  const contacts=[],lost=new Set()
  for(const e of g.units){
    if(e.team===u.team||e.retired||e.returning||e.kind==='tower'||e.kind==='base'||!targetable(e,t)||
      e.invulnerable>at||e.shroud>at||g.concealed(e,u.team))continue
    const p=soulPoint(g,e,at)
    if(p&&(swing.sweep?Math.hypot(p.x-point.x,p.y-point.y)<=arenaRadius+1e-8:
      coversStrike(slashArea,point,swing.dir,p)))contacts.push(e)
  }
  const pure=contacts.some(e=>e.hero)
  const hit={u,at,pure,spell:true,slot:swing.sweep?2:0,power:swing.power,attackPoint:point}
  for(const e of contacts){
    if(e.teleportGuards||g.practice?.guard.has(e))continue
    if(e.hero){
      const {health,curtainUntil}=projectSpellSequence(g,e,[hit],u.team)
      if(!health||curtainUntil>release)lost.add(e)
    }else if(farmHits(g,e,[hit])[0]?.hp===0)lost.add(e)
  }
  return lost
}

// Souleater resolves on release. Only earlier walks count, but a
// committed dash already moved on the release tick itself.
export function soulFrame(g,wait=previewWait(g,1)){
  const {player:u,time:t}=g,at=advanceTime(t,wait)
  const origin=wait&&steering(g,u)?steerBefore(g,u,at):u
  const lost=wait&&u.halberdSlash?soulLosses(g,at,origin):undefined
  const predict=wait?e=>lost?.has(e)?undefined:soulPoint(g,e,at):undefined
  return {origin,at,predict}
}

// Impaling Thrust resolves before either hero walks on the contact
// tick. A queued release still has the rest of its own tick to walk.
export function thrustFrame(g,wait=previewWait(g,0),blink,live){
  const {player:u,time:t}=g
  const at=impactTime(t,live?live.at-t:wait+slashContact)
  let origin=blink||u
  let releaseOrigin=origin
  if(steeringInput(g)){
    // Casting cancels a basic windup. Keep its walk lock only for
    // the steps before the queued skill actually releases.
    const release=advanceTime(t,wait)
    if(wait)releaseOrigin=steerBefore(g,u,release,t,origin)
    const pending=walkPending(g,u)
    const walker=u.swingMotion?Object.assign(fork(u),{swingMotion:null}):u
    origin=steerBefore(g,walker,at,wait?release-1/tickRate:pending?t-1/tickRate:t,
      releaseOrigin,wait?Math.round(wait*tickRate):pending?0:1)
  }
  const predict=e=>strikePoint(g,e,at)
  const releasePoint=wait?e=>strikePoint(g,e,advanceTime(t,wait)):undefined
  return {origin,releaseOrigin,releasePoint,at,predict}
}

// A runner can pass directly through Lu Bu during the windup. His
// 200-degree arc can cover both sides, even on an exact reversal.
function thrustHeading(origin,target,point,direct){
  const inside=p=>coversStrike(slashArea,origin,direct,p)
  const reachable=p=>Math.hypot(p.x-origin.x,p.y-origin.y)<=slashArea.radius
  let lead=direct
  if(reachable(point)&&!inside(point)||reachable(target)&&!inside(target)){
    const angle=p=>Math.atan2(p.y-origin.y,p.x-origin.x)
    let a=angle(target)
    if(reachable(point)){
      const b=angle(point),delta=b-a
      a=reachable(target)?a+Math.atan2(Math.sin(delta),Math.cos(delta))/2:b
    }
    lead=facing(a)
  }
  return lead
}

export function tapThrust(g,target,direct,locked,frame=thrustFrame(g)){
  return aimedStrike(g,g.player,slashArea,target,direct,frame,!locked&&g.settings.groupAim)
}

// The slam releases movement before the walk on its own tick. A queued
// input fires before the movement pass, while an ordinary tap is between ticks.
export function mechOrigin(g,at,jump,origin=g.player){
  const {player:u,time:t}=g
  if(!steeringInput(g))return origin
  const pending=walkPending(g,u)
  const resume=jump?jump-1/tickRate:pending?t-1/tickRate:t
  return steerBefore(g,u,at,resume,origin,pending?0:1)
}

// Taps and portraits rank targets and take their bearing at release,
// before turning for the later hit. A fixed drag keeps its own axis.
export function strikeRelease(g,slot,wait=previewWait(g,slot)){
  if(!wait)return
  const {player:u,time:t}=g,start=advanceTime(t,wait)
  const jump=u.mechJump&&impactTime(t,u.mechJump.start+slamContact-t)
  const origin=slot?mechOrigin(g,start,jump):steerBefore(g,u,start)
  // A queued tap selects its target after the slide on the release tick.
  return {origin,point:e=>e.hammerDash?strikeDashPoint(g,e,start):strikePoint(g,e,start)}
}

// Turning straight at a moving hero can lose a hit if they stop, or
// miss a runner just beyond the front edge but within a corner's reach.
function smashHeading(origin,target,point,direct,area=clawArea){
  const x=point.x-origin.x,y=point.y-origin.y,d=Math.hypot(x,y)
  const lead=d>1e-8?{x:x/d,y:y/d}:direct
  const centered=coversStrike(area,origin,lead,point)
  if(centered&&coversStrike(area,origin,lead,target))return lead
  // Use the full corner for the priority hero. Group turns still reserve
  // a degree on each side before adding a secondary hit.
  const reach=strikeRange(area)
  if(d>reach+1e-8)return
  if(d>=reach-1e-8){
    // At exact corner reach the valid interval shrinks to a point.
    if(coversStrike(area,origin,direct,point)&&coversStrike(area,origin,direct,target))return direct
    const angle=Math.atan2(y,x),offset=Math.atan2(area.width,area.hi)
    const left=facing(angle+offset),right=facing(angle-offset)
    return coversStrike(area,origin,left,target)?left:right
  }
  const cuts=[],moving=windows(cuts,area,origin,point,0)
  const stopped=point===target?moving:windows(cuts,area,origin,target,0)
  cuts.sort((a,b)=>a-b)
  let best=0,result=centered?lead:undefined
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    const angle=(cuts[i]+width/2)%turn
    if(width<1e-8||!contains(moving,angle))continue
    const both=contains(stopped,angle)
    if(centered&&!both)continue
    const score=(both?turn:0)+width
    if(score>best){best=score;result=facing(angle)}
  }
  return result
}

export function smashFrame(g){
  const {player:u,time:t}=g
  const at=impactTime(t,previewWait(g,1)+clawContact)
  const jump=u.mechJump&&impactTime(t,u.mechJump.start+slamContact-t)
  const origin=mechOrigin(g,at,jump)
  const predict=e=>strikePoint(g,e,at)
  return {origin,at,predict}
}

export function tapSmash(g,target,direct,locked){
  return aimedStrike(g,g.player,clawArea,target,direct,smashFrame(g),!locked&&g.settings.groupAim)
}

// Bots cast immediately from their own position. Never use the local
// player's joystick, skill queue or assist preferences to aim for them.
export function botStrike(g,u,area,target,direct){
  if(g.concealed(target,u.team))return
  const at=contactTime(area,g.time,u)
  const predict=e=>strikePoint(g,e,at,u,true)
  return aimedStrike(g,u,area,target,direct,{origin:u,at,predict},true)
}

function aimedStrike(g,u,area,target,direct,{origin,at,predict},group){
  if(!eligible(target,area,at)||leftBefore(g,target,at))return
  const point=predict(target)
  if(!point)return
  const stopped=strikeDash(target)||target.halberd?point:target
  let lead
  if(area===slashArea)lead=thrustHeading(origin,stopped,point,direct)
  else if(origin!==u||point!==target||!coversStrike(area,origin,direct,point)){
    lead=smashHeading(origin,stopped,point,direct)
    // The runner can leave the box entirely. Retain a hit if they stop.
    if(!lead&&point!==stopped)lead=smashHeading(origin,target,target,direct)
  }
  if(group){
    const turn=strikeAim(g,u,area,target,lead||direct,e=>e===target?point:predict(e),{origin,at})
    if(turn)return turn
  }
  return lead===direct?undefined:lead
}

// Flash turns the box and moves its origin along the same heading.
// Offset both edges by the reachable blink distance, then check the
// actual walk from the new landing in case the bank changes the path.
export function smashFlash(g,u,target,direct){
  const t=g.time,at=impactTime(t,u.claw.start+clawContact-t)
  if(!eligible(target,clawArea,at)||leftBefore(g,target,at))return direct
  const point=strikePoint(g,target,at)
  if(!point||point===target)return direct
  const landing=flashLanding(u,direct)
  if(!landing)return direct
  const jump=u.mechJump&&impactTime(t,u.mechJump.start+slamContact-t)
  const center=mechOrigin(g,at,jump,landing)
  if(coversStrike(clawArea,center,landing.face,point))return direct
  const d=Math.hypot(landing.x-u.x,landing.y-u.y)
  const area={lo:clawArea.lo+d,hi:clawArea.hi+d,width:clawArea.width}
  const origin={x:u.x+(center.x-landing.x),y:u.y+(center.y-landing.y)}
  const lead=smashHeading(origin,target,point,direct,area)
  const dest=lead&&flashTurn(u,landing,lead)
  if(!dest)return direct
  const actual=mechOrigin(g,at,jump,dest)
  return coversStrike(clawArea,actual,dest.face,point)?lead:direct
}

// A returning pass can end the target's dash before the replacement
// skill opens. Sample only the Sweep's active ticks, excluding late fire.
export function sweepEntry(g,e,origin,at=impactTime(g.time,previewWait(g,2)+sweep.hit)){
  const prior=returnContact(g,e)
  if(prior?.defeated)return
  if(prior?.stopped)return prior.stopped
  const end=advanceTime(at,sweep.active)
  for(;at<end-1e-8;at=advanceTime(at,1/tickRate)){
    const p=strikeDashPoint(g,e,at)
    if(p&&Math.hypot(p.x-origin.x,p.y-origin.y)<=sweep.radius+1e-8)return p
  }
}

// Group assistance has to keep the priority hero in the sector at
// contact. Lead can turn a miss into a hit against a crossing dash.
export function tapSweep(g,origin,target,direct,locked){
  const at=impactTime(g.time,previewWait(g,2)+sweep.hit)
  const predict=e=>g.settings.leadAim&&strikeDash(e)?sweepEntry(g,e,origin,at):
    returnContact(g,e)?.stopped||strikePoint(g,e,at)
  const p=predict(target)
  let v=direct
  if(g.settings.leadAim&&p&&!coversStrike(sweepArea,origin,v,p)){
    const x=p.x-origin.x,y=p.y-origin.y,d=Math.hypot(x,y)
    if(d&&d<=sweep.radius+1e-8)v={x:x/d,y:y/d}
  }
  if(g.settings.groupAim&&!locked)return strikeAim(g,g.player,sweepArea,target,v,predict,{origin,at})??v
  return v
}

// Never resolve hits to predict them. In particular, a visible Shroud
// cannot supply a soul, and previewing a skill must not consume it.
export function strikePreview(g,area,v,hidden,origin,frame){
  const u=g.player
  if(area===slashArea||area===soulArea){
    frame??=area===soulArea?soulFrame(g):thrustFrame(g,undefined,origin,origin&&u.halberdSlash)
    const targets=[],trails=[]
    const dodge=g.heroes.find(e=>e.halberd&&e.team!==u.team&&e.hp&&!e.retired&&!hidden(e)&&
      !halberdPoint(e,frame.at)&&coversStrike(area,frame.origin,v,halberdPosition(e,frame.at)))
    for(const {e,p} of candidates(g,u,area,frame.origin,hidden,frame.predict,frame.at,true)){
      const inside=coversStrike(area,frame.origin,v,p)
      if(inside)targets.push(e)
      if(e!==p&&(inside||coversStrike(area,frame.origin,v,e)))trails.push({target:e,p,inside})
    }
    const souls=area===soulArea?Math.min(3,targets.length):0
    return {targets,trails,dodge,souls,shield:souls?soulShield(u,souls):0}
  }
  origin??=(area===sweepArea&&sweepOrigin(u,2))||u
  const targets=[]
  for(const {e} of candidates(g,u,area,origin,hidden)){
    if(coversStrike(area,origin,v,e))targets.push(e)
  }
  return {targets,souls:0,shield:0}
}
