import {fountains,fountainRadius} from './assets/terrain/fountain.js'
import {dist} from './kits.js'
import {advanceTime,tickRate} from './match-clock.js'
import {marchPreview} from './march-preview.js'
import {movementPoints,movementScale} from './movement.js'
import {targetable} from './targeting.js'
import {arrivalAt,walkReadyAt} from './travel-time.js'

const marching=m=>m.moving&&!m.windup&&m.speed>0
const visible=(g,m,team)=>m.kind==='minion'&&m.team===1-team&&m.hp&&!m.flight&&!g.concealed(m,team)
const lastTick=(g,until)=>Math.ceil((until-g.time)*tickRate-1e-8)-1
const speedCap=movementPoints(Infinity)/movementScale

// One lazy preview per assignment pass. Each defender can query a
// different tick without rewinding the simulation or moving live units.
export function wavePaths(g,squad,team,until){
  const tracks=new Map(),last=lastTick(g,until)
  let scene,step=0,active
  return (m,i)=>{
    if(!scene){
      const troops=squad.filter(v=>visible(g,v,team)&&marching(v))
      if(!troops.length)return
      scene=marchPreview(g,troops,team,last)
      active=troops.map(v=>{
        const track={body:scene.copies.get(v),points:[{x:v.x,y:v.y}]}
        tracks.set(v,track)
        return track
      })
    }
    const track=tracks.get(m)
    if(!track||i>last)return
    while(step<i&&!track.stopped){
      scene.step(++step)
      for(const path of active){
        if(path.stopped)continue
        const {x,y,opponent}=path.body
        path.points.push({x,y})
        // Do not guess how long the fight lasts or who wins.
        if(opponent)path.stopped=true
      }
    }
    return track.points[i]??track.points.at(-1)
  }
}

// Skip expensive route searches until a straight walk could reach the
// troop. Match travelClock's sampling, allowing a spare step for bends.
// At a spring or with directional pursuit use the full speed cap.
function walkBudget(g,u,start){
  const spring=dist(u,fountains[u.team].speedCenter)-fountainRadius
  const step=.125
  let time=start,distance=0
  return at=>{
    while(time<at){
      const speed=u.hero.id===153||distance+step*speedCap>=spring?speedCap:g.walkSpeed(u,u.face,time+step/2)
      distance+=step*speed
      time+=step
    }
    return distance+step*speedCap
  }
}

// Estimate the first time the defender can reach the moving attack
// circle. Probe the march at most half a second apart, then refine the
// first reachable interval on the simulation clock.
export function waveIntercept(g,u,m,reach,until,paths){
  const t=g.time,ready=Math.max(t,walkReadyAt(u))
  if(!(ready<until)||!visible(g,m,u.team)||!targetable(m,t)||!g.canPressure(u,m))return Infinity
  if(ready===t&&dist(u,m)<=reach)return t
  // Pursuit and mark bonuses depend on nearby heroes. Do not let the
  // estimate disclose a marked opponent moving under fog.
  const heroes=g.heroes.filter(v=>v.team===u.team||!g.concealed(v,u.team))
  const view={time:t,heroes,walkSpeed:g.walkSpeed,concealed:()=>false}
  if(!marching(m)){
    const at=arrivalAt(view,u,m,reach)
    return at<until?at:Infinity
  }
  paths??=wavePaths(g,[m],u.team,until)
  const last=lastTick(g,until),budget=walkBudget(view,u,ready)
  let previous=Math.max(0,Math.ceil((ready-t)*tickRate-1e-8)-1)
  for(let i=previous+1;i<=last;){
    const point=paths(m,i)
    if(!point)return Infinity
    const at=advanceTime(t,i/tickRate)
    if(dist(u,point)>budget(at)+reach){previous=i++;continue}
    const arrival=arrivalAt(view,u,point,reach)
    if(arrival<=at+1e-8){
      let lo=previous,hi=i
      while(hi-lo>1){
        const mid=(lo+hi)>>1
        if(arrivalAt(view,u,paths(m,mid),reach)<=advanceTime(t,mid/tickRate)+1e-8)hi=mid
        else lo=mid
      }
      return advanceTime(t,hi/tickRate)
    }
    if(i===last)break
    previous=i
    const stride=Math.max(1,Math.min(tickRate/2,Math.ceil((arrival-at)*tickRate/2)))
    i=Math.min(last,i+stride)
  }
  return Infinity
}
