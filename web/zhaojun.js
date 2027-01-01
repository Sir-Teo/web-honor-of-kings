import {zhaojunActions} from './assets/zhaojun-actions.js'
import {effectRate,magicDamage} from './effect-values.js'
import {drawInterrupted} from './control.js'
import {scheduleField} from './pulse-fields.js'
import {finishDraw} from './movement.js'
import {advanceTime,impactTime,secondsLeft} from './match-clock.js'
import {iceShots,iceRadius,iceRelease,iceRecovery,iceBurstRadius,iceSight,prisonWarning,
  winterSchedule,winterDuration,winterInterval,winterPulses} from './zhaojun-timing.js'
import {controlDuration} from './boots.js'

export {iceBurstRadius,winterInterval,winterPulses}
const {ice,prison,winter,burst,icicle,shield,chill:frost}=zhaojunActions
const spells=[ice,prison,winter]
export const frostDamage=(rank,ap,i)=>magicDamage(spells[i].damage,rank,ap)

// Interpolate the published level 1 and level 15 values.
const progress=u=>(u.level-1)/14
export const iciclesReady=(u,t)=>iceShots(u,t)%3===2
export function clearIcicles(u){
  u.icicleUntil=u.hits=0
}
const passivePower=(u,row)=>row.base*(1+progress(u))+row.magic/10000*(u.magic||0)
export const iciclePower=u=>passivePower(u,icicle)
export const iceCapacity=u=>passivePower(u,shield)
export const iceBurstPower=u=>passivePower(u,burst.damage)
export const iceRecharge=5

// The passive refresh runs after skill releases in the same tick.
export const willBurst=(u,t,release=impactTime(t,iceRelease[2]))=>u.shield>0||u.combatUntil!=null&&
  impactTime(t,u.combatUntil-t)<release

export function iceShield(u){
  u.shield=iceCapacity(u)
  u.shieldUntil=Infinity
}

export function shieldStatus(u,t){
  const amount=Math.ceil(u.shield)
  const wait=u.shield<iceCapacity(u)?secondsLeft(u.combatUntil,t):0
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
    if(u.retired)return
    for(const [e,life] of contacts){
      if(!e.hp||life!==e.life||e.returning||e.invulnerable>g.time)continue
      chill(u,e,g.time)
      g.hurt(u,e,power,true,false,false,'Shield burst')
    }
  })
}

export const frostRates=(level=1)=>({
  move:effectRate(frost.movement,level-1),
  attack:effectRate(frost.attack,level-1)
})
export function chill(u,e,t){
  if(e.indomitable>t||e.invulnerable>t||e.returning||!e.hp)return
  const {move,attack}=frostRates(u.level)
  e.frostSpan=frost.duration/1000*controlDuration(e,t)
  e.frostEnd=advanceTime(t,e.frostSpan)
  e.frostRate=move
  e.frostAttackRate=attack
}

function fadingPenalty(e,t,rate){
  if(!(e.frostEnd>t))return 0
  const fraction=(e.frostEnd-t)/(e.frostSpan||frost.duration/1000)
  return (rate||0)*Math.min(1,fraction)
}
export const frostPenalty=(e,t)=>fadingPenalty(e,t,e.frostRate)
export const frostAttackPenalty=(e,t)=>fadingPenalty(e,t,e.frostAttackRate??e.frostRate)

export const freezeDuration=2.5
export const frostDuration=1.5,crackDuration=1.7

// Lock the aim point when the player commits. Once released, the
// ground field can finish while the caster moves or is controlled.
export function advanceIce(g,u){
  const cast=u.iceCast
  if(!u.hp||u.life!==cast.life||drawInterrupted(u,g.time)){
    u.iceCast=null
    u.shotReady=u.busy=0
    u.castMotion=null
    return
  }
  if(!finishDraw(u,g.time))return
  u.iceCast=null
  cast.release()
}

export function freezePrison(g,e){
  // The freeze bonus only starts after the prison hit. A cleanse on
  // that same hit has already removed its stun and must also prevent ice.
  if(e.stun>g.time&&!(e.indomitable>g.time)&&e.hp){
    const end=advanceTime(g.time,freezeDuration*controlDuration(e,g.time))
    // Keep the prison's own clock. Another stun can reset stunStart
    // and an equipment freeze can outlast the prison.
    e.prisonAt=g.time
    e.prisonUntil=Math.max(e.prisonUntil||0,Math.min(e.stun,end))
    e.frozen=Math.max(e.frozen||0,e.prisonUntil)
  }
}

export function castIce(g,u,i,at,area,hit){
  const rank=u.ranks[i]-1,ap=u.magic||0
  const damage=frostDamage(rank,ap,i)
  const radius=iceRadius[i]
  u.busy=advanceTime(g.time,iceRecovery[i])
  u.shotReady=advanceTime(g.time,iceRelease[i])
  u.iceCast={life:u.life,slot:i,center:at,power:damage,release}
  const strike=()=>{
    for(const e of area(at,radius)){
      if(!hit(e,0,i===1?freezeDuration:0,0,false,damage,true))continue
      if(i===1)freezePrison(g,e)
    }
  }
  function release(){
    if(i===0){
      g.scout(u,at,iceSight,2)
      g.effect('frost',at,at,'#aff8ff',frostDuration,radius).iceBurst=true
      strike()
    }else if(i===1){
      const zone=g.warn(u,at,radius,prisonWarning,'prison')
      zone.strike={u,life:u.life,slot:i,power:()=>damage,stun:true}
      Object.assign(g.effect('prison',at,at,'#97e9ff',prisonWarning,radius),{team:u.team,caster:u})
      const land=()=>{
        g.effect('frost',at,at,'#aff8ff',crackDuration,radius).prisonHit=true
        strike()
      }
      land.zone=zone
      g.later(u,prisonWarning,land)
    }else{
      if(u.shield>0)burstIce(g,u)
      iceShield(u)
      const storm=g.effect('winter',at,at,'#9ae8ff',winterDuration,radius)
      storm.caster=u;storm.life=u.life;storm.pulse=-1
      storm.scan=-1;storm.impacts=[]
      scheduleField(g,u,at,{...winterSchedule,slot:i,power:damage},(e,scan)=>{
        const struck=hit(e,0,0,0,false,damage,true)
        // Keep recent landing points independent of the moving victims.
        // Blocked contacts advance the same clock but draw no ice.
        storm.scan=scan
        storm.impacts.push({unit:e,x:e.x,y:e.y,scan,blocked:!struck})
      },(scan,stride)=>{
        storm.pulse=Math.floor(scan/stride)
        if(storm.impacts.length)storm.impacts=storm.impacts.filter(p=>p.scan+stride>scan)
      })
    }
  }
}
