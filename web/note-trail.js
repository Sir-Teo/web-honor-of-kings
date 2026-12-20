// Earworm's LOD3 TrailRenderer. Store match ticks, never render frames.
// Height belongs to each bounce leg and resets at the next impact.
export const noteTrailLife=.4
export const bounceTime=.25
export const noteHeight=remaining=>1.4+(remaining?Math.sin(Math.PI*remaining/bounceTime):0)

export function sampleTrail(points,now,head,life=noteTrailLife){
  const last=points.at(-1)
  if(last&&(now<last.t-1e-6||now-last.t>.12))points.length=0
  if(points.length&&Math.abs(last.t-now)<1e-6)points.pop()
  points.push({t:now,...head})
  while(points.length>2&&points[1].t<=now-life)points.shift()
}

export function sampleNote(points,t,n){
  sampleTrail(points,t,{x:n.x,y:noteHeight(n.remaining),z:n.y})
}

// A seek may land halfway through a rebound or just after the last hit.
// Adjacent spell segments of a cast share the same caster and release time.
export function replayTrail(points,path,now){
  const {at,props,points:p,until,tip}=path
  if(props.origin&&props.start<at&&props.start>=at-.12)sampleNote(points,props.start,props.origin)
  for(let i=0;i<p.length;i+=4){
    const time=at+p[i]
    if(time>now+1e-6)break
    sampleNote(points,Math.min(now,time),{x:p[i+1],y:p[i+2],remaining:p[i+3]})
  }
  if(tip&&now>=until)sampleNote(points,until,tip)
}
