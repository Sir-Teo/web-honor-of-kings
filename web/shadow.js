import {riverActions} from './assets/river-actions.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {targetable} from './targeting.js'
import {shadowMarchSpeed} from './lane-data.js'
import {dist} from './kits.js'
import {lanes,lanePoint,nextBend} from './lane-routes.js'
import {advanceTime,tickRate} from './match-clock.js'
export {lanes}

export const laneNames=['Clash','Mid','Farm']
const rule=riverActions.shadowPath
export const pathFreeze=rule.freeze/1000,pathReduction=rule.reduction/100,pathBonus=rule.bonus/100
const pathDuration=rule.duration/1000
export const flightSpeed=18
const flightRange=8,sweepRadius=4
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
export function nearbyLane(p,radius){
  let lane
  for(let i=0;i<lanes.length;i++){
    const d=distance(p,lanes[i])
    if(d<=radius){radius=d;lane=laneNames[i]}
  }
  return lane
}
export function onPath(g,u){
  const path=g.paths[u.team]
  return !!(path&&path.until>g.time&&(u.hero||u.vanguard&&!u.shadowVanguard)&&distance(u,path.points)<=sweepRadius)
}

function nearestLane(u){
  let lane=u.lane
  for(let i=0;i<3;i++)if(distance(u,lanes[i])<distance(u,lanes[lane]))lane=i
  return lane
}
export function deployNearest(g,u){
  return launch(g,u,nearestLane(u))
}
export function grantVanguard(g,u){
  u.summonAt=g.time
  u.summonUntil=advanceTime(g.time,pathDuration)
}
export function summon(g,u,lane){
  if(!u.hp||!(u.summonUntil>g.time)||!Number.isInteger(lane)||!lanes[lane]||g.winner!==null)return false
  return launch(g,u,lane)
}
function launch(g,u,lane){
  u.summonUntil=0
  const team=u.team,start=lanes[lane][team?8:0],growth=Math.floor(g.time/30)
  const dragon=g.add(team,'minion',start,Math.round((5000+growth*250)*1.4),380+growth*25,flightRange)
  const path={team,lane,points:[start,{...start}],until:advanceTime(g.time,pathDuration)}
  g.paths[team]=path
  Object.assign(dragon,{lane,spawnedAt:g.time,speed:shadowMarchSpeed,skin:'vanguard',vanguard:true,shadowVanguard:true,siege:true,
    interval:.7,flight:{path,struck:new Set()}})
  g.objectives.push({time:g.time,team,lane,by:u.hero.name,name:'Shadow Vanguard'})
  return dragon
}

// Fly along lane segments until the first surviving defense is in attack range.
// The traveled corridor persists even if the Vanguard is defeated.
export function advanceFlight(g,u,dt){
  const {path,struck}=u.flight
  fly(u,path.points,g.defenses,dt,from=>{
    for(const v of g.units){
      if(v.team===u.team||!(v.hero||v.kind==='minion')||!v.hp||struck.has(v)||segmentDistance(v,from,u)>sweepRadius)continue
      // Only the advancing front makes contact. Resisting it spends
      // that pass, so the lingering path cannot freeze someone again.
      struck.add(v)
      if(!v.hero){
        g.hurt(u,v,rule.sweep,false,true)
        continue
      }
      const t=g.time
      if(!targetable(v,t)||v.indomitable>t||g.damageBlocked(v,false))continue
      const end=advanceTime(t,pathFreeze*controlDuration(v,t))
      disable(g,u,v,end)
      v.frozen=Math.max(v.frozen||0,end)
      g.interruptRecall(v)
    }
  })
}

// Preview the same substeps, route bends and stop test without dealing damage.
function fly(u,points,defenses,dt,sweep){
  let remaining=flightSpeed*dt
  while(remaining>0){
    const target=lanePoint(u),d=dist(u,target)
    const move=Math.min(remaining,d,1)
    const from={x:u.x,y:u.y}
    if(d){
      u.face={x:(target.x-u.x)/d,y:(target.y-u.y)/d}
      u.x+=move*u.face.x;u.y+=move*u.face.y
      remaining-=move
    }
    u.moving=true
    Object.assign(points.at(-1),{x:u.x,y:u.y})
    sweep?.(from)
    if(defenses.some(v=>v.team!==u.team&&v.hp&&(v.kind==='base'||v.lane===u.lane)&&dist(u,v)<=u.range)
      ||move===d&&u.step===(u.team?0:8)&&u.bend===u.leg.length-1){
      u.flight=null
      return
    }
    if(move===d){
      nextBend(u)
      points.push({...target})
    }
  }
}

// A projection advances a private copy without adding a live corridor
// or dealing sweep damage to the wave below it.
export function projectFlight(u,defenses,dt){
  fly(u,[{}],defenses,dt)
}

// The first standing defense identifies a fixed approach on this map.
// Cache geometry only. Troops, health and vision change between HUD updates.
const approaches=new WeakMap()
function approach(g,team,lane){
  let target
  for(const v of g.defenses){
    if(v.team===team||!v.hp)continue
    if(v.kind==='base')target??=v
    else if(v.lane===lane&&v.tier>(target?.tier||0))target=v
  }
  if(!target)return null
  let routes=approaches.get(target)
  if(!routes)approaches.set(target,routes=[])
  if(!routes[lane]){
    const start=lanes[lane][team?8:0],points=[start,{...start}]
    const probe={...start,team,lane,step:team?7:1,range:flightRange,flight:true}
    let ticks=0
    while(probe.flight){
      fly(probe,points,g.defenses,1/tickRate)
      ticks++
    }
    routes[lane]={points,seconds:ticks/tickRate}
  }
  return {target,...routes[lane]}
}

export function vanguardPlan(g,u){
  const team=u.team,nearest=nearestLane(u)
  const visible=g.units.filter(v=>v.hp&&(v.hero||v.kind==='minion'&&v.team!==team)&&!g.concealed(v,team))
  const order=g.call
  const called=team===g.player.team&&order?.until>g.time&&order.objective?.hp&&
    order.objective.kind==='tower'&&['attack','gather'].includes(order.type)?order.objective.lane:null
  const options=laneNames.map((name,lane)=>{
    const route=approach(g,team,lane)
    if(!route)return null
    const {points,target}=route
    const crystal=target.kind==='base',health=Math.ceil(100*target.hp/target.max)
    const enemies=[]
    let wave=0,urgent=0,escorts=0,guards=0
    for(const v of visible){
      if(v.hero){
        if(v.team!==team&&distance(v,points)<=sweepRadius)enemies.push(v.hero.name)
        if(dist(v,target)<=15){
          if(v.team===team)escorts++
          else guards++
        }
      }else if(distance(v,points)<=sweepRadius){
        wave++
        if(dist(v,points[0])<=18)urgent++
      }
    }
    // A base siege comes first, then an explicit tower call. Prefer an
    // open crystal over a routine push. Ties keep the carrier's lane.
    const damage=Math.floor((100-health)/10)
    const score=(urgent?1000+urgent:0)+(called===lane?250:0)+(crystal?100:0)+
      damage+Math.min(wave,8)+enemies.length+3*(escorts-guards)
    const reason=urgent?'Clear the base':called===lane?'Tower signal':crystal?'Open crystal':
      damage?'Damaged tower':escorts>guards?'Allied support':enemies.length?'Heroes on path':wave?'Sweep minions':lane===nearest?'Closest lane':'Fewer defenders'
    const label=crystal?'Crystal':['','High ground','Inner','Outer'][target.tier]+' tower'
    return {...route,lane,name,health,wave,enemies,reason,label,score}
  })
  const best=options.reduce((a,b)=>b&&(!a||b.score>a.score)?b:a,options[nearest])
  return {best,options}
}
