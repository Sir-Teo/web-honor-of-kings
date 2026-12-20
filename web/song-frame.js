import {particleAngle,particleFrame} from './particle-frame.js'
import {hymnDuration,tuneDuration} from './cai-yan.js'

// The rings use different mesh radii at LOD3 and LOD4. Match their outer
// edges to the spell radius without changing the time axis of the curves.
export function songFrame(assets,key,age,reduced=false){
  const {tracks,low}=assets
  const layer=tracks[low?'low':'standard'][key]||tracks[key]
  if(!layer||low&&key==='pulse')return
  const t=age-(layer.delay||0)
  if(t<0||t>=layer.life)return
  const frame=particleFrame(layer,t)
  if(!frame)return
  frame.angle=reduced?0:layer.spin?particleAngle(layer,t):(layer.angle||0)+t*(layer.speed||0)
  return frame
}

export function songRings(assets,slot,age,beat,radius,reduced,draw){
  const {low}=assets
  if(age<0||age>=(slot?tuneDuration:hymnDuration))return
  function ring(key,t,base,height,gain){
    const f=songFrame(assets,key,t,reduced)
    if(f)draw(key,f.width*radius/base,height,f.angle,f.alpha*gain,f.rgb)
  }
  if(!slot){
    ring('edge',age,8*.498,.13,1)
    if(!reduced)ring('hymn',age,16*.498,.16,.78)
    ring('pulse',age,8*.574,.19,.85)
  }else{
    ring('tune',age,(low?9.9:10)*.498,.2,.8)
    if(!reduced)ring('beat',beat,(low?2.8:12*.237)*2,.22,.75)
  }
}

// Keep only observed positions. Break the strip on lost vision, skipped
// frames or replay seeks so it cannot trace a hidden route across the map.
export function sampleTrail(points,now,head,life){
  const last=points.at(-1)
  if(last&&(now<last.t||now-last.t>.12))points.length=0
  if(last?.t===now)points.pop()
  points.push({t:now,...head})
  while(points.length>2&&points[1].t<=now-life)points.shift()
}

// A ribbon has one left/right pair for each age along the trail. Clamp
// both ends to the last seen position on launch and after a final hit.
export function trailPositions(points,now,life,width,array,facing){
  const count=array.length/6
  let j=points.length-1
  for(let i=0;i<count;i++){
    const t=now-life*i/(count-1)
    while(j>1&&points[j-1].t>t)j--
    const b=points[j],a=points[j-1]
    const f=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)))
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
    const x=a.x+dx*f,y=a.y+dy*f,z=a.z+dz*f
    const sx=facing.y*dz-facing.z*dy,sy=facing.z*dx-facing.x*dz,sz=facing.x*dy-facing.y*dx
    const k=.5*(typeof width==='number'?width:width[i])/Math.max(.0001,Math.hypot(sx,sy,sz))
    const at=6*i
    array[at]=x-sx*k;array[at+1]=y-sy*k;array[at+2]=z-sz*k
    array[at+3]=x+sx*k;array[at+4]=y+sy*k;array[at+5]=z+sz*k
  }
}
