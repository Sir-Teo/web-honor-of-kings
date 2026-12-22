import {open,dashLanding} from './nav.js'
import {markLaunch} from './control.js'

// The first five frames carry Ying out. Spell3_1 turns back near frame
// 20 and brings the spear down around frame 26. Times are match estimates.
export const starburn={reach:10,blade:1,width:3,out:.16,back:.65,duration:.85,
  stabs:[.16,.31,.46,.61],recast:.15,window:4,sweep:.45,trail:.24}
export const starReduction=rank=>.15+.15*rank
export const burnDamage=(rank,bonus)=>50+25*rank+.16*bonus
export const starProgress=age=>Math.max(0,Math.min(1,age/starburn.out,
  (starburn.duration-age)/(starburn.duration-starburn.back)))

export function starPoint(star,t){
  const f=starProgress(t-star.start),{origin,tip}=star
  if(f>=1)return tip
  if(f<=1e-8)return origin
  return {x:origin.x+(tip.x-origin.x)*f,y:origin.y+(tip.y-origin.y)*f}
}

function trail(g,u,star,returning){
  const from=returning?star.tip:star.origin
  const wave=g.effect('spear',from,from,'#ff9842',starburn.trail,starburn.width)
  wave.start=star.start+(returning?starburn.back:0)
  Object.assign(wave,{style:returning?'return':'rush',dasher:u,owner:u,life:u.life})
  star.wave=wave
}

export function startStar(g,u,origin,v,hit,main){
  const start=g.time,tip=dashLanding(origin,v,starburn.reach)
  const dx=tip.x-origin.x,dy=tip.y-origin.y,length=Math.hypot(dx,dy)
  const dir=length?{x:dx/length,y:dy/length}:v
  u.star={start,returnAt:start+starburn.duration,until:start+starburn.window,origin,tip,safe:origin,
    life:u.life,preview:starPoint,dir,length,hit,main,seen:new Set(),stabs:0,previous:0,
    immunity:u.indomitable}
  u.action='Spell3_1'
  u.busy=u.star.returnAt
  u.indomitable=Math.max(u.indomitable||0,u.busy)
  u.starGuard=u.busy
  trail(g,u,u.star,false)
}

export function interruptStar(u,t){
  const star=u.star
  if(u.indomitable===star.returnAt)u.indomitable=star.immunity
  u.starGuard=t
  if(star.wave)star.wave.duration=0
  if(!open(u.x,u.y))Object.assign(u,star.safe)
}

// Test the whole strip crossed since the previous simulation tick. Only
// the far end includes the extra unit of spear reach beyond the body.
function pass(g,u,s,from,to){
  const {origin,dir,main}=s,{width}=starburn
  const lo=Math.min(from,to),hi=Math.max(from,to)
  for(const e of g.enemies(u,Math.hypot(hi,width)+1e-8,origin)){
    if(s.seen.has(e)||e.kind==='tower'||e.kind==='base')continue
    const x=e.x-origin.x,y=e.y-origin.y,d=x*dir.x+y*dir.y
    if(d<lo-1e-8||d>hi+1e-8||Math.abs(x*dir.y-y*dir.x)>width)continue
    s.seen.add(e)
    if(s.hit(e,0,.4,0,false,main))markLaunch(e,g.time,.4)
    if(!u.hp||u.star!==s)return
  }
}

export function advanceStar(g,u){
  const t=g.time,s=u.star
  if(!s.hit){
    if(t>=s.until)u.star=null
    return
  }
  const age=t-s.start,previous=s.previous
  const p=starPoint(s,t)
  u.x=p.x;u.y=p.y
  if(open(p.x,p.y))s.safe=p
  const far=s.length+starburn.blade
  if(previous<starburn.out){
    const front=dt=>dt>=starburn.out?far:s.length*dt/starburn.out
    Object.assign(s.wave.end,age>=starburn.out?s.tip:p)
    pass(g,u,s,front(previous),front(age))
    if(u.star!==s||!u.hp)return
  }
  while(s.stabs<starburn.stabs.length&&age+1e-8>=starburn.stabs[s.stabs]){
    s.stabs++
    const pulse=g.effect('spear',s.tip,s.tip,'#ff9842',.15,3)
    pulse.style='stab'
    for(const e of g.enemies(u,3,s.tip)){
      s.hit(e,0,0,0,false,s.main/2)
      if(u.star!==s||!u.hp)return
    }
  }
  if(age>=starburn.back){
    if(previous<starburn.back){
      s.seen.clear()
      trail(g,u,s,true)
    }
    Object.assign(s.wave.end,p)
    pass(g,u,s,previous<starburn.back?far:s.length*starProgress(previous),s.length*starProgress(age))
    if(u.star!==s||!u.hp)return
  }
  s.previous=age
  if(t>=s.returnAt){
    u.sweepLandedAt=s.returnAt
    // Keep only the follow-up timer. The return can no longer deal damage.
    u.star={start:s.start,returnAt:s.returnAt,until:s.until}
  }
}
