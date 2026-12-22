import {dashLanding} from './nav.js'
import {destination} from './lu-bu.js'

// Use the aim guide's actual landing, including slides and wall crossings.
// A dash with an in-place running clip travels uniformly. For root motion
// the normalized samples describe how much ground has been covered.
export function beginSweep(u,wave,dir,distance,duration,impact,path){
  const to=dashLanding(wave.p,dir,distance)
  wave.dasher=u
  u.sweepDash={wave,dir:{...dir},to,distance,duration,end:wave.start+duration,path,
    life:u.life,action:u.action,seen:new Set(),impact}
}

export function sweepPoint({wave:{p,start},to,duration,travel=duration,path,intercept,dir,distance},t){
  let f=Math.max(0,Math.min(1,(t-start)/travel))
  if(path){
    const frame=f*(path.length-1),i=Math.floor(frame)
    f=path[i]+((path[i+1]??path[i])-path[i])*(frame-i)
  }
  if(f<1e-10)return p
  if(f>1-1e-10)return to
  // Any intermediate point can be the final contact. A wall at the far
  // end must not slow or turn the initial approach to a nearer target.
  if(intercept)return dashLanding(p,dir,distance*f)
  return destination(p,{x:p.x+(to.x-p.x)*f,y:p.y+(to.y-p.y)*f})
}

// Detach at the last reached point, even if the same hero dashes again.
export function sweepEnd(f,displayPoint){
  const u=f.dasher
  return displayPoint&&(u?.sweepDash?.wave===f||u?.star?.wave===f)?displayPoint(u):f.end
}

// Landing and steering can share a tick. Don't spend the dash's time
// again on walking, including movement between Tremor Smash strikes.
export function afterSweep(u,t,dt){
  return u.sweepLandedAt==null?dt:Math.max(0,Math.min(dt,t-u.sweepLandedAt))
}

export function advanceSweep(g,u){
  const {wave,dir,seen,impact,life,action,end,depth=0}=u.sweepDash
  const t=g.time
  if(!u.hp||u.life!==life||u.stun>t||u.action!==action){
    u.sweepDash=null
    return
  }
  // A first contact can replace the rest of the sweep with a different
  // movement, as in Wukong's leap. Resolve it before committing this step.
  if(u.sweepDash.intercept?.(g,u,u.sweepDash))return
  const next=sweepPoint(u.sweepDash,t)
  if(next===wave.p)return
  const from={...wave.end}
  Object.assign(u,next)
  Object.assign(wave.end,next)
  // Test the swept strip, including targets crossed between two ticks.
  function sweep(origin,v,reach){
    if(!impact)return
    for(const e of g.enemies(u,Math.hypot(reach+depth,wave.r)+1e-8,origin)){
      if(seen.has(e)||e.kind==='tower'||e.kind==='base')continue
      const x=e.x-origin.x,y=e.y-origin.y,d=x*v.x+y*v.y
      if(d< -depth-1e-8||d>reach+depth+1e-8||Math.abs(x*v.y-y*v.x)>wave.r+1e-8)continue
      seen.add(e)
      impact(e)
      if(!u.hp||u.life!==life)break
    }
  }
  const dx=next.x-from.x,dy=next.y-from.y,length=Math.hypot(dx,dy)
  if(length>1e-8)sweep(from,{x:dx/length,y:dy/length},length)
  else if(depth)sweep(next,dir,0)
  if(t+1e-8>=end&&u.hp&&u.life===life){
    u.sweepDash=null
    u.sweepLandedAt=end
    if(!depth)sweep(next,dir,1)
  }
}
