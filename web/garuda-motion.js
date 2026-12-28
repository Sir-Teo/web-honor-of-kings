import {garudaActions} from './assets/garuda-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {movingCasts} from './assets/hero-transitions.js'

const {gold,blessing,volley,scatter}=garudaActions
export const formationRadius=gold.radius/1000,blessingRadius=blessing.radius/1000
export const formationWarning=gold.warning/1000,formationStart=gold.contact/1000
export const formationScan=gold.scan/1000
export const formationInterval=formationScan*Math.ceil(gold.repeat/gold.scan)
export const formationPulses=gold.duration/1000/formationInterval
export const goldSchedule={radius:formationRadius,warning:formationWarning,first:formationStart,
  scan:formationScan,interval:formationInterval,count:formationPulses}
export const formationEnd=formationStart+gold.duration/1000,formationFade=3.5
export const goldRecovery=gold.recovery/1000,blessingRecovery=blessing.active/1000
// Recover whole 30 fps pose intervals from millisecond clip lengths.
export const garudaDurations=[gold,blessing].map(({clip})=>Math.round(clip*30/1000)/30)

// 12.1.1.10 Animator states Spell3_ready, Spell3_loop and Spell3_end.
// Only the middle pose repeats. Burst follows the separate Spell3_4_1 exit.
export const readyTime=volley.start/1000,closeTime=actorFrames[110].spell3_3/30
const volleyDuration=volley.duration/1000
export const volleyTime=(volley.start+volley.duration)/1000
export const volleyRecovery=volley.recovery/1000
const epsilon=1e-8
// The skill table gives the ammo total. Distribute it over the active
// portion of the action, excluding the initial wing opening.
export const volleyCount=90
const volleyRate=volleyCount/volleyDuration
export const volleyRelease=i=>readyTime+i/volleyRate
export const volleyDue=age=>Math.min(volleyCount,Math.max(0,1+Math.floor((age-readyTime)*volleyRate+epsilon)))
export const volleyPattern=15
export const volleyAngle=i=>((i*7)%volleyPattern-7)*.014
export function volleyDirection(v,index){
  const angle=volleyAngle(index),c=Math.cos(angle),s=Math.sin(angle)
  return {x:v.x*c-v.y*s,y:v.y*c+v.x*s}
}

function projectile({speed,distance,width,depth,start,active,forward=0}){
  return {speed:speed/1000,distance:distance/1000,width:width/2000,depth:depth/2000,
    open:start*speed/1e6,close:(start+active)*speed/1e6,forward:forward/1000}
}
export const forwardArrow=projectile(volley.arrow),radialArrow=projectile(scatter.arrow)
// Distance remaining before the hitbox opens and closes, measured
// from the current projectile center rather than its spawn position.
export function arrowWindow(p){
  const box=p.scatter?radialArrow:forwardArrow
  const traveled=box.distance-p.left
  return {box,open:Math.max(0,box.open-traveled),close:Math.min(p.left,box.close-traveled)}
}
export const volleyRadius=forwardArrow.width,volleySpeed=forwardArrow.speed
export const volleyReach=forwardArrow.forward+forwardArrow.close+forwardArrow.depth
export const scatterStart=scatter.start/1000,scatterRecovery=(scatter.start+scatter.active)/1000
export const scatterInterval=scatter.interval/1000,scatterWaves=scatter.active/scatter.interval
export const scatterDread=scatter.dread/1000,scatterReach=radialArrow.close+radialArrow.depth
const bearings=scatter.angles.map(angle=>angle*Math.PI/180)
export const scatterRays=bearings.length
export const scatterWave=(i,count)=>Math.floor(i*scatterWaves/count)
export const scatterRelease=(i,count)=>scatterStart+scatterInterval*scatterWave(i,count)
export const burstAngle=(i,count)=>bearings[Math.floor(i*scatterRays/Math.min(count,scatterRays))%scatterRays]

export function burstDirection(index,count){
  const angle=burstAngle(index,count)
  return {x:Math.cos(angle),y:Math.sin(angle)}
}

const spread=Math.abs(volleyAngle(0))
const slope=Math.tan(spread),padding=volleyRadius/Math.cos(spread)
export const volleyWidth=depth=>depth*slope+padding
export const screensVolley=(depth,offset)=>depth*slope+Math.abs(offset)<=padding
// Both meshes are animated across the opening and closing. Swap near the
// narrowest spread of each pair, where the silhouette changes least.
export function openWings(name,elapsed){
  if(name==='Spell3_1')return elapsed+epsilon>=volley.spread/1000
  if(name.startsWith('Spell3_3'))return elapsed+epsilon<15/30
  if(name.startsWith('Spell3_4'))return elapsed+epsilon<scatterStart
  return name==='Spell3_2'
}

export function volleyPose(u,action,t){
  if(!u.hp||u.recall||u.stun>t)return
  const moving=u.moving?1:0
  if(action==='Spell3_4')
    return {name:movingCasts[110].Spell3_4_1[moving],elapsed:Math.max(0,t-u.busy+scatterRecovery),once:true}
  if(action!=='Run'&&action!=='Idle'&&action!=='Spell3_1')return
  const start=u.volley?.start
  if(start!=null&&t<u.volley.end){
    const age=Math.max(0,t-start)
    return age+epsilon<readyTime?{name:'Spell3_1',elapsed:age,once:true}:
      {name:'Spell3_2',elapsed:Math.max(0,age-readyTime)}
  }
  const end=u.wingFinish
  if(end!=null&&t+epsilon>=end&&t+epsilon<end+closeTime&&!(u.busy>end||u.stun>end))
    return {name:movingCasts[110].Spell3_end[moving],elapsed:Math.max(0,t-end),once:true}
}
