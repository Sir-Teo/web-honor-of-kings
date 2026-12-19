import {controlDuration} from './boots.js'
import {intercept} from './projectiles.js'
import {shape} from './aim.js'

export const bladeDamage=(rank,bonus)=>300+60*rank+.85*bonus
export const tempestDamage=(rank,bonus)=>160+rank*32+.6*bonus

const unit=e=>e.kind!=='base'&&e.kind!=='tower'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const armorAttack=(u,t)=>u.armorUntil>t?50+50*u.ranks[2]:0
export const armorBlock=u=>30+30*u.ranks[2]
export function kaizerMove(u,t){
  const rested=u.ranks[1]&&u.combatUntil<=t?8+2*u.ranks[1]:0
  return (1+(rested+(u.armorUntil>t?50:0))/u.hero.move)*(u.brand>t?1+u.brandRate:1)
}

export function castKaizer(g,u,i,{start,v,shift,hit,color,restore}){
  const rank=u.ranks[i]-1,t=g.time,bonus=(u.bonus?.attack||0)+armorAttack(u,t)
  if(!i){
    const {reach,width}=shape(u.hero,i)
    u.blade={u,dx:v.x,dy:v.y,release:t+.16,left:reach,width,seen:new Set(),rate:.15+.03*rank,
      damage:bladeDamage(rank,bonus),heal:350+70*rank+.05*(u.bonus?.health||0),
      refund:.3*(u.cd[0]-t),hit,restore,armored:u.armorUntil>t}
    return
  }
  if(i===1){
    for(const delay of [.08,.35])g.later(u,delay,()=>{
      const foes=g.enemies(u,5).filter(e=>unit(e)&&(e.x-u.x)*v.x+(e.y-u.y)*v.y>=0&&
        Math.abs((e.x-u.x)*v.y-(e.y-u.y)*v.x)<3)
      const launch=delay>.1
      g.effect('line',u,shift(u,v,5),color,.25,3).kaizer=launch?'launch':'slash'
      const power=(tempestDamage(rank,bonus))*(foes.length===1?1.5:1)
      for(const e of foes){
        if(e.immune>g.time||!hit(e,1,launch?1:0,0,false,power))continue
        if(launch&&e.hp&&!(e.indomitable>g.time)){
          e.launchDuration=controlDuration(e,g.time)
          e.launchedUntil=g.time+e.launchDuration
        }
      }
    })
    u.empowered=t+4
    return
  }
  u.summoning=t+1
  g.later(u,1,()=>{
    u.armorUntil=g.time+8
    u.armorHealth=500+rank*250
    u.hp+=u.armorHealth;u.max+=u.armorHealth
    const pulse=(damage,style='pulse')=>{
      g.effect('ring',u,u,color,.4,4).kaizer=style
      for(const e of g.enemies(u,4))if(unit(e))g.hurt(u,e,damage,true,false,false,u.hero.skills[2][0])
    }
    pulse(250+rank*125+.25*bonus,'transform')
    const burn=50+rank*25+.16*(bonus+armorAttack(u,g.time))
    for(let j=1;j<=16;j++)g.later(u,j*.5,()=>pulse(burn))
  })
}

function bounce(g,b,e){
  const {u,seen}=b
  if(e.immune>g.time||!b.hit(e,1,0,0,false,b.damage)){
    if(!seen.size)u.blade=null
    else b.target=u
    return
  }
  if(e.hp&&!(e.indomitable>g.time)){
    e.brandSlow=g.time+(seen.size?2:1)
    e.brandPenalty=seen.size?b.rate:.8
  }
  seen.add(e)
  const next=seen.size<4&&g.enemies(u,7,b).filter(a=>unit(a)&&!seen.has(a)&&!(a.invulnerable>g.time))
    .sort((a,c)=>distance(a,b)-distance(c,b))[0]
  b.target=next||u
  b.life=b.target.life
}

export function advanceBlade(g,u,dt){
  const b=u.blade
  if(g.time<b.release)return
  if(b.x==null){b.x=u.x;b.y=u.y}
  let step=32*Math.min(dt,g.time-b.release)
  // Spend remaining travel on subsequent legs even at low frame rates.
  while(step>0&&u.blade){
    if(!b.target){
      const reach=Math.min(b.left,step)
      const contact=intercept(g,b,reach,b.width,g.units.filter(e=>unit(e)&&!e.returning))
      const d=contact?.distance??reach
      b.x+=b.dx*d;b.y+=b.dy*d;b.left-=d;step-=d
      if(contact)bounce(g,b,contact.first)
      else{
        if(b.left<=0)u.blade=null
        return
      }
    }else{
      if(!b.target.hp||b.target.life!==b.life||b.target.returning)b.target=u
      const target=b.target,d=distance(b,target)
      const f=d?Math.min(1,step/d):1
      b.x+=(target.x-b.x)*f;b.y+=(target.y-b.y)*f
      if(step<d)return
      step-=d
      if(target!==u)bounce(g,b,target)
      else{
        b.restore(g,u,b.heal)
        u.cd[0]=Math.max(g.time,u.cd[0]-b.refund)
        u.brand=g.time+3;u.brandRate=b.rate
        u.blade=null
      }
    }
  }
}

// The follow-up clip reaches the target in the first quarter of the swing.
export function advanceTempest(g,u){
  const {from,to,start,end,shot}=u.tempestDash
  if(g.concealed(shot.v,u.team))shot.done=true
  const f=Math.min(1,(g.time-start)/(end-start))
  u.x=from.x+(to.x-from.x)*f
  u.y=from.y+(to.y-from.y)*f
  if(f<1)return
  u.tempestDash=null
  if(!shot.done&&shot.v.hp&&shot.v.life===shot.life&&distance(u,shot.v)<=u.range)
    g.shots.push({...shot,x:u.x,y:u.y})
}
