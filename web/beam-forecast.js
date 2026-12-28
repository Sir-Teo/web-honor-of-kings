import {beamGap,beamReach,beamWidth,turnBeam} from './beam.js'
import {manualHero} from './difficulty.js'
import {advanceTime,tickRate} from './match-clock.js'

export function channeling(a,team,t){
  const shot=a.beamShot
  return shot&&a.team===team&&a.hp&&!a.retired&&a.beam>t&&shot.start===a.beamStart&&shot.life===a.life
}

// Use the actual remaining jobs. A recast can leave canceled pulses
// in the queue, and a partial tick can change the next arrival.
export function beamForecast(g,team,seconds,include){
  if(g.replay)return
  const end=g.time+seconds+1e-8,events=[],range=beamReach+beamWidth
  let steer
  for(const a of g.heroes){
    if(!channeling(a,team,g.time)||!include(a,range,a))continue
    const source=Object.create(a)
    // Control breaks the channel after this tick's queued pulse.
    const next=advanceTime(g.time,1/tickRate)
    const last=a.stun>next||a.silence>next?Math.min(end,next+1e-8):end
    if(a===manualHero(g)){
      const aim=g.input.beamAim||g.input.move
      if(aim&&(aim.x||aim.y))steer=()=>turnBeam(source,aim,1/tickRate)
    }
    for(const [order,job] of g.queue.entries()){
      if(job.u!==a||job.fn.beamShot!==a.beamShot||job.life!==a.life||job.at>last||job.at>=a.beam)continue
      events.push({a,source,at:job.at,order,shot:a.beamShot})
    }
  }
  if(!events.length)return
  return {
    pending:()=>events.length>0,
    advance(frame,hit){
      // Pulses resolve before steering on this tick. Never run a bot's
      // targeting logic or alter its observation history during a draw.
      for(let i=0;i<events.length;){
        const {a,source,at,order,shot}=events[i]
        if(frame.time+1e-8<at){i++;continue}
        events.splice(i,1)
        if(frame.time>=a.beam)continue
        for(const b of frame.enemies(a,range,source)){
          if(beamGap(source,b)<=0)hit(a,b,shot.power,'beam',{burn:shot.burn,order})
        }
      }
      steer?.()
    }
  }
}
