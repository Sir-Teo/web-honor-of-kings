import {homingMotion,combatSpeed} from './homing-arrival.js'
import {riverMotion,riverPath} from './river-motion.js'
import {halberdPoint} from './lu-bu.js'
import {ridePath,recallTick,endRecall} from './wukong.js'
import {beamGap,beamReach,beamWidth,turnBeam,beamInterrupted} from './beam.js'
import {steeringInput,steeringPath,singleStep} from './ground-steering.js'
import {manualHero} from './difficulty.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

export function channeling(a,team,t){
  const shot=a.beamShot
  return shot&&a.team===team&&a.hp&&!a.retired&&a.beam>t&&shot.start===a.beamStart&&shot.life===a.life
}

// Contact precedes steering. Queued casts turn on the release tick,
// immediate casts on the following tick. A flick lasts one step even
// when the first pulse is still several ticks away.
export function beamSources(g,a,origin=a,face=a.face,wait=0){
  const source={x:origin.x,y:origin.y,face}
  const steer=a===manualHero(g)&&(g.input.beamAim||steeringInput(g))
  const last=steer&&!g.input.beamAim&&singleStep(g)?1:Infinity
  let next=Math.max(1,Math.round(wait*tickRate))
  return n=>{
    if(steer)while(next<n&&next<=last){
      turnBeam(source,steer,1/tickRate)
      next++
    }
    return {...source}
  }
}

// Use the actual remaining jobs. A recast can leave canceled pulses
// in the queue, and a partial tick can change the next arrival.
export function beamPulses(g,a,end=Infinity){
  const events=[],source=beamSources(g,a)
  // Control breaks the channel after this tick's queued pulse.
  const next=advanceTime(g.time,1/tickRate)
  const last=beamInterrupted(a,next)?Math.min(end,next+1e-8):end
  for(const [order,job] of g.queue.entries()){
    if(job.u!==a||job.fn.beamShot!==a.beamShot||job.life!==a.life||job.at>last||job.at>=a.beam)continue
    const at=impactTime(g.time,job.at-g.time)
    if(at>=a.beam)continue
    const n=Math.round((at-g.time)*tickRate)
    events.push({a,source:source(n),at,n,order,shot:a.beamShot})
  }
  return events
}

// A pulse resolves after a committed dash but before the next walk.
// Keep the same shape and job deadlines as the active beam. Never
// guess an enemy's next turn or move the live rider while checking.
export function beamContacts(g,a,u,groundAt,end=Infinity){
  const times=[]
  if(!channeling(a,a.team,g.time))return times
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
    if(!runner)return motion?riverPath(g,motion,fightAt,false):homingMotion(g,u,fightAt)
    const walk=moves&&!g.input.attack&&steeringPath(g,runner,fightAt)
    return at=>at<=next?u:walk?walk(at):runner
  }
  let route=groundAt||ride?.before||path()
  let recall=!groundAt&&!cancel&&u.recall&&recallTick(u,g.time),shroud=u.shroud,first=true
  for(const {at} of beamPulses(g,a,end)){
    if(recall&&recall<at-1e-8)return []
    if(u.invulnerable>at||u.untargetableUntil>at)continue
    const point=route?route(at):halberdPoint(u,at)
    if(!point||beamGap(a,point)>0)continue
    times.push(at)
    if(shroud>at){shroud=0;continue}
    if(first){
      first=false
      recall=0
      if(ride)ride.ground(at)
      else if(!groundAt&&route&&combatSpeed(u,g.time))route=path(at)
    }
  }
  return times
}

export function beamForecast(g,team,seconds,include){
  if(g.replay)return
  const end=g.time+seconds+1e-8,events=[],range=beamReach+beamWidth
  for(const a of g.heroes){
    if(!channeling(a,team,g.time)||!include(a,range,a))continue
    events.push(...beamPulses(g,a,end))
  }
  if(!events.length)return
  return {
    pending:()=>events.length>0,
    advance(frame,hit){
      for(let i=0;i<events.length;){
        const {a,source,at,order,shot}=events[i]
        if(frame.time+1e-8<at){i++;continue}
        events.splice(i,1)
        if(frame.time>=a.beam)continue
        for(const b of frame.enemies(a,range,source)){
          if(beamGap(source,b)<=0)hit(a,b,shot.power,'beam',{burn:shot.burn,order})
        }
      }
    }
  }
}
