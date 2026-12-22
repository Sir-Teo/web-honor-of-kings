import {controlDuration} from './boots.js'
import {disable} from './rewards.js'

const scale=u=>1+(u.level-1)/14
const targets=(g,u,r)=>g.enemies(u,r).filter(v=>v.kind!=='tower'&&v.kind!=='base'&&!(v.invulnerable>g.time))

export function apoplexy(u){
  const gear=u.defenseItems
  if(!gear?.has(1328)&&!gear?.has(1350))return 0
  const bonus=u.hp<u.max*.5?(gear.has(1350)?.375:.25)*scale(u):0
  return .015*u.max*(1+bonus)
}

export function bloodFury(g,u,phantom){
  u.furyShield=0
  u.bloodUntil=g.time+4
  u.bloodConversion={start:g.time,paid:0,hp:u.hp*.3,shield:u.max*(phantom?.5:.4),pulse:phantom?1:0}
}

export function startImpact(g,u,winter){
  const radius=winter?6:4.5
  const warning=g.effect('prison',u,u,'#97e9ff',.75,radius)
  u.impactField={radius,until:g.time+.75,slow:winter?.9:.3*scale(u),warning}
  advanceImpact(g,u)
}

function advanceImpact(g,u){
  const t=g.time,{radius,until,slow,warning}=u.impactField
  warning.p.x=u.x;warning.p.y=u.y
  const hit=t+1e-8>=until
  if(hit){
    u.impactField=null
    g.effect('frost',u,u,'#aff8ff',.5,radius)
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
      const end=t+.75*controlDuration(v,t)
      disable(g,u,v,end,'stun',warning)
      v.frozen=Math.max(v.frozen||0,end)
    }
    g.hurt(u,v,100*scale(u),true,false,true,'Impact')
  }
}

export function defensiveActiveTick(g,u){
  if(u.impactField)advanceImpact(g,u)
  const state=u.bloodConversion
  if(!state)return
  const elapsed=Math.min(4,g.time-state.start)
  // Snapshot both amounts at activation. Incoming damage depletes the
  // accumulated shield without changing the amount due on the next tick.
  const step=elapsed/4-state.paid
  if(u.hp>1)u.hp=Math.max(1,u.hp-step*state.hp)
  u.furyShield+=step*state.shield
  state.paid+=step
  while(state.pulse&&state.pulse<=elapsed+1e-8&&state.pulse<=4){
    state.pulse++
    const nearby=targets(g,u,3.75)
    if(nearby.length)g.effect('ring',u,u,'#ff704b',.35,3.75)
    for(const v of nearby){
      g.hurt(u,v,Math.min(v.buff?200:Infinity,.04*u.max),true,false,true,'Blood Fury')
    }
  }
  if(elapsed>=4){
    u.bloodConversion=null
    u.furyShield=0
  }
}
