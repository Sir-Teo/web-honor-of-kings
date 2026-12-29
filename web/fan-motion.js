import {defenseMotion} from './homing-arrival.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {sweepMotion} from './strafe-danger.js'
import {homeFan} from './xiao-qiao.js'
import {combatRunner,steeringPath} from './ground-steering.js'
import {advanceNimbus,copyNimbus,endRecall} from './wukong.js'
import {windBonus} from './boots.js'
import {advanceTime,tickRate} from './match-clock.js'
import {halberdPoint} from './lu-bu.js'
import {fanSpeed,fanFront} from './qiao-timing.js'
import {stridePaths,walkPending} from './stride.js'
import {dist} from './kits.js'

// Keep both sweeps of the turn tick. The second starts at the exact tip,
// using only the distance left over after the outward sweep.
export function fanMotion(g,u,legs,hidden,bot=false){
  const lead=bot||g.settings.leadAim
  const curve=legs.at(-1)?.curve
  if(!legs.length||!curve&&!lead&&!g.heroes.some(e=>e.team!==u.team&&strikeDash(e)))return
  const {sweeps,steps}=fanFrames(g,legs)
  if(curve){
    sweeps[1]=curve
    for(let n=steps.length+1;n<=(curve.at(-1)?.n??0);n++)steps.push({n,at:advanceTime(g.time,n/tickRate)})
  }
  let range=0
  for(const leg of legs){
    const tip={x:leg.x+leg.length*leg.dx,y:leg.y+leg.length*leg.dy}
    range=Math.max(range,Math.max(dist(u,leg),dist(u,tip))+Math.hypot(leg.width,fanFront))
  }
  if(curve)for(const p of curve)range=Math.max(range,dist(u,p)+Math.hypot(p.width,fanFront)+p.length)
  const paths=stridePaths(g,u,u,steps,range+1e-8,e=>e.halberd||hidden(e),{lead,dash:strikeDashPoint,committed:strikeDash})
  if(paths||curve)return {sweeps,paths:new Map(paths?.map(p=>[p.e,p]))}
}

// Return steps turn toward the player before that tick's walk. Keep the
// shared fraction of the turn tick and stop at the actual catch.
export function fanCurve(g,u,back,first){
  const boosted=first&&Object.assign(combatRunner(u,first),{breeze:Math.max(u.breeze||0,advanceTime(first,2))})
  const from=walkPending(g,u)?advanceTime(g.time,-1/tickRate):g.time
  const receiver=steeringPath(g,u,null,boosted?((actor,t)=>t>=first?boosted:actor):undefined,from)
  const f={x:back.x,y:back.y}
  const curve=[]
  const start=Math.max(1,Math.ceil(back.wait*tickRate-1e-8))
  for(let n=start;n<start+tickRate*5;n++){
    const at=advanceTime(g.time,n/tickRate)
    const gap=homeFan(f,receiver(at))
    if(!gap)break
    const length=Math.min(gap,Math.max(0,Math.min(1/tickRate,n/tickRate-back.wait))*fanSpeed)
    curve.push({...f,at,n,length,lo:-fanFront,hi:length+fanFront,width:back.width})
    if(gap<=length+1e-8)break
    f.x+=f.dx*length
    f.y+=f.dy*length
  }
  return curve
}

// A visible enemy fan uses the defender's own input, independent of Lead.
// Sample before each walk, including the tick shared by both passes.
export function fanDefenseMotion(g,legs,h,groundAt){
  if(!legs.length)return
  const route=fightAt=>sweepMotion(g,h,fightAt)??defenseMotion(g,h,fightAt)
  const walk=groundAt||(h.nimbus?steeringPath(g,h):route())
  // Both passes resolve after every dash. A crossing ally can lower
  // return damage even when the defender stays put or Flashes.
  const dashing=g.heroes.filter(e=>e!==h&&e.hp&&e.team===h.team&&strikeDash(e)&&!g.concealed(e,h.team))
  if(!walk&&!dashing.length)return
  const {sweeps,steps}=fanFrames(g,legs)
  const paths=new Map()
  for(const e of dashing)paths.set(e,{points:steps.map(({at})=>strikeDashPoint(g,e,at))})
  if(!walk)return {legs,sweeps,paths}
  let points=steps.map(({at})=>walk(at))
  // A damaging outward pass can interrupt Nimbus or remove rested speed
  // before the return. A blocked pass leaves the original path intact.
  if(!groundAt&&legs.length===2&&(h.nimbus||combatSpeedChanges(h,g.time))){
    const hit=movingFanArrival(legs[0],h,points,sweeps[0])
    if(hit&&!(h.invulnerable>hit.at||h.shroud>hit.at||h.teleportGuards||g.practice?.guard.has(h))){
      if(h.nimbus){
        const rider={x:h.x,y:h.y}
        copyNimbus(rider,h)
        const n=Math.round((hit.at-g.time)*tickRate)
        for(let i=0;i<n-1;i++)advanceNimbus(rider,steps[i].at)
        endRecall(rider)
        points.fill({x:rider.x,y:rider.y},n)
      }else{
        const fighting=route(hit.at)
        points=steps.map(({at})=>fighting(at))
      }
    }
  }
  paths.set(h,{points})
  return {legs,sweeps,paths}
}

export function combatSpeedChanges(h,t){
  return h.sprintUntil>t||windBonus(h)||h.hero.id===193
}

export function fanFrames(g,legs){
  const sweeps=[],steps=[]
  for(const leg of legs){
    const end=leg.wait+leg.length/fanSpeed
    const last=Math.max(1,Math.ceil(end*tickRate-1e-8))
    for(let n=steps.length+1;n<=last;n++)steps.push({n,at:advanceTime(g.time,n/tickRate)})
    const frames=sweeps[+leg.back]=[]
    let before=0
    for(let n=Math.max(1,Math.ceil(leg.wait*tickRate-1e-8));n<=last;n++){
      const at=steps[n-1].at
      const d=Math.min(leg.length,Math.max(0,n/tickRate-leg.wait)*fanSpeed)
      frames.push({n,at,lo:before-fanFront,hi:d+fanFront,width:leg.width})
      before=d
    }
  }
  return {sweeps,steps}
}

export function movingFanArrival(leg,e,points,frames){
  if(leg.seen?.has(e))return
  for(const frame of frames){
    const {n,at,lo,hi}=frame
    if(e.untargetableUntil>at)continue
    const point=e.halberd?halberdPoint(e,at):points?points[n-1]:e
    if(!point)continue
    const p=leg.curve?frame:leg
    const x=point.x-p.x,y=point.y-p.y,along=x*p.dx+y*p.dy
    if(along<lo-1e-8||along>hi+1e-8||Math.abs(x*p.dy-y*p.dx)>leg.width+1e-8)continue
    return {at,along,leg,target:e,point}
  }
}
