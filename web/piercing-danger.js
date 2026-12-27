import {inSight} from './vision.js'
import {reacted,dodgeClearance} from './difficulty.js'
import {advanceTime,tickRate} from './match-clock.js'
import {soulActive,soulFront,soulSpeed} from './daji-timing.js'
import {slingAlong,slingBox} from './gao-motion.js'
import {daggerSpeed} from './projectiles.js'
import {oakPath} from './yu-timing.js'
import {shroudGuardEnd} from './wukong.js'
import {clearLine} from './nav.js'
import {dist} from './kits.js'
import {walkLocked,walkStep,unsafeWalk} from './ground-danger.js'

const step=1/tickRate

// Minions take the hit without stopping Sling. A hero can intercept it
// even with immunity, but only on a tick when they are targetable.
// Keep the observer out of this check so every walk or Flash can reuse it.
function intercept(g,u,p,front,ticks){
  let stop,earlier=true
  for(const e of g.heroes){
    if(e===u){earlier=false;continue}
    if(e.team===p.u.team||!e.hp||p.seen?.has(e)||g.concealed(e,u.team))continue
    const along=slingAlong(p,e)
    if(along>p.left+front+1e-8)continue
    for(let n=1;n<=ticks;n++){
      if(along<(n-1)*step*daggerSpeed-1e-8)break
      if(along>n*step*daggerSpeed+front+1e-8||e.untargetableUntil>advanceTime(g.time,n*step))continue
      if(!stop||n<stop.n||n===stop.n&&along<stop.along)stop={n,along,earlier}
      break
    }
  }
  return stop
}

// Read only the visible projectile. A muzzle flash, a draw in progress
// and the delay before the child bolt appears give away no heading.
function flight(g,u,p,kind,dt,point){
  const oak=kind==='oak',sling=kind==='sling'
  if(p.u.team===u.team||p.u.retired||p.drawing||p.flyAt>g.time||p.seen?.has(u)||p.struck?.has(u)||
    !inSight(g,p,u.team,u)||dt!=null&&!reacted(g,u,p,dt))return
  const v=oak||sling?p.v:{x:p.dx,y:p.dy}
  const x=point.x-p.x,y=point.y-p.y
  const along=x*v.x+y*v.y,side=y*v.x-x*v.y
  const width=oak?oakPath.radius:p.width,front=sling?p.front??slingBox.front:oak?oakPath.front:soulFront
  const back=sling?0:front
  const speed=sling?daggerSpeed:oak?oakPath.speed:soulSpeed,left=oak?p.reach-p.distance:p.left
  const duration=oak||sling?left/speed:soulActive-p.age
  // Include near misses so a dodge cannot exchange one hit for another.
  const margin=8*(duration+step) // Maximum walking speed, including the last partial tick.
  if(Math.abs(side)>width+margin||along< -back-margin||along>left+front+margin)return
  const total=Math.max(1,Math.ceil(duration*tickRate-1e-8))
  const stop=sling?intercept(g,u,p,front,total):undefined
  // A late interceptor cannot erase the reach of the preceding sweep.
  const previous=stop?.n>1?(stop.n-1)*step*speed+front:0
  const end=stop?Math.max(previous,stop.along):left+front
  return {p,oak,sling,v,along,side,width,front,back,speed,left,stop,ticks:stop?.n??total,end}
}

// Test each swept box against the position *before* that tick's walk.
// Soul Impact stays active briefly after its center stops travelling.
function contact(g,u,f,v,travel,limit,pad=0){
  const {along,side,width,front,back,speed,left,ticks,stop}=f
  if(!v&&(Math.abs(side)>width+1e-8||along< -back-1e-8||along>left+front+1e-8))return
  const forward=v?v.x*f.v.x+v.y*f.v.y:0,lateral=v?v.y*f.v.x-v.x*f.v.y:0
  for(let i=1;i<=ticks;i++){
    const d=v?Math.min(limit,travel[i]):0
    const x=along+d*forward
    if(i===stop?.n&&(x>stop.along||x===stop.along&&stop.earlier))return
    if(x<Math.min(left,(i-1)*step*speed)-back-1e-8||
       x>Math.min(left,i*step*speed)+front+pad+1e-8||Math.abs(side+d*lateral)>width+pad+1e-8)continue
    const at=advanceTime(g.time,i*step)
    if(!(u.untargetableUntil>at))return at
  }
}

// Use the same intercept and expiry ticks for defensive skill prompts.
export function slingImpact(g,u,p){
  const f=flight(g,u,p,'sling',undefined,u)
  if(f)return contact(g,u,f)
}

function impacts(g,u,flights,v,travel,limit,pad=0){
  const hits=[]
  for(const f of flights){
    const at=contact(g,u,f,v,travel,limit,pad)
    if(at!=null)hits.push({f,at})
  }
  // Match processes Gao, Daji, then Yu on the same tick. Shroud can protect
  // both hits, even when the two projectiles approach from opposite sides.
  let shroud=u.shroud,guard=u.invulnerable
  return hits.sort((a,b)=>a.at-b.at).filter(({at,f})=>{
    if(guard>at||f.sling&&u.immune>at)return false
    if(shroud>at){shroud=0;guard=shroudGuardEnd(at);return false}
    return !(f.oak&&u.immune>at)
  })
}

function distances(g,u,v,ticks,dt){
  const travel=[0]
  let d=0
  for(let i=0;i<ticks;i++){
    if(i||dt)d+=walkStep(g,u,v,advanceTime(g.time,i*step),i?step:dt)
    travel.push(d)
  }
  return travel
}

function escape(g,u,flights,hits,dt){
  if(walkLocked(g,u))return
  const ticks=Math.max(...flights.map(f=>f.ticks))
  const common=u.hero.id===153?null:distances(g,u,u.face,ticks,dt)
  if(common&&!common[ticks])return
  // A center hit that precedes the first available step cannot be
  // avoided. A second incoming shot can still make movement worthwhile.
  if(hits.length===1&&common&&!common[Math.round((hits[0].at-g.time)*tickRate)])return
  const first=hits[0].f,angle=Math.atan2(first.v.x,-first.v.y)
  let exit,best=Infinity
  for(let i=0;i<16;i++){
    const a=angle+i*Math.PI/8,v={x:Math.cos(a),y:Math.sin(a)}
    const travel=common??distances(g,u,v,ticks,dt)
    const lateral=v.y*first.v.x-v.x*first.v.y
    const forward=v.x*first.v.x+v.y*first.v.y
    // Try stopping after each step. This also finds routes out of the
    // far end, and narrow gaps between two intersecting paths.
    for(let j=1;j<=ticks;j++){
      const d=travel[j]
      if(d===travel[j-1])continue
      const side=first.side+d*lateral
      // With no protection changes, stopping inside a single swept
      // path cannot avoid the hit. Skip the full simulation there.
      if(flights.length===1&&Math.abs(side)<=first.width&&first.along+d*forward<=first.end&&
        first.along+d*forward>=-first.back&&!(u.invulnerable>g.time||u.shroud>g.time||
        u.untargetableUntil>g.time||(first.oak||first.sling)&&u.immune>g.time))continue
      const end={x:u.x+d*v.x,y:u.y+d*v.y}
      // Bots prefer a lateral dodge to running down the firing lane.
      const endPenalty=dt&&Math.abs(side)<=first.width+dodgeClearance?5:0
      const cost=d+.01*dist(end,u.spawn)+endPenalty+(dt ? .1*Math.abs(forward) : 0)
      if(cost>=best)continue
      const remaining=impacts(g,u,flights,v,travel,d)
      if(remaining.length>=hits.length||remaining.some(h=>!hits.some(old=>old.f===h.f)))continue
      // Bots need clearance beyond the edge for the next decision.
      // A player following the arrow may hold the direction through
      // contact. Never lead them straight into a different shot.
      if(dt||flights.length>1){
        const check=dt?impacts(g,u,flights,v,travel,d,dodgeClearance):impacts(g,u,flights,v,travel,Infinity)
        if(check.some(h=>!remaining.some(r=>r.f===h.f)))continue
      }
      const score=remaining.length*20+cost
      if(score>=best||!clearLine(u,end)||unsafeWalk(g,u,null,v,end,!!dt))continue
      best=score
      exit={...v,d,partial:!!remaining.length}
      if(!remaining.length&&!endPenalty)break
    }
  }
  return exit
}

function flightsAt(g,u,point=u,dt){
  const flights=[]
  for(const p of g.daggers){
    const f=flight(g,u,p,'sling',dt,point)
    if(f)flights.push(f)
  }
  for(const p of g.dajiShots)if(!p.i){
    const f=flight(g,u,p,'soul',dt,point)
    if(f)flights.push(f)
  }
  for(const p of g.oakBolts){
    const f=flight(g,u,p,'oak',dt,point)
    if(f)flights.push(f)
  }
  return flights
}

function tracking(g,u,bot){
  return !g.replay&&g.winner==null&&u.hp&&!u.teleportGuards&&!g.practice?.guard.has(u)&&
    (bot||g.settings.shotWarnings!==false)&&(g.daggers.length||g.dajiShots.length||g.oakBolts.length)
}

// Project the swept boxes at the resolved Flash landing, but use the
// real hero for sight and one-hit history. Flash interrupts Recall.
export function flashPiercing(g,point,actor){
  const u=actor??g.player
  if(!point||!tracking(g,u,!!actor))return
  const [hit]=impacts(g,u,flightsAt(g,u,point))
  if(hit)return {clear:false,label:hit.f.sling?'In Sling':'In wave path',at:hit.at}
  const [stay]=impacts(g,u,flightsAt(g,u))
  if(!stay||u.recall&&u.recall<stay.at-1e-8)return
  return {clear:true,label:stay.f.sling?'Clears Sling':'Clears wave',at:stay.at}
}

export function piercingDanger(g,u,dt,flashPoint){
  if(!tracking(g,u,dt!=null))return
  const flights=flightsAt(g,u,u,dt)
  const hits=impacts(g,u,flights)
  if(flashPoint){
    const [landing]=impacts(g,u,flightsAt(g,u,flashPoint))
    if(hits.length||landing)return {hits,landing}
    return
  }
  if(!flights.length)return
  if(!hits.length){
    // Keep a bot from walking back into the box it just cleared.
    if(dt&&!u.recall&&flights.some(f=>f.along>=-f.back-.2&&f.along<=f.end+.2&&
      Math.abs(f.side)<=f.width+.2&&(Math.abs(f.side)>f.width||!f.stop&&f.along>f.end)))return {hold:true}
    return
  }
  if(u.recall&&u.recall<hits[0].at-1e-8)return
  return {hits,exit:escape(g,u,flights,hits,dt)}
}
