import {wukongActions} from './assets/wukong-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {launchPhase} from './control.js'
import {open} from './nav.js'

export const cloudClips=['Idle_Home','Run1_01','Run1_Jump1','Run1_Jump2','Home_Stop']

const ride=wukongActions.nimbus
const speed=ride.speed/1000,acceleration=ride.acceleration/1000
const cloudLoop=ride.loop/1000
export const cloudFade=ride.fade/1000
const jumpTime=ride.jump/1000
const landingTime=ride.landing/1000

// Solve distance = v*t + a*t²/2. The cloud changes pose while moving.
// A late second tap compresses the whole trip into the remaining channel.
export const nimbusTime=d=>2*d/(speed+Math.sqrt(speed*speed+2*acceleration*d))
export function cloudTrip(d,remaining){
  const travel=nimbusTime(d)
  const duration=Math.min(remaining,travel,ride.timeout/1000)
  // Fraction of total distance contributed by acceleration.
  const ramp=.5*acceleration*travel*travel/d
  return {duration,ramp,launch:Math.min(cloudLoop,duration*.4)}
}

export function cloudFraction(n,t){
  const f=Math.max(0,Math.min(1,(t-n.start)/n.duration))
  return f*(1-n.ramp*(1-f))
}

// Sample once at takeoff, independent of render rate and camera visibility.
// Match the rider's peak (frames 11 and 17 of 41) to the center of a wall.
// Jump 1 clears early obstacles and Jump 2 has a longer ascent.
export function cloudJumps(n,goal){
  const dx=goal.x-n.x,dy=goal.y-n.y
  const distance=Math.hypot(dx,dy),steps=Math.ceil(distance*4)
  const flight=n.duration-n.launch
  if(flight<jumpTime)return []
  const scale=n.duration/nimbusTime(distance)
  const spans=[]
  let first
  for(let i=0;i<=steps;i++){
    const f=i/steps
    if(!open(n.x+dx*f,n.y+dy*f)){
      first??=i
      continue
    }
    if(first==null)continue
    const width=i-first
    if(width>=4){
      const at=nimbusTime(distance*(first+i)/(2*steps))
      spans.push({width,peak:at*scale-n.launch})
    }
    first=null
  }
  const jumps=[]
  for(const {width,peak} of spans.sort((a,b)=>b.width-a.width)){
    const early=width<12||peak<.4
    const frames=actorFrames[167][early?'run1_jump1':'run1_jump2']
    const rise=(early?11:17)/(frames+1)
    const start=peak-rise*jumpTime,end=start+jumpTime
    if(start<0||end>flight)continue
    if(jumps.some(j=>j.end>start&&j.start<end))continue
    jumps.push({name:early?'Run1_Jump1':'Run1_Jump2',start,end})
  }
  return jumps.sort((a,b)=>a.start-b.start)
}

export function cloudPose(u,t,action,clips){
  const n=u.nimbus
  function sample(name,f,visible=true){
    const clip=clips[name]
    return {name,elapsed:f*(clip.rows.length-1)/clip.rate,visible}
  }
  if(n){
    const age=Math.max(0,t-n.start)
    if(age<n.launch)return sample('Idle_Home',age/n.launch)
    const travel=age-n.launch
    let from=0
    for(const jump of n.jumps){
      if(travel<jump.start)break
      if(travel<jump.end)return sample(jump.name,(travel-jump.start)/(jump.end-jump.start))
      from=jump.end
    }
    return {name:'Run1_01',elapsed:travel-from,visible:true}
  }
  if(action==='Stun'&&u.launchedUntil>t){
    const phase=launchPhase(u,t)
    return sample('Float',phase,false)
  }
  if(u.landedAt!=null&&action==='Idle'){
    const age=t-u.landedAt
    if(age>=0&&age<landingTime-1e-8)return sample('Home_Stop',age/landingTime,age<cloudFade-1e-8)
  }
}
