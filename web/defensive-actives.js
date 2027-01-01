import {controlDuration} from './boots.js'
import {visibleField,nextScan} from './pulse-fields.js'
import {visibleWarning} from './vision.js'
import {dist} from './kits.js'
import {armorActions} from './assets/armor-actions.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {disable} from './rewards.js'

const scale=u=>1+(u.level-1)/14
const targets=(g,u,r)=>g.enemies(u,r).filter(v=>v.kind!=='tower'&&v.kind!=='base'&&!(v.invulnerable>g.time))

export function apoplexy(u){
  const gear=u.defenseItems
  if(!gear?.has(1328)&&!gear?.has(1350))return 0
  const bonus=u.hp<u.max*.5?(gear.has(1350)?.375:.25)*scale(u):0
  return .015*u.max*(1+bonus)
}

const {phantom,charge,winter:upgraded}=armorActions
export const phantomRadius=phantom.radius/1000,phantomDuration=phantom.active/1000
export const phantomInterval=phantom.interval/1000
export const furyDuration=armorActions.shield/1000
const phantomPower=(u,v)=>Math.min(v.buff?200:Infinity,.04*u.max)

export function bloodFury(g,u,phantom){
  u.furyShield=0
  u.phantom=phantom
  u.bloodUntil=advanceTime(g.time,furyDuration)
  u.bloodConversion={start:g.time,paid:0,hp:u.hp*.3,shield:u.max*(phantom?.5:.4)}
  if(u.phantomField)u.phantomField.next=u.phantomField.times.length
  u.phantomField=null
  u.phantomUntil=0
  if(!phantom)return
  // The damage field can still catch a new entrant after the shield ends.
  u.phantomUntil=advanceTime(g.time,phantomDuration)
  const field=u.phantomField={
    kind:'phantom',u,life:u.life,show:g.time,radius:phantomRadius,
    stride:Math.round(phantomInterval*tickRate),visits:new WeakMap(),next:0,
    times:Array.from({length:Math.ceil(phantomDuration*tickRate)},(_,i)=>advanceTime(g.time,i/tickRate)),
    get x(){return u.x},get y(){return u.y}
  }
  g.pulseFields.push(field)
  advancePhantom(g,u,field)
}

// The contact track starts with the cast. The repeat clock belongs to
// each target, so crossing the rim between two hits can start a new clock.
function advancePhantom(g,u,f){
  while(f.next<f.times.length&&f.times[f.next]<=g.time+1e-8){
    const index=f.next++
    for(const v of targets(g,u,phantomRadius)){
      const previous=f.visits.get(v)
      if(previous&&previous.life===v.life&&index<previous.next)continue
      f.visits.set(v,{life:v.life,next:index+f.stride})
      if(!g.damageBlocked(v,false)&&(!v.hero||!g.concealed(v,g.player.team)))
        g.effect('phantomHit',v,v,null,.35)
      g.hurt(u,v,phantomPower(u,v),true,false,true,'Blood Fury')
      if(u.phantomField!==f)return
    }
  }
  if(f.next===f.times.length)u.phantomField=null
}

export const impactDelay=charge.delay/1000
const armor=winter=>winter?upgraded:charge
export const impactRadius=winter=>armor(winter).radius/1000
export const impactInner=winter=>armor(winter).inner/1000
export const impactSlowRate=(u,winter)=>winter?.9:.3*scale(u)
const impactPower=u=>100*scale(u)
const freezeTime=(v,t)=>.75*controlDuration(v,t)

export function startImpact(g,u,winter){
  const radius=impactRadius(winter)
  const zone=g.warn(u,null,radius,impactDelay,'impact')
  const warning=g.effect('impact',u,u,null,impactDelay,radius)
  Object.assign(warning,{owner:u,p:zone,team:u.team})
  u.impactField={radius,until:zone.at,warning,zone}
  // One opening scan. A late entrant can be frozen but is never slowed.
  const slow=impactSlowRate(u,winter)
  for(const v of targets(g,u,radius)){
    if(v.indomitable>g.time||v.boss)continue
    if(!(v.impactSlow>g.time)||slow>=v.impactRate){
      v.impactSlow=zone.at;v.impactRate=slow
    }
  }
}

// Match.tick visits each wearer in lineup order. A freeze can affect
// a simultaneous pulse, and both item hits bypass Shroud.
export function equipmentThreats(g,h,add){
  for(const u of g.heroes){
    if(u.team===h.team||!u.hp)continue
    const w=u.impactField?.zone
    if(w&&w.at>g.time+1e-8&&dist(w,h)<=w.radius&&visibleWarning(g,w,h)){
      const at=impactTime(g.time,w.at-g.time)
      add({at,u,source:w,power:impactPower(u),magic:true,secondary:true,
        stun:true,freeze:freezeTime(h,at),item:'Impact'})
    }
    const f=u.phantomField
    if(!f||dist(u,h)>phantomRadius||!visibleField(g,h,f))continue
    const at=f.times[nextScan(h,f)]
    if(at!=null)add({at,u,source:f,power:phantomPower(u,h),magic:true,secondary:true,item:'Blood Fury'})
  }
}

function advanceImpact(g,u){
  const t=g.time,{radius,until,warning}=u.impactField
  if(t+1e-8<until)return
  u.impactField=null
  g.effect('impactBurst',u,u,null,impactDelay,radius).team=u.team
  // The concentric contacts carry the same effect ID. Hit each unit once.
  for(const v of targets(g,u,radius)){
    if(!v.boss&&!(v.indomitable>t)){
      const end=advanceTime(t,freezeTime(v,t))
      disable(g,u,v,end,'stun',warning)
      v.frozen=Math.max(v.frozen||0,end)
    }
    g.hurt(u,v,impactPower(u),true,false,true,'Impact')
  }
}

// Spend only the new fraction since the last update. Forecasts advance
// their own copy across contact times, including simultaneous hits.
export function bloodPayment(state,t,hp){
  const paid=t>=advanceTime(state.start,furyDuration)?1:Math.max(state.paid,(t-state.start)/furyDuration)
  const step=paid-state.paid
  state.paid=paid
  return {cost:Math.min(Math.max(0,hp-1),state.hp*step),shield:state.shield*step}
}

export function defensiveActiveTick(g,u){
  if(u.impactField)advanceImpact(g,u)
  const state=u.bloodConversion
  if(state){
    const payment=bloodPayment(state,g.time,u.hp)
    u.hp-=payment.cost
    u.furyShield+=payment.shield
    if(state.paid>=1){
      u.bloodConversion=null
      u.furyShield=0
    }
  }
  if(u.phantomField)advancePhantom(g,u,u.phantomField)
}
