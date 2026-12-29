import {chargeMotion} from './assets/arthur-motion.js'
import {chargePoint} from './arthur.js'
import {chargeDash,chargeWindow} from './arthur-timing.js'
import {staffPoint,staffTravel,ridePath,recallTick,endRecall} from './wukong.js'
import {tempestPoint} from './kaizer.js'
import {halberdPoint,leapDuration,landing,takeoffTick} from './lu-bu.js'
import {thunderPoint,dashDuration} from './devara-motion.js'
import {homingMotion,combatSpeed} from './homing-arrival.js'
import {manualHero} from './difficulty.js'
import {steeringPath} from './ground-steering.js'
import {areaLanding,shape} from './aim.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {targetable} from './targeting.js'
import {open} from './nav.js'

// Reuse the live displacement clocks. A staff swing and a charged
// attack have different travel and damage frames.
function charge(d){
  return {to:chargePoint(d,d.end),end:d.end,point:at=>chargePoint(d,at)}
}

function thunder(d){
  return {to:d.end,end:d.at+dashDuration,point:at=>thunderPoint(d.start,d.end,d.length,at-d.at)}
}

function leap(u){
  const {start,to}=u.halberd
  return {to,end:advanceTime(start,leapDuration),point:at=>halberdPoint(u,at)}
}

export function riverMotion(g,u=g.player){
  const d=u.staffDash||u.chargeDash||u.lightningDash
  if(!d)return u.halberd?leap(u):undefined
  const next=impactTime(g.time,0)
  if(u.stun>next){
    if(u.lightningDash&&!open(u.x,u.y))return {to:d.safe??d.start,end:g.time}
    return
  }
  if(u.lightningDash)return thunder(d)
  const shot=d.shot,target=shot?.v??d.target
  if(shot&&(shot.done||u.life!==shot.sourceLife||g.concealed(target,u.team))||
     u.staffDash&&u.life!==d.life||target&&!targetable(target,next,shot?.life??d.targetLife))return
  const route=u.staffDash?{to:d.to,end:d.start+staffTravel,point:at=>staffPoint(d,at)}:charge(d)
  // Both attacks stop before moving on the tick the target lifts off.
  if(target?.halberd){
    const lift=takeoffTick(target,g.time)
    if(lift<=route.end+1e-8){
      if(lift<=next)return
      route.end=advanceTime(lift,-1/tickRate)
      route.to=route.point(route.end)
    }
  }
  return route
}

// Sling passes before every dash. Brand moves in caster order. Neither
// gets the current tick's walk, even on the first step after landing.
function beforeDash(g,u,path,end){
  const first=impactTime(g.time,0),last=impactTime(g.time,end-g.time)
  return at=>at>last?path(at):at<=first?u:path(advanceTime(at,-1/tickRate))
}

// Delayed blasts and pulse fields sample after displacement and before
// walking. A teammate's dash is visible, but only the local hero can
// supply a held direction for steps after the dash.
export function blastMotion(g,u,early=false,fightAt){
  if(u.tempestDash){
    const path=homingMotion(g,u,fightAt)
    return early?beforeDash(g,u,path,u.tempestDash.end):path
  }
  if(!(u.staffDash?.to||u.chargeDash?.to||u.lightningDash?.end))return
  const motion=riverMotion(g,u)
  if(!motion){
    // A lost lock or stun cancels the dash on the next tick. A held
    // direction can still resume before the blast once control returns.
    const {move,attack}=g.input
    return u===manualHero(g)&&!attack&&(move.x||move.y)?steeringPath(g,u,fightAt):()=>u
  }
  const path=u===manualHero(g)?riverPath(g,motion,fightAt):at=>at<=motion.end?motion.point(at):motion.to
  return early?beforeDash(g,u,path,motion.end):path
}

// Only preview casts available on release. While a skill is queued the
// hero can still move or be interrupted before its start point is known.
export function aimedRiverMotion(g,guide){
  const {player:u,time:t,input:i}=g,id=u.hero.id
  const slot=id===193?1:id===123?2:id===166||id===537?0:null
  if(slot==null||!i.preview||i.cancel||i.castError||i.shape!==shape(u.hero,slot)||
    !u.ranks[slot]||u.teleport||skillDelay(g,slot)||guide?.stop)return
  if(id===123){
    if(u.cd[2]>t||u.mana<u.hero.cost[2])return
    const to=areaLanding(u,i.shape,i.preview)
    return {...leap({x:u.x,y:u.y,halberd:{start:t,to}}),guardUntil:advanceTime(t,landing)}
  }
  if(!i.dashPath||!guide)return
  if(id===166){
    if(!guide.path)return
    const d={to:guide.path.end,end:advanceTime(t,chargeDash),wave:{start:t,p:u},samples:chargeMotion.Spell1}
    return {...charge(d),valiantUntil:advanceTime(t,chargeWindow)}
  }
  const d=guide.dash
  if(!d)return
  if(id===537)return thunder(d)
  return {to:d.to,end:d.end,point:at=>tempestPoint(d,at)}
}

// A held direction resumes after landing. A flick is spent in flight.
// Neutrals normally resolve after the hero has taken that tick's step.
export function riverPath(g,motion,fightAt,walkFirst,walkAs){
  const {move,attack}=g.input,{end,to,point,valiantUntil}=motion
  let walk
  if(!attack&&(move.x||move.y)){
    const runner={...g.player,...to,walkFrom:end}
    if(valiantUntil)runner.valiantUntil=valiantUntil
    walk=steeringPath(g,runner,fightAt,walkAs)
  }
  return at=>at<=end?point(at):walk?walk(walkFirst?advanceTime(at,1/tickRate):at):to
}

// Scans in the job queue run after displacement and before walking.
// The first unblocked contact grounds Nimbus or starts combat before
// that tick's next step. Revisit later scans along the resulting path.
export function pulseRoute(g,u,groundAt,walkAs){
  // A held stick cancels Recall after the next queue pass. Nimbus
  // returns to its last safe point before that first walking step.
  const next=impactTime(g.time,0)
  const moves=u===manualHero(g)&&(g.input.move.x||g.input.move.y||g.input.attack)
  const cancel=!groundAt&&u.recall&&(moves||u.stun>next||u.silence>next)
  const runner=cancel&&{...u}
  if(runner)endRecall(runner)
  const ride=!groundAt&&!cancel&&u.nimbus&&ridePath(g,u)
  const motion=!groundAt&&u===g.player&&riverMotion(g)
  const path=fightAt=>{
    if(!runner)return motion?riverPath(g,motion,fightAt,false,walkAs):homingMotion(g,u,fightAt,false,walkAs)
    const walk=moves&&!g.input.attack&&steeringPath(g,runner,fightAt,walkAs)
    return at=>at<=next?u:walk?walk(at):runner
  }
  let route=groundAt||ride?.before||path()
  let recall=!groundAt&&!cancel&&u.recall&&recallTick(u,g.time),first=true
  return {
    fixed:!route&&!u.halberd,
    returned:at=>recall&&recall<at-1e-8,
    targetAt:at=>route?route(at):halberdPoint(u,at),
    // Each dash moves before a claw or slam. The next step is
    // cancelled, so only a held walk can resume from this point.
    stopDash(at,p){
      const end=u.tempestDash?.end??motion?.end
      if(groundAt||u.halberd||!end||at+1e-8>=end)return
      const before=route
      // Thunderblaze backs out of a wall on its cancelled step.
      let to=p
      if(u.lightningDash)for(let t=at;!open(to.x,to.y);){
        t=advanceTime(t,-1/tickRate)
        if(t<=g.time){to=u.lightningDash.safe??u.lightningDash.start;break}
        to=before(t)
      }
      const body={...u,x:to.x,y:to.y,tempestDash:null,lightningDash:null,staffDash:null,chargeDash:null,walkFrom:at}
      const walk=moves&&!g.input.attack&&steeringPath(g,body,at,walkAs)
      route=t=>t<=at?before(t):walk?walk(t):to
    },
    contact(at){
      if(!first)return
      first=false
      recall=0
      if(ride)ride.ground(at)
      else if(!groundAt&&route&&combatSpeed(u,g.time))route=path(at)
    }
  }
}
