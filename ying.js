import {contact} from './impact-audio.js'
import {basicHit} from './weapons.js'
import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {restore,shieldTotal} from './kits.js'
import {starburn,startStar,interruptStar,burnDamage} from './starburn.js'
import {markLaunch} from './control.js'
import {beginSweep} from './dash-sweep.js'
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
  {name:'Peacemaker',reach:4.5,action:'Spell4_Run',clip:'Spell4_Idle'},
  {name:'Devastation',reach:7,action:'Spell5',clip:'Spell5',exit:'Spell5_Idle01'},
  {name:'Wildfire',reach:12,action:'Spell6',clip:'Spell6',exit:'Spell6_1'}
]
export const spearDuration=.68
export const spearContact=(n,j)=>n===3?.35:j*.17
export const chargeLevel=(u,t)=>u.chargingAt==null?0:Math.min(1,(t-u.chargingAt)/1.5)
export const cloudReach=(u,t)=>4+3*chargeLevel(u,t)
export const cloudContact=(cloudchaser.length-1)/(30*cloudSpeed)
export function beginCharge(g,u){
  const t=g.time
  if(!u.hp||u.sweepDash||u.moonUntil>t||u.stun>t||u.silence>t||u.star?.returnAt>t||!u.ranks[1]||u.cd[1]>t||u.mana<u.hero.cost[1])return
  u.chargingAt=t
  u.recall=0
}
export function gainWill(u,t){
  u.stacks=Math.min(3,spearCount(u,t)+1)
  u.willUntil=t+5
}

export const spearShield=u=>120*(1+(u.level-1)/14)+.5*u.atk
export const spearHeal=u=>35*(1+(u.level-1)/14)+.12*u.atk
export const spearHits=[0,4,3,1]
export function spearPower(u,e,n,j,hp){
  const level=1+(u.level-1)/14
  return n===3?(150*level+.9*u.atk)*(2-(hp??e.hp)/e.max):(50*level+.35*u.atk)*(n===2&&j===2?2:1)
}

export function spearAttack(g,u,target,speed){
  const t=g.time,n=spearCount(u,t),v=u.face
  u.stacks=0
  for(const i of [0,1])u.cd[i]=Math.max(t,u.cd[i]-1.5)
  u.busy=t+spearDuration/speed
  u.action=spearForms[n].action
  g.cue(u,'538-spear'+n)
  if(n===1){
    u.shield=Math.max(u.shield,spearShield(u))
    u.shieldUntil=Math.max(u.shieldUntil,t+1.5)
  }
  const hits=spearHits[n],roll=u.weaponRoll
  for(let j=0;j<hits;j++)g.later(u,spearContact(n,j)/speed,()=>{
    const length=spearForms[n].reach
    const foes=n===1?g.enemies(u,length):lane(g,u,u,v,length,2.2)
    if(n===1)spear(g,'spin',u,u,.18,length)
    else spear(g,n===3?'wildfire':'thrust',u,{x:u.x+v.x*length,y:u.y+v.y*length},.2,2.2)
    let healed=false
    for(const e of foes){
      if((e.kind==='base'||e.kind==='tower')&&e!==target)continue
      const {critical,charge}=criticalStep(u,e)
      u.critCharge=charge
      const damage=spearPower(u,e,n,j)*(critical?criticalMultiplier(u):1)
      const hp=e.hp,shield=shieldTotal(e,g.time)
      const dealt=basicHit(g,u,e,roll,damage,false,false,false,'Basic attack',critical)
      if(e.hp<hp||shieldTotal(e,g.time)<shield){
        if(critical&&u.ripper&&u.hp)u.stormStrike=g.time+3.5
        if(n>1)contact(g,e,'538-spear'+n+'-hit')
      }
      if(n===2&&!healed&&dealt>0&&e.kind!=='tower'&&e.kind!=='base'){
        restore(g,u,spearHeal(u))
        healed=true
      }
    }
  })
}

export function castYing(g,u,i,{start,v,hit,shift,repeat}){
  const t=g.time,rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  u.yingCast={start:t,yaw:Math.atan2(v.x,v.y)}
  gainWill(u,t)
  const damage=spearDamage(rank,bonus)
  const strike=(length,width,dmg,stun=0)=>{
    spear(g,'cut',start,shift(start,v,length),.24,width)
    for(const e of lane(g,u,start,v,length,width))
      if(hit(e,0,stun,0,false,dmg)&&stun)markLaunch(e,g.time,stun)
  }
  if(i===0){
    strike(6,2.2,damage,.5)
    g.later(u,.28,()=>strike(6,2.2,damage))
    return
  }
  if(i===1){
    const strength=chargeLevel(u,t),distance=cloudReach(u,t)
    u.chargingAt=null
    u.action='Spell2_2'
    const wave=spear(g,'rush',start,start,.3,2)
    beginSweep(u,wave,v,distance,cloudContact,e=>{
      if(hit(e,0,0,0,false,damage*(1+strength))&&!(e.indomitable>g.time)){
        e.featherSlow=g.time+1
        e.featherRate=.15+.03*rank
      }
    },cloudchaser)
    return
  }
  const main=starDamage(rank,bonus)
  if(repeat){
    const circle=u.star.returnAt>t
    if(circle){
      interruptStar(u,t)
      start.x=u.x;start.y=u.y
    }
    u.star=null
    u.action=circle?'Spell3_3':'Spell3_2'
    u.busy=t+starburn.sweep
    if(circle){
      spear(g,'spin',start,start,.4,5)
      for(const e of g.enemies(u,5,start))hit(e,0,0,0,false,main*2/3)
    }else strike(11,3,main)
    const end=circle?start:shift(start,v,11)
    Object.assign(spear(g,'burn',start,end,3,circle?5:3),{owner:u,life:u.life})
    for(let j=0;j<15;j++)g.later(u,j*.2,()=>{
      for(const e of circle?g.enemies(u,5,start):lane(g,u,start,v,11,3)){
        if(e.kind!=='tower'&&e.kind!=='base')g.hurt(u,e,burnDamage(rank,bonus),true,false,false,'Spear burn')
      }
    })
    return
  }
  startStar(g,u,start,v,hit,main)
}
