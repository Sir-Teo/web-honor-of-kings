import {targetable} from './targeting.js'
import {exposeAttack} from './vision.js'
import {markLaunch} from './control.js'
import {intercept} from './projectiles.js'
import {shape} from './aim.js'
import {swingRelease} from './attack-motion.js'
import {dashLanding} from './nav.js'
import {destination} from './lu-bu.js'
import {brandRelease,tempestSlash,tempestLaunch,swordSweep,leaveSweep} from './kaizer-motion.js'

export const bladeDamage=(rank,bonus)=>300+60*rank+.85*bonus
export const tempestDamage=(rank,bonus)=>160+rank*32+.6*bonus
export const bladeDashBonus=(rank,bonus)=>130+rank*32+.35*bonus
export const tempestReach=7
export const isolatedMultiplier=1.5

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
    u.blade={u,dx:v.x,dy:v.y,release:t+brandRelease,left:reach,width,seen:new Set(),rate:.15+.03*rank,
      damage:bladeDamage(rank,bonus),heal:350+70*rank+.05*(u.bonus?.health||0),
      refund:.3*(u.cd[0]-t),hit,restore,armored:u.armorUntil>t}
    return
  }
  if(i===1){
    for(const delay of [tempestSlash,tempestLaunch])g.later(u,delay,()=>{
      const foes=g.enemies(u,5).filter(e=>unit(e)&&(e.x-u.x)*v.x+(e.y-u.y)*v.y>=0&&
        Math.abs((e.x-u.x)*v.y-(e.y-u.y)*v.x)<3)
      const launch=delay===tempestLaunch
      g.effect('line',u,shift(u,v,5),color,.25,3).kaizer=launch?'launch':'slash'
      const power=tempestDamage(rank,bonus)*(foes.length===1?isolatedMultiplier:1)
      for(const e of foes){
        if(e.immune>g.time||!hit(e,1,launch?1:0,0,false,power))continue
        if(launch)markLaunch(e,g.time,1)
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
      for(const e of g.enemies(u,4))if(unit(e)){
        if(style==='transform'&&!(e.invulnerable>g.time))exposeAttack(g,u,e)
        g.hurt(u,e,damage,true,false,false,u.hero.skills[2][0])
      }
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
      if(!targetable(b.target,g.time,b.life)||b.target.returning)b.target=u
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

export function tempestLanding(u,target,direction){
  if(!target)return dashLanding(u,direction,u.hero.range)
  const d=distance(u,target)
  if(d<=1.5)return {x:u.x,y:u.y}
  return dashLanding(u,{x:(target.x-u.x)/d,y:(target.y-u.y)/d},d-1.5)
}

export function tempestGuide(g){
  const {player:u,input}=g
  const buffered=input.bufferedAttack
  const target=buffered?.dash?null:buffered?.target||g.attackTarget(tempestReach)
  if(target){
    if(!g.canFocus(target)||distance(u,target)>tempestReach)return
    return {target,landing:tempestLanding(u,target)}
  }
  if(input.lock||input.attackMode&&input.attackMode!=='basic')return
  const v=buffered?.dash||((input.move.x||input.move.y)?input.move:u.face)
  const d=Math.hypot(v.x,v.y)
  if(d)return {landing:tempestLanding(u,null,{x:v.x/d,y:v.y/d})}
}

// The sword tip crosses the forward arc between frames 8 and 9 of
// Spell2_1 and at frame 10 of Spell2_1_Suit. Both clips fit the attack lock.
export const contactFrame=armored=>armored?10:8
export const tempestContact=armored=>contactFrame(armored)/(armored?51:37)
export const tempestPreviewDuration=remaining=>remaining?.65:.5
export function beginTempest(u,shot){
  const start=u.attackAt,armored=u.armorUntil>start
  const end=start+(u.busy-start)*tempestContact(armored)
  const from={x:u.x,y:u.y}
  const to=tempestLanding(u,shot?.v,u.face)
  u.action='Spell2_1'
  u.empowered=0
  const yaw=swingRelease(u,end)
  u.swingMotion.melee=true
  u.swingMotion.swordArmor=armored
  u.tempestDash={from,to,start,end,shot,life:u.life}
  if(!shot)return
  shot.meleeAt=end
  shot.reach=u.range
  shot.sweep=swordSweep(0,armored,yaw)
}

// Both follow-up clips move Bip001 several units forward on frame 1 and
// below ground through frame 6. Use the dash for translation until contact,
// then blend back into the clip's own recovery over the following four frames.
export function groundTempest(root,frame,armored){
  if(frame<7)root.y=.95-(armored?.06:0)*frame/7
  root.z*=Math.max(0,Math.min(1,(frame-contactFrame(armored))/4))
}

export function tempestPoint({from,to,start,end},t){
  if(t>=end)return to
  const a=Math.max(0,(t-start)/(end-start))
  const f=a*a*(3-2*a)
  return destination(from,{x:from.x+(to.x-from.x)*f,y:from.y+(to.y-from.y)*f})
}

export function advanceTempest(g,u){
  const {life,end,shot}=u.tempestDash
  if(!u.hp||u.life!==life||u.stun>g.time||u.action!=='Spell2_1'){
    u.tempestDash=null
    return
  }
  if(shot&&(!targetable(shot.v,g.time,shot.life)||g.concealed(shot.v,u.team)))shot.done=true
  Object.assign(u,tempestPoint(u.tempestDash,g.time))
  if(g.time<end)return
  u.tempestDash=null
  u.sweepLandedAt=end
  if(!shot){
    // Swing without inventing a target, impact flash or on-hit reward.
    const tip={x:u.x+u.face.x*1.5,y:u.y+u.face.y*1.5}
    u.swingMotion.landed=g.time
    leaveSweep(g,u,tip,swordSweep(0,u.swingMotion.swordArmor,u.swingMotion.yaw))
  }else if(!shot.done&&distance(u,shot.v)<=u.range)g.shots.push(shot)
}
