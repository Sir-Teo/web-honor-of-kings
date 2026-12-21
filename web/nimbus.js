import {actorFrames} from './assets/actor-frames.js'
import {launchPhase} from './control.js'
import {open} from './nav.js'

export const cloudClips=['Idle_Home','Run1_01','Run1_Jump1','Run1_Jump2','Home_Stop']

// Sample once at takeoff, independent of render rate and camera visibility.
// Match the rider's peak (frames 11 and 17 of 41) to the center of a wall.
// Jump 1 clears early obstacles and Jump 2 has a longer ascent.
export function cloudJumps(n,goal){
  const dx=goal.x-n.x,dy=goal.y-n.y
  const steps=Math.ceil(Math.hypot(dx,dy)*4)
  const flight=n.duration-n.launch
  if(flight<.65)return []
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
    if(width>=4)spans.push({width,peak:flight*(first+i)/(2*steps)})
    first=null
  }
  const jumps=[]
  for(const {width,peak} of spans.sort((a,b)=>b.width-a.width)){
    const early=width<12||peak<.4
    const frames=actorFrames[167][early?'run1_jump1':'run1_jump2']
    const rise=(early?11:17)/frames
    const length=Math.min(frames/30,peak/rise,(flight-peak)/(1-rise))
    if(length<.65)continue
    const start=peak-rise*length,end=start+length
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
    const age=t-n.start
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
    const f=(t-u.landedAt)/.6
    if(f<1)return sample('Home_Stop',f,f<11/61)
  }
}
