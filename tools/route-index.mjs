// Precompute visible turns once, so a phone doesn't need to test every
// pair of wall corners when the first movement order arrives.
import {writeFileSync} from 'node:fs'
import {boundaryEdges,clearLine,open} from '../web/nav.js'

const key=p=>Math.round(p.x*1e7)+','+Math.round(p.y*1e7)
const edges=boundaryEdges()
const previous=new Map(edges.map(([a,b])=>[key(b),a]))
const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
const length=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
const corners=[]
for(const [a,b] of edges){
  const p=previous.get(key(a))
  if(!p||cross(p,a,b)>=-1e-6)continue
  // A shortest walk can only bend around an outward obstacle corner.
  // Nudge the turn onto the ground, clear of both adjacent wall segments.
  const x=(a.x-p.x)/length(p,a)-(b.x-a.x)/length(a,b)
  const y=(a.y-p.y)/length(p,a)-(b.y-a.y)/length(a,b)
  const f=.025/Math.hypot(x,y)
  const q={x:+(a.x+f*x).toFixed(5),y:+(a.y+f*y).toFixed(5)}
  if(open(q.x,q.y))corners.push({p,a,b,q})
}

// A tangent leaves both neighboring wall vertices on the same side.
// Also retain adjacent turns where the segment lies on the wall itself.
function tangent({p,a,b},to){
  return cross(a,to,p)*cross(a,to,b)>=-1e-8
}
const data=corners.map(({q})=>[q.x,q.y])
let count=0
for(const [i,u] of corners.entries())for(let j=0;j<i;j++){
  const v=corners[j]
  if(!tangent(u,v.a)||!tangent(v,u.a)||!clearLine(u.q,v.q)||!clearLine(v.q,u.q))continue
  data[i].push(j)
  count++
}
const text='// APK PVP_16. Rebuild with node tools/route-index.mjs after changing the navigation mesh.\n'+
  'export const turns=[\n'+data.map(row=>JSON.stringify(row)).join(',\n')+'\n]\n'
writeFileSync(new URL('../web/assets/terrain/turns.js',import.meta.url),text)
console.log(data.length,'turns,',count,'links,',text.length,'bytes')
