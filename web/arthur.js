import {markLaunch} from './control.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {dist,restore} from './kits.js'
import {open} from './nav.js'
import {reach,shape} from './aim.js'

export const whirlDamage=(rank,u)=>145+18*rank+.8*u.atk
export const sealRate=(rank)=>.16+.04*rank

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

export function holyVanguard(g,u){
  if(g.time<(u.vanguardAt??2))return
  u.vanguardAt=(u.vanguardAt??2)+2
  if(u.vanguardAt<=g.time)u.vanguardAt=g.time+2
  const impaired=[u.smiteSlow,u.lapseSlow,u.timeSlow,u.grenadeSlow,u.bombSlow,u.mirrorUntil,u.vaultSlow,u.dryadSlow,u.slamSlow,u.sunSlow,u.featherSlow,u.siegeSlow,u.chill,u.halberdSlow,u.frostEnd,u.shockUntil,u.coldUntil,u.slow,u.stun].some(end=>end>g.time)
  restore(g,u,(100+Math.round(100*(u.level-1)/14)+.025*(u.bonus?.health||0))*(impaired?2:1))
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
  approach(g,u,target)
  g.effect('seal',center,center,gold,5,5).arthur='seal'
  for(const e of g.enemies(u,5,center)){
    if(structure(e)||e.invulnerable>t)continue
    if(e===target){
      if(!hit(e,1,.5,0,false,(sealRate(rank))*e.max,true))continue
      markedHit(g,u,e)
    }
    if(!(e.indomitable>t)){
      disable(g,u,e,t+.5*controlDuration(e,t))
      markLaunch(e,t,.5)
    }
  }
  for(let n=1;n<=5;n++)g.later(u,n,()=>pulse(center,true,85+20*rank))
}
