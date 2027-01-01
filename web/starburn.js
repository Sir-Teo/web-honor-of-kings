import {yingActions} from './assets/ying-actions.js'
import {effectRate,effectDamage} from './effect-values.js'
import {advanceTime,tickRate} from './match-clock.js'
import {open,dashLanding} from './nav.js'
import {markLaunch} from './control.js'
import {starburn,inStrip} from './ying-timing.js'

export {starburn}
export const starLaunch=.4
export const starReduction=rank=>effectRate(yingActions.stats.guard,rank-1)
export const burnDamage=(rank,bonus)=>effectDamage(yingActions.stats.burn,rank,bonus)
export const starProgress=age=>Math.max(0,Math.min(1,(age-starburn.windup)/(starburn.out-starburn.windup),
  (starburn.duration-age)/(starburn.duration-starburn.back)))

function starPoint(star,t){
  const f=starProgress(t-star.start),{origin,tip}=star
  if(f>=1-1e-8)return tip
  if(f<=1e-8)return origin
  return {x:origin.x+(tip.x-origin.x)*f,y:origin.y+(tip.y-origin.y)*f}
}

function trail(g,u,star,returning){
  const from=returning?star.tip:star.origin
  const wave=g.effect('spear',from,from,'#ff9842',starburn.trail,starburn.pass.width)
  wave.start=star.start+(returning?starburn.back:starburn.windup)
  Object.assign(wave,{style:returning?'return':'rush',dasher:u,owner:u,life:u.life})
  star.wave=wave
}

export function starRoute(start,origin,tip,v,main){
  const dx=tip.x-origin.x,dy=tip.y-origin.y,length=Math.hypot(dx,dy)
  const dir=length?{x:dx/length,y:dy/length}:v
  return {start,returnAt:advanceTime(start,starburn.duration),until:advanceTime(start,starburn.window),origin,tip,
    preview:starPoint,dir,length,main,seen:new Set(),stabs:0}
}

export function startStar(g,u,origin,v,hit,main){
  const start=g.time,tip=dashLanding(origin,v,starburn.reach)
  u.star={...starRoute(start,origin,tip,v,main),safe:origin,life:u.life,hit,immunity:u.indomitable}
  u.yingCast.dashAt=start+starburn.windup
  u.star.flurryAt=start+starburn.flurry
  u.action='Spell3'
  u.busy=advanceTime(start,starburn.recovery)
  u.indomitable=Math.max(u.indomitable||0,u.star.returnAt)
  u.starGuard=advanceTime(start,yingActions.stats.guard.duration/1000)
}

export function interruptStar(u,t){
  const star=u.star
  if(u.indomitable===star.returnAt)u.indomitable=Math.max(star.immunity||0,u.purifyUntil||0)
  u.starGuard=t
  if(star.wave)star.wave.duration=0
  if(!open(u.x,u.y))Object.assign(u,star.safe)
  u.star=null
}

// The two 9-unit boxes are fixed at their respective launch points.
// A shortened dash should still cover the spear tip beyond the landing.
export function starPass({length},returning){
  const {lo,hi,width}=starburn.pass
  const front=Math.min(hi,length+hi-starburn.reach)
  return returning?{lo:length-front,hi:length-lo,width}:{lo,hi:front,width}
}

function pass(g,u,s,returning){
  const {origin,dir,main}=s
  for(const e of inStrip(g,u,origin,dir,starPass(s,returning))){
    if(s.seen.has(e)||e.kind==='tower'||e.kind==='base')continue
    s.seen.add(e)
    if(s.hit(e,0,starLaunch,0,false,main))markLaunch(e,g.time,starLaunch)
    if(!u.hp||u.star!==s)return
  }
}

export function advanceStar(g,u){
  const t=g.time,s=u.star
  if(!s.hit){
    if(t>=s.until)u.star=null
    return
  }
  const age=t-s.start+1e-8
  if(age<starburn.windup)return
  const p=starPoint(s,t)
  u.x=p.x;u.y=p.y
  if(open(p.x,p.y))s.safe=p
  if(!s.wave){
    u.action='Spell3_1'
    trail(g,u,s,false)
  }
  if(!s.returning)Object.assign(s.wave.end,age>=starburn.out?s.tip:p)
  if(!s.outHit||age<starburn.windup+starburn.active){
    s.outHit=true
    pass(g,u,s,false)
    if(u.star!==s||!u.hp)return
  }
  while(s.stabs<starburn.stabs.length&&age>=starburn.stabs[s.stabs]){
    s.stabs++
    const pulse=g.effect('spear',s.tip,s.tip,'#ff9842',.15,starburn.stab.width)
    pulse.style='stab'
    for(const e of inStrip(g,u,s.tip,s.dir,starburn.stab)){
      s.hit(e,0,0,0,false,s.main/2)
      if(u.star!==s||!u.hp)return
    }
  }
  if(age>=starburn.back){
    const launch=!s.returning
    if(launch){
      s.returning=true
      s.seen.clear()
      trail(g,u,s,true)
    }
    Object.assign(s.wave.end,p)
    if(launch||age<starburn.back+starburn.active)pass(g,u,s,true)
    if(u.star!==s||!u.hp)return
  }
  if(age>=starburn.duration){
    u.walkFrom=s.returnAt
    u.star={start:s.start,returnAt:s.returnAt,until:s.until}
  }
}

// Each pass visits its window once per victim. The return gets a new
// history even if a hero was already caught by the outgoing spear.
export function starScans(time,s,include){
  const step=age=>Math.max(1,Math.ceil((s.start+age-time)*tickRate-1e-8))
  function frame(n,origin,area){
    const at=advanceTime(time,n/tickRate)
    return {at,n,point:s.preview(s,at),origin,v:s.dir,...area}
  }
  function scan(returning,age){
    // The return clears the outward pass's seen set on launch.
    const area=starPass(s,returning),frames=[]
    for(let n=step(age),end=step(age+starburn.active);n<end;n++)frames.push(frame(n,s.origin,area))
    if(frames.length)include(frames,returning?'Return':'Starburn',true,!returning||s.returning?s.seen:null)
  }
  if(!s.returning)scan(false,starburn.windup)
  for(let j=s.stabs;j<starburn.stabs.length;j++)
    include([frame(step(starburn.stabs[j]),s.tip,starburn.stab)],'Stab',false)
  scan(true,starburn.back)
}
