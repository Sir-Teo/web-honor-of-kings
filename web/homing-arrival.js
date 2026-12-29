import {supportDash} from './support-motion.js'
import {gainSpinStack,hammerPulseAt,spinPulses} from './wuyan.js'
import {attackDashRoute} from './attack-dash.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {windBonus} from './boots.js'
import {homingWait} from './projectiles.js'
import {projectilePoint} from './kaizer.js'
import {nimbusPoint,advanceSupport,leapPoint,vaultDuration} from './wukong.js'
import {steering,steeringPath} from './ground-steering.js'

// One forecast can contain several bolts. Share positions, but never
// cache across draws since a stick reversal can happen between ticks.
// A caller projecting a launch can update a private runner between scans.
export function defenseMotion(g,u,fightAt,runner=u,walkAs){
  if(!g||g.replay||g.botPlayer||u!==g.player||u.nimbus||!g.input?.move)return false
  if(!steering(g,u))return false
  if(!runner.hurricane)return steeringPath(g,runner,fightAt,walkAs)
  // A Hurricane Hammer stack applies before the walk on the pulse tick.
  // Keep the cursor private even if several bolts reuse the same route.
  const spin={...runner.hurricane}
  return steeringPath(g,runner,fightAt,(actor,at)=>{
    while(spin.count<spinPulses&&hammerPulseAt(spin,spin.count)<=at+1e-8)gainSpinStack(spin)
    const body=walkAs?walkAs(actor,at):actor
    return Object.assign(Object.create(body),{hurricane:spin.count<spinPulses?spin:null})
  })
}

// Attack dashes move before released bolts. A tower picking its next
// target also sees the walk after landing, which follows bolt contact.
export function homingMotion(g,u,fightAt,afterWalk=false,walkAs){
  const sample=walk=>walk&&afterWalk?at=>walk(advanceTime(at,1/tickRate)):walk
  let dash,end,vault
  if(u.tempestDash){
    dash=at=>projectilePoint(g,u,at)
    end=u.tempestDash.end
  }else if(u.staffDash?.to||u.chargeDash?.to||u.lightningDash?.end){
    const path=attackDashRoute(g,u)
    end=path?.end??g.time
    dash=path?at=>at+1e-8>=end?path.to:path.point(at):()=>u
  }else if(u.leap||u.sweepDash?.kind==='advance'){
    // The contact scan runs before bolts. The airborne step comes
    // afterwards, but still precedes a fresh tower lock on this tick.
    const sweep=u.sweepDash
    if(u.stun>impactTime(g.time,0)||u.leap&&(u.recall||u.life!==u.leap.life)||
      sweep&&(u.life!==sweep.life||u.action!==sweep.action||!g.units||u.team!==g.player?.team)){
      dash=()=>u
      end=g.time
    }else{
      dash=u.leap?at=>leapPoint(u.leap,afterWalk?at:advanceTime(at,-1/tickRate)):advanceSupport(g,u,afterWalk)
      vault=u.leap??dash.leap
      end=vault?vault.start+vaultDuration:sweep.end
    }
  }else if(u.sweepDash||u.star?.returnAt>g.time||u.dianMotion||u.hammerDash){
    dash=supportDash(g,u,g.player?.team??u.team)
    if(!dash)return sample(defenseMotion(g,u,fightAt,u,walkAs))
    end=u.sweepDash?.end??u.hammerDash?.end??u.dianMotion?.until??u.star.returnAt
  }else return sample(defenseMotion(g,u,fightAt,u,walkAs))
  if(u!==g.player||!g.input?.move?.x&&!g.input?.move?.y)return dash
  // A flick consumed during the dash cannot replay after landing.
  const to=vault?leapPoint(vault,end):dash(end)
  const runner={...u,x:to.x,y:to.y,tempestDash:null,staffDash:null,chargeDash:null,lightningDash:null,
    leap:null,sweepDash:null,hammerDash:null,dianMotion:null,star:null,walkFrom:to===u?u.walkFrom:end}
  if(vault)runner.leapSpeed=vault.start+1
  const scene=Object.assign(Object.create(g),{player:runner})
  const walk=sample(defenseMotion(scene,runner,fightAt,runner,walkAs))
  if(!walk)return dash
  const last=!afterWalk&&vault?impactTime(g.time,end-g.time):end
  const motion=at=>to!==u&&at<=last?dash(at):walk(at)
  if(dash.contactAt!=null)motion.contactAt=dash.contactAt
  return motion
}

// Sprint, Divine Wind and Kaizer's passive all change speed in combat.
// An absorbed hit starts combat before the walk on its tick. Immunity
// and a lost target lock leave the out-of-combat speed intact.
export const combatSpeed=(u,t)=>u.sprintUntil>t||windBonus(u)>0||u.hero?.id===193
export function retimeVolley(g,u,hits){
  const t=g.time
  if(u.teleportGuards||g.practice?.guard.has(u)||u.untargetableUntil>impactTime(t,0))return
  let first=Infinity,walk
  for(const {at,source} of hits){
    if(at<first&&!(u.invulnerable>at||u.immune>at||source.expires<at-1e-8))first=at
  }
  if(!Number.isFinite(first))return
  for(const hit of hits)if(hit.at>first){
    walk??=homingMotion(g,u,first)
    if(!walk)break
    const s=hit.source
    hit.at=homingArrival(s,t,u,s.flyAt,walk)
  }
  return first
}

// A released bolt follows its target even if its source changes focus or falls.
// Chase the pre-movement pose on each tick. Never advance the live bolt or rider.
export function homingArrival(s,t,u=s.v,flyAt=s.flyAt,walk){
  const ride=u.nimbus&&Number.isFinite(u.recall)
  if(!ride&&!walk||!(s.speed>0)){
    const shot=flyAt===s.flyAt?s:{...s,flyAt}
    return impactTime(t,homingWait(shot,t,u))
  }
  const rider=ride&&{x:u.x,y:u.y},dt=1/tickRate
  let {x,y}=s
  for(let i=1;;i++){
    const at=advanceTime(t,i*dt)
    if(!(flyAt>at+1e-8)){
      const step=s.speed*(flyAt>at-dt?Math.max(0,at-flyAt):dt)
      const p=rider||walk(at)
      const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)
      if(d<=step+(s.hitRadius||0)+1e-8)return at
      x+=dx/d*step
      y+=dy/d*step
    }
    // A blink can leave a shot far across the map. Limit speculative
    // walking to two seconds, then finish toward the last projected pose.
    if(ride?at>=u.recall:i>=2*tickRate){
      const destination=ride?u.spawn:walk(advanceTime(at,dt))
      return impactTime(at,homingWait({x,y,speed:s.speed,flyAt,hitRadius:s.hitRadius},at,destination))
    }
    if(ride)nimbusPoint(u,at,rider)
  }
}
