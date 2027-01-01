import {dist} from './kits.js'
import {tickRate,advanceTime} from './match-clock.js'
import {marchPreview} from './march-preview.js'
import {marchTarget} from './lane-routes.js'
import {marchArrival} from './waves.js'

export function nextDefense(g,lane,team=g.player.team){
  let target=g.bases[team]
  for(const d of g.defenses){
    if(d.team===team&&d.kind==='tower'&&d.lane===lane&&d.hp>0&&d.tier>(target.tier||0))target=d
  }
  return target
}

// Intersect the remaining march with firing range. The nearest bend
// need not be inside the circle, even when a segment crosses it.
export function approach(m,d,time){
  const {x,y,step,leg,bend,team,lane}=m
  const cursor={x,y,step,leg,bend,team,lane}
  const points=[{x,y}]
  let distance=0
  while(Math.hypot(cursor.x-d.x,cursor.y-d.y)>d.range){
    const to=marchTarget(cursor)
    const dx=to.x-cursor.x,dy=to.y-cursor.y,length=Math.hypot(dx,dy)
    // A chase can put a soldier beyond a surviving tower, headed
    // straight to the crystal. Don't invent a reverse march.
    if(!length)return
    const x=d.x-cursor.x,y=d.y-cursor.y
    const along=(x*dx+y*dy)/length,across=(x*dy-y*dx)/length
    if(along>=0&&Math.abs(across)<=d.range){
      const entry=along-Math.sqrt(d.range*d.range-across*across)
      if(entry<=length){
        distance+=entry
        points.push({x:cursor.x+dx*entry/length,y:cursor.y+dy*entry/length})
        break
      }
    }
    points.push(to)
    distance+=length
    cursor.x=to.x
    cursor.y=to.y
  }
  return {m,d,points,seconds:marchArrival(lane,time,distance,m.vanguard,m.vanguard?m.speed:m.marchBase)-time}
}

// Six seconds covers both the Clear and Attack prompts. Beyond that,
// retain the lane estimate unless a current slow or lock affects it.
// A fight has no reliable duration, so stop at first contact and keep
// the unopposed time only for deciding which nearby wave to mark.
const horizon=6
export function forecastRuns(g,runs){
  const active=runs.filter(({m,seconds})=>seconds>0&&(seconds<=horizon||
    m.windup||!m.moving&&m.next>g.time||m.stun>g.time||m.fearUntil>g.time||g.walkSpeed(m)<m.speed))
  if(!active.length)return
  const ticks=horizon*tickRate
  const scene=marchPreview(g,active.map(r=>r.m),g.player.team,ticks)
  for(const r of active)r.points.length=1
  for(let i=1;i<=ticks&&active.length;i++){
    scene.step(i)
    for(let j=active.length-1;j>=0;j--){
      const run=active[j],m=scene.copies.get(run.m)
      const {d,points}=run
      const reached=dist(m,d)<=d.range
      if((i%5===0||reached||m.opponent||i===ticks)&&dist(points.at(-1),m)>.01)
        points.push({x:m.x,y:m.y})
      if(reached)run.seconds=i/tickRate
      else if(m.opponent)run.blocker=m.opponent
      else if(i===ticks){
        const rest=approach(m,d,advanceTime(g.time,horizon))
        run.seconds=rest?horizon+rest.seconds:Infinity
        if(rest)points.push(...rest.points.slice(1))
      }else continue
      active.splice(j,1)
    }
  }
}

// A second soldier can get through even while the leader is fighting.
// Prefer a confirmed entry during the projection over a contested one.
const entry=r=>!r.blocker&&r.seconds<=horizon
export function earlierArrival(run,current){
  if(!current)return true
  if(entry(run)!==entry(current))return entry(run)
  return run.seconds<current.seconds
}

// Keep one lead troop per exposed structure. A breached lane can
// share its destination with another lane, even if their paths differ.
export function alliedAdvances(g){
  const fronts=[],runs=new Map(),pending=[]
  for(const m of g.units){
    if(m.team!==g.player.team||m.kind!=='minion'||!m.hp||m.flight||m.lane==null)continue
    const d=fronts[m.lane]??=nextDefense(g,m.lane,1-m.team)
    if(!d.hp||runs.get(d)?.seconds===0)continue
    const run=approach(m,d,g.time)
    if(!run)continue
    if(run.seconds===0)runs.set(d,run)
    else pending.push(run)
  }
  const moving=pending.filter(r=>!runs.has(r.d))
  forecastRuns(g,moving)
  for(const run of moving)if(earlierArrival(run,runs.get(run.d)))runs.set(run.d,run)
  return runs
}

export const approaching=run=>!run.blocker&&run.seconds<=4&&(!run.seconds||run.m.moving)
