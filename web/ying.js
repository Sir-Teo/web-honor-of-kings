import {contact} from './impact-audio.js'
import {basicHit} from './weapons.js'
import {restore,shieldTotal} from './kits.js'
import {open,dashLanding} from './nav.js'
import {destination} from './lu-bu.js'
import {cloudchaser} from './assets/cloudchaser.js'
import {cloudSpeed} from './assets/hero-transitions.js'

export const spearDamage=(rank,bonus)=>180+36*rank+.6*bonus
export const starDamage=(rank,bonus)=>180+90*rank+.6*bonus

function spear(g,style,start,end,duration,radius){
  return Object.assign(g.effect('spear',start,end,'#ff9842',duration,radius),{style})
}
const along=(a,b,v)=>(b.x-a.x)*v.x+(b.y-a.y)*v.y
function lane(g,u,origin,v,length,width){
  return g.enemies(u,Math.hypot(length,width),origin).filter(e=>{
    const d=along(origin,e,v)
    return d>=0&&d<=length&&Math.abs((e.x-origin.x)*v.y-(e.y-origin.y)*v.x)<=width
  })
}

export const spearCount=(u,t)=>u.willUntil>t?u.stacks:0
export const spearForms=[
  null,
  {name:'Peacemaker',reach:4.5},
  {name:'Devastation',reach:7},
  {name:'Wildfire',reach:12}
]
export const chargeLevel=(u,t)=>u.chargingAt==null?0:Math.min(1,(t-u.chargingAt)/1.5)
export const cloudReach=(u,t)=>4+3*chargeLevel(u,t)
export const cloudContact=(cloudchaser.length-1)/(30*cloudSpeed)
export function beginCharge(g,u){
  const t=g.time
  if(!u.hp||u.cloudDash||u.moonUntil>t||u.stun>t||u.silence>t||u.star?.returnAt>t||!u.ranks[1]||u.cd[1]>t||u.mana<u.hero.cost[1])return
  u.chargingAt=t
  u.recall=0
}
function gain(u,t){
  u.stacks=Math.min(3,spearCount(u,t)+1)
  u.willUntil=t+5
}

export const spearShield=u=>120*(1+(u.level-1)/14)+.5*u.atk
export function spearPower(u,e,n,j){
  const level=1+(u.level-1)/14
  return n===3?(150*level+.9*u.atk)*(2-e.hp/e.max):(50*level+.35*u.atk)*(n===2&&j===2?2:1)
}

export function spearAttack(g,u,target,speed){
  const t=g.time,n=spearCount(u,t),v=u.face
  u.stacks=0
  for(const i of [0,1])u.cd[i]=Math.max(t,u.cd[i]-1.5)
  u.busy=t+.68/speed
  u.action=['','Spell4_Run','Spell5','Spell6'][n]
  g.cue(u,'538-spear'+n)
  const level=1+(u.level-1)/14
  if(n===1){
    u.shield=Math.max(u.shield,spearShield(u))
    u.shieldUntil=Math.max(u.shieldUntil,t+1.5)
  }
  const hits=[0,4,3,1][n],roll=u.weaponRoll
  for(let j=0;j<hits;j++)g.later(u,(n===3?.35:j*.17)/speed,()=>{
    const length=spearForms[n].reach
    const foes=n===1?g.enemies(u,length):lane(g,u,u,v,length,2.2)
    if(n===1)spear(g,'spin',u,u,.18,length)
    else spear(g,n===3?'wildfire':'thrust',u,{x:u.x+v.x*length,y:u.y+v.y*length},.2,2.2)
    let healed=false
    for(const e of foes){
      if((e.kind==='base'||e.kind==='tower')&&e!==target)continue
      let damage=spearPower(u,e,n,j)
      if(u.bonus?.crit){
        u.critCharge=(u.critCharge||0)+u.bonus.crit
        if(u.critCharge>=100){damage*=2+(u.bonus.critDamage||0)/100;u.critCharge-=100}
      }
      const hp=e.hp,shield=shieldTotal(e,g.time)
      const dealt=basicHit(g,u,e,roll,damage)
      if(n>1&&(e.hp<hp||shieldTotal(e,g.time)<shield))contact(g,e,'538-spear'+n+'-hit')
      if(n===2&&!healed&&dealt>0&&e.kind!=='tower'&&e.kind!=='base'){
        restore(g,u,35*level+.12*u.atk)
        healed=true
      }
    }
  })
}

// Keep the simulation and model at the same point during each leg of the dash.
// While crossing impassable ground, remember the last safe place to end a spin.
export function advanceStar(u,t){
  const star=u.star
  if(!star||t>=star.returnAt)return
  const f=Math.min(1,(t-star.start)/.16,(star.returnAt-t)/.2)
  const {origin,tip}=star
  u.x=origin.x+(tip.x-origin.x)*f
  u.y=origin.y+(tip.y-origin.y)*f
  if(open(u.x,u.y))star.safe={x:u.x,y:u.y}
}

// Sample the same path for simulation ticks and fractional display frames.
export function cloudPoint({wave:{p,start},to},t){
  const frame=Math.max(0,Math.min(cloudchaser.length-1,(t-start)*30*cloudSpeed))
  const i=Math.floor(frame),a=cloudchaser[i],b=cloudchaser[i+1]??a
  const f=a+(b-a)*(frame-i)
  if(f<1e-10)return p
  if(f>1-1e-10)return to
  return destination(p,{x:p.x+(to.x-p.x)*f,y:p.y+(to.y-p.y)*f})
}

// The forward hip stroke ends on frame 5. The spear then sweeps one
// unit beyond the landing. Only test ground covered since the last step.
export function advanceCloud(g,u){
  const {wave,dir,seen,hit,damage,rate,life,end}=u.cloudDash
  const t=g.time
  if(!u.hp||u.life!==life||u.stun>t||u.action!=='Spell2_2'){
    u.cloudDash=null
    return
  }
  const done=t+1e-8>=end
  const next=cloudPoint(u.cloudDash,t)
  if(next===wave.p)return
  const from={...wave.end}
  Object.assign(u,next)
  Object.assign(wave.end,next)
  const dx=next.x-from.x,dy=next.y-from.y,length=Math.hypot(dx,dy)
  function sweep(origin,v,reach){
    for(const e of lane(g,u,origin,v,reach,2)){
      if(seen.has(e))continue
      seen.add(e)
      if(hit(e,0,0,0,false,damage)&&!(e.indomitable>t)){
        e.featherSlow=t+1
        e.featherRate=rate
      }
    }
  }
  if(length>1e-8)sweep(from,{x:dx/length,y:dy/length},length)
  if(done){
    u.cloudDash=null
    sweep(next,dir,1)
  }
}

export function castYing(g,u,i,{start,v,hit,dash,shift,repeat}){
  const t=g.time,rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  u.yingCast={start:t,yaw:Math.atan2(v.x,v.y)}
  gain(u,t)
  const damage=spearDamage(rank,bonus)
  const strike=(length,width,dmg,stun=0,style='cut')=>{
    spear(g,style,start,shift(start,v,length),.24,width)
    for(const e of lane(g,u,start,v,length,width))hit(e,0,stun,0,false,dmg)
  }
  if(i===0){
    strike(6,2.2,damage,.5)
    g.later(u,.28,()=>strike(6,2.2,damage))
    return
  }
  if(i===1){
    const strength=chargeLevel(u,t),to=dashLanding(start,v,cloudReach(u,t))
    u.chargingAt=null
    u.action='Spell2_2'
    const wave=spear(g,'rush',start,start,.3,2)
    wave.cloud=u
    u.cloudDash={wave,to,dir:{...v},life:u.life,end:t+cloudContact,seen:new Set(),hit,
      damage:damage*(1+strength),rate:.15+.03*rank}
    return
  }
  const main=starDamage(rank,bonus)
  if(repeat){
    const circle=u.star.returnAt>t
    if(circle&&!open(u.x,u.y)){
      Object.assign(u,u.star.safe)
      Object.assign(start,u.star.safe)
    }
    u.star=null
    u.action=circle?'Spell3_3':'Spell3_2'
    u.busy=t+.45
    if(circle){
      spear(g,'spin',start,start,.4,5)
      for(const e of g.enemies(u,5,start))hit(e,0,0,0,false,main*2/3)
    }else strike(11,3,main)
    const end=circle?start:shift(start,v,11)
    Object.assign(spear(g,'burn',start,end,3,circle?5:3),{owner:u,life:u.life})
    for(let j=0;j<15;j++)g.later(u,j*.2,()=>{
      for(const e of circle?g.enemies(u,5,start):lane(g,u,start,v,11,3)){
        if(e.kind!=='tower'&&e.kind!=='base')g.hurt(u,e,50+25*rank+.16*bonus,true,false,false,'Spear burn')
      }
    })
    return
  }
  dash(10)
  const tip={x:u.x,y:u.y}
  Object.assign(u,start)
  const star={start:t,returnAt:t+.85,until:t+4,origin:start,tip,safe:start}
  u.star=star
  u.action='Spell3_1'
  u.busy=star.returnAt
  u.indomitable=Math.max(u.indomitable||0,star.returnAt)
  u.starGuard=star.returnAt
  strike(11,3,main,.4,'rush')
  for(let j=0;j<4;j++)g.later(u,.16+j*.15,()=>{
    if(u.star!==star)return
    spear(g,'spin',tip,tip,.15,3)
    for(const e of g.enemies(u,3,tip))hit(e,0,0,0,false,main/2)
  })
  g.later(u,.85,()=>{
    if(u.star!==star)return
    Object.assign(u,start)
    strike(11,3,main,.4,'return')
  })
}
