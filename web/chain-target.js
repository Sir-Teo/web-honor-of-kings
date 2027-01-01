import {enemyDistance} from './targeting.js'
import {maxStrideSpeed} from './stride.js'

// A moving victim can change the center of each weapon effect. Keep
// spawn order and test visibility before projecting a bystander's path.
export function nearbyEnemies(g,u,from,radius,at,forecast){
  if(!forecast?.point)return g.enemies(u,radius,from)
  const {point,observedAt}=forecast,center=point(from,at)
  const reach=radius+maxStrideSpeed*(at-(observedAt??g.time))
  return g.units.filter(e=>e.kind!=='tower'&&e.kind!=='base'&&
    enemyDistance(u,e,center,e.hero?Infinity:reach,at)>=0&&!g.concealed(e,u.team)&&
    enemyDistance(u,e,center,radius,at,point(e,at))>=0)
}

// Spark and Reign select the nearest unvisited
// target at each hop. Equal distances keep unit spawn order.
export function chainTarget(g,u,from,seen,radius,at,forecast,visibleOnly=true){
  const center=forecast?.point?.(from,at)??from
  let nearest,distance=Infinity
  for(const e of nearbyEnemies(g,u,from,radius,at,forecast)){
    if(seen.has(e)||e.kind==='tower'||e.kind==='base')continue
    const p=forecast?.point?.(e,at)??e
    const d=Math.hypot(p.x-center.x,p.y-center.y)
    if(d>=distance||visibleOnly&&g.concealed(e,u.team))continue
    nearest=e
    distance=d
  }
  return nearest
}
