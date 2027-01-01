import {basicDeadline} from './attack-speed.js'
import {covered,exposedToDefense} from './structures.js'
import {distanceOut} from './ground-route.js'
import {detour,enemyRanges,escapeRoute} from './tower-route.js'
import {clearLine} from './nav.js'
import {dist} from './kits.js'
import {unsafeWalk,walkLocked} from './ground-danger.js'

// Heading home from the far side of a tower can take a hero right
// through its center. First break the lock, then resume the lane order.
function straightExit(g,u,rings){
  const first=rings[0]
  const away=dist(u,first)<.01?Math.atan2(u.spawn.y-u.y,u.spawn.x-u.x):
    Math.atan2(u.y-first.y,u.x-first.x)
  let best=Infinity,exit
  for(let i=0;i<32;i++){
    const angle=away+i*Math.PI/16
    const v={x:Math.cos(angle),y:Math.sin(angle)}
    let distance=0
    for(const d of rings)distance=Math.max(distance,distanceOut(u,v,d,d.range))
    const step=distance+.12
    const end={x:u.x+step*v.x,y:u.y+step*v.y}
    const time=distance/g.walkSpeed(u,v)
    const score=time+.006*dist(end,u.spawn)
    if(score>=best||!clearLine(u,end)||unsafeWalk(g,u,null,v,end,true,rings))continue
    best=score
    exit={v,step,end}
  }
  return exit
}

const paths=new WeakMap()
function escape(g,u,rings){
  let plan=paths.get(u)
  if(!plan||plan.life!==u.life||g.time-plan.last>.2||
     plan.rings.length!==rings.length||rings.some((d,i)=>plan.rings[i]!==d)){
    const direct=straightExit(g,u,rings)
    const depth=Math.max(...rings.map(d=>d.range-dist(u,d)))
    if(direct&&direct.step<=depth+.3)return direct
    const path=escapeRoute(g,u,rings,direct?.step??Infinity)
    if(!path&&!direct)return
    plan={rings,path:path||[direct.end],life:u.life}
    paths.set(u,plan)
  }
  plan.last=g.time
  const {path}=plan
  while(path.length&&dist(u,path.at(-1))<1e-7)path.pop()
  const end=path.at(-1)
  if(end&&clearLine(u,end)){
    const step=dist(u,end),v={x:(end.x-u.x)/step,y:(end.y-u.y)/step}
    if(!unsafeWalk(g,u,null,v,end,true,rings))return {v,step}
  }
  paths.delete(u)
  return straightExit(g,u,rings)
}

export function evadeDefense(g,u,dt){
  let rings
  for(const d of g.defenses){
    if(d.team===u.team||!d.hp||Math.abs(u.x-d.x)>d.range||Math.abs(u.y-d.y)>d.range)continue
    const gap=dist(u,d)-d.range
    if(gap>0||!exposedToDefense(g,d,u,gap))continue
    if(u.recall&&u.recall<Math.max(basicDeadline(d),d.stun))continue
    rings??=[]
    rings.push(d)
  }
  if(!rings||walkLocked(g,u)||u.teleportGuards||g.practice?.guard.has(u))return false
  const exit=escape(g,u,rings)
  if(!exit)return false
  u.steering=u.route=u.retreatPath=null
  g.walk(u,exit.v,dt,exit.step)
  return true
}

export function retreatRoute(g,u,goal){
  const threats=enemyRanges(g,u).filter(d=>d.kind==='fountain'||!(d.stun>g.time)&&!covered(g,d))
  if(threats.some(d=>dist(d,goal)<=d.range))return
  return detour(g,u,goal,threats,u.team)
}

// A narrow refuge between the crystal and the high ground towers can
// have no safe way out on foot. Check again if a wave opens the gate.
export function cutOffAtBase(g,u){
  const base=g.bases[1-u.team]
  if(!base.hp||dist(u,base)>base.range+.5||u.checkExitAt>g.time)return false
  // The gap between the firing circles can be wider than a hero's
  // last escape step. Test actual connectivity even away from a tower rim.
  if(!g.defenses.some(d=>d.team===base.team&&d.tier===1&&d.hp))return false
  u.checkExitAt=g.time+.5
  return !retreatRoute(g,u,u.spawn)
}
