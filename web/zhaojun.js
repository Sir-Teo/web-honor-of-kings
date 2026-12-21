import {controlDuration} from './boots.js'
export const frostDamage=(rank,ap,i)=>[350+70*rank+.5*ap,250+50*rank+.5*ap,200+100*rank+.35*ap][i]

// Interpolate the published level 1 and level 15 values.
const progress=u=>(u.level-1)/14
export const icicleSpeeds=[32,27,22]
export const iceDamage=(u,base,ratio)=>base*(1+progress(u))+ratio*(u.magic||0)
export const iceCapacity=u=>iceDamage(u,450,.58)
export const iceBurstPower=u=>iceDamage(u,400,.75)
export const iceRecharge=5
export const iceBurstRadius=4

export function iceShield(u){
  u.shield=iceCapacity(u)
  u.shieldUntil=Infinity
}

export function shieldStatus(u,t){
  const amount=Math.ceil(u.shield)
  const wait=u.shield<iceCapacity(u)?Math.max(0,Math.ceil(u.combatUntil-t)):0
  return {amount,wait}
}

export function burstIce(g,u){
  const radius=iceBurstRadius,power=iceBurstPower(u)
  const burst=g.effect('frost',u,u,'#8addff',.45,radius)
  burst.shatter=true
  // Lock the footprint when the shield breaks. Finish the triggering hit
  // before applying retaliation, even when the hit defeats the caster.
  const contacts=g.enemies(u,radius,burst.p).filter(e=>e.kind!=='tower'&&e.kind!=='base'&&
    !(e.invulnerable>g.time)).map(e=>[e,e.life])
  g.later(null,0,()=>{
    for(const [e,life] of contacts){
      if(!e.hp||life!==e.life||e.returning||e.invulnerable>g.time)continue
      chill(u,e,g.time)
      g.hurt(u,e,power,true,false,false,'Shield burst')
    }
  })
}

export function chill(u,e,t){
  if(e.indomitable>t||e.invulnerable>t||e.returning||!e.hp)return
  e.frostEnd=t+2
  e.frostRate=.25*(1+progress(u))
}

export const frostPenalty=(e,t)=>e.frostEnd>t?e.frostRate*(e.frostEnd-t)/2:0

export const winterInterval=.5,winterPulses=10
export const prisonDelay=.85,freezeDuration=2.5
export const frostDuration=1.5,crackDuration=1.7

export function castIce(g,u,i,at,area,hit){
  const rank=u.ranks[i]-1,ap=u.magic||0
  const damage=frostDamage(rank,ap,i)
  const radius=[3.6,3.5,6][i]
  const strike=impacts=>{
    for(const e of area(at,radius)){
      if(!hit(e,0,i===1?freezeDuration:0,0,false,damage,true))continue
      if(impacts)impacts.push({unit:e,x:e.x,y:e.y})
      // The freeze bonus only starts after the prison hit. A cleanse on
      // that same hit has already removed its stun and must also prevent ice.
      if(i===1&&e.stun>g.time&&!(e.indomitable>g.time)&&e.hp){
        const end=g.time+freezeDuration*controlDuration(e,g.time)
        e.frozen=Math.max(e.frozen||0,Math.min(e.stun,end))
      }
    }
  }
  if(i===0){
    g.scout(u,at,radius,2)
    g.effect('frost',at,at,'#aff8ff',frostDuration,radius).iceBurst=true
    strike()
  }else if(i===1){
    g.warn(u,at,radius,prisonDelay)
    g.effect('prison',at,at,'#97e9ff',prisonDelay,radius).team=u.team
    g.later(u,prisonDelay,()=>{
      g.effect('frost',at,at,'#aff8ff',crackDuration,radius).prisonHit=true
      strike()
    })
  }else{
    if(u.shield>0)burstIce(g,u)
    iceShield(u)
    const storm=g.effect('winter',at,at,'#9ae8ff',winterInterval*winterPulses,radius)
    storm.caster=u;storm.life=u.life;storm.pulse=-1
    for(let j=0;j<winterPulses;j++)g.later(u,j*winterInterval,()=>{
      storm.pulse=j
      storm.impacts=[]
      strike(storm.impacts)
    })
  }
}
