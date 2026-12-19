import {routes} from './assets/terrain/routes.js'

// Keep the nine defense milestones shared by portal rotations and lane AI.
// The river lies along x = y. Intersect each side's march with that line.
function crossing(points){
  const i=points.findIndex((p,j)=>j&&(p.x-p.y)*(points[j-1].x-points[j-1].y)<=0)
  const a=points[i-1],b=points[i]
  return a.x+(b.x-a.x)*(a.y-a.x)/(b.x-a.x-b.y+a.y)
}

export const lanes=routes[0].lanes.map((blue,i)=>{
  const red=routes[1].lanes[i]
  const center=(crossing(blue.soldiers)+crossing(red.soldiers))/2
  return [routes[0].crystal,...blue.towers,{x:center,y:center},...red.towers.slice().reverse(),routes[1].crystal]
})
