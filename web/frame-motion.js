import {advanceRangedFlight} from './ranged.js'
import {inSight} from './vision.js'

// Display only. World coordinates and collision tests stay on the match clock.
// Capture the state before the last fixed step of each browser frame, then
// reuse those endpoints until the next simulation step.
export function frameMotion(game,hidden){
  const samples=new WeakMap()
  const bolts=new WeakMap(),flight={shots:[],time:game.time}
  let start=-Infinity,step=0,frame=0,fraction=1
  function capture(){
    start=game.time
    step++
    for(const u of game.units){
      if(!(u.hero||u.squad)||!u.hp||hidden?.has(u))continue
      let s=samples.get(u)
      if(!s){
        s={}
        samples.set(u,s)
      }
      s.step=step
      s.life=u.life
      s.x0=u.x
      s.y0=u.y
      s.distance=u.runDistance||0
    }
  }
  function prepare(remainder,enabled=true){
    frame++
    const dt=game.time-start
    if(!enabled||!(dt>0&&dt<=1/30+1e-8)||remainder==null){
      fraction=1
      return game.time
    }
    fraction=Math.min(1,Math.max(0,remainder/dt))
    return start+dt*fraction
  }
  function point(u){
    if(fraction===1||!u.moving||!u.hp)return u
    const s=samples.get(u)
    if(!s||s.step!==step||s.life!==u.life)return u
    if(s.frame!==frame){
      // A dash, relocation or push can happen in the same step as walking.
      // Only blend a displacement accounted for entirely by the stride.
      const moved=u.runDistance-s.distance
      if(!(moved>0)||Math.abs(Math.hypot(u.x-s.x0,u.y-s.y0)-moved)>1e-6)return u
      s.x=s.x0+(u.x-s.x0)*fraction
      s.y=s.y0+(u.y-s.y0)*fraction
      s.runDistance=s.distance+moved*fraction
      s.frame=frame
    }
    return s
  }
  // Homing shots move before the next walk step. Follow their current
  // bearing, finishing the last partial step exactly on the hit tick.
  // Keep the shot lists used by damage, targeting and warnings untouched.
  function project(visible){
    const dt=game.time-start
    const progress=fraction<1?fraction:0
    flight.time=progress?game.time+dt*progress:game.time
    flight.shots.length=0
    for(const shot of game.shots){
      const {u,v}=shot
      if(shot.done||shot.launch||shot.meleeAt!=null||u.windup===shot||!visible(shot))continue
      if(!inSight(game,shot,game.player.team))continue
      if(!progress||hidden?.has(v)||!v.hp||v.life!==shot.life){
        flight.shots.push(shot)
        continue
      }
      const dx=v.x-shot.x,dy=v.y-shot.y,distance=Math.hypot(dx,dy)
      const travel=Math.min(distance,shot.speed*dt)*progress
      if(!(travel>0)){
        flight.shots.push(shot)
        continue
      }
      let p=bolts.get(shot)
      if(!p){
        p={}
        bolts.set(shot,p)
      }
      Object.assign(p,shot)
      p.x+=dx*travel/distance
      p.y+=dy*travel/distance
      if(shot.distance!=null)advanceRangedFlight(p,travel,distance)
      flight.shots.push(p)
    }
  }
  return {capture,prepare,point,project,flight}
}
