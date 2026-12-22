import {meleeActions} from './assets/melee-actions.js'

// The primary has a target lock. Check other units against the horizontal
// footprint of the contact box, facing the original attack direction.
export const structure=v=>v.kind==='tower'||v.kind==='base'
export function meleeArea(g,u,key,yaw,extension=0){
  return meleeBox(g,u,meleeActions.boxes[key],yaw,u,extension)
}

export function meleeBox(g,u,box,yaw,origin,extension=0){
  const side=box.width/2000,back=box.forward/1000-box.depth/2000
  const front=back+box.depth/1000+extension
  const forwardX=Math.sin(yaw),forwardY=Math.cos(yaw)
  return g.enemies(u,Math.hypot(front,side)+1e-8,origin).filter(e=>{
    if(structure(e))return false
    const x=e.x-origin.x,y=e.y-origin.y
    const along=x*forwardX+y*forwardY
    return along>=back-1e-8&&along<=front+1e-8&&Math.abs(x*forwardY-y*forwardX)<=side+1e-8&&
      !g.concealed(e,u.team)
  })
}

export function besideTarget(g,u,v,reach=u.range,yaw=Math.atan2(v.x-u.x,v.y-u.y)){
  const id=u.hero.id
  const key=id===105&&u.ramHits===2&&u.ranks[0]?'punch':id===167&&u.action==='Atk3'?'thrust':id
  const extension=id===129?Math.max(0,reach-u.hero.range):0
  return meleeArea(g,u,key,yaw,extension).filter(e=>e!==v)
}
