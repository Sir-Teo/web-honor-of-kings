// Trace only visible attacks. Reuse the collision sweeps used
// by the match and renderer, never their hit callbacks or random choices.
import {excaliburThreats,sealThreats} from './excalibur-danger.js'
import {dashPath,dashContact,queuedDashPath} from './dash-contacts.js'
import {threateningPulses,pulseAt,beamHits} from './beam.js'
import {dist} from './kits.js'
import {visibleField,fieldContact,nextScan,scanEnd} from './pulse-fields.js'
import {inSight} from './vision.js'
import {spinThreats} from './spin-contacts.js'
import {mechContacts,clawContact,slamContact} from './liu-shan.js'
import {projectileImpact} from './piercing-danger.js'
import {strafeContact,strafePower} from './luban.js'
import {shotContact,exposedToShot} from './shot-danger.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {magicSkill} from './strikes.js'
import {fanTrace} from './fan-contacts.js'
import {meteorContact} from './meteor-contacts.js'
import {boltCount,boltDelay,nextBolt,echoLanding,inLanding} from './millennium-echo.js'
import {thunderSlices,echoTarget,echoDelay,echoLimit,echoDamage} from './devara.js'
import {coversStrike} from './strike-shapes.js'
import {targetable} from './targeting.js'
import {judgmentStep,judgmentRadius} from './judgment.js'
import {featherSpeed,firstFeather} from './garuda.js'
import {forwardArrow,radialArrow} from './garuda-motion.js'
import {fireLaneHit} from './barrage-contacts.js'
import {cinderContact,cinderFrames,inCinders} from './cinder-contacts.js'
import {dajiContact} from './daji-contacts.js'
import {noteSpeed,bounceSpeed} from './song-timing.js'
import {repeatRate} from './cai-yan.js'
import {fieldDamage,fieldBlast,bombHit} from './sun-bin.js'
import {oakTargets} from './consort-yu.js'
import {oakPath,oakScale} from './yu-timing.js'
import {unitContact,airBomb,blowfish,timeLapse} from './projectiles.js'

export const horizon=.9
const along=(p,e)=>(e.x-p.x)*p.v.x+(e.y-p.y)*p.v.y
const beside=(p,e)=>(e.x-p.x)*p.v.y-(e.y-p.y)*p.v.x

// The primary bolt has a separate lock. Its released wave keeps travelling
// along the original direction, widening in Legacy and striking each hero once.
function thunderContact(g,h,p,visible){
  const {origin,dir,wave}=p
  let last=p.age
  if(!h.hp||h.retired||p.seen.has(h)||last<wave.launch)return
  let tip
  thunderSlices(wave,last,last,(_,hi)=>{tip={x:origin.x+hi*dir.x,y:origin.y+hi*dir.y}})
  if(!tip||!visible(tip,p.u))return
  for(let i=1;i<=horizon*tickRate&&last+1e-6<wave.launch+wave.span;i++){
    const at=advanceTime(g.time,i/tickRate),age=(at-p.at)*1000
    let hit=false
    if(targetable(h,at))thunderSlices(wave,last,age,(lo,hi,width)=>{
      if(coversStrike({lo,hi,width},origin,dir,h))hit=true
    })
    if(hit)return {at,u:p.u,source:p,power:.75*p.bonus,magic:true,secondary:true}
    last=age
  }
}

// The first arc lands with the locked bolt. Later links run as queued
// effects and keep their own origin even after the primary disappears.
export function echoThreat(g,h,shot,at,from=shot.v,struck){
  const t=g.time
  if(g.concealed(from,h.team))return
  if(!struck&&(from.kind==='tower'||from.kind==='base'||
     !targetable(from,advanceTime(t,1/tickRate),shot.life)||from.recall>t&&from.recall<at-1e-8))return
  const seen=new Set(struck??[from])
  const visible=e=>!g.concealed(e,h.team)&&!(e.recall>t&&e.recall<at-1e-8)
  while(seen.size<echoLimit&&at<=t+horizon+1e-8){
    from=echoTarget(g,shot.u,from,seen,visible)
    if(!from)return
    if(from===h)return {at,u:shot.u,source:shot,power:echoDamage(shot.damage),secondary:true}
    seen.add(from)
    at=impactTime(at,echoDelay)
  }
}

// Keep the current steering position until another tick changes it.
// Simulate priority on a copy so checking a shield cannot divert a bolt.
function risingThreats(g,h,u,hidden,add){
  const cast=u.thunderCast,t=g.time
  if(!cast?.struck)return
  function warn(at,power){
    add({at,u,power,magic:true,spell:true,slot:2,source:cast})
  }
  const struck=new Set(cast.struck)
  for(let j=cast.fired;j<boltCount;j++){
    const at=impactTime(t,cast.at+boltDelay(j)-t)
    if(at>t+horizon+1e-8)break
    const target=nextBolt(g,u,struck,u,hidden)
    if(!target)break
    struck.add(target)
    if(target===h)warn(at,cast.bolt)
  }
  if(u.rising<=t+horizon+1e-8&&inLanding(u,h,echoLanding(u),u.rising))
    warn(u.rising,cast.blast)
}

export function skillThreats(g,h,add){
  const t=g.time
  const hidden={has:e=>g.concealed(e,h.team)}
  function visible(p,u=p.u){
    return u.team!==h.team&&!u.retired&&!p.drawing&&inSight(g,p,h.team,h)&&!hidden.has(u)
  }
  function hit(p,wait,power,slot,{magic=magicSkill(p.u.hero,slot),stun=false,silence=false,source=p}={}){
    if(wait<=horizon+1e-8&&(power>0||stun))
      add({at:impactTime(t,wait),u:p.u,power,magic,spell:slot!=null,slot,shot:p,source,stun,silence})
  }
  // The dagger stops even when the target has physical immunity.
  // In that case it cannot apply damage or spend a spell block.
  for(const p of g.daggers){
    if(hidden.has(p.u))continue
    const at=projectileImpact(g,h,p,'sling')
    if(at!=null&&!(h.immune>at))add({at,u:p.u,power:p.damage,slot:1,spell:true,requiresContact:true,shot:p,source:p})
  }
  // Match.tick resolves claw and slam, then the mech spin. Wuyan's
  // hammer follows the mech impacts even if her hero is listed first.
  let hammer,hasQueuedDash=false,hasBeam=false,hasFan=false,hasSunBin=false,hasThunder=false
  const heroes=g.heroes
  for(let i=0;i<heroes.length;i++){
    const u=heroes[i]
    if(u.team===h.team)continue
    if(u.hero?.id===118)hasSunBin=true
    if(u.hero?.id===129||u.hero?.id===153)hasQueuedDash=true
    if(u.hero?.id===537)hasThunder=true
    if(u.fan?.x!=null)hasFan=true
    if(u.meteorUntil>t||u.beam>t)hasBeam=true
    if(!u.hp)continue
    if(u.excalibur)excaliburThreats(g,u,h,add)
    const dash=dashPath(g,u,h)
    if(dash){
      const frame=dashContact(dash,h)
      if(frame){
        const {source,power,slot,stun,magic,requiresContact}=dash
        add({at:frame.at,u,power,slot,stun,magic,source,requiresContact,spell:true,attackPoint:frame.point})
      }
    }
    if(u.hurricane&&visible(u,u))hammer=u
    if(u.rising>t&&visible(u,u))risingThreats(g,h,u,hidden,add)
    if(!(u.mechJump||u.claw||u.mechSpin)||!visible(u,u))continue
    // Liu Shan's empowered attack checks physical immunity before
    // spell blocking and launching the target, just like Robo Smash.
    if(u.claw){
      const cast=u.claw,at=impactTime(t,cast.start+clawContact-t)
      if(!(h.immune>at)&&mechContacts(g,u,1,cast.face,u).includes(h))
        add({at,u,power:cast.damage,slot:1,spell:true,source:cast,stun:true,requiresContact:true})
    }
    if(u.mechJump){
      const cast=u.mechJump,at=impactTime(t,cast.start+slamContact-t)
      if(!(h.immune>at)&&mechContacts(g,u,0,cast.face,cast).includes(h))
        add({at,u,power:cast.damage,slot:0,spell:true,source:cast,stun:true,requiresContact:true})
    }
    if(u.mechSpin)spinThreats(g,u,h,horizon,add)
  }
  if(hammer)spinThreats(g,hammer,h,horizon,add)
  // Cleave enqueues a basic hit. Skills such as Outburst can trigger
  // Shroud on the same tick before the match resolves those shots.
  let cleaves
  if(hasQueuedDash)for(const job of g.queue){
    const path=queuedDashPath(g,job,h)
    const frame=path&&dashContact(path,h)
    if(!frame)continue
    const {u,source,slot,power,pure,requiresContact}=path
    if(path.melee)(cleaves??=[]).push({at:frame.at,u,source,power,melee:true,requiresContact,attackPoint:frame.point})
    else add({at:frame.at,u,source,slot,power,pure,requiresContact,shadow:path.shadow,grantsFury:pure,spell:true,attackPoint:frame.point})
  }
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
    for(let j=beamHits-threateningPulses(u,h,t);j<beamHits;j++){
      const at=pulseAt(u,t,j)
      if(at>t+horizon+1e-8)break
      add({at,u,power:shot.power,magic:true,spell:true,slot:2,shot,source:shot})
    }
  }
  if(g.pulseFields.length)for(const f of g.pulseFields){
    if(f.kind==='phantom'||!visibleField(g,h,f)||dist(f,h)>f.radius||hidden.has(f.u)||fieldContact(h,f)==null)continue
    for(let i=nextScan(h,f),end=scanEnd(h,f,i);i<end;i+=f.stride){
      const wait=f.times[i]-t
      if(wait>horizon+1e-8)break
      if(f.kind==='seal')sealThreats(f,h,i,add)
      else hit(f,wait,f.power,f.slot)
    }
  }
  // Ground attacks resolve before projectile flight. A warning linked to
  // a projectile (e.g. Divine Judgment) has no separate strike here.
  if(g.warnings.length)for(const w of g.warnings){
    const s=w.strike
    if(!s||w.struck?.has(h)||w.at<=t||s.life!=null&&s.life!==s.u.life||dist(w,h)>w.radius||!visible(w,s.u))continue
    hit(s,w.at-t,s.power(h),s.slot,{stun:s.stun})
  }
  if(hasThunder)for(const job of g.queue){
    const arc=job.fn.echo
    if(!arc||job.life!==job.u.life||!visible(arc.from,job.u))continue
    const hit=echoThreat(g,h,arc.shot,impactTime(t,job.at-t),arc.from,arc.seen)
    if(hit)add(hit)
  }
  if(hasFan)for(let i=0;i<heroes.length;i++){
    const u=heroes[i],f=u.fan
    if(f?.x==null||!visible(f,u))continue
    const path=fanTrace(g,u,f,hidden.has,u,horizon)
    const entry=path.contacts.get(h)
    if(entry)for(const item of entry.hits)add(item)
  }
  if(g.thunderWaves.length)for(const p of g.thunderWaves){
    const contact=thunderContact(g,h,p,visible)
    if(contact)add(contact)
  }
  if(g.judgments.length)for(const p of g.judgments){
    if(!visible(p)||p.sourceLife!==p.u.life)continue
    const copy={...p}
    judgmentStep(g,copy,horizon,hidden)
    if(copy.center&&dist(copy.center,h)<=judgmentRadius)hit(p,copy.detonate-t,p.power,1,{stun:true})
  }
  if(g.feathers.length)for(const p of g.feathers){
    if(p.hand||p.release>t||p.seen?.has(h))continue
    const d=along(p,h)
    if(p.seen){
      if(d>=0&&d<=p.left+1e-7&&Math.abs(beside(p,h)-p.side)<=p.width&&visible(p))
        hit(p,d/featherSpeed,p.damage,null,{magic:true})
    }else{
      const box=p.scatter?radialArrow:forwardArrow
      if(p.life!==p.u.life||Math.abs(beside(p,h))>box.width+1e-8||!visible(p))continue
      if(firstFeather(g,p,p.left,hidden)===h)
        hit(p,Math.max(0,box.open-box.distance+p.left,d-box.depth)/box.speed,p.damage,2)
    }
  }
  // The vortex drifts after impact. Its pulses follow the field, even
  // when the original interceptor is a minion or has since moved away.
  if(g.fireballs.length||g.cinders.length){
    const pulses=(c,source=c)=>{
      for(const f of cinderFrames(g,c,horizon)){
        if(inCinders(f,h))hit(source,f.at-t,source.power,1,{stun:f.direct===h})
      }
    }
    for(const p of g.fireballs){
      if(!p.launched||!visible(p))continue
      if(p.slot)pulses(cinderContact(g,p,hidden.has),p)
      else{
        const contact=fireLaneHit(g,p,hidden.has)
        if(contact?.target===h)hit(p,contact.at-t,p.power,0)
      }
    }
    for(const c of g.cinders)if(visible(c))pulses(c)
  }
  if(g.dajiShots.length)for(const p of g.dajiShots){
    if(!visible(p))continue
    const wait=dajiContact(t,p,h)
    if(wait!=null)hit(p,wait,p.power,p.i,{stun:p.i===1})
  }
  if(g.notes.length)for(const p of g.notes){
    if(!visible(p))continue
    if(p.target){
      const wait=dist(p,h)/bounceSpeed
      if(p.target===h&&p.life===h.life&&t+wait<=p.chainEnd+1e-8)
        hit(p,wait,p.damage*(p.visits.has(h)?repeatRate:1),1,{stun:true})
    }else{
      const contact=unitContact(g,p,p.left,hidden.has)
      if(contact?.first===h)hit(p,contact.distance/noteSpeed,p.damage,1,{stun:true})
    }
  }
  if(g.timeFields.length)for(const f of g.timeFields)if(dist(f,h)<=f.radius&&visible(f,f.shot.u))
    hit(f.shot,f.until-t,fieldBlast(f.shot),2)
  if(hasSunBin)for(let i=0;i<g.units.length;i++){
    const e=g.units[i],b=e.bomb
    if(b&&b.until<=t+horizon+1e-8&&dist(e,h)<=b.radius&&!hidden.has(e)&&visible(e,b.owner))
      hit({u:b.owner},b.until-t,b.damage,0,{source:b})
  }
  if(g.timeShots.length)for(const p of g.timeShots){
    if(!visible(p))continue
    if(p.ultimate){
      const contact=unitContact(g,p,p.left,hidden.has)
      const center=contact?.first??{x:p.origin.x+p.dx*p.reach,y:p.origin.y+p.dy*p.reach}
      if(dist(h,center)<=timeLapse.blast)hit(p,(contact?.distance??p.left)/p.speed,fieldDamage(p),2,{silence:true})
    }else{
      const at=projectileImpact(g,h,p,'bomb')
      if(at!=null)hit(p,at-t,bombHit(p.rank,p.magic),0)
    }
  }
  if(g.strafes.length)for(const p of g.strafes){
    const at=strafeContact(p,h)
    if(at==null)continue
    const point={x:p.start.x+p.v.x*p.distance,y:p.start.y+p.v.y*p.distance}
    if(visible(point,p.u))hit(p,at-t,strafePower(p,h),null)
  }
  if(g.rockets.length)for(const p of g.rockets){
    if(!visible(p))continue
    const contact=shotContact(g,p,true)
    if(contact&&exposedToShot(h,contact))hit(p,contact.wait,p.damage,1,{stun:false})
  }
  if(g.bombs.length)for(const p of g.bombs){
    const grenade=p.kind==='grenade'
    if(p.release<=t&&visible(p.center,p.u)&&dist(p.center,h)<=(grenade?blowfish.width:airBomb.radius))
      hit(p,p.at-t,p.damage,grenade?0:2)
  }
  if(g.oakBolts.length)for(const p of g.oakBolts){
    if(p.flyAt>t||p.seen.has(h)||!visible(p))continue
    const {spawn,front,speed}=oakPath
    let count=p.seen.size
    for(const e of oakTargets(g,p.u,p.v,p.origin,spawn+p.distance-front,spawn+p.reach+front,p.seen)){
      if(hidden.has(e))continue
      if(e===h){
        hit(p,Math.max(0,along(p,h)-front)/speed,p.damage*oakScale(count),0)
        break
      }
      count++
    }
  }
  if(g.sunArrows.length)for(const p of g.sunArrows){
    if(!visible(p))continue
    const contact=shotContact(g,p,false)
    if(contact&&exposedToShot(h,contact))hit(p,contact.wait,p.damage,2,{stun:contact.first===h})
  }
  if(cleaves)for(const hit of cleaves)add(hit)
}
