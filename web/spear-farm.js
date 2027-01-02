import {fork} from './unit.js'
import {attackHits} from './counter-contacts.js'
import {tapPosition} from './attack-reach.js'
import {steeringPath} from './ground-steering.js'
import {marchPreview} from './march-preview.js'
import {advanceTime,tickRate} from './match-clock.js'
import {stridePositions} from './stride.js'
import {flightPositions} from './wukong.js'
import {attackRate} from './attack-speed.js'
import {spearForms,spearCount} from './ying.js'
import {dist} from './kits.js'

// Reserve on visible wave movement, then lock the direction at windup.
// A soldier can enter late or walk out between two passes. Keep a single
// march for the whole group so item and critical rolls stay in spawn order.
export function spearFarm(g,u,m,start,lead){
  const at=i=>advanceTime(g.time,i/tickRate)
  const time=at(start),form=spearForms[spearCount(u,time)]
  const windupTime=(form.hits.at(-1)+(form.active?.at(-1)??0))/attackRate(u,time)
  const travel=form.speed?(form.reach-form.hi)/form.speed:0
  const ticks=start+Math.ceil((windupTime+travel)*tickRate)
  const scene=marchPreview(g,[m],u.team,ticks-lead,u,true)
  const soldier=scene.copies.get(m),walker=scene.copies.get(u)
  if(!soldier)return
  const moving=!!(g.input.move.x||g.input.move.y)
  const path=[]
  function step(i,p){
    if(walker&&p){walker.x=p.x;walker.y=p.y}
    if(i>=lead)scene.step(i)
  }
  for(let i=0;i<start;i++){
    step(i,i>=lead&&moving&&tapPosition(g,m,at(i),lead,path))
    path.push({x:soldier.x,y:soldier.y})
  }
  const origin=tapPosition(g,m,at(start),lead,path)
  if(!origin)return {hits:[],point:path.at(-1)??m}
  const actor=origin===u?u:Object.assign(fork(u),origin)
  const windup=Object.assign(Object.create(g),{time,player:actor,concealed:g.concealed.bind(g)})
  const runner=fork(actor)
  const motion=moving&&{runner,path:steeringPath(windup,runner)}
  const heroPoint=flightPositions(g,g.settings.leadAim&&stridePositions(g,u))
  const aim={x:soldier.x,y:soldier.y}
  const routes=new Map()
  for(const [e,copy] of scene.copies)if(e.kind==='minion'&&e.team!==u.team)
    routes.set(e,{copy,points:[{x:copy.x,y:copy.y}]})
  // Hero contacts can slow Ying or consume a roll. Cache the previous
  // positions as well, since a weapon effect may revisit an earlier tick.
  function point(e,t){
    const route=routes.get(e)
    if(!route)return e.hero?heroPoint(e,t):e
    const n=Math.round((t-windup.time)*tickRate)
    while(route.points.length<=n){
      const i=start+route.points.length-1
      step(i,motion&&motion.path(at(i+1)))
      for(const {points,copy} of routes.values())points.push({x:copy.x,y:copy.y})
    }
    return route.points[n]
  }
  const {targets}=attackHits(windup,actor,m,dist(actor,aim),e=>e===m,{point,clock:g,aim,motion,observedAt:g.time})
  return {hits:targets.get(m)??[],point:{x:soldier.x,y:soldier.y}}
}
