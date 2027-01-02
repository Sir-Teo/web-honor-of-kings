import {fork} from './unit.js'
import {heroSkillStats} from './assets/hero-skill-stats.js'
import {coversStrike} from './strike-shapes.js'
import {contactField} from './contact-field.js'
import {dianWeiActions} from './assets/dian-wei-actions.js'
import {effectDamage,effectRate} from './effect-values.js'
import {advanceTime} from './match-clock.js'
import {controlDuration} from './boots.js'
import {shape,reach} from './aim.js'
import {dist,clearControl} from './kits.js'
import {clearSlows} from './traits.js'
import {gearProjection} from './equipment.js'
import {clearDread} from './garuda.js'
import {open} from './nav.js'
import {destination} from './lu-bu.js'
import {swingRelease} from './attack-motion.js'
import {cleaveForward,cleaveRadius,cleaveActive,stompTime,stompWave,leapStart,leapTime,cleaveTime,dianPoint,
  stompRadius,stompShock,leapImpact,leapHit,leapWidth,leapDepth,leapBox,leapForward,leapRetreat,leapOffset} from './dian-motion.js'

const unit=e=>e.kind!=='base'&&e.kind!=='tower'
const actions=[dianWeiActions.cleave,dianWeiActions.outburst,dianWeiActions.fury]
export const furyDuration=dianWeiActions.fury.buff/1000
export const furyDamage=v=>v.max*(dianWeiActions.fury.maxHpRate/10000)
export const ragePerStack=u=>14+u.level
export const rageAttack=(u,t)=>u.rageEnd>t?u.rage*ragePerStack(u):0
const axe=heroSkillStats.attacks[129]
const reachPerStack=(axe.replacementReach-axe.reach)/6
export const maxRageReach=(axe.replacementReach-axe.reach)/1000
export const chargeRange=()=>axe.replacementReach/1000
export function dianDamage(u,i,t){
  const rank=u.ranks[i]-1,bonus=(u.bonus?.attack||0)+rageAttack(u,t)
  return effectDamage(actions[i].damage,rank,bonus)
}
export const outburstBase=rank=>30+6*rank
export const outburstRate=rank=>.2+.04*rank
export function outburstHeal(u,damage){
  const rank=u.ranks[1]-1
  return u.intensity*(outburstBase(rank)+outburstRate(rank)*damage)
}
export const dianSlow=(i,rank)=>effectRate(actions[i].slow,rank)
export function applyDianSlow(target,field,at){
  if(!target.hp||target.indomitable>at)return
  target.dianRate=field.rate
  target.dianSlow=advanceTime(at,actions[field.slot].slow.duration/1000*controlDuration(target,at))
}

function gainRage(u,t,count){
  if(!count)return
  u.rage=Math.min(6,(u.rageEnd>t?u.rage:0)+count)
  u.rageEnd=advanceTime(t,6)
  u.range=(axe.reach+reachPerStack*u.rage)/1000
}

export function leapTarget(g,u,aim){
  const spec=shape(u.hero,2)
  const point=aim?{x:u.x+aim.x*reach(spec,aim),y:u.y+aim.y*reach(spec,aim)}:u
  return g.enemies(u,spec.reach).filter(e=>unit(e)&&!g.concealed(e,u.team)&&!(e.invulnerable>g.time))
    .sort((a,b)=>(aim?0:Number(!!b.hero)-Number(!!a.hero))||dist(a,point)-dist(b,point))[0]
}

// Keep the damage preview and the committed jump on the same open ground.
export function leapLanding(start,target){
  const d=dist(start,target),f=Math.max(0,1-leapOffset/(d||1))
  return destination(start,{x:start.x+(target.x-start.x)*f,y:start.y+(target.y-start.y)*f})
}

// With overlapping centers there is no target vector. Keep the previous
// facing so a touch drag cannot turn a stationary leap after committing it.
export function leapFacing(start,target,face=start.face){
  const distance=dist(start,target)
  if(distance)return {x:(target.x-start.x)/distance,y:(target.y-start.y)/distance}
  const length=face&&Math.hypot(face.x,face.y)
  return length?{x:face.x/length,y:face.y/length}:{x:1,y:0}
}

export function leapArea(start,target,face){
  const end=leapLanding(start,target)
  const dir=leapFacing(start,target,face)
  const center={x:end.x+dir.x*leapForward,y:end.y+dir.y*leapForward}
  return {end,center,dir}
}

export function leapBack(start,dir){
  return destination(start,{x:start.x-dir.x*leapRetreat,y:start.y-dir.y*leapRetreat})
}

export function inLeapArea({center,dir},p){
  return coversStrike(leapBox,center,dir,p)
}

// The cast turns existing control into Rage before snapshotting power.
// A preview consumes the same effects on a copy, never on the actor.
function breakControl(u,t){
  const hard=Number(u.stun>t)+Number(u.silence>t)
  clearControl(u)
  gainRage(u,t,2*hard+clearSlows(u,t))
}

export function dianCastPreview(u,i,t){
  const copy=fork(u)
  // Dread suppresses equipment attack. The live cleanse rebuilds gear,
  // which would change team ownership if called on a preview.
  if(u.dread)copy.bonus=gearProjection(u,u.bag,u.gold).bonus
  breakControl(copy,t)
  const gained=(copy.rageEnd>t?copy.rage:0)-(u.rageEnd>t?u.rage:0)
  return {power:dianDamage(copy,i,t),gained}
}

export function castDian(g,u,i,{start,target,hit,color}){
  const t=g.time
  clearDread(u)
  breakControl(u,t)
  if(!i){
    // Refresh the basic attack without cancelling another skill's recovery.
    u.next=t
    if(!u.castMotion||!(u.busy>t))u.busy=t
    u.rush=advanceTime(t,3);u.empowered=advanceTime(t,4)
    return
  }
  const power=dianDamage(u,i,t),rank=u.ranks[i]-1
  const leap=i===2,action=actions[i]
  const area=leap&&leapArea(start,target,u.face)
  const contact=leap?leapHit:stompTime
  const cue=leap?leapImpact:stompShock
  const until=t+contact+action.active/1000
  u.busy=advanceTime(t,action.recovery/1000)
  if(leap){
    const back=leapBack(start,area.dir)
    u.dianStart=t
    u.dianMotion={start,back,end:area.end,from:t+leapStart,until:t+leapTime,life:u.life}
  }
  // The particle, the contact field and the attack unlock have distinct
  // clocks. A follow-up cast cannot relocate the committed landing.
  g.later(u,cue,()=>{
    const point=leap?area.end:u
    const fx=g.effect('ring',point,point,color,stompWave,leap?leapDepth:stompRadius)
    fx.dian=leap?'leap':'stomp'
    fx.start=t+cue
  })
  // Fury commits on cast. Outburst follows the caster until the first
  // scan, then keeps that exact circle through the active window.
  const field={kind:'dian',slot:i,power,area,until,rate:dianSlow(i,rank),seen:new Set()}
  function impact(){
    const center=field.center=leap?area.center:{x:u.x,y:u.y}
    const radius=leap?Math.hypot(leapDepth,leapWidth):stompRadius
    let landed=false
    if(!leap){u.outburst=advanceTime(g.time,3);u.intensity=.5}
    const accept=e=>unit(e)&&(leap?inLeapArea(area,e):!(e.immune>g.time))
    contactField(g,u,center,radius,until,accept,e=>{
      if(!hit(e,1,0,0,leap,power))return
      applyDianSlow(e,field,g.time)
      if(!leap)u.intensity=1
      else{
        if(e.hero)gainRage(u,g.time,1)
        if(!landed)u.fury=advanceTime(g.time,furyDuration)
      }
      landed=true
    },field)
  }
  impact.field=field
  g.later(u,contact,impact)
}

export function cleaveMotion(u,v,t){
  const action=dianWeiActions.cleave
  const start={x:u.x,y:u.y},d=dist(u,v)
  const charge=d>u.range
  const f=charge?1-action.offset/1000/d:0
  const end=destination(start,{x:start.x+(v.x-u.x)*f,y:start.y+(v.y-u.y)*f})
  return {start,end,from:t,until:t+(charge?action.travel/1000:cleaveTime),charge,life:u.life,cleaveTarget:v}
}

export function cleaveCenter(motion,v){
  const dir=leapFacing(motion.start,v)
  const p=dianPoint(motion,motion.from+cleaveTime)
  return {x:p.x+dir.x*cleaveForward,y:p.y+dir.y*cleaveForward}
}

export function beginCleave(g,u,v,shot){
  const t=g.time,action=dianWeiActions.cleave
  const motion=u.dianMotion=cleaveMotion(u,v,t)
  u.castMotion=null
  u.action='Spell1'
  u.busy=advanceTime(t,(motion.charge?action.chargeRecovery:action.recovery)/1000)
  const at=t+cleaveTime
  swingRelease(u,at)
  // A point-blank strike holds its footing through contact. During a
  // charge the axe lands while the hero is still travelling.
  const center=cleaveCenter(motion,v),sweep=u.lastStrike?.sweep
  motion.cleave={at,center,shot}
  // The lock only controls release. Once the axe lands, the circle
  // keeps checking new arrivals independently of the charge or target.
  const field={kind:'dian',slot:0,power:shot.damage,roll:shot.roll,center,until:at+cleaveActive,seen:new Set(),lock:motion}
  function impact(){
    motion.cleave=null
    field.lock=null
    if(!u.hp||u.stun>g.time||motion.lostTarget||v.life!==shot.life||!v.hp||g.concealed(v,u.team))return
    const fx=g.effect('ring',center,center,'#ffc071',cleaveActive,cleaveRadius)
    fx.start=at
    fx.dian='cleave'
    if(sweep?.kind==='cleave')sweep.field=field
    contactField(g,u,center,cleaveRadius,field.until,e=>e===v||unit(e),e=>{
      g.shots.push({...shot,x:e.x,y:e.y,v:e,life:e.life})
    },field)
  }
  impact.field=field
  g.later(u,cleaveTime,impact)
}

export function advanceDian(g,u){
  const motion=u.dianMotion
  const {until,cleaveTarget}=motion
  if(cleaveTarget&&(!u.hp||u.stun>g.time)){
    // The contact job can outlive a short stun. Cancel its lock along
    // with the interrupted movement, but leave released circles alone.
    if(motion.cleave)motion.lostTarget=true
    if(!open(u.x,u.y))Object.assign(u,motion.safe??motion.start)
    u.dianMotion=null
    return
  }
  if(cleaveTarget&&g.concealed(cleaveTarget,u.team))motion.lostTarget=true
  const p=dianPoint(motion,g.time)
  u.x=p.x;u.y=p.y
  if(open(u.x,u.y))motion.safe={x:u.x,y:u.y}
  if(g.time+1e-8>=until){
    u.walkFrom=until
    u.dianMotion=null
  }
}
