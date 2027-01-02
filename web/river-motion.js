import {fork} from './unit.js'
import {skillCost} from './skill-mana.js'
import {chargeMotion} from './assets/arthur-motion.js'
import {attackDashRoute,chargeRoute,thunderRoute} from './attack-dash.js'
import {chargeDash,chargeWindow} from './arthur-timing.js'
import {ridePath,recallTick,endRecall,vaultMotion} from './wukong.js'
import {tempestPoint} from './kaizer.js'
import {halberdPoint,leapDuration,landing} from './lu-bu.js'
import {homingMotion,combatSpeed} from './homing-arrival.js'
import {manualHero} from './difficulty.js'
import {steeringPath} from './ground-steering.js'
import {areaLanding,shape} from './aim.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {open} from './nav.js'

function leap(u){
  const {start,to}=u.halberd
  return {to,end:advanceTime(start,leapDuration),point:at=>halberdPoint(u,at)}
}

export function riverMotion(g,u=g.player){
  return u.halberd&&!u.staffDash&&!u.chargeDash&&!u.lightningDash?leap(u):attackDashRoute(g,u)
}

// Sling passes before every dash. Brand moves in caster order. Neither
// gets the current tick's walk, even on the first step after landing.
function beforeDash(g,u,path,end){
  const first=impactTime(g.time,0),last=impactTime(g.time,end-g.time)
  return at=>at>last?path(at):at<=first?u:path(advanceTime(at,-1/tickRate))
}

export const advancing=u=>!!u.leap||u.sweepDash?.kind==='advance'
const dashOnly=motion=>at=>at<=motion.end?motion.point(at):motion.to

// Delayed blasts and pulse fields sample after displacement and before
// walking. A teammate's dash is visible, but only the local hero can
// supply a held direction for steps after the dash.
export function blastMotion(g,u,early=false,fightAt){
  if(u.tempestDash||advancing(u)){
    // Advance moves during hero scans, but its vault moves after the
    // projectile pass. Only the approach can be one step ahead of Sling.
    const path=homingMotion(g,u,fightAt)
    const end=u.tempestDash?.end??path.contactAt??u.sweepDash?.end
    return early&&end!=null?beforeDash(g,u,path,end):path
  }
  if(!(u.staffDash?.to||u.chargeDash?.to||u.lightningDash?.end))return
  const motion=riverMotion(g,u)
  if(!motion){
    // A lost lock or stun cancels the dash on the next tick. A held
    // direction can still resume before the blast once control returns.
    const {move,attack}=g.input
    return u===manualHero(g)&&!attack&&(move.x||move.y)?steeringPath(g,u,fightAt):()=>u
  }
  const path=u===manualHero(g)?riverPath(g,motion,fightAt):dashOnly(motion)
  return early?beforeDash(g,u,path,motion.end):path
}

// Only preview casts available on release. While a skill is queued the
// hero can still move or be interrupted before its start point is known.
export function aimedRiverMotion(g,guide){
  const {player:u,time:t,input:i}=g,id=u.hero.id
  const slot=id===193||id===167?1:id===123?2:id===166||id===537?0:null
  if(slot==null||!i.preview||i.cancel||i.castError||i.shape!==shape(u.hero,slot)||
    !u.ranks[slot]||u.teleport||skillDelay(g,slot)||guide?.stop)return
  if(id===123){
    if(u.cd[2]>t||u.mana<skillCost(u,2))return
    const to=areaLanding(u,i.shape,i.preview)
    return {...leap({x:u.x,y:u.y,halberd:{start:t,to}}),guardUntil:advanceTime(t,landing)}
  }
  if(!i.dashPath||!guide)return
  if(id===167){
    if(!guide.path||guide.path.stop)return
    return vaultMotion(u,guide.dir,guide.path,t)
  }
  if(id===166){
    if(!guide.path)return
    const d={to:guide.path.end,end:advanceTime(t,chargeDash),wave:{start:t,p:u},samples:chargeMotion.Spell1}
    return {...chargeRoute(d),valiantUntil:advanceTime(t,chargeWindow)}
  }
  const d=guide.dash
  if(!d)return
  if(id===537)return thunderRoute(d)
  return {to:d.to,end:d.end,point:at=>tempestPoint(d,at)}
}

// A held direction resumes after landing. A flick is spent in flight.
// Neutrals normally resolve after the hero has taken that tick's step.
export function riverPath(g,motion,fightAt,walkFirst,walkAs){
  const {move,attack}=g.input,{end,to,point,valiantUntil,leapSpeed}=motion
  let walk
  if(!attack&&(move.x||move.y)){
    const runner={...g.player,...to,walkFrom:end}
    if(valiantUntil)runner.valiantUntil=valiantUntil
    if(leapSpeed)runner.leapSpeed=leapSpeed
    walk=steeringPath(g,runner,fightAt,walkAs)
  }
  const last=leapSpeed&&!walkFirst?impactTime(g.time,end-g.time):end
  return at=>at<=last?point(at,walkFirst):walk?walk(walkFirst?advanceTime(at,1/tickRate):at):to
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
  const runner=cancel&&fork(u)
  if(runner)endRecall(runner)
  const ride=!groundAt&&!cancel&&u.nimbus&&ridePath(g,u)
  const motion=!groundAt&&riverMotion(g,u)
  const path=fightAt=>{
    // Visible teammates can cross a queued pulse before its scan.
    // Only the player can resume walking with the local joystick.
    if(motion&&u!==g.player)return dashOnly(motion)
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
      const end=u.tempestDash?.end??u.hammerDash?.end??motion?.end
      if(groundAt||u.halberd||!end||at+1e-8>=end)return
      const before=route
      // Thunderblaze backs out of a wall on its cancelled step.
      let to=p
      if(u.lightningDash)for(let t=at;!open(to.x,to.y);){
        t=advanceTime(t,-1/tickRate)
        if(t<=g.time){to=u.lightningDash.safe??u.lightningDash.start;break}
        to=before(t)
      }
      const body=Object.assign(fork(u),{x:to.x,y:to.y,tempestDash:null,hammerDash:null,lightningDash:null,staffDash:null,chargeDash:null,walkFrom:at})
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
