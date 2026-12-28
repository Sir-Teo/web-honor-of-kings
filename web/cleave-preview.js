import {cleaveTime,cleaveActive} from './dian-motion.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {structure} from './melee-area.js'
import {dist} from './kits.js'

// The axe can catch a runner after the first impact. Use the fixed
// field, even while the hero charges through it. Match contactField's
// exclusive end and spawn order on ties without touching its visit set.
export function cleaveHits(g,u,v,plan,point,hidden,trails){
  const {field,center,start}=plan,radius=plan.radius+1e-8
  const first=impactTime(g.time,start+cleaveTime-g.time)
  const until=field?.until??start+cleaveTime+cleaveActive
  if(first+1e-8>=until)return
  const hits=[]
  for(const target of g.enemies(u,point?Infinity:radius,center)){
    if(field?.seen.has(target)||target!==v&&structure(target))continue
    if(hidden?hidden.has(target):g.concealed(target,u.team))continue
    let at=first,p=point?point(target,first):target
    while(point&&dist(center,p)>radius){
      const next=advanceTime(at,1/tickRate)
      if(next+1e-8>=until)break
      at=next
      p=point(target,at)
      // The first scan can precede the next walk. From the second
      // scan on, an unchanged reference means no projected movement.
      if(p===target)break
    }
    const inside=dist(center,p)<=radius
    if(inside)hits.push({target,at})
    if(trails&&target.hero&&p!==target&&(inside||target===v||dist(center,target)<=radius))
      trails.push({target,p,inside})
  }
  return hits.sort((a,b)=>a.at-b.at)
}
