// Project a target onto a weapon's local axes. The same
// boundary tests are used at contact, on the aim wheel and by bots.
export function coversStrike(area,origin,v,e){
  const x=e.x-origin.x,y=e.y-origin.y,forward=x*v.x+y*v.y
  if(area.cos!=null){
    const radius=Math.hypot(x,y)
    return radius<=area.radius+1e-8&&forward>=area.cos*radius-1e-8
  }
  return forward>=area.lo-1e-8&&forward<=area.hi+1e-8&&Math.abs(x*v.y-y*v.x)<=area.width+1e-8
}

export const strikeRange=area=>area.radius??Math.hypot(Math.max(Math.abs(area.lo),Math.abs(area.hi)),area.width)

export function piercingTargets(g,u,origin,v,area,seen,ordered=false){
  const hits=[]
  for(const e of g.enemies(u,strikeRange(area)+1e-8,origin)){
    if(seen?.has(e)||e.kind==='tower'||e.kind==='base')continue
    if(coversStrike(area,origin,v,e))hits.push(e)
  }
  if(ordered&&hits.length>1){
    const along=e=>(e.x-origin.x)*v.x+(e.y-origin.y)*v.y
    hits.sort((a,b)=>along(a)-along(b))
  }
  return hits
}
