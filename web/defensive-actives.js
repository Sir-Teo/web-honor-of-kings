import {controlDuration} from './boots.js'
import {visibleField,nextScan} from './pulse-fields.js'
import {visibleWarning} from './vision.js'
import {dist} from './kits.js'
import {advanceTime,impactTime} from './match-clock.js'
import {disable} from './rewards.js'

const scale=u=>1+(u.level-1)/14
const targets=(g,u,r)=>g.enemies(u,r).filter(v=>v.kind!=='tower'&&v.kind!=='base'&&!(v.invulnerable>g.time))

export function apoplexy(u){
  const gear=u.defenseItems
  if(!gear?.has(1328)&&!gear?.has(1350))return 0
  const bonus=u.hp<u.max*.5?(gear.has(1350)?.375:.25)*scale(u):0
  return .015*u.max*(1+bonus)
}

export const phantomRadius=3.75
export const furyDuration=4
const phantomPower=(u,v)=>Math.min(v.buff?200:Infinity,.04*u.max)

export function bloodFury(g,u,phantom){
  u.furyShield=0
  u.phantom=phantom
  u.bloodUntil=advanceTime(g.time,furyDuration)
  const state=u.bloodConversion={start:g.time,paid:0,hp:u.hp*.3,shield:u.max*(phantom?.5:.4),pulse:phantom?1:0}
  // Keep payment and pulse resolution in one place. The field is a
  // read-only view for steering, Flash, Recall and incoming damage.
  if(phantom)g.pulseFields.push({
    kind:'phantom',u,life:u.life,show:g.time,radius:phantomRadius,stride:1,
    times:Array.from({length:furyDuration},(_,i)=>advanceTime(g.time,i+1)),
    get next(){return state===u.bloodConversion?state.pulse-1:furyDuration},
    get x(){return u.x},get y(){return u.y}
  })
}

export const impactDelay=.75
export const impactRadius=winter=>winter?6:4.5
export const impactSlowRate=(u,winter)=>winter?.9:.3*scale(u)
const impactPower=u=>100*scale(u)
const freezeTime=(v,t)=>.75*controlDuration(v,t)

export function startImpact(g,u,winter){
  const radius=impactRadius(winter)
  const zone=g.warn(u,null,radius,impactDelay,'impact')
  const warning=g.effect('impact',u,u,null,impactDelay,radius)
  Object.assign(warning,{owner:u,p:zone,team:u.team})
  u.impactField={radius,until:zone.at,slow:impactSlowRate(u,winter),warning,zone}
  advanceImpact(g,u)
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
    if(!u.bloodConversion?.pulse||dist(u,h)>phantomRadius)continue
    const f=g.pulseFields.find(f=>f.kind==='phantom'&&f.u===u&&visibleField(g,h,f))
    if(!f)continue
    const at=f.times[nextScan(h,f)]
    if(at!=null)add({at,u,source:f,power:phantomPower(u,h),magic:true,secondary:true,item:'Blood Fury'})
  }
}

function advanceImpact(g,u){
  const t=g.time,{radius,until,slow,warning}=u.impactField
  const hit=t+1e-8>=until
  if(hit){
    u.impactField=null
    g.effect('impactBurst',u,u,null,impactDelay,radius).team=u.team
  }
  for(const v of targets(g,u,radius)){
    if(!hit){
      if(v.indomitable>t||v.boss)continue
      if(!(v.impactSlow>t)||slow>=v.impactRate){
        v.impactSlow=until;v.impactRate=slow
      }
      continue
    }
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
  if(!state)return
  const payment=bloodPayment(state,g.time,u.hp)
  u.hp-=payment.cost
  u.furyShield+=payment.shield
  while(state.pulse&&state.pulse<=state.paid*furyDuration+1e-8&&state.pulse<=furyDuration){
    state.pulse++
    for(const v of targets(g,u,phantomRadius)){
      if(!g.damageBlocked(v,false)&&(!v.hero||!g.concealed(v,g.player.team)))
        g.effect('phantomHit',v,v,null,.35)
      g.hurt(u,v,phantomPower(u,v),true,false,true,'Blood Fury')
    }
  }
  if(state.paid>=1){
    u.bloodConversion=null
    u.furyShield=0
  }
}
