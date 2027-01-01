import {tremorPoint} from './lian-po.js'
import {open} from './nav.js'
import {strikePoint} from './gao-motion.js'
import {advanceRangedFlight} from './ranged.js'
import {inSight,teamEffectVisible} from './vision.js'
import {intercept,rocketBox,rocketStep,sunBox,unitContact} from './projectiles.js'
import {sunSpeed} from './hou-yi.js'
import {sweepPoint} from './dash-sweep.js'
import {tempestPoint} from './kaizer.js'
import {leapPoint,staffPoint,nimbusPoint} from './wukong.js'
import {dianPoint} from './dian-motion.js'
import {hammerPoint} from './wuyan.js'
import {heartSpeed,heartFront} from './daji-timing.js'
import {soulPosition} from './daji.js'
import {fanFrame} from './xiao-qiao.js'
import {oakFrame} from './oak-bolt.js'
import {flameFrame} from './angela.js'
import {noteFrame} from './cai-yan.js'
import {slingFrame} from './gao.js'
import {judgmentStep} from './judgment.js'
import {featherFrame} from './garuda.js'
import {vaultApproach,vaultReturn} from './yu-timing.js'

// Display only. World coordinates and collision tests stay on the match clock.
// Capture the state before the last fixed step of each browser frame, then
// reuse those endpoints until the next simulation step.
export function frameMotion(game,hidden){
  const samples=new WeakMap()
  const bolts=new WeakMap(),flight={shots:[],rockets:[],sunArrows:[],dajiShots:[],oakBolts:[],fireballs:[],
    fans:new Map(),timeShots:[],notes:[],daggers:[],judgments:[],feathers:[],time:game.time}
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
    const smooth=enabled&&dt>0&&dt<=1/30+1e-8&&remainder!=null
    fraction=smooth?Math.min(1,Math.max(0,remainder/dt)):1
    flight.travelTime=fraction<1?start+dt*fraction:game.time
    return flight.travelTime
  }
  function point(u){
    if(fraction===1||!u.hp)return u
    const dash=u.sweepDash||u.tempestDash||u.leap||u.staffDash||u.dianMotion||u.strike||u.hammerDash||
      (u.star?.preview&&u.star)
    const leap=u.tremor?.origin&&!u.tremor.landed
    const riding=u.nimbus&&!game.replay
    if(!u.moving&&!dash&&!u.vault&&!leap&&!riding)return u
    const s=samples.get(u)
    if(!s||s.step!==step||s.life!==u.life)return u
    if(s.frame!==frame){
      // Draw the same accelerating route as the next simulation step.
      // Replays already carry interpolated positions. Never advance the
      // live safe point, which belongs to the last completed tick.
      if(riding){
        if(hidden?.has(u)||u.nimbus.ramp==null)return u
        nimbusPoint(u,game.time+(game.time-start)*fraction,s)
        s.runDistance=u.runDistance
        s.frame=frame
        return s
      }
      if(leap&&!dash){
        const p=tremorPoint(u.tremor,game.time+(game.time-start)*fraction)
        if(!open(p.x,p.y))return u
        s.x=p.x;s.y=p.y;s.runDistance=u.runDistance;s.frame=frame
        return s
      }
      if(u.vault){
        const {origin,impact,target,life}=u.vault
        if(!origin||hidden?.has(u))return u
        if(!impact&&(!target?.hp||target.life!==life||hidden?.has(target)))return u
        const age=game.time+(game.time-start)*fraction-u.vault.start
        const k=impact?1-vaultReturn(age):vaultApproach(age)
        const end=impact||target
        s.x=origin.x+(end.x-origin.x)*k
        s.y=origin.y+(end.y-origin.y)*k
        s.runDistance=u.runDistance
        s.frame=frame
        return s
      }
      if(dash){
        if(u.stun>game.time||dash.life!==u.life||hidden?.has(u))return u
        // Unlike free walking, this stroke has a known landing and fixed
        // clock. Keep pose, camera and the leading effect on one sample.
        const sample=u.leap?leapPoint:u.staffDash?staffPoint:u.tempestDash?tempestPoint:
          u.dianMotion?dianPoint:u.strike?strikePoint:dash.preview||sweepPoint
        const delta=(game.time-start)*fraction
        const p=u.hammerDash?hammerPoint(u,game.time,delta):sample(dash,game.time+delta)
        s.x=p.x;s.y=p.y
        s.runDistance=u.runDistance
        s.frame=frame
        return s
      }
      // A dash, relocation or push can happen in the same step as walking.
      // Only blend a displacement accounted for entirely by the stride.
      const moved=u.runDistance-s.distance
      if(!(moved>0)||Math.abs(Math.hypot(u.x-s.x0,u.y-s.y0)-moved)>1e-6)return u
      // A late release can leave less than a millisecond for a stride.
      // At high refresh rates the earlier frames must still be planted.
      const from=u.strideStart
      const progress=from>start&&from<game.time?
        Math.max(0,(flight.travelTime-from)/(game.time-from)):fraction
      s.x=s.x0+(u.x-s.x0)*progress
      s.y=s.y0+(u.y-s.y0)*progress
      s.runDistance=s.distance+moved*progress
      s.frame=frame
    }
    return s
  }
  function copy(shot){
    let p=bolts.get(shot)
    if(!p){
      p={}
      bolts.set(shot,p)
    }
    return Object.assign(p,shot)
  }
  // Global shots also appear on the minimap, even outside this camera.
  // Only a visible hero may shorten the drawn segment before contact.
  function globalShots(list,out,shape,dt,progress){
    out.length=0
    for(const shot of list){
      if(shot.drawing)continue
      if(!teamEffectVisible(game,shot.u.team,shot))continue
      if(!progress){out.push(shot);continue}
      const rocket=shape===rocketBox
      const step=rocket?rocketStep(shot,dt):dt*sunSpeed
      const targets=hidden?.size?game.heroes.filter(u=>!hidden.has(u)):game.heroes
      const hit=intercept(game,shot,step,shape,targets)
      const distance=rocket&&!hit?rocketStep(shot,dt*progress):(hit?.distance??step)*progress
      const p=copy(shot)
      p.x+=p.dx*distance
      p.y+=p.dy*distance
      if(p.travel!=null)p.travel+=distance
      out.push(p)
    }
  }
  // Homing shots move before the next walk step. Follow their current
  // bearing, finishing the last partial step exactly on the hit tick.
  // Keep the shot lists used by damage, targeting and warnings untouched.
  function project(visible){
    const dt=game.time-start
    const progress=fraction<1?fraction:0
    flight.time=progress?game.time+dt*progress:game.time
    flight.fans.clear()
    for(const u of game.heroes){
      const f=u.fan
      if(f?.x==null||!visible(f)||!inSight(game,f,game.player.team))continue
      // Never use a hidden caster's movement to predict a returning shot.
      flight.fans.set(u,fanFrame(f,hidden?.has(u)?null:u,dt*progress,flight.time))
    }
    globalShots(game.sunArrows,flight.sunArrows,sunBox,dt,progress)
    globalShots(game.rockets,flight.rockets,rocketBox,dt,progress)
    flight.fireballs.length=0
    for(const b of game.fireballs||[]){
      if(!b.launched||!visible(b)||!inSight(game,b,game.player.team))continue
      const p=flameFrame(game,b,dt,progress,hidden)
      if(inSight(game,p,game.player.team))flight.fireballs.push(p)
    }
    flight.oakBolts.length=0
    for(const b of game.oakBolts||[]){
      if(!visible(b)||!inSight(game,b,game.player.team))continue
      const point=progress?oakFrame(b,dt*progress,game.time):b
      if(point===b||inSight(game,point,game.player.team))flight.oakBolts.push(point)
    }
    flight.feathers.length=0
    for(const shot of game.feathers||[]){
      if(shot.hand||shot.release>game.time||!visible(shot)||!inSight(game,shot,game.player.team))continue
      if(!progress||game.replay){flight.feathers.push(shot);continue}
      const p=copy(shot)
      featherFrame(game,p,dt*progress,hidden)
      if(inSight(game,p,game.player.team))flight.feathers.push(p)
    }
    flight.judgments.length=0
    for(const shot of game.judgments||[]){
      if(shot.drawing||!visible(shot)||!inSight(game,shot,game.player.team))continue
      if(!progress||game.replay||shot.age==null){flight.judgments.push(shot);continue}
      const p=copy(shot)
      judgmentStep(game,p,dt*progress,hidden)
      if(inSight(game,p,game.player.team))flight.judgments.push(p)
    }
    flight.daggers.length=0
    for(const shot of game.daggers||[]){
      if(shot.drawing||!visible(shot)||!inSight(game,shot,game.player.team))continue
      const p=progress?copy(shot):shot
      if(progress)slingFrame(game,p,dt*progress,hidden)
      if(!progress||inSight(game,p,game.player.team))flight.daggers.push(p)
    }
    flight.notes.length=0
    for(const n of game.notes||[]){
      if(n.drawing||!visible(n)||!teamEffectVisible(game,n.u.team,n))continue
      if(!progress){flight.notes.push(n);continue}
      const p=copy(n)
      noteFrame(game,p,dt*progress,hidden)
      if(teamEffectVisible(game,n.u.team,p))flight.notes.push(p)
    }
    flight.timeShots.length=0
    for(const shot of game.timeShots||[]){
      if(shot.drawing||!visible(shot)||!teamEffectVisible(game,shot.u.team,shot))continue
      if(!progress){flight.timeShots.push(shot);continue}
      // Avoid telegraphing an interception by a hidden unit. The actual
      // impact is resolved against all targets at the next match tick.
      const step=Math.min(shot.left,shot.speed*dt)
      const contact=unitContact(game,shot,step,e=>hidden?.has(e))
      const distance=(contact?.distance??step)*progress
      const p=copy(shot)
      p.x+=p.dx*distance
      p.y+=p.dy*distance
      flight.timeShots.push(p)
    }
    flight.dajiShots.length=0
    for(const shot of game.dajiShots||[]){
      if(shot.drawing||!visible(shot)||!inSight(game,shot,game.player.team))continue
      const v=shot.target
      if(!progress||v&&(hidden?.has(v)||!v.hp||v.life!==shot.life)){
        flight.dajiShots.push(shot)
        continue
      }
      const p=copy(shot)
      if(!v)soulPosition(p,shot.age+dt*progress)
      else{
        const dx=v.x-shot.x,dy=v.y-shot.y
        const d=Math.hypot(dx,dy)
        const f=d?Math.min(Math.max(0,d-heartFront(shot.i)),dt*heartSpeed(shot.i))*progress/d:0
        p.x+=dx*f
        p.y+=dy*f
      }
      flight.dajiShots.push(p)
    }
    flight.shots.length=0
    for(const shot of game.shots){
      const {u,v}=shot
      if(shot.done||shot.launch||shot.meleeAt!=null||u.windup===shot||shot.expires<flight.time-1e-8||!visible(shot))continue
      if(!inSight(game,shot,game.player.team))continue
      if(!progress||hidden?.has(v)||!v.hp||v.life!==shot.life){
        flight.shots.push(shot)
        continue
      }
      const dx=v.x-shot.x,dy=v.y-shot.y,distance=Math.hypot(dx,dy)
      const remaining=distance-(shot.hitRadius||0)
      const delay=Math.max(0,(shot.flyAt??0)-game.time)
      const travel=delay?Math.min(remaining,shot.speed*Math.max(0,dt*progress-delay)):
        Math.min(remaining,shot.speed*dt)*progress
      if(!(travel>0)){
        flight.shots.push(shot)
        continue
      }
      const p=copy(shot)
      p.x+=dx*travel/distance
      p.y+=dy*travel/distance
      if(shot.towerPath)p.height+=(1-p.height)*travel/distance
      if(shot.distance!=null)advanceRangedFlight(p,travel,remaining)
      flight.shots.push(p)
    }
  }
  return {capture,prepare,point,project,flight}
}
