import {spearStride,spearShield,spearShieldTime,spearHeal,spearPower,thrustSlow,thrustTime,cloudSlow,cloudTime} from './ying-stats.js'
import {yingActions} from './assets/ying-actions.js'
import {effectDamage} from './effect-values.js'
import {heroSkillStats} from './assets/hero-skill-stats.js'
import {skillCost} from './skill-mana.js'
import {coversStrike} from './strike-shapes.js'
import {controlDuration} from './boots.js'
import {sampleCharge} from './charge-path.js'
import {advanceTime,tickRate} from './match-clock.js'
import {contact} from './impact-audio.js'
import {basicHit} from './weapons.js'
import {criticalStep,criticalMultiplier} from './attack-limits.js'
import {restore,shieldTotal} from './kits.js'
import {startStar,interruptStar,burnDamage} from './starburn.js'
import {markLaunch} from './control.js'
import {beginSweep,sweepPoint} from './dash-sweep.js'
import {moonslash,chargeLevel,chase,cloudProgress,cloudSplit,cloudStrips,sweep,spin,sweepArea,inStrip,wildfireSweep,peaceTiming,thrustTiming,fireTiming} from './ying-timing.js'

export const spearDamage=(rank,bonus)=>effectDamage(yingActions.stats.basic,rank,bonus)
export const starDamage=(rank,bonus)=>effectDamage(yingActions.stats.star,rank,bonus)

function spear(g,style,start,end,duration,radius){
  return Object.assign(g.effect('spear',start,end,'#ff9842',duration,radius),{style})
}
const ahead=(p,v,d)=>({x:p.x+v.x*d,y:p.y+v.y*d})

export const spearCount=(u,t)=>u.willUntil>t?u.stacks:0
// A4's aiming distance exceeds its close spinning box. Only include
// enemies that the spin can actually reach when acquiring a target.
const [spinAim,thrustAim,fireAim]=heroSkillStats.attacks[538].forms.map(f=>f.aim/1000)
export const spearForms=[
  null,
  {name:'Peacemaker',reach:Math.min(spinAim,peaceTiming.hi),...peaceTiming,action:'Spell4_Run',clip:'Spell4_Idle'},
  {name:'Devastation',reach:Math.min(thrustAim,thrustTiming.hi),...thrustTiming,action:'Spell5',clip:'Spell5',exit:'Spell5_Idle01'},
  {name:'Wildfire',reach:fireAim,...fireTiming,action:'Spell6',clip:'Spell6',exit:'Spell6_1'}
]
export const spearContact=(n,j)=>spearForms[n].hits[j]
export {chargeLevel}
export const cloudReach=(u,t)=>chase.distance+(chase.full-chase.distance)*chargeLevel(u,t)
export function beginCharge(g,u,start=null){
  const t=g.time
  if(!u.hp||u.sweepDash||u.moonUntil>t||u.stun>t||u.silence>t||u.star?.returnAt>t||!u.ranks[1]||u.cd[1]>t||u.mana<skillCost(u,1))return
  u.chargingAt=start??t
  if(start==null||!u.cloudStep){
    const running=!!u.moving
    u.cloudStep={intro:running,running,at:t,from:running?1:0}
    u.cloudPath=null
    sampleCharge(g,u)
  }
  u.recall=0
}
export function gainWill(u,t){
  u.stacks=Math.min(3,spearCount(u,t)+1)
  u.willUntil=advanceTime(t,5)
}

export {spearShield,spearHeal,spearPower}
export const spearHits=spearForms.map(form=>form?.hits.length??0)

// Each spear pass has its own contact window. Share the live set of
// bodies already struck so the defense preview cannot count one twice.
const flurries=new WeakMap()
export function pendingFlurry(u,t){
  const f=flurries.get(u)
  if(f&&u.life===f.life&&f.uninterrupted()&&t<f.end)return f
}

export function spearAttack(g,u,target,speed){
  const t=g.time,n=spearCount(u,t),v=u.face
  u.stacks=0
  for(const i of [0,1])u.cd[i]=Math.max(t,advanceTime(u.cd[i],-1.5))
  const form=spearForms[n]
  u.busy=t+form.duration/speed
  u.action=form.action
  g.cue(u,'538-spear'+n)
  spearStride(u,n,t)
  if(n===1){
    u.shield=Math.max(u.shield,spearShield(u))
    u.shieldUntil=Math.max(u.shieldUntil,advanceTime(t,spearShieldTime))
  }
  const roll=u.weaponRoll
  const uninterrupted=()=>u.hp&&!(u.stun>g.time)&&u.attackAt===t&&u.action===form.action
  const windows=[]
  if(n<3)flurries.set(u,{life:u.life,v,n,form,uninterrupted,windows,free:!target,
    end:t+(form.hits.at(-1)+form.active.at(-1))/speed})
  for(const [j,at] of form.hits.entries()){
    let healed=false
    function strike(e){
      const {critical,charge}=criticalStep(u,e)
      u.critCharge=charge
      const damage=spearPower(u,e,n,j)*(critical?criticalMultiplier(u):1)
      const hp=e.hp,shield=shieldTotal(e,g.time)
      const dealt=basicHit(g,u,e,roll,damage,false,false,false,'Basic attack',critical)
      if(e.hp<hp||shieldTotal(e,g.time)<shield){
        if(critical&&u.ripper&&u.hp)u.stormStrike=g.time+3.5
        if(n===2&&j===2&&e.hp&&!building(e)&&!(e.indomitable>g.time))
          e.thrustUntil=advanceTime(g.time,thrustTime*controlDuration(e,g.time))
        if(n>1)contact(g,e,'538-spear'+n+'-hit')
      }
      if(n===2&&!healed&&dealt>0&&e.kind!=='tower'&&e.kind!=='base'){
        restore(g,u,spearHeal(u,j))
        healed=true
      }
    }
    if(n===3){
      queueWildfire(g,u,v,form,at/speed,target,strike,uninterrupted)
      continue
    }
    const pass={at:t+at/speed,end:t+(at+form.active[j])/speed,seen:new Set()}
    windows.push(pass)
    windowHit(g,u,at/speed,form.active[j]/speed,opening=>{
      if(!uninterrupted()){pass.end=g.time;return}
      if(opening){
        if(n===1)spear(g,'spin',u,u,.18,form.reach)
        else spear(g,'thrust',u,ahead(u,v,form.reach),.2,form.width)
      }
      return inStrip(g,u,u,v,form)
    },strike,target,pass.seen)
  }
}

const building=e=>e.kind==='base'||e.kind==='tower'

// Keep one source on the queued job through windup and flight. After
// launch, movement and interruption cannot move or cancel the wave.
function queueWildfire(g,u,v,form,delay,target,strike,uninterrupted){
  const fire={v,form,free:!target,roll:u.weaponRoll,launch:g.time+delay,uninterrupted,seen:new Set(),previous:0}
  function advance(){
    if(!fire.origin){
      if(!uninterrupted())return
      const origin=fire.origin={x:u.x,y:u.y}
      const wave=spear(g,'wildfire',origin,ahead(origin,v,form.reach),.4,form.width)
      Object.assign(wave,{start:fire.launch,speed:form.speed,front:form.hi})
    }
    const area=wildfireSweep(fire,g.time)
    for(const e of inStrip(g,u,fire.origin,v,area)){
      if(fire.seen.has(e)||building(e)&&e!==target)continue
      fire.seen.add(e)
      strike(e)
    }
    fire.previous=area.travel
    if(area.hi<form.reach-1e-8)g.later(u,0,advance)
  }
  advance.wildfire=fire
  g.later(u,delay,advance)
}

// Each APK contact window accepts new entrants, but only once per hit.
// Zero-delay jobs run on the next combat tick and expire with the caster's life.
function windowHit(g,u,at,active,targets,hit,target,seen=new Set()){
  const end=g.time+at+active
  let opened=false
  function check(){
    if(!u.hp||opened&&g.time+1e-8>=end)return
    const foes=targets(!opened)
    if(!foes)return
    opened=true
    for(const e of foes){
      if(seen.has(e)||building(e)&&e!==target)continue
      seen.add(e)
      hit(e)
      if(!u.hp)return
    }
    if(g.time+1e-8<end)g.later(u,0,check)
  }
  g.later(u,at,check)
  return check
}

export function castYing(g,u,i,{start,v,hit,repeat}){
  const t=g.time,rank=u.ranks[i]-1,bonus=u.bonus?.attack||0
  u.yingCast={start:t,yaw:Math.atan2(v.x,v.y)}
  gainWill(u,t)
  const damage=spearDamage(rank,bonus)
  if(i===0){
    u.busy=t+moonslash.recovery
    const field={kind:'moonslash',origin:start,v,power:damage}
    for(const [j,at] of moonslash.hits.entries()){
      const seen=new Set()
      const check=windowHit(g,u,at,moonslash.active[j],opening=>{
        if(opening)spear(g,'cut',start,ahead(start,v,moonslash.hi),.24,moonslash.width)
        return inStrip(g,u,start,v,moonslash)
      },e=>{
        if(hit(e,0,j?0:moonslash.launch,0,false,damage)&&!j)markLaunch(e,g.time,moonslash.launch)
      },null,seen)
      check.field=field
      check.cut={seen,first:!j,until:t+at+moonslash.active[j]}
    }
    return
  }
  if(i===1)return cloudchaser(g,u,start,v,hit,damage,rank)
  const main=starDamage(rank,bonus)
  if(!repeat)return startStar(g,u,start,v,hit,main)
  roaringSun(g,u,start,v,hit,main,rank,bonus)
}

// The landing can slide along terrain. Both strips use the resulting
// heading, including the wider slash that stays behind after landing.
export function cloudSweep(start,to,v,damage,strength,rank){
  const length=Math.hypot(to.x-start.x,to.y-start.y)
  const dir=length?{x:(to.x-start.x)/length,y:(to.y-start.y)/length}:v
  return {length,v:dir,split:cloudSplit(length),previous:0,progress:cloudProgress,
    power:damage*(1+strength),slow:cloudSlow(rank)}
}

// A queued follow-up can start while the final slash is still live.
export function activeCloud(u){
  const d=u.cloudStrike
  if(d&&d.life===u.life&&(d===u.sweepDash?d.action===u.action:u.walkFrom===d.end))return d
}

// The transition from trail to slash can produce two boxes on one
// tick. Test both against the same pre-walk position and hit only once.
export function cloudFrames(t,d,stun,wait=0){
  const frames=[],start=d.wave.start,end=start+chase.active,landed=t>=d.end-1e-8
  let previous=d.previous
  for(let n=wait+1;;n++){
    const at=advanceTime(t,n/tickRate)
    if(stun>at||at>=end-1e-8)break
    const point=landed?d.wave.end:sweepPoint(d,at)
    const {travel,trail,slash}=cloudStrips(d,previous,point,at-start)
    if(trail)frames.push({at,n,point,...trail})
    if(slash)frames.push({at,n,point,...slash})
    previous=travel
  }
  return frames
}

function cloudchaser(g,u,start,v,hit,damage,rank){
  const t=g.time
  const strength=chargeLevel(u,t),distance=cloudReach(u,t)
  u.chargingAt=null
  u.action='Spell2_2'
  u.busy=t+chase.recovery
  const wave=spear(g,'rush',start,start,chase.active,chase.trail.width)
  beginSweep(u,wave,v,distance,chase.travel)
  const dash=u.sweepDash
  Object.assign(dash,cloudSweep(start,dash.to,v,damage,strength,rank))
  const {seen,v:dir}=dash
  const strike=e=>{
    if(seen.has(e)||building(e))return
    seen.add(e)
    if(hit(e,0,0,0,false,dash.power)&&!(e.indomitable>g.time)){
      e.featherSlow=advanceTime(g.time,cloudTime*controlDuration(e,g.time))
      e.featherRate=dash.slow
    }
  }
  u.cloudStrike=dash
  function check(){
    const age=g.time-t
    if(!u.hp||u.stun>g.time||age>=chase.active-1e-8||u.sweepDash!==dash&&u.walkFrom!==dash.end){
      if(u.cloudStrike===dash)u.cloudStrike=null
      return
    }
    const {travel,trail,slash}=cloudStrips(dash,dash.previous,wave.end,age)
    if(trail)for(const e of inStrip(g,u,start,dir,trail))strike(e)
    if(slash){
      if(!dash.slashed){
        dash.slashed=true
        spear(g,'cut',wave.end,ahead(wave.end,dir,chase.slash.hi),.25,chase.slash.width)
      }
      for(const e of inStrip(g,u,start,dir,slash))strike(e)
    }
    dash.previous=travel
    if(age+1e-8<chase.active)g.later(u,0,check)
  }
  check.cloud=dash
  g.later(u,0,check)
}

function roaringSun(g,u,start,v,hit,main,rank,bonus){
  const t=g.time
  const circle=u.star.returnAt>t+1e-8
  if(circle){
    interruptStar(u,t)
    start.x=u.x;start.y=u.y
  }else u.star=null
  const cast=circle?spin:sweep,{radius}=cast
  u.action=circle?'Spell3_3':'Spell3_2'
  u.busy=t+cast.recovery
  const end=circle?start:ahead(start,v,radius)
  const targets=()=>g.enemies(u,radius+1e-8,start).filter(e=>circle||coversStrike(sweepArea,start,v,e))
  g.later(u,cast.hit,()=>spear(g,circle?'spin':'cut',start,end,.3,radius))
  const power=circle?main*2/3:main
  const field={kind:'spearFire',origin:start,end,v,circle,radius,cos:circle?-1:sweepArea.cos,
    power,burn:burnDamage(rank,bonus),until:t+cast.hit+cast.active,seen:new Set()}
  const check=windowHit(g,u,cast.hit,cast.active,targets,e=>hit(e,0,0,0,false,power),null,field.seen)
  check.field=field
  const light=()=>{
    field.lit=true
    const fire=spear(g,'burn',start,end,cast.duration,radius)
    Object.assign(fire,{owner:u,life:u.life,start:t+cast.launch,fan:!circle})
  }
  if(cast.launch)g.later(u,cast.launch,light)
  else light()
  function burn(){
    for(const e of targets()){
      if(!building(e))g.hurt(u,e,field.burn,true,false,false,'Spear burn')
    }
  }
  burn.field=field
  burn.spearBurn=true
  for(const at of cast.burns)g.later(u,at,burn)
}
