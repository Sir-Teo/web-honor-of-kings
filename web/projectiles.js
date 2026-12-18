// Sweep a projectile segment against unit hit circles, including unseen enemies.
export function intercept(g,{u,x,y,dx,dy},step,radius,units=g.heroes){
  let first=null,distance=Infinity
  for(const e of units){
    if(!e.hp||e.team===u.team||e.invulnerable>g.time)continue
    const forward=(e.x-x)*dx+(e.y-y)*dy
    const across=(e.x-x)*dy-(e.y-y)*dx
    if(forward<0||Math.abs(across)>radius)continue
    const contact=Math.max(0,forward-Math.sqrt(radius*radius-across*across))
    if(contact<=step&&contact<distance){distance=contact;first=e}
  }
  return first?{first,distance}:null
}
