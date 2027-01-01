import {coversStrike,strikeRange} from './strike-shapes.js'
import {luBuActions} from './assets/lu-bu-actions.js'
import {actorFrames} from './assets/actor-frames.js'
import {markLaunch} from './control.js'
import {controlDuration} from './boots.js'
import {planRecovery} from './heal-plans.js'
import {advanceTime,impactTime} from './match-clock.js'
import {open} from './nav.js'
import {effectValue,effectDamage,effectRate,healthValue} from './effect-values.js'

const {slash,soul,leap,sweep:spin}=luBuActions
export const slashDamage=(rank,bonus)=>effectDamage(slash.damage,rank,bonus)
export const soulDamage=(rank,bonus)=>effectDamage(soul.damage,rank,bonus)
export const leapDamage=(rank,bonus)=>effectDamage(spin.damage,rank,bonus)
export const slashContact=slash.contact/1000,slashReach=slash.radius/1000
export const slashArea={radius:slashReach,cos:Math.cos(slash.degrees*Math.PI/360)}
export const halberdDuration=[slash.clip/1000,soul.clip/1000]
// The tip of Bip001 Prop1 crosses the forward plane on frame 17.
// Align that pose and its trails with the damage event on the action clock.
export function slashPose(age){
  const contact=17/30,end=actorFrames[123].spell1/30
  return age<=slashContact?age*contact/slashContact:
    contact+(end-contact)*(age-slashContact)/(halberdDuration[0]-slashContact)
}

const near=(soul.forward-soul.depth/2)/1000,far=(soul.forward+soul.depth/2)/1000
const halfWidth=soul.width/2000
export const souleaterBox={kind:'line',offset:near,reach:far,width:halfWidth}
export const soulArea={lo:near,hi:far,width:halfWidth}
const soulRange=strikeRange(soulArea)
export const enchantDuration=slash.enchant/1000

const lift=leap.windup/1000
export const landing=leap.landing/1000
export const leapDuration=leap.follow/1000,leapSequence=(leap.follow+spin.clip)/1000
export const sweepContact=(leap.follow+spin.contact)/1000
export const sweepEcho=spin.echo/1000
// Both APK trail particles have a 740 ms lifetime.
export const sweepLifetime=.74+sweepEcho
export const arenaRadius=leap.radius/1000,arenaDuration=leap.active/1000
const edgeInterval=leap.interval/1000

// The root leaves the floor after frame 16 and touches down on 42.
// Fit those two poses to the action, keeping the final pose for Spell3_2.
export function leapPose(age){
  if(age<=lift)return age/lift*16/30
  if(age<=landing)return (16+26*(age-lift)/(landing-lift))/30
  return (42+(actorFrames[123].spell3_1-42)*(age-landing)/(leapDuration-landing))/30
}

// Miniature height track for the temporary portrait and arrival rig.
// Bip001 Y in thousandths through frame 42 of 123-spell3_1. Match
// the full rig's compression and scale without waiting for the clip.
const leapRootY=[1042,1075,1066,902,758,729,705,685,668,655,645,638,633,630,628,627,627,933,1239,2225,4432,6731,7995,8350,8675,8968,9228,9454,9644,9797,9912,9988,10023,10016,9965,9870,9729,9541,9305,9019,5976,2083,1111]
export function leapMarkerHeight(age){
  if(age<0||age>=landing)return 0
  const frame=leapPose(age)*30,index=Math.min(41,Math.floor(frame))
  const y=leapRootY[index]+(leapRootY[index+1]-leapRootY[index])*(frame-index)
  return Math.max(0,y/1000-1)*.55*1.25
}

// A committed leap breaks tracking before hits on the takeoff tick.
// Once airborne, use the actual untargetable window until landing.
export function takeoffTick(u,t){
  if(!u.halberd||u.untargetableUntil>t)return Infinity
  return impactTime(t,u.halberd.start+lift-t)
}

// Project the fixed destination using the same tolerance as the landing tick.
export const halberdLandingPoint=(u,t)=>u.halberd&&t+1e-8>=u.halberd.start+landing?u.halberd.to:undefined

// A travelling attack can intersect the windup, miss in flight, and
// cross the destination again. Use the same limits as liftHalberd.
export function halberdPoint(u,at){
  if(!u.halberd||at+1e-8<u.halberd.start+lift)return u
  return halberdLandingPoint(u,at)
}

// Landing resolves before projectiles release, including on a tie.
// Test the launcher's position separately since Flash can move it.
export function halberdInterrupt(g,u,target,release){
  if(!target.halberd)return
  const at=impactTime(g.time,target.halberd.start+landing-g.time)
  // Practice Guard blocks HP loss, but the launch still applies control.
  if(at>release||u.indomitable>at||u.invulnerable>at||u.untargetableUntil>at||
     u.shroud>at||u.teleportGuards)return
  return {target,at,center:target.halberd.to}
}

// A forecast moves a private copy. The landing and protection deadlines
// are the same as in combat, even when the shot is already in flight.
export function projectHalberd(body,u,t){
  const point=halberdLandingPoint(u,t)
  if(point){
    body.x=point.x
    body.y=point.y
  }else liftHalberd(body,t,u.halberd)
}

// Run before resolving any unit's hits. A windup can still be punished.
export function liftHalberd(u,t,{start}=u.halberd){
  const until=start+landing-1e-8
  if(t+1e-8<start+lift||t>=until)return
  u.untargetableUntil=until
  u.invulnerable=Math.max(u.invulnerable||0,until)
}

export function leapPhase(u,t){
  if(!u.halberd)return
  const flight=u.untargetableUntil>t
  const end=u.halberd.start+(flight?landing:lift)
  const timer=(Math.max(1,Math.ceil((end-t)*10-1e-6))/10).toFixed(1)+'s'
  const label=flight?'Landing':'Takeoff'
  return {end,timer,label,state:flight?'Untargetable':'Control immunity'}
}

export function destination(start,end){
  if(open(end.x,end.y))return end
  // Ignore rounding at exact eighths of a unit so a tap and a drag
  // along the same heading use the same number of wall samples.
  const steps=Math.ceil(Math.hypot(end.x-start.x,end.y-start.y)*8-1e-10)
  for(let i=1;i<steps;i++){
    const x=end.x+(start.x-end.x)*i/steps,y=end.y+(start.y-end.y)*i/steps
    if(open(x,y))return {x,y}
  }
  return {x:start.x,y:start.y}
}

// A previous lightning contact remains the origin of the next arc
// even while the hero is airborne and cannot receive another hit.
export function halberdPosition(u,t,out={}){
  const {from,to,start}=u.halberd
  const distance=Math.hypot(to.x-from.x,to.y-from.y)
  // At full range the nominal speed alone would leave Lu Bu over a
  // unit short. Complete the path within the recorded movement window.
  const duration=Math.min(leap.travel/1000,distance/(leap.speed/1000))
  const progress=duration?Math.min(1,Math.max(0,t-start-lift)/duration):1
  out.x=from.x+(to.x-from.x)*progress
  out.y=from.y+(to.y-from.y)*progress
  return out
}

export function advanceHalberd(u,t){
  if(u.halberdSlash&&t+1e-8>=u.halberdSlash.at){
    const {strike}=u.halberdSlash
    u.halberdSlash=null
    strike()
  }
  if(!u.halberd)return
  const {to,start,land}=u.halberd
  halberdPosition(u,t,u)
  if(t+1e-8>=start+landing){
    Object.assign(u,to)
    u.walkFrom=start+leapDuration
    u.halberd=null
    land()
  }
}

const extraHealth=u=>u.bonus?.health||0
export function arenaDefense(u,t){
  // The arena is active before projectiles resolve on touchdown.
  if(halberdLandingPoint(u,t)&&t<u.halberd.start+landing+arenaDuration)return u.halberd.defense
  return u.arena?.until>t&&Math.hypot(u.x-u.arena.center.x,u.y-u.arena.center.y)<=arenaRadius+1e-8?u.arena.defense:0
}
export const basicRecovery=u=>80+80*(u.level-1)/14+.013*extraHealth(u)
export const sweepHealing=(u,rank,leap=false)=>healthValue(leap?spin.heal:slash.heal,rank,u)
export const ringDefense=rank=>effectValue(leap.defense,rank)
export const soulSlow=rank=>effectRate(soul.slow,rank)
export const shieldPerSoul=(u,rank)=>healthValue(soul.shield,rank,u)
export const soulShield=(u,souls)=>Math.min(soul.shield.limit,souls)*shieldPerSoul(u,u.ranks[1]-1)
export const soulDuration=soul.shield.duration/1000
// Whole-second conversions strictly before expiry. The last fraction
// protects the caster without reserving another heal.
const soulPulses=Math.ceil(soulDuration)-1
export const soulActive=(u,t)=>u.shield>0&&u.shieldUntil===u.soulUntil&&u.soulUntil>t
export const soulConversion=u=>{
  const cost=u.shield*(soul.shield.spend/10000)
  return {cost,heal:cost*(soul.shield.healing/10000)}
}

// The first scan records who is inside. Later scans trigger on
// crossings in either direction, once per opponent for this arena.
function rimCrossing(t,first,until,center,e,position,end,inside){
  for(let scan=first;scan<=end+1e-8;scan+=edgeInterval){
    const at=impactTime(t,scan-t)
    if(at>=until-1e-8)return
    if(e.untargetableUntil>at){inside=false;continue}
    const p=position?position(at):e
    const d=Math.hypot(p.x-center.x,p.y-center.y)
    const within=d<=arenaRadius+1e-8
    if(inside==null?within&&d>=arenaRadius-1e-8:within!==inside)return at
    if(!position)return
    inside=within
  }
}

// A committed dash can heal Lu Bu between its own hit and a queued
// projectile. Read the active scan history without consuming a crossing.
export function rimRecovery(g,owner,e,position,end){
  const jump=owner.halberd,arena=owner.arena
  if(!jump&&!arena)return
  const first=jump&&jump.start+landing
  const at=jump?rimCrossing(g.time,first,first+arenaDuration,jump.to,e,position,end):
    arena.rimAt?.(e,position,end)
  if(at==null||e.invulnerable>at||e.shroud>at)return
  return {at,u:owner,rimHeal:sweepHealing(owner,(jump??arena).rank,true)}
}

export function castHalberd(g,u,i,{start,at,v,hit,area,shield,restore,bonus,color}){
  const t=g.time,rank=u.ranks[i]-1
  const slow=(e,duration,rate)=>{
    if(e.indomitable>g.time||!e.hp)return
    e.halberdSlow=g.time+duration*controlDuration(e,g.time)
    e.halberdRate=rate
  }
  const sweep=leap=>{
    const targets=area(u,leap?arenaRadius+1e-8:slashReach).filter(e=>leap||coversStrike(slashArea,u,v,e))
    if(targets.some(e=>e.hero&&!(e.invulnerable>g.time)&&!(e.shroud>g.time)))u.enchant=g.time+enchantDuration
    else if(!leap)u.enchant=0
    const damage=leap?leapDamage(rank,bonus):slashDamage(rank,bonus)
    const heal=sweepHealing(u,rank,leap)
    for(const e of targets){
      if(!hit(e,0,0,0,false,damage))continue
      if(u.enchant>g.time&&(!leap||e.hero))restore(g,u,heal)
    }
  }
  if(!i){
    // Steering and Flash move the origin without redirecting the swing.
    // Resolve the targets together at contact, even if Lu Bu is stunned.
    u.busy=t+slash.recovery/1000
    u.halberdSlash={at:t+slashContact,dir:v,power:slashDamage(rank,bonus),strike(){
      g.effect('sector',u,v,color,.35,slashReach).halberd='slash'
      sweep(false)
    }}
    const warning=g.warn(u,null,slashReach,slashContact,'thrust')
    warning.swing=u.halberdSlash
    warning.sector=slashArea
    warning.strike={u,life:u.life,slot:i,power:()=>slashDamage(rank,bonus)}
    return
  }
  if(i===1){
    u.busy=t+soul.recovery/1000
    const fx=g.effect('sector',start,v,color,.35,far)
    fx.halberd='soul'
    fx.shape=souleaterBox
    let souls=0
    for(const e of area(start,soulRange+1e-8))if(coversStrike(soulArea,start,v,e)&&hit(e,0,0,0,false,soulDamage(rank,bonus))){
      slow(e,soul.slow.duration/1000,soulSlow(rank))
      souls++
    }
    if(!souls)return
    shield(soulShield(u,souls),soulDuration)
    u.soulSize=u.shield
    const expiry=u.shieldUntil
    u.soulUntil=expiry
    u.soulNext=advanceTime(t,1)
    const plan=planRecovery(g,u,'soulUntil',{next:u.soulNext,left:soulPulses,mana:0})
    for(let j=1;j<=soulPulses;j++)g.later(u,advanceTime(t,j)-t,()=>{
      if(u.soulUntil!==expiry||!soulActive(u,g.time)||!u.healPlans.includes(plan))return
      const {cost,heal}=soulConversion(u)
      u.shield-=cost
      plan.left--
      u.soulNext=plan.next=plan.left?advanceTime(t,j+1):null
      restore(g,u,heal)
    })
    return
  }
  const center=destination(start,at)
  u.indomitable=Math.max(u.indomitable||0,advanceTime(t,landing))
  u.busy=t+sweepContact
  // The launch can consume a spell shield. The later sweep can move.
  g.warn(u,center,arenaRadius,landing,'landing').strike={u,life:u.life,slot:i,power:()=>0,stun:true}
  u.halberdStart=t
  const defense=ringDefense(rank)
  u.halberd={start:t,from:start,to:center,defense,rank,power:leapDamage(rank,bonus),land(){
    // Only the launch and ring bind to _TargetPos. Flash or a step
    // during Spell3_2 moves the subsequent attack with its caster.
    for(const e of area(center,arenaRadius+1e-8)){
      if(hit(e,0,1,0,false,0))markLaunch(e,g.time,1)
    }
    u.halberdSlash={at:t+sweepContact,dir:v,sweep:true,power:leapDamage(rank,bonus),strike(){
      const fx=g.effect('ring',u,u,color,sweepLifetime,arenaRadius)
      fx.halberd='sweep'
      fx.yaw=Math.atan2(u.face.x,u.face.y)
      sweep(true)
    }}
    const warning=g.warn(u,null,arenaRadius,u.halberdSlash.at-g.time,'halberdSweep')
    warning.swing=u.halberdSlash
    warning.strike={u,life:u.life,slot:i,power:()=>leapDamage(rank,bonus)}
    const crossed=new Set()
    let inside=null,next=t+landing
    // A Flash may leave and re-enter between scans. Compare its reachable
    // endpoint with the last scan, preserving the once-per-enemy hit.
    const until=next+arenaDuration,rimDamage=effectDamage(leap.rim,rank,bonus),rimSlow=effectRate(leap.slow,rank)
    function rimAt(e,position,end=next){
      if(!inside||crossed.has(e))return
      return rimCrossing(g.time,next,until,center,e,position,end,inside.has(e))
    }
    u.arena={center,until,defense,rank,rimAt,rimDamage,rimSlow,check(){
      if(g.time+1e-8<next)return
      next+=edgeInterval
      // Compare consecutive field samples. A dash can cross the rim
      // without ever ending a simulation tick on the circumference.
      const present=new Set(area(center,arenaRadius+1e-8))
      const contacts=[]
      for(const e of present){
        if(inside?!inside.has(e):Math.hypot(e.x-center.x,e.y-center.y)>=arenaRadius-1e-8)contacts.push(e)
      }
      if(inside)for(const e of inside)if(!present.has(e)&&e.hp&&!(e.untargetableUntil>g.time)&&
        Math.hypot(e.x-center.x,e.y-center.y)>arenaRadius)contacts.push(e)
      inside=present
      for(const e of contacts){
        if(crossed.has(e))continue
        crossed.add(e)
        if(!hit(e,0,0,0,false,rimDamage))continue
        slow(e,leap.slow.duration/1000,rimSlow)
        if(e.hero)restore(g,u,sweepHealing(u,rank,true))
      }
    }}
  }}
}
