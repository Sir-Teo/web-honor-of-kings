import {chargeTrails} from './assets/charge-trails.js'
import {floor} from './replay-motion.js'

const history=Math.max(...chargeTrails.map(layer=>layer.trail.life))
const heading=u=>u.moving&&u.runYaw!=null?u.runYaw:Math.atan2(u.face.x,u.face.y)

// Live combat owns a short position history. Never retain enemy samples
// from a hidden portion of the cast, even when several ticks share a draw.
export function sampleCharge(g,u){
  const t=g.time
  if(u.chargingAt==null||!u.hp||u.team!==g.player.team&&g.concealed(u,g.player.team)){
    u.cloudPath=null
    return
  }
  const path=u.cloudPath??=[],last=path.at(-1)
  if(last&&(t<last.t||last.t<u.chargingAt||u.teleportedAt>last.t||
      u.common==='flash'&&u.commonReady>t&&u.commonReady>last.ready))path.length=0
  if(path.at(-1)?.t===t)path.pop()
  path.push({x:u.x,z:u.y,yaw:heading(u),t,ready:u.commonReady||0})
  while(path.length>2&&path[1].t<=t-history)path.shift()
}

// The spectator has the full recorded path. Rebuild directly on any seek
// without storing a second copy in the recording.
export function recordedCharge({times,points,blinks},start,t){
  const path=[]
  for(let i=floor(times,t);i>=0&&times[i]>=start-1e-8;i--){
    const j=4*i
    path.push({x:points[j]/256,z:points[j+1]/256,yaw:(points[j+2]<<16>>16)*Math.PI/32767,t:times[i]})
    if(times[i]<=t-history||blinks?.includes(times[i]))break
  }
  return path.reverse()
}

export function chargePoints(u,head,t,layer){
  const [side,y,forward]=layer.offset
  const path=u.cloudPath
  if(!path?.length)return []
  const points=[]
  function point(x,z,yaw,time){
    const c=Math.cos(yaw),s=Math.sin(yaw)
    return {x:x+side*c+forward*s,y,z:z-side*s+forward*c,t:time}
  }
  let last=point(head.x,head.y,heading(u),t),parked
  points.push(last)
  for(let i=path.length-1;i>=0;i--){
    const p=path[i]
    if(p.t>=t-1e-8)continue
    const next=point(p.x,p.z,p.yaw,p.t)
    const gap=Math.hypot(next.x-last.x,next.z-last.z)
    if(gap>=layer.step){
      // Keep the arrival time at a stop. Otherwise the surviving end
      // stretches to the caster's current time until it disappears.
      if(parked)points.push(parked)
      points.push(next)
      last=next
      parked=undefined
    }else if(gap<1e-6)parked=next
    if(t-p.t>=layer.trail.life)break
  }
  return points.reverse()
}
