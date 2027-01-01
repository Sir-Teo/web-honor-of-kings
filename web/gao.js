import {heroSkillStats} from './assets/hero-skill-stats.js'
import {slingBurst} from './contact-control.js'
import {controlDuration} from './boots.js'
import {advanceTime} from './match-clock.js'
import {effectDamage,effectValue,healthValue} from './effect-values.js'
import {gaoActions} from './assets/gao-actions.js'
import {gaoRecovery,splitStart,splitSelect,splitRadius,slingRelease,strikeLaunch,strikeTravel,
  slingAlong,strikePoint,strikeRetreat,strikeReach,strikeActive,strikeBox,strikeStep,advanceCursor} from './gao-motion.js'
import {piercingTargets} from './strike-shapes.js'
import {contactField} from './contact-field.js'
import {castPoint,open} from './nav.js'
import {targetable,enemyDistance} from './targeting.js'
import {shadowLaunch,seekShadow,shadowPose} from './double-motion.js'
import {contactOrder,daggerSpeed} from './projectiles.js'
import {destination} from './lu-bu.js'
import {shape} from './aim.js'
import {prepareShot,releaseShot,launchPoint} from './global-shot.js'
import {slingOrigin} from './assets/shot-origins.js'

export {slingRelease}

// Place the grip between the palms at release. Once clear of the caster,
// the leading tip follows the collision line. Old replays start on that line.
export function slingPoint(p,tip){
  const {x,y,v,origin}=p
  const distance=origin?(x-origin.x)*v.x+(y-origin.y)*v.y:4
  const grip=launchPoint({x,y,dx:v.x,dy:v.y},slingOrigin,1.15,distance)
  const offset=(tip-(p.front??0))*Math.min(1,distance/4)
  return {x:grip.x-v.x*offset,y:grip.y-v.y*offset,height:grip.height}
}

const {sling,split,strike}=gaoActions
const damageRows=[split.damage,sling.damage,strike.damage]
export const shadowDamage=(rank,attack,i)=>effectDamage(damageRows[i],rank,attack)
export const slingHeal=(u,rank)=>healthValue(sling.heal,rank,u)
export const slingBase=rank=>effectValue(sling.burst,rank)
export const slingRate=attack=>(sling.burst.missing+sling.burst.perAttack*attack)/10000
export const slingStun=sling.stun/1000,slingDuration=sling.duration/1000
const slowTime=sling.slow.duration/1000,slowStep=sling.slow.interval/1000
// Resistance cuts the deadline. Keep the opening slow at full strength
// and use elapsed time for the subsequent half-second reductions.
export function slingSlow(u,t){
  if(!(u.daggerSlow>t))return 0
  const elapsed=t-(u.daggerSlowAt??u.daggerSlow-slowTime)
  const step=Math.max(0,Math.floor(elapsed/slowStep+1e-8))
  return Math.max(0,1-step*slowStep/slowTime)*sling.slow.base/10000
}

export const shadowRank=u=>1+u.ranks[2]
const shadowSkill=heroSkillStats.heroes[153][3]
export const shadowBase=shadowSkill.cooldown/1000
export const shadowCooldown=u=>shadowBase+shadowSkill.change*(shadowRank(u)-1)/1000
const stealth=gaoActions.stealth
export const shadowRadius=stealth.detection/1000,shadowDelay=stealth.drain/1000
export const shadowFade=stealth.fade/1000,shadowBoost=stealth.exitBoost/1000
const shadowRefill=stealth.refill/1000

// Store the spent portion in seconds of detection. The two clocks run
// at different rates. Preserve the fraction across every transition.
function shadowCost(u,t){
  const spent=u.shadowSpent||0
  if(u.detected)return spent+Math.max(0,t-u.detected)
  if(!u.shadowRefill)return spent
  return Math.max(0,spent-Math.max(0,t-u.shadowRefill)*shadowDelay/shadowRefill)
}

export function shadowBreakAt(u){
  return u.detected?advanceTime(u.detected,shadowDelay-(u.shadowSpent||0)):Infinity
}

export function shadowRemaining(u,t){
  if(!u.hp||!(u.hiddenUntil>t))return 0
  return Math.min(Math.max(0,shadowDelay-shadowCost(u,t)),u.hiddenUntil-t)
}

export function resetDetection(u){
  u.detected=u.shadowSpent=u.shadowRefill=0
}

export function advanceShadow(g,u){
  const t=g.time
  if(u.fade&&t+1e-8>=u.fade){
    resetDetection(u)
    u.fade=0
    u.hiddenUntil=advanceTime(t,stealth.duration/1000)
    u.fadeSpeed=advanceTime(t,stealth.entryBoost/1000)
  }
  if(!u.hiddenUntil)return
  if(t+1e-8>=u.hiddenUntil||t+1e-8>=shadowBreakAt(u))return g.reveal(u)
  const near=g.enemies(u,shadowRadius).some(e=>e.hero)
  if(near&&!u.detected){
    u.shadowSpent=shadowCost(u,t)
    u.shadowRefill=0
    u.detected=t
  }else if(!near&&u.detected){
    u.shadowSpent=shadowCost(u,t)
    u.detected=0
    u.shadowRefill=advanceTime(t,stealth.pause/1000)
  }else if(u.shadowRefill&&shadowCost(u,t)<=1e-8)resetDetection(u)
}

export function strikePath(start,v,reach){
  const end=destination(start,castPoint(start,v,reach))
  const dx=end.x-start.x,dy=end.y-start.y,left=Math.hypot(dx,dy)
  return {end,left,v:left?{x:dx/left,y:dy/left}:v,origin:{x:start.x,y:start.y}}
}

// Keep the landing marker on the final position while the damage guide
// starts at the actual retreat point. Either endpoint may hit terrain.
export function strikeRoute(start,v){
  const landing=strikePath(start,v,strikeReach)
  const origin=destination(start,castPoint(start,v,-strikeRetreat))
  const dx=landing.end.x-origin.x,dy=landing.end.y-origin.y,left=Math.hypot(dx,dy)
  const sweep={origin,end:landing.end,left,v:left?{x:dx/left,y:dy/left}:v}
  return {...landing,distance:strikeReach,sweep}
}

// The warning, player preview and live movement all start scanning
// from the actual retreat point, even on a clipped route.
export function strikeCast(u,path,at,power){
  const {width,front}=shape(u.hero,2),launch=at+strikeLaunch
  const {sweep,origin:start}=path
  return {...sweep,...sweep.origin,u,start,life:u.life,width,front,power,
    launch,finish:launch+strikeTravel,until:launch+strikeActive}
}

const splitUnit=e=>e.kind!=='tower'&&e.kind!=='base'

// Match contactField's tolerance on the circular boundary. A projected
// observer is tested at the center here, then at the actual Flash point
// by the danger guide.
export function splitTargets(g,u,origin,at,observer){
  return g.units.filter(e=>splitUnit(e)&&
    enemyDistance(u,e,origin,splitRadius+1e-8,at,e===observer?origin:e)>=0)
}

// Preserve spawn order on ties. Only combat may sample the fallback
// when there is no hero, so drawing a preview never advances the RNG.
export function splitHero(list,health){
  let first,lowest=Infinity
  for(const e of list)if(e.hero){
    const hp=health?health(e):e.hp
    if(hp>0&&hp<lowest){first=e;lowest=hp}
  }
  return first
}

export function splitFields(center,t,power,face){
  const until=t+splitStart+gaoActions.split.active/1000
  const selectionEnd=t+splitSelect+gaoActions.split.window/1000
  const field={kind:'split',center,power,until,seen:new Set()}
  const shadow={kind:'shadow',field,face,select:t+splitSelect,until:selectionEnd}
  return {field,shadow}
}

export function castGao(g,u,i,{start,v,hit}){
  const rank=u.ranks[i]-1,attack=u.bonus?.attack||0
  const damage=shadowDamage(rank,attack,i)
  const strike=e=>!(e.immune>g.time)&&hit(e,1,0,0,false,damage)
  const t=g.time
  u.busy=advanceTime(t,gaoRecovery[i])
  if(!i){
    const {field,shadow}=splitFields(start,t,damage,v.x||v.y?v:u.face)
    const ring=g.effect('ring',u,u,'#84bcff',.5,splitRadius)
    ring.gao='split'
    ring.yaw=Math.atan2(shadow.face.x,shadow.face.y)
    const {until}=field,{until:selectionEnd}=shadow
    const open=()=>contactField(g,u,start,splitRadius,until,splitUnit,strike,field)
    open.field=field
    g.later(u,splitStart,open)
    function retry(){
      if(g.time+1e-8<selectionEnd)select(g.time)
    }
    function select(at){
      const list=splitTargets(g,u,start,g.time)
      const target=splitHero(list)||g.sample(list)
      if(!target){
        shadow.select=null
        if(g.time<selectionEnd)g.later(u,0,retry)
        return
      }
      const flight=shadow.flight=shadowLaunch(start,shadow.face,at)
      shadow.target=target
      shadow.life=target.life
      function follow(){
        if(!target.hp||target.retired||target.life!==shadow.life||u.retired){
          if(u.double?.start===at)u.double=null
          return
        }
        const reached=seekShadow(flight,target,g.time)
        u.double=shadowPose(flight,target,reached)
        if(reached){
          if(targetable(target,g.time,shadow.life))strike(target)
        }else if(g.time<flight.end)g.later(u,0,follow)
        else u.double=null
      }
      follow.field=shadow
      follow()
    }
    const choose=()=>select(shadow.select)
    choose.field=retry.field=shadow
    g.later(u,splitSelect,choose)
    return
  }
  if(i===1){
    const {reach,width,front}=shape(u.hero,i)
    const path={...start,u,v,width,front,seen:new Set(),strike,left:reach}
    const mark={owner:u,life:u.life,heal:slingHeal(u,rank),base:slingBase(rank),rate:slingRate(attack)}
    g.daggers.push(prepareShot(g,{...path,mark,damage},slingRelease))
    return
  }
  u.strike={...strikeCast(u,strikeRoute(start,v),t,damage),strike,seen:new Set()}
  u.action='Spell3_1'
}

// Even an invulnerable hero stops the dagger. Only the mark and damage
// are conditional on a successful strike.
export function slingContact(g,p,hidden){
  let first,distance=Infinity
  for(const e of g.heroes){
    if(e.team===p.u.team||hidden?.has(e)||!targetable(e,g.time)||p.seen?.has(e))continue
    const d=slingAlong(p,e)
    if(contactOrder(d,distance)<0){first=e;distance=d}
  }
  distance=Math.max(0,distance-(p.front||0))
  if(distance<=p.left+1e-8)return {first,distance}
}

export function slingFrame(g,p,elapsed,hidden){
  const step=Math.min(p.left,elapsed*daggerSpeed,slingContact(g,p,hidden)?.distance??Infinity)
  p.x+=p.v.x*step
  p.y+=p.v.y*step
}

// Sweep each travelled segment in order so minions in front of a hero
// are marked even when the dagger crosses several units in one frame.
function sweep(g,p,length){
  const {v,width,u}=p
  const along=e=>slingAlong(p,e)
  const targets=p.mark?g.enemies(u,Math.hypot(length+p.front,width)+1e-8,p).filter(e=>!p.seen.has(e)&&
    e.kind!=='tower'&&e.kind!=='base'&&along(e)<=length+p.front+1e-8).sort((a,b)=>contactOrder(along(a),along(b))):
    piercingTargets(g,u,p,v,strikeBox(p,length),p.seen,true)
  for(const e of targets){
    p.seen.add(e)
    if(p.strike(e)&&e.hp&&p.mark){
      e.dagger={...p.mark,until:advanceTime(g.time,slingDuration)}
      if(!(e.indomitable>g.time)){
        e.daggerSlowAt=g.time
        e.daggerSlow=advanceTime(g.time,slowTime*controlDuration(e,g.time))
      }
    }
    if(p.mark&&e.hero)return false
  }
  advanceCursor(p,length)
  return p.left>1e-7
}

export function advanceDaggers(g,dt){
  if(g.daggers.length)g.daggers=g.daggers.filter(p=>{
    let elapsed=dt
    if(p.drawing){
      elapsed=releaseShot(g,p,dt)
      if(elapsed===null)return false
      if(p.drawing)return true
      p.origin={x:p.x,y:p.y}
    }
    return sweep(g,p,Math.min(p.left,daggerSpeed*elapsed))
  })
}

export function advanceGao(g,dt){
  for(const e of g.units){
    const mark=e.dagger
    if(!mark||mark.until>g.time)continue
    e.dagger=null
    if(e.hp)g.hurt(mark.owner,e,slingBurst(mark,e.max,e.hp),false,false,false,'Sling')
  }
  advanceDaggers(g,dt)
  for(const u of g.heroes){
    const p=u.strike
    if(!p)continue
    if(!u.hp||u.stun>g.time){
      if(!open(u.x,u.y))Object.assign(u,p.safe??p.start)
      u.strike=null
      continue
    }
    const point=strikePoint(p,g.time)
    u.x=point.x;u.y=point.y
    if(open(u.x,u.y))p.safe={x:u.x,y:u.y}
    if(g.time+1e-8<p.launch)continue
    u.action='Spell3_2'
    sweep(g,p,strikeStep(p,u))
    if(g.time+1e-8<p.finish)continue
    p.x=u.x=p.end.x;p.y=u.y=p.end.y
    g.effect('strike',p.origin,p,'#84bcff',.5,p.width).gao='strike'
    u.walkFrom=p.finish
    u.strike=null
    const {until}=p
    function tail(){
      if(g.time+1e-8>=until)return
      sweep(g,p,0)
      g.later(u,0,tail)
    }
    tail.field={kind:'gao',strike:p}
    if(g.time<until)g.later(u,0,tail)
  }
}

export const shadowInfo='Fade for 1.5s, then hide for 30s. Gain 15–30% movement speed on entry and 30–60% attack speed on exit. Both bonuses last 5s and scale with your level. Enemies see a warning as you approach. Stealth ends on attack, cast or an empty meter. Nearby heroes drain it in 3s. Outside the ring it pauses for 0.3s, then refills over 8s.'
