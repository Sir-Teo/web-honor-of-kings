import {oakPose,oakPath} from './yu-timing.js'
import {oakDraw} from './assets/shot-origins.js'
import {launchPoint} from './global-shot.js'
import {inSight} from './vision.js'

const release=oakDraw.at(-1)
const muzzle=release.slice()
muzzle[2]-=oakPath.spawn

// The charge stays on Prop2 as the crossbows swing into alignment.
function bowSample(seconds){
  const f=Math.max(0,Math.min(release[0],oakPose(seconds)*30)),i=Math.floor(f)
  const a=oakDraw[i],b=oakDraw[i+1]||a
  const at=k=>a[k]+(b[k]-a[k])*(f-i)
  return [f,release[1],at(2),at(3),at(4)]
}

export function oakBow(seconds){
  const [,,forward,side,height]=bowSample(seconds)
  return {forward,side,height}
}

export function oakCharge(u,v,seconds){
  return launchPoint({x:u.x,y:u.y,dx:v.x,dy:v.y},bowSample(seconds),0,0)
}

export function oakPoint(b){
  // Older recordings stored the launch line at the caster's feet.
  const live=b.flyAt!=null
  return launchPoint({x:b.x,y:b.y,dx:b.v.x,dy:b.v.y},live?muzzle:release,
    live?oakPath.height:1.55,b.distance)
}

// Keep the reveal on the simulation tick. Only a released bolt gets a
// subframe position, and its piercing hit checks still use the match path.
export function oakFrame(b,delta,now){
  if(b.flyAt>now)delta=Math.max(0,now+delta-b.flyAt)
  const d=Math.min(b.reach-b.distance,oakPath.speed*delta)
  return {...b,x:b.x+b.v.x*d,y:b.y+b.v.y*d,distance:b.distance+d}
}

// When an enemy shot enters vision, don't trace it back into fog. Bound
// the path at the first gap even when another ally can see the shooter.
export function oakTail(game,b){
  const team=game.player.team
  if(b.u.team===team)return b.distance
  const point={x:b.x,y:b.y}
  let length=0
  while(length<b.distance){
    const d=Math.min(length+.5,b.distance)
    point.x=b.x-b.v.x*d
    point.y=b.y-b.v.y*d
    if(!inSight(game,point,team))break
    length=d
  }
  return length
}
