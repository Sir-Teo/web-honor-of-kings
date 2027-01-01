import {advanceTime} from './match-clock.js'
import {lubanActions} from './assets/luban-actions.js'
import {barrageReady,resetBarrage,skillBarrage} from './luban-chain.js'
export {barrageReady}
import {fieldLift,swingRelease} from './attack-motion.js'
import {muzzles,cannonOrigin,grenadeOrigin} from './assets/shot-origins.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'
import {controlDuration} from './boots.js'
import {basicHit} from './weapons.js'
import {travel,inField} from './nav.js'
import {intercept,mapContact,rocketStep,rocketWindup,rocketBox,rocketCenter,rocketBlast,cannonPush,cannonKnockback,recoilRange,airSupport,airBomb,blowfish,supportPosition,canMark} from './projectiles.js'
import {blockSkill} from './wukong.js'
import {effectValue,effectRate,effectDamage} from './effect-values.js'

const {stats}=lubanActions
const slowEffect=kind=>kind==='air'?stats.airSlow:stats.grenadeSlow
export const ordnanceSlow=(kind,rank)=>effectRate(slowEffect(kind),rank)
export const ordnanceDuration=kind=>slowEffect(kind).duration/1000
export const grenadeDamage=(rank,bonus)=>effectDamage(stats.grenade,rank,bonus)
export const rocketDamage=(rank,bonus)=>effectDamage(stats.cannon,rank,bonus)
export const rocketBonus=(rank,missing)=>missing*(effectValue(stats.missing,rank)/100)
export const rocketPoint=shot=>launchPoint(shot,cannonOrigin,1.4)
export const airDamage=(rank,bonus)=>effectDamage(stats.air,rank,bonus)

const enemies=(g,u,center,r)=>g.enemies(u,r,center).filter(e=>e.kind!=='tower'&&e.kind!=='base')
// Prop1 settles forward on sample 6 of the 57 intervals in Atk3.
export const strafeOrigin=muzzles[0]
export const bursts=[strafeOrigin,muzzles[6],muzzles[12]]
const pattern=lubanActions.strafe
const travelLimit=pattern.travel/1000,velocity=pattern.speed/1000
const front=(pattern.offset+pattern.depth/2)/1000
const back=(pattern.offset-pattern.depth/2)/1000
export const barrageShape={kind:'line',reach:travelLimit+front,width:pattern.width/2000}
export const strafePath={front,back,travelLimit,velocity}
const searchRadius=Math.hypot(barrageShape.reach,barrageShape.width)+1e-8
// A held direction lets the first round leave the muzzle, then walking
// interrupts the lane. A previous step or a bot's movement is not input.
export function barrageRounds(g,u){
  const move=g.input?.move
  return u===g.player&&!g.botPlayer&&!g.replay&&(move?.x||move?.y)?1:pattern.releases.length
}

const strafeDelay=(rate,n)=>pattern.releases[n]/1000/rate
export const strafeImpact=(rate,n,d)=>strafeDelay(rate,n)+Math.max(0,d-front)/velocity

// The firing lane stays fixed through recoil and forced displacement.
export function strafeFrame(u,t,now){
  const m=u.swingMotion
  const n=m.pulse
  const from=n<0?0:bursts[n][0],to=bursts[n+1]?.[0]??strafeOrigin[1]
  if(m.fired===t)return from
  const start=m.fired??m.start
  const end=n===2?m.poseEnd:m.strafe+(n+1)*(m.contact-m.strafe)/2
  if(end<=start)return to
  return from+(to-from)*Math.max(0,Math.min(1,(now-start)/(end-start)))
}
export const barrageBase=u=>effectValue(stats.hero,u.level-1)
export const barrageRatio=u=>.045+(u.bonus?.attack||0)*.0001

// A5E1 uses fixed-point level growth for troops and jungle monsters.
// Retain the fractional base through contact and last-hit prediction.
export const barragePower=u=>effectValue(stats.other,u.level-1)/10000+stats.other.attack/1e8*u.atk

// Remove only this cast's warning. Flashes from shots already fired have
// their own lifetimes, and the next basic attack still costs a full interval.
export function interruptBarrage(g,u){
  const m=u.swingMotion
  if(m?.strafe==null||m.pulse===2)return
  const index=g.fx.indexOf(m.lane)
  if(index>=0)g.fx.splice(index,1)
  u.swingMotion=null
  if(u.action==='Atk3'&&u.attackAt===m.start)u.busy=Math.min(u.busy,g.time)
}

export function suppress(g,u,rate){
  if(!barrageReady(u,g.time))return false
  u.action='Atk3'
  const windup=strafeDelay(rate,0)
  const last=strafeDelay(rate,2)
  swingRelease(u,g.time+last)
  const motion=u.swingMotion
  motion.strafe=g.time+windup
  motion.poseEnd=u.busy
  motion.pulse=-1
  // Firing at the edge of reach may hold the walk for one tick even
  // though the player never let go of the stick.
  const {x,y}=g.input.move
  motion.startedMoving=!!(u.moving||u===g.player&&!g.botPlayer&&(x||y))
  resetBarrage(u)
  const start={x:u.x,y:u.y},v=u.face
  const {reach,width}=barrageShape
  const end={x:u.x+reach*v.x,y:u.y+reach*v.y}
  const base=barrageBase(u),ratio=barrageRatio(u)
  const other=barragePower(u),roll=u.weaponRoll
  motion.lane=g.effect('strafeLane',start,end,'#ffe598',last+.18,width)
  for(let n=0;n<pattern.releases.length;n++){
    const delay=strafeDelay(rate,n),release=motion.start+delay
    const shot={u,start,v,release,base,ratio,other,roll,attackAt:u.attackAt,distance:0,seen:new Set(),lane:motion.lane}
    const fire=()=>{
      if(motion!==u.swingMotion)return
      if(!canStrafe(u,g.time))return interruptBarrage(g,u)
      motion.pulse=n
      motion.fired=g.time
      const [,,forward,side,h]=bursts[n]
      const flash=g.effect('arrow',start,end,'#ffe598',.18)
      flash.start=release
      flash.strafe={
        x:u.x+v.x*forward+v.y*side,y:u.y+v.y*forward-v.x*side,height:h+fieldLift,
        flight:travelLimit/velocity
      }
      g.strafes.push(shot)
    }
    // Transfer this exact snapshot from the queue to the active sweep.
    fire.strafe=shot
    g.later(u,delay,fire)
  }
  return true
}

export function canStrafe(u,t){
  return u.hp&&!(u.stun>t||u.recall||u.teleport||u.moonUntil>t)&&u.action==='Atk3'
}

export const strafeDistance=(shot,t)=>Math.min(travelLimit,Math.max(0,t-shot.release)*velocity)

// The three piercing rounds have independent contact sets. Only a round
// that has left the muzzle survives interruption of the attack.
export function strafeContact(shot,e,until=travelLimit){
  const {start,v,distance,seen}=shot
  if(seen.has(e))return
  const x=e.x-start.x,y=e.y-start.y,along=x*v.x+y*v.y
  if(!strafeCovers(along,x*v.y-y*v.x,distance,until))return
  return shot.release+Math.max(0,along-front)/velocity
}
export function strafeCovers(along,side,from,to,pad=0){
  return along>=from+back-pad-1e-8&&along<=to+front+pad+1e-8&&Math.abs(side)<=barrageShape.width+pad+1e-8
}
export const strafePower=(shot,e)=>e.hero?shot.base+e.max*shot.ratio:shot.other

export function advanceStrafeRound(g,shot,strike=basicHit){
  const {u,start,roll,seen}=shot
  const d=strafeDistance(shot,g.time)
  for(const e of g.enemies(u,searchRadius,start)){
    if(strafeContact(shot,e,d)==null)continue
    seen.add(e)
    strike(g,u,e,roll,strafePower(shot,e),false,false,false,'Strafe')
  }
  shot.distance=d
  return d<travelLimit-1e-8
}

export const bombRadius=kind=>kind==='grenade'?blowfish.width:airBomb.radius
export function slowOrdnance(g,e,kind,rank){
  if(!e.hp||e.indomitable>g.time)return
  const grenade=kind==='grenade',key=grenade?'grenade':'bomb'
  const duration=ordnanceDuration(kind)*controlDuration(e,g.time)
  e[key+'Slow']=advanceTime(g.time,duration)
  e[key+'Rate']=ordnanceSlow(kind,rank)
}

function explode(g,b){
  const {u,center,hit,damage,rank,kind,color}=b
  const grenade=kind==='grenade',rocket=kind==='rocket'
  const radius=rocket?rocketBlast:bombRadius(kind)
  if(grenade)g.scout(u,center,radius,2)
  const ring=g.effect('ring',center,center,color,.4,radius)
  if(rocket){
    ring.cannon=true
    ring.mapHit=b.mapHit
  }
  else ring.ordnance=kind
  for(const e of enemies(g,u,center,radius)){
    const missing=e.max-e.hp
    if(!hit(e,0,0,0,false,damage)||!e.hp)continue
    if(rocket){
      e.revealed=Math.max(e.revealed||0,advanceTime(g.time,2))
      if(missing>0)g.hurt(u,e,rocketBonus(rank,missing),true,false,true,'Rocket')
    }else slowOrdnance(g,e,kind,rank)
  }
}

function mark(g,b,center){
  const landing={x:center.x,y:center.y}
  const grenade=b.kind==='grenade'
  const radius=bombRadius(b.kind)
  const start=grenade?b.release:g.time
  const delay=grenade?blowfish.flight:airBomb.delay
  const at=start+delay
  if(at>g.time){
    g.warn(b.u,landing,radius,at-g.time,b.kind)
    Object.assign(g.effect('seal',landing,landing,b.color,delay,radius),{start,ordnance:b.kind})
  }
  // Snapshot both endpoints. The airship, caster and victim can all move
  // during the warning window without steering a projectile already in flight.
  const origin=grenade?launchPoint(b,grenadeOrigin,0):b
  const release=grenade?start:start+airBomb.release
  // Do not retain the ship's mutable scan history in a detached bomb.
  const shot=grenade?b:{u:b.u,kind:b.kind,color:b.color,hit:b.hit,damage:b.damage,rank:b.rank}
  g.bombs.push({...shot,origin:{x:origin.x,y:origin.y},center:landing,release,at})
}

export function castLuban(g,u,i,{start,v,range,shift,hit,color}){
  const rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  const len=Math.hypot(v.x,v.y)
  const dx=len?v.x/len:1,dy=len?v.y/len:0
  const shot={u,rank,hit,color,dx,dy}
  skillBarrage(u,g.time)
  u.busy=g.time+lubanActions.attackLock[i]/1000
  if(!i){
    u.grenadeCast=prepareShot(g,{...shot,kind:'grenade',damage:grenadeDamage(rank,bonus),
      center:shift(start,v,range)},blowfish.release)
  }else if(i===1){
    const rocket={...shot,...start,kind:'rocket',damage:rocketDamage(rank,bonus)}
    g.rockets.push(prepareShot(g,rocket,rocketWindup))
  }else{
    const {offset,width,duration}=airSupport
    const sight={u,x:start.x+offset*dx,y:start.y+offset*dy,team:u.team,range:width,until:advanceTime(g.time,duration)}
    const ship={...shot,...sight,kind:'air',damage:airDamage(rank,bonus),start,
      next:g.time,marks:new WeakMap(),sight,nextSight:advanceTime(g.time,airSupport.sight)}
    g.scouts.push(sight)
    g.airships.push(ship)
  }
}

export function advanceGrenade(g,u,dt){
  const shot=u.grenadeCast
  const elapsed=releaseShot(g,shot,dt)
  if(elapsed!==null&&shot.drawing)return
  u.grenadeCast=null
  if(elapsed!==null)mark(g,shot,shot.center)
}

export function advanceLuban(g,dt){
  const t=g.time
  if(g.strafes.length)g.strafes=g.strafes.filter(shot=>advanceStrafeRound(g,shot))
  if(g.rockets.length)g.rockets=g.rockets.filter(r=>{
    let elapsed=dt
    if(r.drawing){
      elapsed=releaseShot(g,r,dt)
      if(elapsed==null)return false
      if(r.drawing)return true
      for(const e of enemies(g,r.u,r,recoilRange)){
        if(!cannonPush(g,r,r.dx,r.dy,e))continue
        if(!blockSkill(g,e))travel(e,{x:r.dx,y:r.dy},cannonKnockback)
      }
    }
    const step=rocketStep(r,elapsed)
    const contact=intercept(g,r,step,rocketBox)
    if(contact){
      explode(g,{...r,center:rocketCenter(r,r.dx,r.dy,contact.distance),mapHit:mapContact(r,contact.distance)})
      return false
    }
    r.x+=r.dx*step;r.y+=r.dy*step;r.travel+=step
    return inField(r)
  })
  if(g.airships.length)g.airships=g.airships.filter(a=>{
    if(t>=a.until)return false
    supportPosition(a,t,a)
    // The aircraft moves between vision contacts. Keep the last sampled
    // circle for fog, brush and replay until the next vision event.
    if(t+1e-8>=a.nextSight){
      a.sight.x=a.x
      a.sight.y=a.y
      a.nextSight=advanceTime(a.nextSight,airSupport.sight)
    }
    if(t+1e-8>=a.next){
      const targets=enemies(g,a.u,a,a.range).filter(e=>canMark(a,e))
      if(targets.length){
        const target=g.sample(targets)
        a.marks.set(target,{life:target.life,again:advanceTime(a.next,airSupport.repeat)})
        mark(g,a,target)
      }
      a.next=advanceTime(a.next,airSupport.interval)
    }
    return true
  })
  if(g.bombs.length)g.bombs=g.bombs.filter(b=>{
    if(t+1e-8<b.at)return true
    explode(g,b)
    return false
  })
}

// Time is normalized against the same impact clock that applies splash damage.
export function bombFlight(b,t){
  const f=Math.max(0,Math.min(1,(t-b.release)/(b.at-b.release)))
  const dx=b.center.x-b.origin.x,dy=b.center.y-b.origin.y
  const grenade=b.kind==='grenade'
  const start=grenade?grenadeOrigin[4]+fieldLift:7,end=grenade?.45:.58
  const lift=grenade?9+Math.hypot(dx,dy)*1.2:start-end
  return {x:b.origin.x+dx*f,y:b.origin.y+dy*f,z:start+(end-start)*f+lift*f*(1-f),
    dx,dy,dz:end-start+lift*(1-2*f),f}
}
