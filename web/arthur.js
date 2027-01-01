import {heroSkillStats} from './assets/hero-skill-stats.js'
import {basicAttacks,nextSwing} from './heroes.js'
import {targetable} from './targeting.js'
import {markLaunch} from './control.js'
import {controlDuration} from './boots.js'
import {disable} from './rewards.js'
import {dist,restore} from './kits.js'
import {open,dashLanding} from './nav.js'
import {chargeMotion} from './assets/arthur-motion.js'
import {slowed} from './traits.js'
import {reach,shape} from './aim.js'
import {destination} from './lu-bu.js'
import {advanceTime,impactTime} from './match-clock.js'
import {chargePrime,whirlTrigger,chargeOffset,chargeWindow,chargeDash,chargeDistance,whirl,seal,sealLaunch,launchWindow,leapStart,leapDuration,leapOffset,
  excaliburContact,excaliburRecovery} from './arthur-timing.js'
import {arthurActions} from './assets/arthur-actions.js'
import {effectValue,effectDamage} from './effect-values.js'

const {charge,excalibur}=arthurActions
const whirlPower=arthurActions.whirl.damage
export const whirlDamage=(rank,u)=>effectValue(whirlPower,rank)+whirlPower.attack/10000*u.atk
export const sealBurn=rank=>effectValue(arthurActions.seal.burn,rank)
export const sealRate=rank=>effectValue(excalibur.maxHpPercent,rank)/100
export {chargeWindow,excaliburContact}

const structure=v=>v.kind==='tower'||v.kind==='base'
const gold='#ffdf87'
export const chargeReach=heroSkillStats.attacks[166].empowered.reach/1000
export function chargeCandidate(g,u,e){
  return !g.concealed(e,u.team)&&!(structure(e)&&g.locked(e))
}
export function chargeInRange(g,u){
  return g.enemies(u,chargeReach).some(e=>chargeCandidate(g,u,e))
}
export function excaliburTarget(g,u,aim){
  const spec=shape(u.hero,2)
  const point=aim?{x:u.x+aim.x*reach(spec,aim),y:u.y+aim.y*reach(spec,aim)}:u
  return g.enemies(u,spec.reach).filter(e=>e.hero&&!g.concealed(e,u.team)&&!(e.invulnerable>g.time))
    .sort((a,b)=>dist(a,point)-dist(b,point))[0]
}

export const vanguardBoosted=(u,t)=>u.stun>t||slowed(u,t)
export const vanguardWait=(u,t)=>Math.max(0,(u.vanguardAt??2)-t)
export const vanguardHeal=(u,t)=>(100+Math.round(100*(u.level-1)/14)+.025*(u.bonus?.health||0))*(vanguardBoosted(u,t)?2:1)

export function holyVanguard(g,u){
  if(vanguardWait(u,g.time))return
  u.vanguardAt=(u.vanguardAt??2)+2
  if(u.vanguardAt<=g.time)u.vanguardAt=g.time+2
  restore(g,u,vanguardHeal(u,g.time))
}

export function markedSpeed(g,u){
  const heroes=g.heroes,t=g.time,team=u.team,ux=u.x,uy=u.y
  for(let i=0;i<heroes.length;i++){
    const e=heroes[i],m=e.holyMark
    if(m&&m.until>t&&m.owner.team===team){
      const dx=e.x-ux,dy=e.y-uy
      if(dx*dx+dy*dy<=25)return 1.1
    }
  }
  return 1
}

export function markedHit(g,u,v){
  if(v.hp&&v.holyMark?.owner===u&&v.holyMark.until>g.time)g.hurt(u,v,.01*v.max,true,false,true,'Holy Mark')
}

// Scale the forward part of the APK's Bip001 track to the chosen endpoint.
// The wave grows behind Arthur and stays at the last point he reached.
function beginCharge(g,u,to,end,shot){
  if(dist(u,to)<.001)return
  const wave=g.effect('line',u,u,gold,end-g.time+.12,.7)
  wave.arthur='rush'
  wave.dasher=u
  u.chargeDash={to,end,shot,wave,samples:chargeMotion[u.action]}
}

// Both the spinning shields and lane troops follow the same alternating
// attack track from the predicted windup to the locked endpoint.
export function chargeTrack(u,origin,to,start){
  const sequence=basicAttacks(u.hero.id)
  const action=sequence[nextSwing(u,start,sequence)]
  return {wave:{p:origin,start},to,samples:chargeMotion[action]}
}

export function chargePoint({wave,samples,to},t){
  const {start,p}=wave
  // A charged strike reaches its destination before the sword hits.
  const frame=(samples.length-1)*Math.min(1,(t-start)/chargeDash)
  const i=Math.floor(frame)
  const progress=i===samples.length-1?1:samples[i]+(samples[i+1]-samples[i])*(frame-i)
  return destination(p,{x:p.x+(to.x-p.x)*progress,y:p.y+(to.y-p.y)*progress})
}

export function advanceCharge(g,u){
  const {end,shot,wave}=u.chargeDash
  const t=g.time
  if(!u.hp||u.stun>t||shot&&(shot.done||u.life!==shot.sourceLife||!targetable(shot.v,t,shot.life)||
      g.concealed(shot.v,u.team))){
    if(shot)shot.done=true
    u.chargeDash=null
    return
  }
  Object.assign(u,chargePoint(u.chargeDash,t))
  wave.end.x=u.x
  wave.end.y=u.y
  if(t+1e-8>=end){
    u.walkFrom=end
    u.chargeDash=null
  }
}

export const chargeDamage=u=>effectDamage(charge.damage,u.ranks[0]-1,u.bonus?.attack||0)
export function chargeLanding(u,v){
  const d=dist(u,v)
  if(d<=chargeOffset)return
  const k=chargeOffset/d,landing={x:v.x+(u.x-v.x)*k,y:v.y+(u.y-v.y)*k}
  return open(landing.x,landing.y)?landing:{x:v.x,y:v.y}
}

export function chargeStrike(g,shot){
  const {u,v}=shot
  // The ready buff is spent on press. Keep the chosen strike through
  // contact, including at point blank where there is no dash to record.
  if(u.swingMotion)u.swingMotion.valiant=true
  u.charge=0
  const to=chargeLanding(u,v)
  if(to)beginCharge(g,u,to,shot.meleeAt,shot)
}

export function chargeImpact(g,u,v){
  if(!v.hp||structure(v))return
  if(!(v.indomitable>g.time))disable(g,u,v,g.time+charge.silence/1000*controlDuration(v,g.time),'silence')
  if(v.hero)v.holyMark={owner:u,until:g.time+5}
  g.effect('ring',v,v,gold,.3,2).arthur='impact'
}

export function excaliburLanding(from,center,progress=1){
  const d=dist(from,center)
  const scale=d>leapOffset?progress*(1-leapOffset/d):0
  return destination(from,{x:from.x+(center.x-from.x)*scale,y:from.y+(center.y-from.y)*scale})
}

// Losing sight freezes the impact point for the rest of this leap.
export function tracksExcalibur(g,u,target,at){
  const {lost,life,center}=u.excalibur
  return !lost&&targetable(target,at,life)&&!g.concealed(target,u.team)&&dist(center,target)<=shape(u.hero,2).reach
}

export function swordProgress(age){
  const f=age+1e-8>=excaliburContact?1:Math.max(0,(age-leapStart)/leapDuration)
  return f*f*(3-2*f)
}

export function advanceExcalibur(g,u){
  const leap=u.excalibur
  const {start,from,center,target,land}=leap
  if(!u.hp||u.stun>g.time){
    u.excalibur=null
    u.busy=Math.min(u.busy,g.time)
    return
  }
  // Preserve the last visible landing point if the victim disappears.
  // Neither a new life nor a teleport across the map can redirect the leap.
  if(!leap.lost){
    if(!tracksExcalibur(g,u,target,g.time))
      leap.lost=true
    else {center.x=target.x;center.y=target.y}
  }
  const f=swordProgress(g.time-start)
  const dx=center.x-from.x,dy=center.y-from.y,d=Math.hypot(dx,dy)
  if(d>0){
    u.face={x:dx/d,y:dy/d}
    if(u.castMotion)u.castMotion.yaw=Math.atan2(dx,dy)
  }
  Object.assign(u,excaliburLanding(from,center,f))
  if(f===1){
    u.walkFrom=start+excaliburContact
    u.excalibur=null
    land(!leap.lost,advanceTime(start,excaliburContact))
  }
}

// Each contact track samples the current circle. A new entrant need not
// wait for an earlier victim's repeat timer. Keep one pending scan per field.
function contacts(g,u,center,spec,start,visit,field){
  const victims=new WeakMap(),life=u.life,stride=Math.round(spec.repeat/spec.scan)
  let index=0
  // Keep a single scheduled job even for a long-lived seal. The guide
  // reads the same per-life visits as combat, including blocked burns.
  Object.assign(field,spec,{life,start,stride,next:0,visits:victims})
  if(field.kind==='whirl'){
    // Practice can refresh the skill before an earlier cast finishes.
    const spins=u.whirls??=[]
    spins.push(field)
  }else{
    const times=[]
    for(let i=0;i*spec.scan<spec.duration;i++)times.push(i?impactTime(g.time,start+i*spec.scan-g.time):g.time)
    Object.assign(field,center,{u,show:start,times})
    g.pulseFields.push(field)
  }
  function scan(){
    while(index*spec.scan<spec.duration){
      if(!u.hp||u.life!==life)return
      const age=index*spec.scan,delay=start+age-g.time
      if(delay>1e-8){g.later(u,delay,scan);return}
      const i=index++
      field.next=index
      for(const e of g.enemies(u,spec.radius,center)){
        if(structure(e)||e.invulnerable>g.time)continue
        const last=victims.get(e)
        const count=last?.life===e.life?last.count:0
        if(count&&(count>=spec.limit||i<last.next))continue
        victims.set(e,{life:e.life,count:count+1,next:i+stride})
        visit(e,age,!count)
      }
    }
    if(field.kind==='whirl'&&u.whirls){
      u.whirls=u.whirls.filter(f=>f!==field)
      if(!u.whirls.length)u.whirls=null
    }
  }
  scan.arthur=field
  scan()
}

export function castArthur(g,u,i,{aim,target,v,hit}){
  const t=g.time,rank=u.ranks[i]-1
  if(i===0){
    u.charge=u.valiantUntil=advanceTime(t,chargeWindow)
    // Both trigger actions lack a separate attack lock. Use their short
    // lengths without shortening recovery from an earlier action.
    u.busy=Math.max(u.busy,advanceTime(t,chargePrime))
    if(aim&&!chargeInRange(g,u)){
      const end=advanceTime(t,chargeDash)
      u.busy=Math.max(u.busy,end)
      beginCharge(g,u,dashLanding(u,v,chargeDistance),end)
    }
    return
  }
  if(i===1){
    u.busy=Math.max(u.busy,advanceTime(t,whirlTrigger))
    u.whirlUntil=advanceTime(t,whirl.duration)
    contacts(g,u,u,whirl,t,e=>{
      if(hit(e,1,0,0,false,whirlDamage(rank,u)))markedHit(g,u,e)
    },{kind:'whirl',slot:1,rank})
    return
  }
  u.busy=advanceTime(t,excaliburRecovery)
  const center={x:target.x,y:target.y}
  u.excalibur={start:t,rank,sourceLife:u.life,from:{x:u.x,y:u.y},target,life:target.life,center,land(locked,start){
    const effect=g.effect('seal',center,center,gold,seal.duration,seal.radius)
    effect.arthur='seal'
    effect.owner=u
    effect.start=start
    contacts(g,u,center,seal,start,(e,age,first)=>{
      if(first&&age<launchWindow){
        if(e===target&&locked&&age===0){
          if(!hit(e,1,sealLaunch,0,false,sealRate(rank)*e.max,true))return
          markedHit(g,u,e)
        }else if(!hit(e,1,sealLaunch,0,false,0))return
        markLaunch(e,g.time,sealLaunch)
      }
      if(e.hp&&hit(e,1,0,0,false,sealBurn(rank),true))markedHit(g,u,e)
    },{kind:'seal',slot:2,power:sealBurn(rank)})
  }}
}
