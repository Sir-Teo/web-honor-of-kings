import {fork} from './unit.js'
import {effectDamage,effectRate,effectValue,healthValue} from './effect-values.js'
import {heroSkillStats} from './assets/hero-skill-stats.js'
import {attackScene} from './attack-landing.js'
import {controlDuration} from './boots.js'
import {contact} from './impact-audio.js'
import {shieldTotal} from './kits.js'
import {veilBeforeHit} from './defense-items.js'
import {bladeSpeed,bladeRested} from './movement.js'
import {directionalAttack,targetable,enemyDistance} from './targeting.js'
import {basicDeadline,empoweredSwing} from './attack-speed.js'
import {exposeAttack} from './vision.js'
import {markLaunch} from './control.js'
import {intercept} from './projectiles.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {kaizerActions} from './assets/kaizer-actions.js'
import {meleeBox} from './melee-area.js'
import {weaponReach,criticalMultiplier} from './attack-limits.js'
import {swingRelease} from './attack-motion.js'
import {dashLanding,castPoint} from './nav.js'
import {coversStrike} from './strike-shapes.js'
import {projectHalberd} from './lu-bu.js'
import {brandRelease,brandRecovery,brandBoxes,brandDistance,brandSpeed,bounceSpeed,bounceRange,brandHits,
  returnSpeed,returnLifetime,tempestSteps,tempestCuts,tempestRecovery,tempestWindow,contactFrame,
  warriorRecovery,transformDelay,armorDuration,blastRadius,burnRadius,burnInterval,
  freeDistance,stopShort,followContact,followRecovery,tempestPoint,projectilePoint,swordSweep,leaveSweep} from './kaizer-motion.js'
export {contactFrame,tempestPreviewDuration,tempestPoint,projectilePoint} from './kaizer-motion.js'

const {brand,tempest,warrior:armor}=kaizerActions
export const bladeDamage=(rank,bonus)=>effectDamage(brand.damage,rank,bonus)
export const brandHeal=(rank,u)=>healthValue(brand.heal,rank,u)
export const brandSlow=(rank,first)=>effectRate(first?brand.first:brand.repeat,rank)
export const brandSlowTime=first=>(first?brand.first:brand.repeat).duration/1000
export const brandHaste=rank=>effectRate(brand.haste,rank)
export const brandDuration=brand.haste.duration/1000
export const tempestDamage=(rank,bonus)=>effectDamage(tempest.damage,rank,bonus)
export const bladeDashBonus=(rank,bonus)=>effectDamage(tempest.dashBonus,rank,bonus)
export const tempestReach=heroSkillStats.attacks[193].empowered.reach/1000
export const isolatedMultiplier=tempest.isolated/10000

const unit=e=>e.kind!=='base'&&e.kind!=='tower'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const armorBonus=u=>effectValue(armor.attack,u.ranks[2]-1)
export const armorAttack=(u,t)=>u.armorUntil>t?armorBonus(u):0
export const armorBlock=u=>effectValue(armor.block,u.ranks[2]-1)
export const armorHealth=rank=>effectValue(armor.health,rank)
export const armorMove=armor.move/10
export const armorBlast=(rank,bonus)=>effectDamage(armor.blast,rank,bonus)
export const burnPower=(cast,attack)=>effectDamage(armor.burn,cast.rank,cast.baseBonus+attack)
export function kaizerFlatMove(u,t){
  const rested=bladeRested(u,t)?bladeSpeed(u):0
  return rested+(u.armorUntil>t?armorMove:0)
}

// Both a real throw and the held guide freeze this form and its
// attack bonus at cast time, even if the armor expires mid-flight.
export function brandShot(u,t,v,duration,hit,restore){
  const armored=u.armorUntil>t,rank=u.ranks[0]-1
  const bonus=(u.bonus?.attack||0)+armorAttack(u,t)
  return {u,dx:v.x,dy:v.y,release:advanceTime(t,brandRelease),left:brandDistance,
    box:brandBoxes[Number(armored)],seen:new Set(),rank,
    damage:bladeDamage(rank,bonus),heal:brandHeal(rank,u),
    refund:brand.refund/10000*duration,hit,restore,armored}
}

// The closing cut is centered behind Kaizer in base form. Use the
// actual platform boundary for the center even at the edge of the map.
export function tempestBox(cut,point,v){
  return {origin:castPoint(point,v,cut.offset),v,lo:-cut.depth,hi:cut.depth,width:cut.width}
}

export function castKaizer(g,u,i,{start,v,shift,hit,color,restore}){
  const rank=u.ranks[i]-1,t=g.time,baseBonus=u.bonus?.attack||0,bonus=baseBonus+armorAttack(u,t)
  if(!i){
    u.busy=advanceTime(t,brandRecovery)
    u.blade=brandShot(u,t,v,u.cd[0]-t,hit,restore)
    return
  }
  if(i===1){
    u.busy=advanceTime(t,tempestRecovery)
    u.empowered=advanceTime(t,tempestWindow)
    const path=tempestPath(start,v)
    const cuts=tempestCuts[Number(u.armorUntil>t)]
    const dash=u.tempestDash={...path,start:t,end:u.busy,life:u.life,cast:true,action:u.action}
    for(const [index,cut] of cuts.entries()){
      const seen=new Set()
      const launch=index===1,airTime=launch?tempest.launch/1000:0
      const field={kind:'tempest',dash,cut,v,seen,launch,power:tempestDamage(rank,bonus)}
      // The second box lasts 100 ms beyond recovery. Keep sampling it
      // without holding movement or replaying the sword flash.
      const scan=(first=false)=>{
        if(dash.cancelled||!u.hp||u.life!==dash.life||u.stun>g.time)return
        const age=g.time-t
        if(!first&&age+1e-8>=cut.until)return
        const origin=first?tempestPoint(dash,t+cut.at):u
        if(first){
          const effect=g.effect('line',origin,shift(origin,v,cut.depth+cut.offset),color,.25,cut.width)
          effect.kaizer=launch?'launch':'slash'
          effect.start=advanceTime(t,cut.at)
        }
        const area=tempestBox(cut,origin,v)
        const foes=g.enemies(u,Math.hypot(cut.width,cut.depth),area.origin)
          .filter(e=>unit(e)&&coversStrike(area,area.origin,v,e))
        const power=field.power*(foes.length===1?isolatedMultiplier:1)
        for(const e of foes){
          if(seen.has(e)||e.immune>g.time)continue
          seen.add(e)
          if(hit(e,1,airTime,0,false,power)&&launch)markLaunch(e,g.time,airTime)
        }
        if(age+1e-8<cut.until)g.later(u,0,scan)
      }
      const open=()=>scan(true)
      open.field=scan.field=field
      g.later(u,cut.at,open)
    }
    return
  }
  u.busy=advanceTime(t,warriorRecovery)
  const transform=u.summoning=advanceTime(t,transformDelay)
  // Recasts replace the entire schedule. Freeze the blast at cast time
  // and the burn bonus when the armor actually equips.
  const warrior=u.warrior={transform,life:u.life,count:0,rank,baseBonus,blast:armorBlast(rank,baseBonus)}
  function equip(){
    if(!u.hp||u.summoning!==transform)return
    u.armorUntil=advanceTime(transform,armorDuration)
    // Practice can recast before the first armor wears off.
    if(u.armorHealth){u.max-=u.armorHealth;u.hp=Math.min(u.hp,u.max)}
    u.armorHealth=armorHealth(rank)
    u.hp+=u.armorHealth;u.max+=u.armorHealth
    warrior.burn=burnPower(warrior,armorAttack(u,g.time))
    const pulse=(damage=warrior.burn,style='pulse')=>{
      if(!u.hp||u.summoning!==transform)return
      warrior.count++
      if(warrior.count*burnInterval>armorDuration)u.warrior=null
      const radius=style==='transform'?blastRadius:burnRadius
      g.effect('ring',u,u,color,.4,radius).kaizer=style
      for(const e of g.enemies(u,radius))if(unit(e)){
        const blast=style==='transform'
        if(blast&&!(e.invulnerable>g.time))exposeAttack(g,u,e)
        const hp=e.hp,shield=blast&&shieldTotal(e,g.time),veil=blast&&veilBeforeHit(e,g.time)
        g.hurt(u,e,damage,true,false,false,u.hero.skills[2][0])
        if(blast&&(hp>e.hp||shield>shieldTotal(e,g.time)||veil>e.veil))contact(g,e,'193-impact')
      }
    }
    pulse.warrior=warrior
    pulse(warrior.blast,'transform')
    for(let age=burnInterval;age<=armorDuration;age+=burnInterval)
      g.later(u,transform+age-g.time,pulse)
  }
  equip.warrior=warrior
  g.later(u,transformDelay,equip)
}

// Scratch bodies preserve spawn order and keep previews from applying
// slows or spending real contacts. Aim can move these copies between ticks.
export function bladeFrame(g,team,hidden){
  const units=[]
  for(const target of g.units){
    if(!target.hp||target.team===team||!unit(target)||target.retired||target.returning||hidden(target))continue
    units.push(Object.assign(fork(target),{target,x:target.x,y:target.y}))
  }
  const jumps=units.filter(b=>b.halberd)
  const dashes=units.filter(b=>b.tempestDash)
  return {units,sample(at,caster){
    this.time=at
    for(const b of dashes){
      const p=brandPoint(g,caster,b.target,at)
      b.x=p.x;b.y=p.y
    }
    // Tap aim can rewind the same scene to try another heading.
    for(const b of jumps){
      const e=b.target
      b.x=e.x;b.y=e.y
      b.invulnerable=e.invulnerable
      b.untargetableUntil=e.untargetableUntil
      projectHalberd(b,e,at)
    }
  },enemies(source,r,p){
    return units.filter(b=>enemyDistance(source,b,p,r,this.time)>=0)
  }}
}

// Stable ties follow unit order. The forecast can omit the observer
// and hidden competitors without changing the blade's real visits.
export function brandNeighbor(g,b,from,skip,point=e=>e){
  const center=point(from)
  return g.enemies(b.u,bounceRange,center)
    .filter(e=>e!==from&&unit(e)&&!b.seen.has(e)&&!(e.invulnerable>g.time)&&!skip?.(e))
    .sort((a,c)=>distance(point(a),center)-distance(point(c),center))[0]
}

function landBrand(g,b,e){
  return !(e.immune>g.time)&&b.hit(e,1,0,0,false,b.damage)
}

function bounce(g,b,e,land){
  const {u,seen}=b
  if(!land(g,b,e)){
    if(!seen.size)u.blade=null
    else b.target=u
    return
  }
  if(e.hp&&!(e.indomitable>g.time)){
    const first=!seen.size
    e.brandSlow=advanceTime(g.time,brandSlowTime(first)*controlDuration(e,g.time))
    e.brandPenalty=brandSlow(b.rank,first)
  }
  seen.add(e)
  const next=seen.size<brandHits&&brandNeighbor(g,b,e)
  b.target=next||u
  b.life=b.target.life
}

export function advanceBlade(g,u,dt,land=landBrand){
  const b=u.blade
  if(g.time+1e-8<b.release)return
  if(b.x==null){b.x=u.x;b.y=u.y}
  // Carry time across each contact. Every leg has its own velocity.
  let left=Math.min(dt,g.time-b.release)
  while(left>1e-9&&u.blade){
    if(!b.target){
      const reach=Math.min(b.left,left*brandSpeed)
      const contact=intercept(g,b,reach,b.box,g.units.filter(e=>unit(e)&&!e.returning&&!(e.untargetableUntil>g.time)))
      const d=contact?.distance??reach
      b.x+=b.dx*d;b.y+=b.dy*d;b.left-=d;left-=d/brandSpeed
      if(contact)bounce(g,b,contact.first,land)
      else{
        if(b.left<=1e-8)u.blade=null
        return
      }
    }else{
      if(!targetable(b.target,g.time,b.life)||b.target.returning)b.target=u
      const target=b.target,d=distance(b,target)
      const speed=target===u?returnSpeed:bounceSpeed
      if(target===u)b.expires??=g.time-left+returnLifetime
      const step=speed*Math.min(left,Math.max(0,(b.expires??Infinity)-(g.time-left)))
      const f=d?Math.min(1,step/d):1
      b.x+=(target.x-b.x)*f;b.y+=(target.y-b.y)*f
      if(step+1e-8<d){
        if(g.time+1e-8>=b.expires)u.blade=null
        return
      }
      left-=d/speed
      if(target!==u)bounce(g,b,target,land)
      else{
        b.restore(g,u,b.heal)
        u.cd[0]=Math.max(g.time,advanceTime(u.cd[0],-b.refund))
        u.brand=advanceTime(g.time,brandDuration);u.brandRate=brandHaste(b.rank)
        u.blade=null
      }
    }
  }
}

export function tempestPath(from,v){
  const mid=dashLanding(from,v,tempestSteps[0].distance)
  const to=dashLanding(mid,v,tempestSteps[1].distance)
  return {from,mid,to}
}

export function tempestLanding(u,target,direction,armored=false){
  if(!target)return dashLanding(u,direction,freeDistance)
  const d=distance(u,target),offset=stopShort[Number(armored)]
  if(d<=offset)return {x:u.x,y:u.y}
  return dashLanding(u,{x:(target.x-u.x)/d,y:(target.y-u.y)/d},d-offset)
}

// Preview from the projected landing. On contact use the actual position
// and original attack bearing, even if the primary moved during the dash.
export function tempestNeighbors(g,u,v,yaw,origin=u){
  const center=yaw==null?tempestLanding(u,v,null,u.armorUntil>g.time):origin
  yaw??=Math.atan2(v.x-u.x,v.y-u.y)
  return meleeBox(g,u,kaizerActions.follow.box,yaw,center).filter(e=>e!==v)
}

export function tempestGuide(g,hidden){
  const scene=attackScene(g)
  const {player:u,input}=scene
  if(!u.hp||!empoweredSwing(u,g.time))return
  const guide=directionalAttack(scene,tempestReach,hidden)
  if(!guide)return
  const {target,dash}=guide
  const start=impactTime(g.time,basicDeadline(u)-g.time)
  const pose=scene===g?{}:{origin:{x:u.x,y:u.y}}
  if(target)return {...pose,target,landing:tempestLanding(u,target,null,u.armorUntil>start)}
  if(input.lock||input.attackMode&&input.attackMode!=='basic')return
  const v=dash||((input.move.x||input.move.y)?input.move:u.face)
  const d=Math.hypot(v.x,v.y)
  if(d)return {...pose,landing:tempestLanding(u,null,{x:v.x/d,y:v.y/d})}
}

export function beginTempest(u,shot){
  const start=u.attackAt,armored=u.armorUntil>start
  const end=advanceTime(start,followContact)
  u.busy=advanceTime(start,followRecovery)
  const from={x:u.x,y:u.y}
  const to=tempestLanding(u,shot?.v,u.face,armored)
  u.action='Spell2_1'
  u.empowered=0
  const yaw=swingRelease(u,end)
  u.swingMotion.melee=true
  u.swingMotion.swordArmor=armored
  u.swingMotion.releasePose=contactFrame(armored)/(armored?51:37)
  u.tempestDash={from,to,start,end,shot,life:u.life}
  if(!shot)return
  shot.meleeAt=end
  shot.reach=weaponReach(u,start)
  if(unit(shot.v)){
    shot.arcYaw=yaw
    shot.critMultiplier=criticalMultiplier(u)
  }
  shot.sweep=swordSweep(0,armored,yaw)
}

// Both follow-up clips move Bip001 several units forward on frame 1 and
// below ground through frame 6. Use the dash for translation until contact,
// then blend back into the clip's own recovery over the following four frames.
export function groundTempest(root,frame,armored){
  if(frame<7)root.y=.95-(armored?.06:0)*frame/7
  root.z*=Math.max(0,Math.min(1,(frame-contactFrame(armored))/4))
}

// Match advances each hero's blade and then their dash. The caster and
// later heroes still occupy their previous positions at blade contact.
// Queued sword cuts run after all heroes have moved.
export function brandPoint(g,caster,e,at){
  if(caster&&e.tempestDash&&g.heroes.indexOf(e)>=g.heroes.indexOf(caster))return preDashPoint(g,e,at)
  return projectilePoint(g,e,at)
}

// Gao's dagger resolves after takeoff checks and before all dash steps.
export function preDashPoint(g,e,at){
  if(e.tempestDash){
    at=advanceTime(at,-1/tickRate)
    if(at<=g.time)return e
  }
  return projectilePoint(g,e,at)
}

export function advanceTempest(g,u){
  const dash=u.tempestDash,{life,end,shot}=dash
  if(!u.hp||u.life!==life||u.stun>g.time||u.action!==(dash.action??'Spell2_1')){
    dash.cancelled=true
    if(dash.cast)u.empowered=0
    u.tempestDash=null
    return
  }
  if(shot&&(!targetable(shot.v,g.time,shot.life)||g.concealed(shot.v,u.team)))shot.done=true
  Object.assign(u,tempestPoint(u.tempestDash,g.time))
  if(g.time+1e-8<end)return
  u.tempestDash=null
  u.walkFrom=end
  if(dash.cast)return
  if(!shot){
    // Swing without inventing a target, impact flash or on-hit reward.
    const tip={x:u.x+u.face.x*1.5,y:u.y+u.face.y*1.5}
    u.swingMotion.landed=g.time
    leaveSweep(g,u,tip,swordSweep(0,u.swingMotion.swordArmor,u.swingMotion.yaw))
  }else if(!shot.done){
    // Check reach in meleeReady after later dashes and scheduled hits.
    g.shots.push(shot)
  }
}
