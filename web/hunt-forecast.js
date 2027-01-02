import {fork} from './unit.js'
import {capeRadius} from './blazing-cape.js'
import {rocketBonus} from './luban.js'
import {huntContacts,stationaryCamp,uncertainBasic} from './hunt-fields.js'
import {captivate,repeatHeart} from './daji.js'
import {freezeDuration,freezePrison} from './zhaojun.js'
import {slingBurst} from './contact-control.js'
import {controlDuration} from './boots.js'
import {advanceHit,shroudGuardEnd} from './wukong.js'
import {huntPower,huntTick,startHunt} from './hunting.js'
import {burnTick,crimsonHit} from './crimson.js'
import {basicReady} from './attack-speed.js'
import {directionalAttack} from './targeting.js'
import {lanePunch,laneSwing} from './lane-swings.js'
import {steerBefore,steering} from './ground-steering.js'
import {homingWait} from './projectiles.js'
import {inSight} from './vision.js'
import {bossMultiplier} from './river-rewards.js'
import {phaseOf} from './river-clock.js'
import {adjustedDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {commonSkills,frozenBonus,smiteThreshold} from './common.js'
import {advanceTime,impactTime,impactCountdown,tickRate} from './match-clock.js'
import {leashRemaining,targetMargin,fighting} from './jungle.js'
import {dist} from './kits.js'

// Read missing health after earlier contacts, including Hunter ticks.
const contactPower=(hit,v)=>hit.mark?slingBurst(hit.mark,v.max,v.hp):hit.wildfire?hit.wildfire(v.hp):hit.power

function damage(g,u,v,power,at,hp,magic,pure,secondary,point){
  if(v.invulnerable>at||!magic&&!pure&&v.immune>at)return 0
  const raw=power*bossMultiplier(u,v,at)
  if(pure)return raw+frozenBonus(u,v,at)
  const scene={time:at,paths:g.paths}
  const hit=adjustedDamage(scene,u,v,raw,hp,undefined,point)+frozenBonus(u,v,at)
  return hit*defenseMultiplier(u,v,at,magic,secondary)
}

// Heroes act before the camp update. An already due Hunter tick will
// resolve later on this very step. Keep the spell in an uncontested camp.
export function hunterFinishes(g,u,v){
  const h=v.hunters?.get(u)
  if(!h||h.life!==v.life||!h.left||u.retired||!v.hp||v.returning||v.search||v.boss||v.sideObjective||
     h.next>g.time+.5+1e-8||g.damageBlocked(v,!h.magic)||g.concealed(v,u.team))return false
  const due=h.next<=g.time+1e-8?g.time:impactTime(g.time,h.next-g.time)
  // Heroes act before a monster can switch off a fleeing rival. Check
  // whether our own recent hit can keep this camp engaged until impact.
  if(leashRemaining(v)<1&&(!fighting(v,u,due)||u.untargetableUntil>g.time||
    leashRemaining(v,u)<1||v.holdsGround&&dist(u,v)>v.range))return false
  if(damage(g,u,v,huntPower(u,v,h),due,v.hp,h.magic,false,true)<v.hp)return false
  return uncontested(g,u,v,due)
}

function uncontested(g,u,v,due){
  // An opposing mark still contests this visible camp after its owner
  // leaves. Only check the mark's timing, never the opponent's build.
  if(v.hunters)for(const [owner,rival] of v.hunters){
    if(owner.team!==u.team&&!owner.retired&&rival.life===v.life&&rival.left&&rival.next<=due+1e-8)return false
  }
  return !g.heroes.some(e=>e.team!==u.team&&e.hp&&dist(e,v)<=12&&!g.concealed(e,u.team))
}

// Save Smite only for our own committed finish on a safe ordinary camp.
// A teammate's spell, a future random scan or a chain of several hits is
// never enough to make the bot give up a secure.
export function campFinishes(g,u,v){
  if(hunterFinishes(g,u,v))return true
  if(v.boss||v.sideObjective||!v.hp||v.returning||v.aggro!==u||leashRemaining(v)<1||
    u.retired||g.concealed(v,u.team)||g.damageBlocked(v,false)||v.shroud>g.time)return false
  for(const h of huntContacts(g,u,v,advanceTime(g.time,.5))){
    if(!h.echo&&!h.orb&&!h.fanReturn&&!h.conditional&&h.u===u&&
       damage(g,u,v,h.minimum??contactPower(h,v),h.at,v.hp,h.magic,false,h.secondary,h.point)>=v.hp)
      return uncontested(g,u,v,h.at)
  }
  return false
}

// Devara's bolts follow the same private path as the wave and bounces.
// Other homing basics require a stationary target.
function incoming(g,u,v,horizon,shots,contacts){
  if(!stationaryCamp(g,u,v))return
  // Only the live HUD follows interruptible attacks. The locked body
  // may be a rival in the pit or a soldier moving through the swing.
  function swing(s,seq){
    if(s.v!==v&&s.v.buff&&!stationaryCamp(g,u,s.v))return
    laneSwing(g,v,s,hit=>{
      if(s.expires<hit.at-1e-8)return
      shots.push({at:hit.at,s,seq,swing:hit})
    })
  }
  for(const [seq,s] of g.shots.entries()){
    if(s.thunder||s.done||!s.v||s.life!==s.v.life||s.launch||s.yuBolt)continue
    const a=s.u
    if(!a.hero||a.team!==u.team||a.retired)continue
    if(s.meleeAt!=null){swing(s,seq);continue}
    if(s.v!==v||s.handX==null||!(s.speed>0)||!inSight(g,s,u.team,u))continue
    const at=impactTime(g.time,homingWait(s,g.time))
    if(s.expires<at-1e-8)continue
    shots.push({at,s,seq})
  }
  // Kaizer appends his empowered attack in hero order on landing,
  // after all swings and missiles that are already in flight.
  for(const [i,a] of g.heroes.entries()){
    if(a.team!==u.team||a.retired||!a.hp)continue
    const dash=a.tempestDash
    if(dash?.shot?.v&&dash.life===a.life&&a.action==='Spell2_1')
      swing(dash.shot,g.shots.length+i)
    // A close punch never creates a thunder bolt or wave. It lands
    // after Gao and before queued spells, in hero order with Brand.
    const p=a.thunderWindup
    if(!p?.melee||!p.v||p.roll&&!p.roll.used||p.v.buff&&!stationaryCamp(g,u,p.v))continue
    lanePunch(g,v,a,hit=>{
      if(hit.at>horizon||a.fury>hit.at)return
      const index=contacts.findIndex(c=>{
        if(c.at!==hit.at)return c.at>hit.at
        if(c.star||c.mark||c.sling||c.name==='Strike'&&c.order==null)return false
        return !c.melee&&(!(c.brand||c.sweep)||g.heroes.indexOf(c.u)>i)
      })
      contacts.splice(index<0?contacts.length:index,0,{...hit,basic:!hit.magic,name:'Punch'})
    })
  }
}

// A second finger holding Attack can still retreat while aiming Smite.
// Don't promise a walk through a fresh attack windup or an auto-chase.
function smiteWalk(g,u,at){
  if(!steering(g,u,true))return false
  const {attack,aiming,preview}=g.input
  if(!attack||!basicReady(u,at))return true
  if(!aiming&&!preview&&g.settings.chaseWhenMove)return false
  return !directionalAttack(g,g.attackReach())?.target
}

// Match.tick resolves spells, swings and shots, Hunter pulses, then Crimson.
// Copy just the timers a contact can refresh. All damage and visibility
// decisions still use the real actors, without consuming any live effects.
function opening(g,u,v,lethal){
  const t=g.time
  const end=v===g.sprite?600:v.boss&&!v.training?phaseOf(v).until??Infinity:Infinity
  if(!v.boss&&!v.sideObjective&&(v.search||leashRemaining(v)<0))return
  if(v.boss&&(!v.aggro||g.concealed(v.aggro,u.team)||!v.aggro.hp||targetMargin(v)<0))return
  const horizon=advanceTime(t,lethal ? .5 : 2)
  const shots=[],contacts=huntContacts(g,u,v,horizon,shots)
  incoming(g,u,v,horizon,shots,contacts)
  for(let i=shots.length-1;i>=0;i--){
    const {s,at}=shots[i]
    if(s&&!s.secondary&&uncertainBasic(s,at))shots.splice(i,1)
  }
  // Cleave is appended by a queued scan, behind earlier homing shots.
  for(let i=contacts.length-1;i>=0;i--)if(contacts[i].cleave){
    const [hit]=contacts.splice(i,1)
    shots.push({...hit,seq:g.shots.length+g.heroes.length+hit.order})
  }
  // A pulse can lower the Smite threshold after shots, but its wearer
  // can walk away, so do not count it as a guaranteed camp finish.
  for(let i=contacts.length-1;i>=0;i--)if(contacts[i].cape){
    const [hit]=contacts.splice(i,1)
    shots.push({...hit,seq:Infinity})
  }
  shots.sort((a,b)=>a.at-b.at||a.seq-b.seq)
  let volleys
  let bond=!lethal&&v.boss&&u.primalUntil>t?u.primalUntil:Infinity
  if(!contacts.length&&!shots.length&&!v.hunters&&!v.burn&&bond>horizon)return
  const allied=a=>a.team===u.team&&!a.retired
  const target=Object.assign(fork(v),{hp:v.hp,hunters:new Map(),burn:null})
  if(v.hunters)for(const [owner,h] of v.hunters){
    if(allied(owner)&&h.life===v.life&&h.left)target.hunters.set(owner,{...h})
  }
  if(v.burn?.left&&allied(v.burn.owner))target.burn={...v.burn}
  const scene={time:t,hurt(owner,_,power,magic,pure,secondary,_source,point){
    if(target.hp<=0)return
    target.aggro=owner
    target.hp=Math.max(0,target.hp-damage(g,owner,target,power,scene.time,target.hp,magic,pure,secondary,point))
  }}
  for(;;){
    let next=Math.min(contacts[0]?.at??Infinity,shots[0]?.at??Infinity,target.burn?.next??Infinity,bond)
    if(target.hunters)for(const h of target.hunters.values())next=Math.min(next,h.next)
    if(next>horizon+1e-8)return
    const at=scene.time=impactTime(t,next-t)
    if(at>=end||at>horizon)return
    // Unlike periodic effects, bossMultiplier compares its deadline strictly.
    if(bond<=at)bond=Infinity
    else if(bond<=at+1e-8)bond=advanceTime(at,1/tickRate)
    let displaced=false,reset=false
    let threshold=smiteThreshold(u,target,at)
    let reason=target.hp<=threshold?'Bond ends':undefined
    while(contacts[0]?.at<=at+1e-8){
      const hit=contacts.shift(),{u:a,magic,name,prison,basic}=hit,before=target.hp
      const pose=hit.tremor??hit.magma??hit.echoPose??hit.cudgel??hit.arthur??hit.tempestPose
      if(pose&&(pose.x!==target.x||pose.y!==target.y)){
        Object.assign(target,pose)
        displaced=true
      }
      if(target.invulnerable>at)continue
      if((!basic||hit.mech)&&!hit.warrior&&!hit.spearBurn&&!hit.mark&&!hit.melee&&(!hit.secondary||hit.advance)&&target.shroud>at){
        target.shroud=0
        target.invulnerable=shroudGuardEnd(at)
        continue
      }
      // A second throw replaces the mark. Its own burst is three
      // seconds away, beyond this forecast.
      if(hit.sling&&target.dagger)target.dagger=null
      if(hit.mark&&hit.mark!==target.dagger)continue
      // Only an unblocked heart spends the first full hit on this
      // target. Keep each cast's prior hits separate from live state.
      const p=hit.daji
      let power=contactPower(hit,target)
      if(p?.i===2){
        volleys??=new Set()
        if(p.struck.has(v)||volleys.has(p.struck))power*=repeatHeart
        volleys.add(p.struck)
      }
      // Advance executes below 15% only after earlier allied contacts.
      // Bosses instead take the captured rank's bonus physical damage.
      if(hit.advance){
        const strike=advanceHit(target,hit.advance.rank,power)
        scene.hurt(a,target,strike.power,false,strike.pure,true,undefined,hit.point)
      }else if(power)scene.hurt(a,target,power,magic,hit.pure,hit.secondary,undefined,hit.point)
      const landed=target.hp<before
      if(target.hp&&hit.global?.rocket&&before<target.max)
        scene.hurt(a,target,rocketBonus(hit.global.rank,target.max-before),true,false,true)
      if(!target.hp)return {at,reason:name+' KO'}
      if(hit.launch&&!(target.indomitable>at))
        target.stun=Math.max(target.stun,advanceTime(at,hit.launch*controlDuration(target,at)))
      if(hit.campReset)reset=true
      if(hit.judgment?.x!=null){
        Object.assign(target,hit.judgment)
        displaced=true
      }
      if(p)captivate(target,at,p.reduction)
      if(!hit.secondary&&landed){
        if(a.jungle&&!hit.pure)startHunt(scene,a,target)
        if(basic)crimsonHit(a,target,at)
      }
      // Prison itself has no new bonus. Its freeze applies to later
      // contacts and to a Smite that can be cast after this tick.
      if(prison&&!(target.indomitable>at)){
        target.stun=advanceTime(at,freezeDuration*controlDuration(target,at))
        freezePrison(scene,target)
        threshold=smiteThreshold(u,target,at)
      }
      if(target.hp<=threshold)reason??=name+' → Smite'
    }
    while(shots[0]?.at<=at+1e-8){
      const hit=shots.shift(),{s,swing}=hit,before=target.hp
      if(hit.cape){
        if(dist(hit.point,target)>capeRadius)continue
        scene.hurt(hit.u,target,hit.power,true,false,true,undefined,hit.point)
        if(!target.hp)return {at,reason:'Conflagration KO'}
        if(target.hp<=threshold)reason??='Conflagration → Smite'
        continue
      }
      if(hit.cleave){
        scene.hurt(hit.u,target,hit.power,false,false,false,undefined,hit.point)
        if(target.hp<before){
          if(target.hp&&hit.fury)scene.hurt(hit.u,target,hit.fury,false,true,false)
          if(!target.hp)return {at,reason:'Cleave KO'}
          if(hit.u.jungle)startHunt(scene,hit.u,target)
          crimsonHit(hit.u,target,at)
          if(target.hp<=threshold)reason??='Cleave → Smite'
        }
        if(hit.campReset)reset=true
        continue
      }
      if(hit.echo){
        scene.hurt(hit.u,target,hit.power,false,false,true)
        if(!target.hp)return {at,reason:'Echo KO'}
        if(target.hp<=threshold)reason??='Echo → Smite'
        continue
      }
      if(s.thunder&&s.enhanced)scene.hurt(s.u,target,s.bonus,true,false,true)
      if(swing){
        if(target.x!==v.x||target.y!==v.y)continue
        scene.hurt(s.u,target,swing.power,false,swing.pure,swing.secondary,undefined,swing.attackPoint)
      }else if(s.arrows){
        for(const [i,a] of s.arrows.entries())scene.hurt(s.u,target,a.damage,false,false,s.secondary||i>0)
      }else scene.hurt(s.u,target,s.damage,!!(s.ice||s.spark),false,s.secondary)
      if(target.hp<=0)return {at,reason:swing?'Swing KO':'Shot KO'}
      if(!s.secondary&&!swing?.secondary&&target.hp<before){
        if(s.u.jungle&&!swing?.pure)startHunt(scene,s.u,target)
        crimsonHit(s.u,target,at)
      }
      if(target.hp<=threshold)reason??=swing?'Swing → Smite':'Shot → Smite'
    }
    if(target.hunters)huntTick(scene,target)
    if(target.hp<=0)return {at,reason:'Hunter KO'}
    if(target.hp<=threshold)reason??='Hunter → Smite'
    if(target.burn)burnTick(scene,target)
    if(target.hp<=0)return {at,reason:'Crimson KO'}
    if(target.hp<=threshold)reason??='Crimson → Smite'
    // A release cannot split contacts on the same simulation tick.
    if(reset)return
    if(displaced&&leashRemaining(target)<0)return
    if(!lethal&&reason){
      // A manual release sees the walk on the opening tick. Don't
      // project that step against a monster already chasing or dodging.
      const walking=smiteWalk(g,u,at)&&(displaced||stationaryCamp(g,u,v))
      const point=walking?steerBefore(g,u,advanceTime(at,1/tickRate)):u
      if(dist(point,target)>commonSkills.smite.radius)
        return {at,reason:displaced?'Close in for Smite':'Stay in Smite range'}
      return {at,reason,remaining:target.hp}
    }
    if(displaced&&dist(u,target)>commonSkills.smite.radius)return
    // An impact can pull a stationary camp out of a spell or shot path. Continue
    // to track attached burns, but stop guessing fixed landing sites.
    if(contacts.length&&!v.boss&&!v.sideObjective&&!v.holdsGround&&target.aggro&&dist(v,target.aggro)>v.range)
      for(let i=contacts.length-1;i>=0;i--){
        const hit=contacts[i]
        if(hit.tempestPose||hit.arthur||hit.cudgel||hit.echoPose||hit.tremor||hit.magma||hit.dian||hit.halberd||hit.hammer||hit.mech||hit.warrior||hit.star||hit.roar||hit.wildfire||hit.launch!=null&&target.stun>=hit.at)continue
        if(!hit.shadow&&!hit.mark&&!hit.global&&!hit.daji&&!hit.qiao&&!hit.arrow&&!hit.oak&&!hit.fire&&!hit.judgment&&!hit.note&&!hit.brand&&!hit.timeSpell&&!hit.secondary)contacts.splice(i,1)
      }
  }
}

export function smiteWindow(g,hit){
  const u=g.player,v=hit?.target
  if(!v?.buff||g.replay||g.botPlayer||!v.hp||v.returning||g.concealed(v,u.team))return
  const next=opening(g,u,v,hit.lethal)
  if(next)return {...next,text:next.reason+' · '+impactCountdown(next.at,g.time),color:next.remaining==null?'#ffae94':'#89ebff'}
  if(hit.lethal)return {text:'Smite now',color:'#ffdc79'}
  if(g.settings.monsterHealth!=='hide')
    return {text:Math.ceil(v.hp-hit.damage)+' HP to Smite',color:'#ffdb83'}
}
