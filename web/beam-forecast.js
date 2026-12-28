import {beamGap,beamReach,beamWidth,turnBeam,beamInterrupted} from './beam.js'
import {manualHero} from './difficulty.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

export function channeling(a,team,t){
  const shot=a.beamShot
  return shot&&a.team===team&&a.hp&&!a.retired&&a.beam>t&&shot.start===a.beamStart&&shot.life===a.life
}

// Use the actual remaining jobs. A recast can leave canceled pulses
// in the queue, and a partial tick can change the next arrival.
export function beamPulses(g,a,end=Infinity){
  const events=[],source={x:a.x,y:a.y,face:a.face}
  // Control breaks the channel after this tick's queued pulse.
  const next=advanceTime(g.time,1/tickRate)
  const last=beamInterrupted(a,next)?Math.min(end,next+1e-8):end
  const steer=a===manualHero(g)&&(g.input.beamAim||g.input.move)
  let turned=0
  for(const [order,job] of g.queue.entries()){
    if(job.u!==a||job.fn.beamShot!==a.beamShot||job.life!==a.life||job.at>last||job.at>=a.beam)continue
    const at=impactTime(g.time,job.at-g.time)
    if(at>=a.beam)continue
    const n=Math.round((at-g.time)*tickRate)
    // Contact precedes steering. Project held input only and keep
    // the bot's current bearing without touching its targeting history.
    if(steer&&(steer.x||steer.y))while(turned<n-1){
      turnBeam(source,steer,1/tickRate)
      turned++
    }
    events.push({a,source:{...source},at,n,order,shot:a.beamShot})
  }
  return events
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
