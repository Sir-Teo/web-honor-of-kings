import {coversStrike,strikeRange} from './strike-shapes.js'
import {cloudStride} from './assets/hero-transitions.js'
import {yingActions} from './assets/ying-actions.js'

const {moon,cloud,star,peace,thrust,wildfire}=yingActions
const seconds=ms=>ms/1000
function box({width,length,offset}){
  return {width:width/2000,lo:(offset-length/2)/1000,hi:(offset+length/2)/1000}
}
export const moonslash={...box(moon.box),launch:.5,hits:moon.hits.map(seconds),active:moon.active.map(seconds),
  recovery:seconds(moon.recovery)}
export const chase={travel:seconds(cloud.travel),finish:seconds(cloud.finish),active:seconds(cloud.active),
  recovery:seconds(cloud.recovery),hold:seconds(cloud.hold),closing:seconds(cloud.closing),
  distance:cloud.distance/1000,full:cloud.full/1000,
  trail:box(cloud.trail),slash:box(cloud.slash)}
export const chargeLevel=(u,t)=>u.chargingAt==null?0:Math.min(1,(t-u.chargingAt)/(chase.hold/2))
// Sample MoveState at the last change of direction so a quick stop and
// restart can reverse the blend, including on the first frame after a seek.
export function chargeWeight(u,t){
  const step=u.cloudStep
  if(!step)return u.moving?1:0
  const f=Math.min(1,Math.max(0,(t-step.at)/cloudStride.blend))
  return step.from+((step.running?1:0)-step.from)*f
}
export function trackCharge(u,t){
  if(u.chargingAt==null){u.cloudStep=null;return}
  const step=u.cloudStep,running=!!u.moving
  if(step&&step.running!==running)
    u.cloudStep={intro:step.intro,running,at:t,from:chargeWeight(u,t)}
}
export const chargeRemaining=(u,t)=>(Math.max(0,Math.ceil((u.chargingAt+chase.hold-t)*10-1e-8))/10).toFixed(1)+'s'
// Both motion tracks decelerate at the same rate. Normalize to the chosen
// landing point so the wall solver and the visible trail share one path.
const displacement=t=>t*(cloud.speed+.5*t*cloud.acceleration)
export const cloudProgress=f=>displacement(f*chase.travel)/displacement(chase.travel)

export const starburn={reach:star.distance/1000,pass:box(star.passBox),stab:box(star.stabBox),
  windup:seconds(star.windup),out:seconds(star.windup+star.travel),back:seconds(star.back),
  duration:seconds(star.back+star.returning),recovery:seconds(star.recovery),flurry:seconds(star.flurry),
  active:seconds(star.active),stabs:Array.from({length:star.hits},(_,i)=>seconds(star.stab+i*star.interval)),
  window:4,trail:.24}
function recast(a){
  return {radius:a.radius/1000,angle:a.angle,hit:seconds(a.hit),active:seconds(a.active),
    recovery:seconds(a.recovery),launch:seconds(a.launch),duration:seconds(a.duration),
    burns:Array.from({length:Math.ceil((a.duration-a.delay)/a.interval)},(_,i)=>seconds(a.launch+a.delay+i*a.interval))}
}
export const spin=recast(yingActions.spin),sweep=recast(yingActions.sweep)
export const sweepShape={kind:'sector',reach:sweep.radius,texture:'sector'+sweep.angle}
const spinShape={kind:'self',reach:spin.radius}
export const sweepCos=Math.cos(sweep.angle*Math.PI/360)
export const sweepArea={radius:sweep.radius,cos:sweepCos}
export const starShape={kind:'line',reach:starburn.pass.hi,offset:starburn.pass.lo,width:starburn.pass.width}
export const cloudSplit=distance=>distance*cloudProgress(chase.finish/chase.travel)
// The rear strip closes partway through a step. The wider forward
// strike begins at that split and stays active after the feet stop.
export function cloudStrips({length,split,v,wave},previous,point,age){
  const origin=wave.p,travel=Math.min(length,Math.hypot(point.x-origin.x,point.y-origin.y))
  const trail=previous<split||age<chase.finish
    ?{origin,v,width:chase.trail.width,lo:previous+chase.trail.lo,hi:Math.min(split,travel)}:null
  const slash=age+1e-8>=chase.finish
    ?{origin,v,width:chase.slash.width,lo:Math.max(split,previous),hi:travel+chase.slash.hi}:null
  return {travel,trail,slash}
}
export const cloudShape=distance=>({kind:'line',reach:distance+chase.slash.hi,width:chase.slash.width,
  trail:chase.trail,split:cloudSplit(distance)})
// The skill replacement changes at the start of the return, 200 ms
// before landing. Accept a queued sweep from the same tick as the icon.
export function starMode(s,t){
  if(!s||t+1e-8<s.start+starburn.windup||t+1e-8>=s.until)return
  return t+1e-8<s.start+starburn.back?'circle':'sweep'
}
// A queued sweep fires from the landing even when the pointer or target
// is between the two ends of the return dash.
export const sweepOrigin=(u,i)=>i===2&&u.star?.returning?u.star.origin:undefined
export function ultimateShape(u,t){
  const mode=starMode(u.star,t)
  return mode==='circle'?spinShape:mode==='sweep'?sweepShape:starShape
}

const form=a=>({...box(a.box),hits:a.hits.map(seconds),active:a.active.map(seconds),duration:seconds(a.recovery)})
export const peaceTiming=form(peace),thrustTiming=form(thrust)
export const fireTiming={...box(wildfire.box),speed:wildfire.speed/1000,
  hits:[seconds(wildfire.launch)],duration:seconds(wildfire.recovery)}
export const fireDelay=(rate,d)=>fireTiming.hits[0]/rate+Math.max(0,d-fireTiming.hi)/fireTiming.speed

// The first scan runs on the release tick, including any fraction
// of a tick since the ideal launch. Sweep from the last sampled tail.
export function wildfireSweep(fire,t,previous=fire.previous){
  const {form,launch}=fire
  const travel=Math.min(form.reach-form.hi,Math.max(0,t-launch)*form.speed)
  return {travel,lo:Math.max(0,previous+form.lo),hi:travel+form.hi,width:form.width}
}

// All the boxes face along v. Select by the farthest corner before
// projecting onto the two local axes. Negative offsets cover the rear.
export function inStrip(g,u,origin,v,area){
  return g.enemies(u,strikeRange(area)+1e-8,origin).filter(e=>coversStrike(area,origin,v,e))
}
