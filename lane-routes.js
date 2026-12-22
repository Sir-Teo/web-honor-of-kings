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

const spacing=1.65
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

// Split each ordered path at its nearest approach to every tower. The two
// directions can have different bends even at the same milestone. A waypoint
// at the river keeps the fourth leg consistent on both sides of the map.
function split(points,lane,team){
  const river=crossing(points)
  const path=points.slice()
  const midpoint=path.findIndex(p=>team?p.x<p.y:p.x>p.y)
  path.splice(midpoint,0,{x:river,y:river})
  const legs=[]
  let first=0
  for(let i=1;i<=7;i++){
    const target=lanes[lane][team?8-i:i]
    let last=i===4?midpoint:first
    if(i!==4)for(let j=first+1;j<path.length;j++){
      if(distance(path[j],target)<distance(path[last],target))last=j
    }
    legs.push(path.slice(first,last+1))
    first=last+1
  }
  legs.push([...path.slice(first),routes[1-team].crystal])
  return legs
}

const marches=routes.map((side,team)=>side.lanes.map(({soldiers,bots},lane)=>({
  soldiers:split(soldiers,lane,team),
  bots:bots.map(path=>split(path,lane,team))
})))

// Arc length from SoldierArea to the intersection with the river.
export const riverDistances=marches.map((paths,team)=>paths.map(({soldiers},lane)=>{
  const path=[waveStart(team,lane),...soldiers.slice(0,4).flat()]
  return path.reduce((sum,p,i)=>i?sum+distance(path[i-1],p):0,0)
}))

// In the opening four-unit Mid formation, each pair straddles the
// original route. Translate its bends along the river, perpendicular to
// the lane. Both columns rejoin at the enemy crystal.
function onFile(point,file){
  const shift=file*spacing*.5*Math.SQRT1_2
  return {x:point.x+shift,y:point.y+shift}
}
const midFiles=marches.map((side,team)=>[-1,1].map(file=>
  side[1].soldiers.map(leg=>leg.map(p=>p===routes[1-team].crystal?p:onFile(p,file)))))

function march(u){
  const lane=marches[u.team][u.lane]
  if(!u.hero)return u.marchFile?midFiles[u.team][u.marchFile>0?1:0]:lane.soldiers
  // Give roaming partners their own approach beside the farm laner.
  return lane.bots[u.hero.lane==='Roaming'?1:0]
}

export function openingRoute(u){
  const goals=march(u).slice(0,3).flat()
  return [...goals,lanes[u.lane][u.team?5:3]]
}

// Center the front rank on SoldierArea. Others trail toward their crystal.
export function waveStart(team,lane,slot=0,file=0){
  const {crystal,lanes}=routes[team],start=lanes[lane].spawn
  const t=slot*spacing/distance(crystal,start)
  return onFile({x:start.x+(crystal.x-start.x)*t,y:start.y+(crystal.y-start.y)*t},file)
}

const legIndex=u=>(u.team?8-u.step:u.step)-1

export function lanePoint(u){
  const leg=march(u)[legIndex(u)]
  // Teleport and respawn may change both the lane and the slot.
  if(u.leg!==leg){u.leg=leg;u.bend=0}
  return leg[u.bend]
}

export function nextBend(u){
  if(u.bend+1<u.leg.length)u.bend++
  else if(u.step!==(u.team?0:8))u.step+=u.team?-1:1
  return lanePoint(u)
}

export function marchTarget(u){
  let point=lanePoint(u)
  const close=u.hero?1.1:.3
  // A chase can carry a unit past more than one bend or across the river.
  for(;;){
    const next=u.leg[u.bend+1]||march(u)[legIndex(u)+1]?.[0]
    if(!next)return point
    const d=distance(u,point)
    if(d>close&&distance(u,next)>=Math.max(d,distance(point,next)))return point
    point=nextBend(u)
  }
}
