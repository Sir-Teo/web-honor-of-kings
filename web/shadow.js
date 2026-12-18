import {dist} from './kits.js'

export const lanes=[
  [[10,90],[5,75],[4,57],[4,31],[10,10],[30,4],[53,5],[75,5],[90,10]],
  [[10,90],[19,81],[31,69],[41,59],[50,50],[59,41],[69,31],[81,19],[90,10]],
  [[10,90],[25,95],[47,95],[73,95],[90,90],[96,69],[96,43],[95,25],[90,10]]
].map(path=>path.map(([x,y])=>({x,y})))

export const laneNames=['Clash','Mid','Farm']
function segmentDistance(p,a,b){
  const dx=b.x-a.x,dy=b.y-a.y
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)))
  return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)
}
function distance(p,points){
  let nearest=Infinity
  for(let i=1;i<points.length;i++)nearest=Math.min(nearest,segmentDistance(p,points[i-1],points[i]))
  return nearest
}
export function onPath(g,u){
  const path=g.paths[u.team]
  return !!(path&&path.until>g.time&&(u.hero||u.vanguard&&!u.shadowVanguard)&&distance(u,path.points)<=4)
}

export function deployNearest(g,u){
  let lane=u.lane
  for(let i=0;i<3;i++)if(distance(u,lanes[i])<distance(u,lanes[lane]))lane=i
  return launch(g,u,lane)
}
export function summon(g,u,lane){
  if(!u.hp||!(u.summonUntil>g.time)||!Number.isInteger(lane)||!lanes[lane]||g.winner!==null)return false
  return launch(g,u,lane)
}
function launch(g,u,lane){
  u.summonUntil=0
  const team=u.team,start=lanes[lane][team?8:0],growth=Math.floor(g.time/30)
  const dragon=g.add(team,'minion',start,Math.round((5000+growth*250)*1.4),380+growth*25,8)
  const path={team,lane,points:[start,{...start}],until:g.time+60}
  g.paths[team]=path
  Object.assign(dragon,{lane,spawnedAt:g.time,speed:5,skin:'vanguard',vanguard:true,shadowVanguard:true,siege:true,
    interval:.7,flight:{path,struck:new Set()}})
  g.objectives.push({time:g.time,team,lane,by:u.hero.name,name:'Shadow Vanguard'})
  g.notice((team?'Red':'Blue')+' Shadow Vanguard · '+laneNames[lane])
  return dragon
}

// Fly along lane segments until the first surviving defense is in attack range.
// The traveled corridor persists even if the Vanguard is defeated.
export function advanceFlight(g,u,dt){
  const {path,struck}=u.flight
  let remaining=18*dt
  while(remaining>0){
    const target=lanes[u.lane][u.step],d=dist(u,target)
    const move=Math.min(remaining,d,1)
    const from={x:u.x,y:u.y}
    if(d){
      u.face={x:(target.x-u.x)/d,y:(target.y-u.y)/d}
      u.x+=move*u.face.x;u.y+=move*u.face.y
      remaining-=move
    }
    u.moving=true
    Object.assign(path.points.at(-1),{x:u.x,y:u.y})
    for(const v of g.units){
      if(v.team===u.team||v.kind!=='minion'||!v.hp||struck.has(v)||segmentDistance(v,from,u)>4)continue
      struck.add(v)
      g.hurt(u,v,10000,false,true)
    }
    if(g.defenses.some(v=>v.team!==u.team&&v.hp&&(v.kind==='base'||v.lane===u.lane)&&dist(u,v)<=u.range)
      ||move===d&&u.step===(u.team?0:8)){
      u.flight=null
      return
    }
    if(move===d){
      u.step+=u.team?-1:1
      path.points.push({...target})
    }
  }
}
