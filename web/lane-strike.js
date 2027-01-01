import {weaponReach} from './attack-limits.js'
import {ahead,slamForward,slamRadius} from './mech-timing.js'
import {tempestLanding,tempestPoint} from './kaizer.js'
import {staffLanding,staffPoint} from './wukong.js'
import {cleaveMotion,cleaveCenter,leapFacing} from './dian-wei.js'
import {dianPoint,cleaveRadius} from './dian-motion.js'
import {chargeLanding,chargePoint,chargeTrack} from './arthur.js'
import {releasedSlows,shotSchedule,advanceLaneShots} from './lane-projectiles.js'
import {marchPreview} from './march-preview.js'
import {tapPosition} from './attack-reach.js'
import {swingInReach} from './melee.js'
import {followContact} from './kaizer-motion.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'

// Lock each landing at release. The initial target can outrun a
// fixed impact circle or move beyond the sword or staff's reach.
function strikePath(u,from,target,start){
  if(u.hero.id===114){
    const center=ahead(from,leapFacing(from,target,u.face),slamForward)
    return {point:()=>from,connects:m=>dist(center,m)<=slamRadius}
  }
  if(u.hero.id===129){
    const dash=cleaveMotion({x:from.x,y:from.y,range:u.range},target,start)
    const center=cleaveCenter(dash,target)
    return {point:t=>dianPoint(dash,t),connects:m=>dist(center,m)<=cleaveRadius}
  }
  let to,point
  if(u.hero.id===167){
    to=staffLanding(from,target)
    const dash={from,to,start}
    point=t=>staffPoint(dash,t)
  }else if(u.hero.id===193){
    const reach=weaponReach(u,start)
    if(!(u.empowered>start))return {point:()=>from,connects:m=>swingInReach({reach},from,m)}
    to=tempestLanding(from,target,null,u.armorUntil>start)
    const dash={from,to,start,end:advanceTime(start,followContact)}
    return {landing:to,point:t=>tempestPoint(dash,t),connects:m=>swingInReach({reach},to,m)}
  }else{
    to=chargeLanding(from,target)
    const dash=to&&chargeTrack(u,from,to,start)
    point=t=>chargePoint(dash,t)
  }
  return {landing:to??from,point:to?point:()=>from,connects:m=>swingInReach({reach:u.range},to??from,m)}
}

// A soldier can switch targets while the hero moves. If the strike
// misses, repeat the march without steering before suggesting a stop.
export function strikeReach(g,m,lead,start,at,end,pushes,steer){
  const u=g.player,group=u.hero.id===193
  const scene=marchPreview(g,[m],u.team,end-lead,u,group)
  const body=scene.copies.get(m),walker=scene.copies.get(u)
  if(!body)return
  // Already airborne shots resolve before a newly queued sword hit,
  // even on the same tick. The primary has its own HP timeline.
  const shots=group&&(g.shots.length||g.queue.length)&&shotSchedule(g,u.team,scene.copies,null,m)
  const slow=releasedSlows(g,m,body,u.team)
  const path=[]
  function step(i,p){
    if(walker&&p){walker.x=p.x;walker.y=p.y}
    if(i>=lead)scene.step(i)
    if(pushes)for(const hit of pushes)if(hit.tick===i+1){
      const copy=scene.copies.get(hit.target)
      if(copy)Object.assign(copy,hit.landing)
    }
    slow?.(advanceTime(g.time,(i+1)/tickRate))
    if(shots)advanceLaneShots(g,shots,i+1,advanceTime(g.time,(i+1)/tickRate))
  }
  for(let i=0;i<start;i++){
    const p=steer&&i>=lead&&tapPosition(g,m,advanceTime(g.time,i/tickRate),lead,path)
    step(i,p)
    path.push({x:body.x,y:body.y})
  }
  const origin=tapPosition(g,m,at,lead,path,steer)
  if(origin){
    const strike=strikePath(u,origin,body,at)
    for(let i=start;i<end;i++)
      step(i,strike.point(advanceTime(g.time,i/tickRate)))
    if(strike.connects(body))
      return {inside:true,origin,landing:strike.landing,point:path.at(-1)??m,copies:group?scene.copies:undefined}
  }
  return {escape:{x:body.x,y:body.y}}
}
