import {boltSpeed,echoDelay,echoLimit,echoTarget,thunderSlices} from './devara.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {structure} from './melee-area.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {maxStrideSpeed,projectileStride} from './stride.js'
import {travel} from './nav.js'
import {dist} from './kits.js'

// The wave and chain can visit the same unit in either order. Cache
// each visible path for this draw, using positions before the tick's walk.
function paths(g,u){
  const routes=new Map()
  return (e,at)=>{
    if(!routes.has(e)){
      const track=projectileStride(g,u,e)
      routes.set(e,track&&{points:[e],dir:{x:track.dx,y:track.dy},step:track.speed/tickRate})
    }
    const path=routes.get(e)
    if(!path)return e
    const n=Math.max(0,Math.round((at-g.time)*tickRate)-1)
    const {points,dir,step}=path
    while(points.length<=n){
      const {x,y}=points.at(-1),p={x,y}
      travel(p,dir,step)
      points.push(p)
    }
    return points[n]
  }
}

// The locked bolt steers every tick. A moving primary changes both
// the first bounce's center and the time at which it chooses a target.
function arrival(g,u,v,release,point){
  const bolt={x:u.x,y:u.y}
  let at=impactTime(g.time,release-g.time)
  const limit=at+dist(u,point(v,at))/(boltSpeed-maxStrideSpeed)+2/tickRate
  for(;at<=limit;at=advanceTime(at,1/tickRate)){
    const p=point(v,at),d=dist(bolt,p)
    const step=boltSpeed*Math.min(1/tickRate,Math.max(0,at-release))
    if(d<=step+1e-8)return at
    bolt.x+=(p.x-bolt.x)*step/d
    bolt.y+=(p.y-bolt.y)*step/d
  }
}

// Counter damage uses the stationary forecast. Only the player's aim
// preview opts into visible movement. Both use the live slices and cadence.
export function thunderHits(g,u,v,plan,hidden,point){
  const {dir,t,main,release,legacy,wave}=plan,hits=[]
  const visible=e=>!(hidden?hidden.has(e):g.concealed(e,u.team))
  const margin=at=>point?maxStrideSpeed*(at-g.time):0
  if(wave){
    const seen=new Set([v])
    let last=0
    for(let n=Math.ceil((release+wave.launch/1000)*tickRate-1e-8);last+1e-6<wave.launch+wave.span;n++){
      const at=advanceTime(t,n/tickRate),age=(at-(t+release))*1000
      thunderSlices(wave,last,age,(lo,hi,width)=>{
        const area={lo,hi,width}
        for(const e of g.enemies(u,strikeRange(area)+1e-8+margin(at))){
          if(structure(e)||seen.has(e)||!visible(e))continue
          if(!coversStrike(area,u,dir,point?point(e,at):e))continue
          seen.add(e)
          hits.push({target:e,at:[at],source:'Wave',magic:true})
        }
      })
      last=age
    }
  }
  if(legacy){
    const seen=new Set([v])
    let target=v,at=point?arrival(g,u,v,t+release,point):main
    while(at!=null&&seen.size<echoLimit){
      target=echoTarget(g,u,target,seen,visible,point&&(e=>point(e,at)),margin(at))
      if(!target)break
      seen.add(target)
      hits.push({target,at:[at],source:'Echo'})
      at=impactTime(at,echoDelay)
    }
  }
  return hits
}

export function thunderPreview(g,u,v,plan,hidden){
  const point=g.settings?.leadAim&&paths(g,u)
  const hits=thunderHits(g,u,v,plan,hidden,point)
  const wave=new Set(),targets=new Set(),chain=[],trails=[]
  for(const {target,source} of hits){
    targets.add(target)
    if(source==='Wave')wave.add(target)
    else{
      if(!chain.length)chain.push({target:v,step:1})
      const n=chain.length+1
      chain.push({target,step:wave.has(target)?n+' · Wave':n})
    }
  }
  // One marker per hero at the first contact, even on a double hit.
  if(point){
    const marked=new Set()
    for(const {target,at} of hits.sort((a,b)=>a.at[0]-b.at[0])){
      if(!target.hero||marked.has(target))continue
      marked.add(target)
      const p=point(target,at[0])
      if(p!==target)trails.push({target,p,inside:true})
    }
  }
  return {plan,targets:[...targets],chain,trails}
}
