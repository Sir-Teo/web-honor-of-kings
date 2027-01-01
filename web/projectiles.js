import {groundReach} from './ground-range.js'
import {gaoActions} from './assets/gao-actions.js'
import {sunBinActions} from './assets/sun-bin-actions.js'
import {lubanActions} from './assets/luban-actions.js'
import {houYiActions} from './assets/hou-yi-actions.js'

// Predicted time to the current target position, before tick rounding.
// A tower commits during its charge. After release only the distance left
// from the projectile itself counts, even when the target has moved.
export function homingWait(s,t,target=s.v){
  const dx=s.x-target.x,dy=s.y-target.y
  const left=Math.max(0,Math.sqrt(dx*dx+dy*dy)-(s.hitRadius||0))
  return Math.max(0,(s.flyAt??0)-t)+left/s.speed
}

// Used by flight, target leading and defensive movement.
const {cannon,grenade}=lubanActions
export const blowfish={kind:'area',reach:groundReach(112,0),width:grenade.radius/1000,
  release:grenade.release/1000,flight:grenade.flight/1000,delay:(grenade.release+grenade.flight)/1000}
const initial=cannon.speed/1000,acceleration=cannon.acceleration/1000
const box=({width,depth,offset})=>({radius:width/2000,front:(depth/2+offset)/1000})
// Keep the flight coordinate at the launcher. The front edge includes
// the projectile spawn offset as well as the local collision-box offset.
function timePath(action){
  const spawn=action.spawn/1000,distance=action.distance/1000
  const {radius,front}=box(action)
  return {radius,front:front+spawn,spawn,distance,height:action.height/1000,speed:action.speed/1000,
    release:action.release/1000,blast:action.radius/1000,reach:distance+front+spawn}
}
export const timeBomb=timePath(sunBinActions.bomb)
export const timeLapse=timePath(sunBinActions.lapse)
export const timeFluxRadius=sunBinActions.fluxRadius/1000

export const rocketBox=box(cannon.body)
export const pushBox=box(cannon.push)
export const rocketWindup=cannon.release/1000
export const rocketBlast=cannon.radius/1000
export const cannonKnockback=4
export const recoilRange=Math.hypot(pushBox.front,pushBox.radius)

// Integrate the signed motion term as constant acceleration. Distance
// identifies the current speed, so replay and partial frames need no timer.
function rocketVelocity(travel){
  return Math.sqrt(initial*initial+2*acceleration*travel)
}
export function rocketStep(shot,dt){
  return (rocketVelocity(shot.travel)+.5*acceleration*dt)*dt
}
export function rocketContact(shot,distance){
  const travel=shot?.travel??0
  if(distance<=0)return 0
  return 2*distance/(rocketVelocity(travel)+rocketVelocity(travel+distance))
}
export function rocketCenter({x,y},dx,dy,distance){
  const offset=distance+cannon.offset/1000
  return {x:x+dx*offset,y:y+dy*offset}
}

const {width,depth,blast}=houYiActions.flight
export const sunBox={radius:width/2000,front:depth/2000}
export const sunBlast=blast/1000
// The airship starts ahead of Luban and moves for the full scouting window.
const {air}=lubanActions
const offset=air.offset/1000,duration=air.duration/1000
const scanInterval=air.scan/1000
export const airSupport={kind:'line',reach:offset+duration*air.speed/1000,width:air.radius/1000,offset,duration,
  interval:scanInterval,repeat:air.repeat/1000,sight:air.sight/1000,scans:Math.ceil(duration/scanInterval)}
export const scansLeft=ship=>Math.max(0,Math.ceil((ship.until-ship.next-1e-8)/scanInterval))
// The repeat gate belongs to this flight and this life. Compare scheduled
// scan times, since successive scans alternate between 22 and 23 ticks.
export function canMark(ship,e){
  const mark=ship.marks?.get(e)
  return !mark||mark.life!==e.life||ship.next+1e-8>=mark.again
}
export const airBomb={release:air.release/1000,delay:air.delay/1000,radius:air.blast/1000}
export function supportDistance(age){
  const {offset,reach,duration}=airSupport
  return offset+(reach-offset)*Math.max(0,Math.min(1,age/duration))
}
export function supportPosition(ship,t,out={}){
  const distance=supportDistance(airSupport.duration-(ship.until-t))
  out.x=ship.start.x+distance*ship.dx
  out.y=ship.start.y+distance*ship.dy
  return out
}
export function cannonPush(g,start,dx,dy,e){
  const x=e.x-start.x,y=e.y-start.y
  const along=x*dx+y*dy
  return along>=0&&along<=pushBox.front&&Math.abs(x*dy-y*dx)<=pushBox.radius&&
    !(e.indomitable>g.time||e.invulnerable>g.time)
}
export const daggerSpeed=gaoActions.sling.speed/1000

// Show the end of the allied projectile's path, even in fog. Never give
// the map the intercepted hero's identity, center or subsequent motion.
export function mapContact({u,x,y,dx,dy},distance){
  return {team:u.team,x:x+dx*distance,y:y+dy*distance}
}

// Both Earworm's first leg and Sun Bin's bombs stop at the first unit,
// including minions and monsters. Only prediction excludes unseen units.
export function unitContact(g,b,step,hidden){
  const reach=b.front==null?step+b.width:Math.hypot(b.width,step+b.front)+1e-8
  const units=g.enemies(b.u,reach,b).filter(e=>e.kind!=='tower'&&e.kind!=='base'&&!hidden?.(e))
  return intercept(g,b,step,b.front==null?b.width:{radius:b.width,front:b.front},units)
}

// The phoenix uses an oriented box. A circle reaches its outer edges
// later than its center, while the entire front of a box arrives at once.
export function leadingEdge(radius,across,front){
  return front??Math.sqrt(Math.max(0,radius*radius-across*across))
}

// A diagonal sweep accumulates rounding error as its origin advances.
// Keep spawn order for points level with each other across the box.
export function contactOrder(a,b){
  return Math.abs(a-b)<=1e-8?0:a-b
}

// Sweep against unit centers, including unseen enemies.
export function intercept(g,{u,x,y,dx,dy},step,shape,units=g.heroes){
  const radius=shape.radius??shape
  let first=null,distance=Infinity
  for(const e of units){
    if(!e.hp||e.team===u.team||e.invulnerable>g.time)continue
    const forward=(e.x-x)*dx+(e.y-y)*dy
    const across=(e.x-x)*dy-(e.y-y)*dx
    if(forward<0||Math.abs(across)>radius+1e-8)continue
    const contact=Math.max(0,forward-leadingEdge(radius,across,shape.front))
    if(contact<=step+1e-8&&contactOrder(contact,distance)<0){distance=Math.min(step,contact);first=e}
  }
  return first?{first,distance}:null
}
