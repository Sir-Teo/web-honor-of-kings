import {intercept,sunBox,rocketBox,rocketCenter,sunBlast,rocketBlast,cannonPush,recoilRange} from './projectiles.js'
import {travel,flightRange} from './nav.js'

function globalRay(game){
  const {player:u,input}=game
  const {shape,preview:v}=input
  if(!v||!u.hp||input.cancel||input.castError||shape?.kind!=='line'||shape.reach<100)return
  const rocket=u.hero.id===112
  if(!rocket&&u.hero.id!==169)return
  const length=Math.hypot(v.x,v.y)
  if(!length)return
  const dx=v.x/length,dy=v.y/length
  return {dx,dy,rocket,shape,range:flightRange(u,dx,dy,shape.reach)}
}

// Compute one ray for the minimap, world guide and inset. The visible
// path ends at the first known contact or at the edge of playable terrain.
export function globalGuide(game,hidden){
  const ray=globalRay(game)
  if(!ray)return
  ray.hit=globalImpact(game,hidden,ray)
  ray.distance=ray.hit?.distance??ray.range
  return ray
}

// Predict from visible positions only. Flight still tests every hero each tick.
export function globalImpact(game,hidden,ray=globalRay(game)){
  if(!ray)return
  const {dx,dy,rocket,range}=ray,u=game.player
  const candidates=[]
  for(const e of game.heroes){
    if(e.team===u.team||!e.hp||hidden.has(e))continue
    // Shark Cannon knocks nearby heroes back before launching. Preview on
    // a copy so aiming cannot move units or consume Wukong's shroud.
    if(rocket&&Math.hypot(e.x-u.x,e.y-u.y)<=recoilRange&&cannonPush(game,u,dx,dy,e)){
      if(e.shroud>game.time)continue
      const point={x:e.x,y:e.y,hp:e.hp,team:e.team,target:e}
      travel(point,{x:dx,y:dy},4)
      candidates.push(point)
    }else candidates.push(e)
  }
  const hit=intercept(game,{u,x:u.x,y:u.y,dx,dy},range,rocket?rocketBox:sunBox,candidates)
  if(!hit)return
  const {first,distance}=hit
  const center=rocket?rocketCenter(u,dx,dy,distance):{x:first.x,y:first.y}
  return {target:first.hero?first:first.target,center,distance,radius:rocket?rocketBlast:sunBlast}
}

// Keep the camera on the shot line so a sidestep is visible. While leading
// a moving target, allow a short miss on either side of that line.
export function aimWindow(game,hidden,hit,onScreen,ray=globalRay(game)){
  if(!ray||game.settings.aimInset===false||game.winner!=null)return
  const {dx,dy,range}=ray,u=game.player
  const along=e=>(e.x-u.x)*dx+(e.y-u.y)*dy
  let target=hit?.target
  if(target){
    if(hidden.has(target)||!target.hp||onScreen(target))return
  }else{
    let best=5
    for(const e of game.heroes){
      if(e.team===u.team||!e.hp||hidden.has(e)||e.invulnerable>game.time||onScreen(e))continue
      const d=along(e)
      if(d<=0||d>range)continue
      const miss=Math.abs((e.x-u.x)*dy-(e.y-u.y)*dx)
      if(miss<best){target=e;best=miss}
    }
  }
  if(!target)return
  const d=along(hit?.center||target)
  return {x:u.x+dx*d,y:u.y+dy*d,dx,dy,d,target}
}
