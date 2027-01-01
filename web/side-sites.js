import {falconGust} from './assets/falcon-actions.js'
import {sideSites} from './assets/terrain/camps.js'
import {clearLine,open} from './nav.js'

const {falcon,sprite}=sideSites
export const portalRadius=sprite.portal.radius

// The scene anchors lie beyond the rendered corner banks. Translate the
// complete interaction footprint toward the river, keeping its shape.
function fit(center,radius,sign,polygon=[]){
  // A circumscribed ring keeps the full portal or opening gust in play.
  const outline=Array.from({length:32},(_,i)=>{
    const a=i*Math.PI/16,r=radius/Math.cos(Math.PI/32)
    return {x:center.x+Math.cos(a)*r,y:center.y+Math.sin(a)*r}
  })
  for(let i=0;i<=200;i++){
    const delta=sign*i/10
    const shift=p=>({x:p.x+delta,y:p.y+delta})
    const at=shift(center)
    if(!open(at.x,at.y))continue
    const fits=shape=>shape.map(shift).every((p,j,ring)=>clearLine(at,p)&&clearLine(p,ring.at(j-1)))
    if(fits(outline)&&fits(polygon))return at
  }
  throw new Error('No reachable side objective site')
}

export const sideAnchors={
  sprite:fit(sprite.portal,portalRadius,1),
  falcon:fit(falcon,falconGust.radius/1000,-1,falcon.bounds)
}

// Intersect the escape ray with the clockwise scene polygon. Consider
// only outward crossings so the bird can turn back from an edge.
const bounds=falcon.bounds.map(p=>({x:p.x-falcon.x,y:p.y-falcon.y}))
export function escapeDistance(u,dir){
  const x=u.x-u.spawn.x,y=u.y-u.spawn.y
  let limit=Infinity,a=bounds.at(-1)
  for(const b of bounds){
    const dx=b.x-a.x,dy=b.y-a.y,cross=dir.x*dy-dir.y*dx
    if(cross<-1e-9){
      const along=((a.x-x)*dir.y-(a.y-y)*dir.x)/cross
      const out=((a.x-x)*dy-(a.y-y)*dx)/cross
      if(along>=-1e-8&&along<=1+1e-8&&out>=-1e-8)limit=Math.min(limit,Math.max(0,out))
    }
    a=b
  }
  return Number.isFinite(limit)?limit:0
}
