import {lubanActions} from './assets/luban-actions.js'
import {houYiActions} from './assets/hou-yi-actions.js'

// Used by flight, target leading and defensive movement.
export const rocketSpeed=34,rocketRadius=1.5
const {width,depth,blast}=houYiActions.flight
export const sunBox={radius:width/2000,front:depth/2000}
export const rocketWindup=.2
export const rocketBlast=3,sunBlast=blast/1000
export const recoilRange=4
// The airship starts ahead of Luban and moves for the full scouting window.
const {air}=lubanActions
const offset=air.offset/1000,duration=air.duration/1000
export const airSupport={kind:'line',reach:offset+duration*air.speed/1000,width:air.radius/1000,offset,duration}
export const airBomb={release:air.release/1000,delay:air.delay/1000,radius:air.blast/1000}
export function supportDistance(age){
  const {offset,reach,duration}=airSupport
  return offset+(reach-offset)*Math.max(0,Math.min(1,age/duration))
}
export function cannonPush(g,start,dx,dy,e){
  const x=e.x-start.x,y=e.y-start.y
  return x*dx+y*dy>=0&&Math.abs(x*dy-y*dx)<=rocketRadius&&
    !(e.indomitable>g.time||e.invulnerable>g.time)
}
export const oakSpeed=32,daggerSpeed=30,fireSpeed=31,cinderSpeed=23

// Show the end of the allied projectile's path, even in fog. Never give
// the map the intercepted hero's identity, center or subsequent motion.
export function mapContact({u,x,y,dx,dy},distance){
  return {team:u.team,x:x+dx*distance,y:y+dy*distance}
}

// Both Earworm's first leg and Sun Bin's bombs stop at the first unit,
// including minions and monsters. Only prediction excludes unseen units.
export function unitContact(g,b,step,hidden){
  const units=g.enemies(b.u,step+b.width,b).filter(e=>e.kind!=='tower'&&e.kind!=='base'&&!hidden?.(e))
  return intercept(g,b,step,b.width,units)
}

// The phoenix uses an oriented box. A circle reaches its outer edges
// later than its center, while the entire front of a box arrives at once.
export function leadingEdge(radius,across,front){
  return front??Math.sqrt(Math.max(0,radius*radius-across*across))
}

// Sweep against unit centers, including unseen enemies.
export function intercept(g,{u,x,y,dx,dy},step,shape,units=g.heroes){
  const radius=shape.radius??shape
  let first=null,distance=Infinity
  for(const e of units){
    if(!e.hp||e.team===u.team||e.invulnerable>g.time)continue
    const forward=(e.x-x)*dx+(e.y-y)*dy
    const across=(e.x-x)*dy-(e.y-y)*dx
    if(forward<0||Math.abs(across)>radius)continue
    const contact=Math.max(0,forward-leadingEdge(radius,across,shape.front))
    if(contact<=step&&contact<distance){distance=contact;first=e}
  }
  return first?{first,distance}:null
}
