import {controlDuration} from './boots.js'
export const frostDamage=(rank,ap,i)=>[350+70*rank+.5*ap,250+50*rank+.5*ap,200+100*rank+.35*ap][i]

// Interpolate the published level 1 and level 15 values.
const progress=u=>(u.level-1)/14
export const iceDamage=(u,base,ratio)=>base*(1+progress(u))+ratio*(u.magic||0)

export function iceShield(u){
  u.shield=iceDamage(u,450,.58)
  u.shieldUntil=Infinity
}

export function chill(u,e,t){
  if(e.indomitable>t||e.invulnerable>t||e.returning||!e.hp)return
  e.frostEnd=t+2
  e.frostRate=.25*(1+progress(u))
}

export const frostPenalty=(e,t)=>e.frostEnd>t?e.frostRate*(e.frostEnd-t)/2:0

export const winterInterval=.5,winterPulses=10

export function castIce(g,u,i,at,area,hit){
  const rank=u.ranks[i]-1,ap=u.magic||0
  const damage=frostDamage(rank,ap,i)
  const radius=[3.6,3.5,6][i]
  const strike=impacts=>{
    for(const e of area(at,radius)){
      if(!hit(e,0,i===1?2.5:0,0,false,damage,true))continue
      if(impacts)impacts.push({unit:e,x:e.x,y:e.y})
      chill(u,e,g.time)
      if(i===1&&!(e.indomitable>g.time)&&e.hp)e.frozen=g.time+2.5*controlDuration(e,g.time)
    }
  }
  if(i===0){
    g.scout(u,at,radius,2)
    g.effect('frost',at,at,'#aff8ff',.48,radius).iceBurst=true
    strike()
  }else if(i===1){
    g.warn(u,at,radius,.85)
    g.effect('prison',at,at,'#97e9ff',.85,radius)
    g.later(u,.85,()=>{
      g.effect('frost',at,at,'#aff8ff',.5,radius)
      strike()
    })
  }else{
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
