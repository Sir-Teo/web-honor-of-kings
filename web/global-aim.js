import {intercept,sunRadius,rocketRadius,sunBlast,rocketBlast,cannonPush,recoilRange} from './projectiles.js'
import {travel} from './nav.js'

// Predict from visible positions only. Flight still tests every hero each tick.
export function globalImpact(game,hidden){
  const {player:u,input}=game
  const {shape,preview:v}=input
  if(!v||!u.hp||input.cancel||input.castError||shape?.kind!=='line'||shape.reach<100)return
  const rocket=u.hero.id===112
  if(!rocket&&u.hero.id!==169)return
  const length=Math.hypot(v.x,v.y)
  if(!length)return
  const dx=v.x/length,dy=v.y/length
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
  const hit=intercept(game,{u,x:u.x,y:u.y,dx,dy},shape.reach,rocket?rocketRadius:sunRadius,candidates)
  if(!hit)return
  const {first,distance}=hit
  return {target:first.hero?first:first.target,center:{x:first.x,y:first.y},distance,radius:rocket?rocketBlast:sunBlast}
}
