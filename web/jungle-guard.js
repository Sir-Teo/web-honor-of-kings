import {jungleZones} from './assets/terrain/jungle-guard.js'
import {matchSecond} from './match-clock.js'

export const guardEnd=240
export const jungleProtected=t=>matchSecond(t)<guardEnd
export const junglePenalty=.15

// The PVP_16 polygons are not symmetric and the Crimson side has a
// concave edge. Count crossings to the right, including the boundary.
function contains(points,x,y){
  let inside=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[j],b=points[i]
    const dx=b[0]-a[0],dy=b[1]-a[1]
    const cross=(x-a[0])*dy-(y-a[1])*dx
    if(Math.abs(cross)<1e-8&&(x-a[0])*(x-b[0])<=0&&(y-a[1])*(y-b[1])<=0)return true
    if((a[1]>y)!==(b[1]>y)&&(cross>0)===(dy<0))inside=!inside
  }
  return inside
}

// The penalty belongs to the attacking hero, independent of Smite or
// equipment. Read the position at impact, even for delayed damage.
export function invading(u,t){
  if(!u.hero||!jungleProtected(t))return false
  const zones=jungleZones[1-u.team]
  return contains(zones[0],u.x,u.y)||contains(zones[1],u.x,u.y)
}
