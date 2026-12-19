import {markLaunch} from './control.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {dist,restore} from './kits.js'
import {open} from './nav.js'
import {slowed} from './traits.js'
import {reach,shape} from './aim.js'
import {destination} from './lu-bu.js'

export const whirlDamage=(rank,u)=>145+18*rank+.8*u.atk
export const sealRate=(rank)=>.16+.04*rank
// Spell3's sword descends on frame 10, then plants on frame 11.
export const excaliburContact=11/30

const structure=v=>v.kind==='tower'||v.kind==='base'
const gold='#ffdf87'
export const chargeReach=7
export function chargeInRange(g,u){
  return g.enemies(u,chargeReach).some(e=>!g.concealed(e,u.team)&&!(structure(e)&&g.locked(e)))
}
export function excaliburTarget(g,u,aim){
  const spec=shape(u.hero,2)
  const point=aim?{x:u.x+aim.x*reach(spec,aim),y:u.y+aim.y*reach(spec,aim)}:u
  return g.enemies(u,spec.reach).filter(e=>e.hero&&!g.concealed(e,u.team)&&!(e.invulnerable>g.time))
    .sort((a,b)=>dist(a,point)-dist(b,point))[0]
}

export const vanguardBoosted=(u,t)=>u.stun>t||slowed(u,t)
export const vanguardWait=(u,t)=>Math.max(0,(u.vanguardAt??2)-t)
export const vanguardHeal=(u,t)=>(100+Math.round(100*(u.level-1)/14)+.025*(u.bonus?.health||0))*(vanguardBoosted(u,t)?2:1)

export function holyVanguard(g,u){
  if(vanguardWait(u,g.time))return
  u.vanguardAt=(u.vanguardAt??2)+2
  if(u.vanguardAt<=g.time)u.vanguardAt=g.time+2
  restore(g,u,vanguardHeal(u,g.time))
}

export function markedSpeed(g,u){
  return g.heroes.some(e=>e.holyMark?.until>g.time&&e.holyMark.owner.team===u.team&&dist(e,u)<=5)?1.1:1
}

export function markedHit(g,u,v){
  if(v.hp&&v.holyMark?.owner===u&&v.holyMark.until>g.time)g.hurt(u,v,.01*v.max,true,false,true,'Holy Mark')
}

function approach(g,u,v){
  const d=dist(u,v)
  if(d<=1.25)return
  const k=1.25/d,landing={x:v.x+(u.x-v.x)*k,y:v.y+(u.y-v.y)*k}
  const end=open(landing.x,landing.y)?landing:{x:v.x,y:v.y}
  g.effect('line',u,end,gold,.18,.7).arthur='rush'
  Object.assign(u,end)
}

export const chargeDamage=u=>325+65*(u.ranks[0]-1)+(u.bonus?.attack||0)
export function chargeStrike(g,u,v){
  u.charge=0
  approach(g,u,v)
}

export function chargeImpact(g,u,v){
  if(!v.hp||structure(v))return
  if(!(v.indomitable>g.time))disable(g,u,v,g.time+1.25*controlDuration(v,g.time),'silence')
  if(v.hero)v.holyMark={owner:u,until:g.time+5}
  g.effect('ring',v,v,gold,.3,2).arthur='impact'
}

export function advanceExcalibur(g,u){
  const leap=u.excalibur
  const {start,from,center,target,life,land}=leap
  if(!u.hp||u.stun>g.time){
    u.excalibur=null
    u.busy=Math.min(u.busy,g.time)
    return
  }
  // Preserve the last visible landing point if the victim disappears.
  // Neither a new life nor a teleport across the map can redirect the leap.
  if(!leap.lost){
    if(!target.hp||target.life!==life||g.concealed(target,u.team)||dist(center,target)>shape(u.hero,2).reach)
      leap.lost=true
    else {center.x=target.x;center.y=target.y}
  }
  const d=dist(from,center),fraction=d>1.25?1-1.25/d:0
  const f=g.time+1e-8>=start+excaliburContact?1:(g.time-start)/excaliburContact
  const progress=f*f*(3-2*f)*fraction
  const dx=center.x-from.x,dy=center.y-from.y
  if(d>0){
    u.face={x:dx/d,y:dy/d}
    if(u.castMotion)u.castMotion.yaw=Math.atan2(dx,dy)
  }
  Object.assign(u,destination(from,{x:from.x+dx*progress,y:from.y+dy*progress}))
  if(f===1){
    u.excalibur=null
    land(!leap.lost)
  }
}

export function castArthur(g,u,i,{aim,target,dash,hit}){
  const t=g.time,rank=u.ranks[i]-1
  if(i===0){
    u.charge=u.valiantUntil=t+3
    u.busy=t+.18
    if(aim&&!chargeInRange(g,u)){
      const start={x:u.x,y:u.y}
      dash(4)
      g.effect('line',start,u,gold,.18,.7).arthur='rush'
    }
    return
  }
  const pulse=(center,magic,damage)=>{
    for(const e of g.enemies(u,5,center)){
      if(hit(e,1,0,0,false,damage,magic))markedHit(g,u,e)
    }
  }
  if(i===1){
    u.whirlUntil=t+5
    for(let n=0;n<5;n++)g.later(u,n,()=>pulse(u,false,whirlDamage(rank,u)))
    return
  }
  const center={x:target.x,y:target.y}
  u.excalibur={start:t,from:{x:u.x,y:u.y},target,life:target.life,center,land(locked){
    const at=g.time
    g.effect('seal',center,center,gold,5,5).arthur='seal'
    for(const e of g.enemies(u,5,center)){
      if(structure(e)||e.invulnerable>at)continue
      if(e===target&&locked){
        if(!hit(e,1,.5,0,false,sealRate(rank)*e.max,true))continue
        markedHit(g,u,e)
      }else if(!(e.indomitable>at)){
        disable(g,u,e,at+.5*controlDuration(e,at))
      }
      markLaunch(e,at,.5)
    }
    for(let n=1;n<=5;n++)g.later(u,n,()=>pulse(center,true,85+20*rank))
  }}
}
