// Trace only visible attacks. Reuse the collision sweeps used
// by the match and renderer, never their hit callbacks or random choices.
import {excaliburThreats,sealThreats} from './excalibur-danger.js'
import {dashPath,starPaths,dashContact,queuedDashPaths,queuedDashHero} from './dash-contacts.js'
import {projectilePoint} from './kaizer.js'
import {bombPoint} from './bomb-safety.js'
import {tempestPower} from './tempest-contacts.js'
import {pulseRoute} from './river-motion.js'
import {beamContacts} from './beam-forecast.js'
import {dist} from './kits.js'
import {visibleField,fieldContact,cudgelContact,nextScan,scanEnd,groundPulse,insidePulse} from './pulse-fields.js'
import {inSight,visibleWarning} from './vision.js'
import {physicalSpinThreats,spinThreats} from './spin-contacts.js'
import {arrowThreats,dreadPath,oakThreat,projectileImpact} from './piercing-danger.js'
import {defenseMotion,homingMotion} from './homing-arrival.js'
import {strafeThreats} from './strafe-danger.js'
import {shotContact,exposedToShot} from './shot-danger.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {magicSkill} from './strikes.js'
import {fanDefenseMotion} from './fan-motion.js'
import {fanTrace,fanPath} from './fan-contacts.js'
import {meteorContact} from './meteor-contacts.js'
import {boltCount,boltDelay,nextBolt,echoPoint,echoLanding,inLanding} from './millennium-echo.js'
import {waveContact,echoContact} from './thunder-contacts.js'
import {judgmentImpact} from './judgment.js'
import {barrageFlight} from './barrage-contacts.js'
import {cinderContact,cinderFrames,inCinders} from './cinder-contacts.js'
import {stepHeart} from './daji-contacts.js'
import {shroudGuardEnd} from './wukong.js'
import {repeatRate} from './cai-yan.js'
import {fieldDamage,fieldBlast,bombHit} from './sun-bin.js'
import {vaultImpact} from './vault-danger.js'
import {delayedBlast,guidedBlast,insideBlast,steering,steeringPath} from './ground-steering.js'
import {arenaRadius,halberdPoint} from './lu-bu.js'
import {windContact} from './qiao-timing.js'
import {airBomb,blowfish} from './projectiles.js'

export const horizon=.9

// The three Cudgel scans share a single visit. A route that misses
// the opening disc can still spend the hit on either later scan.
export function cudgelForecast(g,h,f,groundAt,includeBlock=false){
  const path=pulseRoute(g,h,groundAt)
  const position=at=>!path.returned(at)&&path.targetAt(at)
  const at=cudgelContact(h,f,0,includeBlock,position)
  if(at!=null)return {at,route:path.fixed?undefined:position(at)}
  if(includeBlock||path.fixed||!insidePulse(f,h))return
  const here=cudgelContact(h,f,0)
  if(here==null)return
  const route=position(here)
  if(route&&!insidePulse(f,route))return {at:here,route,leaving:true}
}

// All released hearts home in release order on the pre-walk body.
// The first exposed hit can ground a rider, end Sprint's bonus or
// stop a runner with Charm. Keep each flight and the live locks intact.
function heartThreats(g,h,shots,groundAt,hit){
  const route=pulseRoute(g,h,groundAt)
  let guard=h.invulnerable,shroud=h.shroud,stopped
  for(let n=1;shots.length&&n<=horizon*tickRate;n++){
    const at=advanceTime(g.time,n/tickRate)
    if(h.untargetableUntil>at||route.returned(at))return
    let point=stopped||route.targetAt(at)
    if(!point)return
    let keep=0
    for(const shot of shots){
      const state=stepHeart(shot,point,at,1/tickRate)
      if(state==='flight')shots[keep++]=shot
      if(state!=='hit')continue
      const {p}=shot
      hit(p,at-g.time,p.power,p.i,{stun:p.i===1})
      if(guard>at)continue
      if(shroud>at){
        shroud=0
        guard=shroudGuardEnd(at)
        continue
      }
      route.contact(at)
      point=stopped||route.targetAt(at)
      if(p.i===1&&!(h.indomitable>at))stopped=point
    }
    shots.length=keep
  }
}

export function echoThreat(g,h,shot,at,from,struck,groundAt){
  const route=groundAt||((h.nimbus||steering(g,h))&&steeringPath(g,h))
  return echoContact(g,h,shot,at,h.team,from,struck,g.time+horizon,route)
}

// Keep the current steering position until another tick changes it.
// Simulate priority on a copy so checking a shield cannot divert a bolt.
function risingThreats(g,h,u,hidden,add,groundAt){
  const cast=u.thunderCast,t=g.time
  if(!cast?.struck)return
  function warn(at,power){
    add({at,u,power,magic:true,spell:true,slot:2,source:cast})
  }
  const route=groundAt||((h.nimbus||steering(g,h))&&steeringPath(g,h))
  const position=route&&((e,at)=>e===h?route(at):e)
  const struck=new Set(cast.struck)
  for(let j=cast.fired;j<boltCount;j++){
    const at=impactTime(t,cast.at+boltDelay(j)-t)
    if(at>t+horizon+1e-8)break
    const target=nextBolt(g,u,struck,u,hidden,at,position)
    if(!target)continue
    struck.add(target)
    if(target===h)warn(at,cast.bolt)
  }
  if(u.rising<=t+horizon+1e-8&&inLanding(u,h,echoLanding(u),u.rising,echoPoint(h,u.rising,position)))
    warn(u.rising,cast.blast)
}

// A ground forecast may follow a walk or use a Flash landing. Keep
// vision, locked attacks and collision history on the actual hero.
export function skillThreats(g,h,add,groundAt){
  const t=g.time
  const hidden={has:e=>g.concealed(e,h.team)}
  function visible(p,u=p.u){
    return u.team!==h.team&&!u.retired&&!p.drawing&&inSight(g,p,h.team,h)&&!hidden.has(u)
  }
  function hit(p,wait,power,slot,{magic=magicSkill(p.u.hero,slot),stun=false,silence=false,source=p}={}){
    if(wait<=horizon+1e-8&&(power>0||stun))
      add({at:impactTime(t,wait),u:p.u,power,magic,spell:slot!=null,slot,shot:p,source,stun,silence})
  }
  function warnDash(path){
    const frame=path.tracked?path.contact:dashContact(path,h)
    if(!frame||path.star&&frame.at>t+horizon+1e-8)return
    const {u,source,power,slot,stun,magic,requiresContact,secondary}=path
    add({at:frame.at,u,power,slot,stun,magic,source,requiresContact,secondary,spell:true,attackPoint:frame.point})
  }
  // The dagger stops even when the target has physical immunity.
  // In that case it cannot apply damage or spend a spell block.
  for(const p of g.daggers){
    if(hidden.has(p.u))continue
    const at=projectileImpact(g,h,p,'sling',groundAt)
    if(at!=null&&!(h.immune>at))add({at,u:p.u,power:p.damage,slot:1,spell:true,requiresContact:true,shot:p,source:p})
  }
  // Match.tick resolves claw and slam, then the mech spin. Wuyan's
  // hammer follows the mech impacts even if her hero is listed first.
  let physical=false,warrior,hasArena=false,hasVault=false,hasQueuedDash=false,hasBeam=false,hasFan=false,hasSunBin=false,hasThunder=false
  const heroes=g.heroes
  for(let i=0;i<heroes.length;i++){
    const u=heroes[i]
    if(u.team===h.team)continue
    if(u.vault)hasVault=true
    if(u.hero?.id===118)hasSunBin=true
    if(queuedDashHero(u.hero?.id))hasQueuedDash=true
    if(u.hero?.id===537)hasThunder=true
    if(u.fan?.x!=null)hasFan=true
    if(u.meteorUntil>t||u.beam>t)hasBeam=true
    if(!u.hp)continue
    if(u.arena?.rimAt)hasArena=true
    if(u.excalibur)excaliburThreats(g,u,h,add)
    const dash=dashPath(g,u,h,groundAt)
    if(dash)warnDash(dash)
    if(u.star)starPaths(g,u,h,warnDash,groundAt)
    if(u.blade){
      const p=u.blade,at=projectileImpact(g,h,p,'brand',groundAt)
      if(at!=null&&at<=t+horizon+1e-8&&!(h.immune>at))
        add({at,u,power:p.damage,slot:0,spell:true,requiresContact:true,shot:p,source:p})
    }
    if(u.whirls&&visible(u,u))spinThreats(g,u,h,horizon,add,groundAt)
    if(u.hurricane||u.mechJump||u.claw||u.mechSpin)physical=true
    if(u.warrior&&visible(u,u))warrior=u
    if(u.rising>t&&visible(u,u))risingThreats(g,h,u,hidden,add,groundAt)
  }
  if(physical)physicalSpinThreats(g,h,horizon,add,groundAt)
  // The armor pulses are queued after the hero motion pass.
  if(warrior)spinThreats(g,warrior,h,horizon,add,groundAt)
  // Cleave enqueues a basic hit. Skills such as Outburst can trigger
  // Shroud on the same tick before the match resolves those shots.
  let cleaves
  if(hasQueuedDash)queuedDashPaths(g,h,path=>{
    const frame=path.tracked?path.contact:dashContact(path,h)
    if(!frame)return
    const {u,source,slot,power,pure,requiresContact}=path
    if(path.spear){
      if(frame.at<=t+horizon+1e-8)add({at:frame.at,u,source,slot,power,stun:path.stun,magic:path.burn,spell:!path.burn})
    }else if(source.kind==='tempest'){
      add({at:frame.at,u,source,slot,power:tempestPower(g,u,h,source,frame),stun:source.launch,
        requiresContact,spell:true,attackPoint:frame.point})
    }else if(path.melee)(cleaves??=[]).push({at:frame.at,u,source,power,melee:true,requiresContact,attackPoint:frame.point})
    else add({at:frame.at,u,source,slot,power,pure,requiresContact,shadow:path.shadow,grantsFury:pure,spell:true,attackPoint:frame.point})
  },groundAt)
  // Angela's queued pulses precede projectile flight. Project the
  // current facing only, with a fresh check after every turn or Stop.
  if(hasBeam)for(let i=0;i<heroes.length;i++){
    const u=heroes[i]
    if(u.team===h.team)continue
    if(u.meteorUntil>t)for(const f of g.fx){
      if(f.owner!==u)continue
      const strike=meteorContact(g,h,f)
      if(strike)add(strike)
    }
    const shot=u.beamShot
    if(!shot||shot.start!==u.beamStart||shot.life!==u.life||!(u.beam>t)||!visible(u,u))continue
    for(const at of beamContacts(g,u,h,groundAt,t+horizon+1e-8)){
      add({at,u,power:shot.power,magic:true,spell:true,slot:2,shot,source:shot})
    }
  }
  // A Flash preview supplies an explicit destination. For ordinary
  // defense prompts use the same held direction as the ground guide.
  // Vision and targeted attacks still belong to the real observer.
  let trajectory=groundAt
  const ground=hasArena||g.thunderWaves.length||g.judgments.length||g.warnings.length||g.bombs.length||g.pulseFields.length
  const walk=!groundAt&&ground&&(h.nimbus||steering(g,h))?steeringPath(g,h):undefined
  // Detached circles land after Blade Tempest moves, before the walk.
  // Keep supplied Flash and shield routes independent of that movement.
  const blastPath=groundAt||(ground&&h.tempestDash?homingMotion(g,h):walk)
  if(g.pulseFields.length)for(const f of g.pulseFields){
    if(f.kind==='phantom'||!visibleField(g,h,f)||hidden.has(f.u))continue
    if(f.kind==='cudgel'){
      const strike=cudgelForecast(g,h,f,groundAt,true)
      if(strike)add({at:strike.at,u:f.u,source:f,slot:f.slot,spell:true,power:f.power,stun:true})
      continue
    }
    const route=groundPulse(f)?h.halberd?at=>halberdPoint(h,at):blastPath:
      f.kind==='seal'&&blastPath
    if(!route&&!insidePulse(f,h))continue
    if(!route&&fieldContact(h,f)==null)continue
    for(let i=nextScan(h,f),end=scanEnd(h,f,i);i<end;){
      const wait=f.times[i]-t
      if(wait>horizon+1e-8)break
      if(route){
        const point=route(f.times[i])
        if(!point||!insidePulse(f,point)){i++;continue}
      }
      if(f.kind==='seal')sealThreats(f,h,i,add)
      else hit(f,wait,f.power,f.slot)
      i+=f.stride
    }
  }
  // Ground attacks resolve before projectile flight. A warning linked to
  // a projectile (e.g. Divine Judgment) has no separate strike here.
  if(g.warnings.length)for(const w of g.warnings){
    const s=w.strike
    if(!s||w.struck?.has(h)||w.at<=t||w.at>t+horizon+1e-8||s.life!=null&&s.life!==s.u.life)continue
    if(w.kind==='breeze'){
      // Each cast can launch a given hero only once, even on a block.
      if(w.team===h.team||s.u.retired||!visibleWarning(g,w,h))continue
      const at=windContact(t,w,h,blastPath||(()=>h))
      if(at!=null)hit(s,at-t,s.power(),s.slot,{stun:true})
      continue
    }
    const due=impactTime(t,w.at-t)
    const position=w.kind==='dread'?groundAt||dreadPath(g,h,due):delayedBlast(w)?blastPath:groundAt||(guidedBlast(w)&&walk)
    const groundTarget=delayedBlast(w)&&h.halberd?halberdPoint(h,due):position?position(due):h
    if(!groundTarget||!insideBlast(w,groundTarget))continue
    if(w.swing){
      // Contact with an unprotected hero enchants the weapon before damage.
      if(w.team!==h.team&&visibleWarning(g,w,h))
        add({at:impactTime(t,w.at-t),u:s.u,source:s,slot:s.slot,spell:true,pure:true,magic:false,power:s.power()})
      continue
    }
    if(w.tremor){
      const at=impactTime(t,w.at-t)
      if(w.team!==h.team&&at<=t+horizon+1e-8&&visibleWarning(g,w,h,true))
        add({at,u:s.u,source:s,slot:s.slot,spell:true,magic:false,power:s.power(groundTarget),stun:s.stun,attackPoint:{x:w.x,y:w.y}})
      continue
    }
    if(w.magma?w.team===h.team||!visibleWarning(g,w,h):!visible(w,s.u))continue
    // Dread makes no damage contact and cannot spend a spell block
    // while the target is immune to control.
    if(w.kind==='dread'&&(!s.u.hp||h.indomitable>impactTime(t,w.at-t)))continue
    hit(s,w.at-t,s.power(groundTarget),s.slot,{stun:s.stun})
  }
  // The stationary rim checks after the moving sweep on a shared tick.
  // Preserve the real target for the one-hit limit even when aiming Flash.
  if(hasArena)for(const u of heroes){
    const arena=u.arena
    if(!arena?.rimAt||u.team===h.team||!u.hp||u.retired||hidden.has(u)||!inSight(g,arena.center,h.team,h))continue
    const position=groundAt||walk
    const at=arena.rimAt(h,position,t+horizon)
    if(at==null)continue
    const sweep=u.halberdSlash
    const pure=u.enchant>at||!!(sweep?.sweep&&sweep.at<=at+1e-8&&
      dist(u,position?position(sweep.at):h)<=arenaRadius+1e-8)
    add({at,u,source:arena,slot:2,spell:true,power:arena.rimDamage,magic:false,pure})
  }
  if(hasThunder)for(const job of g.queue){
    const arc=job.fn.echo
    if(!arc||job.life!==job.u.life||!visible(arc.from,job.u))continue
    const hit=echoThreat(g,h,arc.shot,impactTime(t,job.at-t),arc.from,arc.seen,groundAt)
    if(hit)add(hit)
  }
  if(hasFan)for(let i=0;i<heroes.length;i++){
    const u=heroes[i],f=u.fan
    if(f?.x==null||!visible(f,u))continue
    const motion=fanDefenseMotion(g,fanPath(t,u,f),h,groundAt)
    const path=fanTrace(g,u,f,hidden.has,u,horizon,motion)
    const entry=path.contacts.get(h)
    if(entry)for(const item of entry.hits)add(item)
  }
  if(g.thunderWaves.length)for(const p of g.thunderWaves){
    const contact=waveContact(g,h,p,visible,groundAt||walk||h)
    if(contact)add(contact)
  }
  if(g.judgments.length)for(const p of g.judgments){
    if(!visible(p))continue
    const at=judgmentImpact(g,p,h,blastPath)
    if(at!=null)hit(p,at-t,p.power,1,{stun:true})
  }
  // All rays and rounds use the same pre-movement positions. A
  // radial Burst can release dozens of arrows on a single tick.
  if(g.strafes.length||g.feathers.length)trajectory??=defenseMotion(g,h)
  let arrows
  if(g.feathers.length)for(const p of g.feathers){
    if(p.hand||p.release>t||p.seen?.has(h)||p.u.team===h.team||hidden.has(p.u))continue
    const at=(arrows??=arrowThreats(g,h,trajectory,hidden,!groundAt)).get(p)
    if(at!=null)hit(p,at-t,p.damage,p.seen?null:2,{magic:true})
  }
  // The vortex drifts after impact. Its pulses follow the field, even
  // when the original interceptor is a minion or has since moved away.
  if(g.fireballs.length||g.cinders.length){
    const pulses=(c,source=c)=>{
      for(const f of cinderFrames(g,c,horizon,h)){
        if(inCinders(f,f.point??h))hit(source,f.at-t,source.power,1,{stun:f.direct===h})
      }
    }
    let lanes
    for(const p of g.fireballs){
      if(!p.launched||!visible(p))continue
      if(p.slot)pulses(cinderContact(g,p,hidden.has),p)
      else (lanes??=[]).push(p)
    }
    if(lanes)for(const [p,contact] of barrageFlight(g,lanes,h,hidden.has)){
      if(contact.target===h)hit(p,contact.at-t,p.power,0)
    }
    for(const c of g.cinders)if(visible(c))pulses(c)
  }
  let hearts
  if(g.dajiShots.length)for(const p of g.dajiShots){
    if(!visible(p))continue
    if(!p.i){
      const at=projectileImpact(g,h,p,'soul',groundAt)
      if(at!=null)hit(p,at-t,p.power,0)
      continue
    }
    if(p.target===h&&p.life===h.life)(hearts??=[]).push({p,i:p.i,start:p.start,x:p.x,y:p.y})
  }
  if(hearts)heartThreats(g,h,hearts,groundAt,hit)
  if(g.notes.length)for(const p of g.notes){
    if(p.target&&p.target!==h||hidden.has(p.u))continue
    const at=projectileImpact(g,h,p,'note',groundAt)
    if(at!=null)hit(p,at-t,p.damage*(p.visits.has(h)?repeatRate:1),1,{stun:true})
  }
  if(g.timeFields.length)for(const f of g.timeFields){
    const wait=f.until-t
    if(wait>horizon+1e-8||!visible(f,f.shot.u))continue
    const at=impactTime(t,wait)
    const point=groundAt?groundAt(at):h.halberd||h.tempestDash?projectilePoint(g,h,at):walk?walk(at):h
    if(point&&insideBlast(f.warning,point))hit(f.shot,wait,fieldBlast(f.shot),2)
  }
  if(hasSunBin)for(let i=0;i<g.units.length;i++){
    const e=g.units[i],b=e.bomb
    if(!b||b.until>t+horizon+1e-8||hidden.has(e)||!visible(e,b.owner))continue
    const point=groundAt?groundAt(b.until):bombPoint(g,h,b.until)
    if(e===h||dist(bombPoint(g,e,b.until),point)<=b.radius)hit({u:b.owner},b.until-t,b.damage,0,{source:b})
  }
  if(g.timeShots.length)for(const p of g.timeShots){
    if(hidden.has(p.u))continue
    const at=projectileImpact(g,h,p,p.ultimate?'lapse':'bomb',groundAt)
    if(at==null)continue
    if(p.ultimate)hit(p,at-t,fieldDamage(p),2,{silence:true})
    else hit(p,at-t,bombHit(p.rank,p.magic),0)
  }
  if(g.strafes.length)strafeThreats(g,h,add,trajectory)
  if(g.rockets.length)for(const p of g.rockets){
    if(!visible(p))continue
    const contact=shotContact(g,p,true,h,groundAt)
    if(contact&&exposedToShot(h,contact))hit(p,contact.wait,p.damage,1,{stun:false})
  }
  if(g.bombs.length)for(const p of g.bombs){
    const grenade=p.kind==='grenade'
    if(p.release>t||p.at>t+horizon+1e-8||!visible(p.center,p.u))continue
    const due=impactTime(t,p.at-t)
    const target=h.halberd?halberdPoint(h,due):blastPath?blastPath(due):h
    if(target&&dist(p.center,target)<=(grenade?blowfish.width:airBomb.radius))
      hit(p,p.at-t,p.damage,grenade?0:2)
  }
  if(hasVault)for(const u of heroes){
    const hit=vaultImpact(g,u,h)
    if(hit)add(hit)
  }
  if(g.oakBolts.length)for(const p of g.oakBolts){
    if(p.flyAt>t||p.seen.has(h)||!visible(p))continue
    const contact=oakThreat(g,h,p,groundAt)
    if(contact)hit(p,contact.at-t,contact.power,0)
  }
  if(g.sunArrows.length)for(const p of g.sunArrows){
    if(!visible(p))continue
    const contact=shotContact(g,p,false,h,groundAt)
    if(contact&&exposedToShot(h,contact))hit(p,contact.wait,p.damage,2,{stun:contact.first===h})
  }
  if(cleaves)for(const hit of cleaves)add(hit)
}
