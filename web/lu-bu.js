import {actorFrames} from './assets/actor-frames.js'
import {markLaunch} from './control.js'
import {controlDuration} from './boots.js'
import {open} from './nav.js'

export const slashDamage=(rank,bonus)=>600+120*rank+2*bonus
export const soulDamage=(rank,bonus)=>100+20*rank+.35*bonus
export const leapDamage=(rank,bonus)=>650+325*rank+2.4*bonus

// In Spell1 the tip of Bip001 Prop1 crosses the forward plane on frame
// 17, passes through center between 17 and 18 and clears the arc on 19.
export const slashContact=17/30,slashReach=6
export const enchantDuration=8

// In the 30 fps Spell3_1 track Bip001 lifts after frame 16 and reaches
// standing height again on frame 42. Horizontal travel follows that window.
export const leapDuration=actorFrames[123].spell3_1/30
export const leapSequence=leapDuration+actorFrames[123].spell3_2/30
export const lift=16/30,landing=42/30
const takeoff=17/30

// Run before resolving any unit's hits. A windup can still be punished.
// Use the same tolerance as land() so a hit on frame 42 can connect.
export function liftHalberd(u,t){
  const {start}=u.halberd
  const until=start+landing-1e-8
  if(t+1e-8<start+takeoff||t>=until)return
  u.untargetableUntil=until
  u.invulnerable=Math.max(u.invulnerable||0,until)
}

export function leapPhase(u,t){
  if(!u.halberd)return
  const flight=u.untargetableUntil>t
  const end=u.halberd.start+(flight?landing:takeoff)
  const timer=(Math.max(1,Math.ceil((end-t)*10-1e-6))/10).toFixed(1)+'s'
  const label=flight?'Landing':'Takeoff'
  return {end,timer,label,state:flight?'Untargetable':'Control immunity'}
}

export function destination(start,end){
  if(open(end.x,end.y))return end
  const steps=Math.ceil(Math.hypot(end.x-start.x,end.y-start.y)*8)
  for(let i=1;i<steps;i++){
    const x=end.x+(start.x-end.x)*i/steps,y=end.y+(start.y-end.y)*i/steps
    if(open(x,y))return {x,y}
  }
  return {x:start.x,y:start.y}
}

export function advanceHalberd(u,t){
  if(u.halberdSlash&&t+1e-8>=u.halberdSlash.at){
    const {strike}=u.halberdSlash
    u.halberdSlash=null
    strike()
  }
  if(!u.halberd)return
  const {from,to,start,land}=u.halberd
  const progress=Math.max(0,Math.min(1,(t-start-lift)/(landing-lift)))
  u.x=from.x+(to.x-from.x)*progress
  u.y=from.y+(to.y-from.y)*progress
  if(t+1e-8>=start+landing){
    Object.assign(u,to)
    u.sweepLandedAt=start+landing
    u.halberd=null
    land()
  }
}

const extraHealth=u=>u.bonus?.health||0
export const arenaDefense=(u,t)=>u.arena?.until>t&&Math.hypot(u.x-u.arena.center.x,u.y-u.arena.center.y)<=6?u.arena.defense:0
export const basicRecovery=u=>80+80*(u.level-1)/14+.013*extraHealth(u)
export const sweepHealing=(u,rank,leap=false)=>130+(leap?65:26)*rank+.025*extraHealth(u)
export const ringDefense=rank=>150+75*rank
export const soulSlow=rank=>.15+.03*rank
export const shieldPerSoul=(u,rank)=>350+70*rank+.07*extraHealth(u)
export const soulDuration=5
export const soulActive=(u,t)=>u.shield>0&&u.shieldUntil===u.soulUntil&&u.soulUntil>t
export const soulConversion=u=>{
  const cost=u.shield*.25
  return {cost,heal:cost*.5}
}

export function castHalberd(g,u,i,{start,at,v,hit,area,shield,restore,bonus,color}){
  const t=g.time,rank=u.ranks[i]-1
  const forward=e=>(e.x-u.x)*v.x+(e.y-u.y)*v.y>=0
  const slow=(e,duration,rate)=>{
    if(e.indomitable>g.time||!e.hp)return
    e.halberdSlow=g.time+duration*controlDuration(e,g.time)
    e.halberdRate=rate
  }
  const sweep=leap=>{
    const targets=area(u,leap?6:slashReach).filter(e=>leap||forward(e))
    if(targets.some(e=>e.hero&&!(e.invulnerable>g.time)))u.enchant=g.time+enchantDuration
    else if(!leap)u.enchant=0
    const damage=leap?leapDamage(rank,bonus):slashDamage(rank,bonus)
    const heal=sweepHealing(u,rank,leap)
    for(const e of targets){
      if(!hit(e,0,leap?1:0,0,false,damage))continue
      if(leap)markLaunch(e,g.time,1)
      if(u.enchant>g.time&&(!leap||e.hero))restore(g,u,heal)
    }
  }
  if(!i){
    // Steering and Flash move the origin without redirecting the swing.
    // Resolve the targets together at contact, even if Lu Bu is stunned.
    u.halberdSlash={at:t+slashContact,dir:v,strike(){
      g.effect('sector',u,v,color,.35,slashReach).halberd='slash'
      sweep(false)
    }}
    return
  }
  if(i===1){
    g.effect('sector',start,v,color,.35,8).halberd='soul'
    let souls=0
    for(const e of area(u,8))if(forward(e)&&hit(e,0,0,0,false,soulDamage(rank,bonus))){
      slow(e,3,soulSlow(rank))
      souls++
    }
    if(!souls)return
    shield(Math.min(3,souls)*shieldPerSoul(u,rank),soulDuration)
    u.soulSize=u.shield
    const expiry=u.shieldUntil
    u.soulUntil=expiry
    u.soulNext=t+1
    for(let j=1;j<soulDuration;j++)g.later(u,j,()=>{
      if(u.soulUntil!==expiry||!soulActive(u,g.time))return
      const {cost,heal}=soulConversion(u)
      u.shield-=cost
      u.soulNext=j+1<soulDuration?t+j+1:null
      restore(g,u,heal)
    })
    return
  }
  const center=destination(start,at)
  u.indomitable=Math.max(u.indomitable||0,t+landing)
  u.busy=t+leapDuration
  g.warn(u,center,6,landing)
  u.halberdStart=t
  u.halberd={start:t,from:start,to:center,land(){
    sweep(true)
    const crossed=new Set()
    u.arena={center,until:g.time+6,defense:ringDefense(rank),check(){
      for(const e of area(center,6.6)){
        if(crossed.has(e)||Math.hypot(e.x-center.x,e.y-center.y)<5.4)continue
        crossed.add(e)
        if(!hit(e,0,0,0,false,150+75*rank+.75*bonus))continue
        slow(e,2,.3+.15*rank)
        if(e.hero)restore(g,u,sweepHealing(u,rank,true))
      }
    }}
  }}
}
