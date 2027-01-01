import {attackBoundary,weaponReach} from './attack-limits.js'
import {bufferedCast,attackScene} from './attack-landing.js'
import {spearSweep,pendingSpear} from './spear-preview.js'
import {steerBefore} from './ground-steering.js'
import {basicAttacks,nextSwing} from './heroes.js'
import {meleeTiming} from './melee.js'
import {swingContact} from './swing-contact.js'
import {axeExtension,boxArea,structure,swingBox} from './melee-area.js'
import {meleeActions} from './assets/melee-actions.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {followContact} from './kaizer-motion.js'
import {staffLanding,staffWindup} from './wukong.js'
import {tempestLanding,isolatedMultiplier} from './kaizer.js'
import {cleaveCenter,cleaveMotion,leapFacing} from './dian-wei.js'
import {cleaveHits} from './cleave-preview.js'
import {cleaveRadius} from './dian-motion.js'
import {ahead,slamForward,slamRadius,slamContact} from './mech-timing.js'
import {piercePreview} from './pierce-preview.js'
import {attackPositions,visibleMotion} from './attack-positions.js'
import {attackRate,attackTapWindow,basicDeadline,basicReady} from './attack-speed.js'
import {impactTime,tickRate,advanceTime} from './match-clock.js'
import {afterPrecisionLift,tapPosition} from './attack-reach.js'
import {punchBox,thunderWave,thunderImpact} from './devara.js'
import {punchPreview,thunderHits,thunderPreview} from './thunder-preview.js'
export {thunderHits}
import {spearCount,spearForms,pendingFlurry} from './ying.js'
import {queuedAttack} from './targeting.js'
import {dist} from './kits.js'

export const canSweep=u=>!u.hero.ranged||u.hero.id===537
export const piercingLane=u=>u.hero.id===110||u.hero.id===112

// Capture the facing and weapon at windup, but not the bystanders.
// Ordinary swings follow the owner. Leaps use the projected landing.
export function swingPlan(u,v,t,action){
  const id=u.hero.id
  if(!canSweep(u)||u.charge>t)return
  const dir=leapFacing(u,v)
  if(id===114&&u.slam>t)
    return {kind:'slam',dir,center:ahead(u,dir,slamForward),radius:slamRadius}
  if(id===129&&u.empowered>t){
    const motion=cleaveMotion(u,v,t)
    return {kind:'cleave',start:t,dir,center:cleaveCenter(motion,v),radius:cleaveRadius}
  }
  const stacks=id===538&&spearCount(u,t)
  if(stacks)return spearPlan(stacks,dir,t)
  if(structure(v))return
  if(id===537){
    const legacy=u.legacyUntil>t,enhanced=u.thunderHit>t
    const rate=attackRate(u,t)
    const {delay:release,melee,direct}=thunderImpact(u,v,t,rate,0)
    if(!melee){
      if(!enhanced&&!direct)return
      const main=impactTime(t,thunderImpact(u,v,t,rate,dist(u,v)).delay)
      return {kind:'thunder',dir,t,main,release,legacy,wave:enhanced&&thunderWave(legacy)}
    }
    return {kind:'punch',dir,t,release,enhanced,...boxArea(punchBox(enhanced))}
  }
  const reach=weaponReach(u,t)
  if(id===117&&u.hammer>t)return {kind:'hammer',dir,reach,...boxArea(meleeActions.boxes.hammer)}
  const powered=u.empowered>t
  const origin=powered&&id===167?staffLanding(u,v):
    powered&&id===193?tempestLanding(u,v,null,u.armorUntil>t):undefined
  if(id===167)action??=basicAttacks(id)[nextSwing(u,t)]
  const box=swingBox(u,action,powered)
  return {kind:'arc',dir,origin,reach,tempest:powered&&id===193,staff:powered&&id===167,...boxArea(box,axeExtension(u,reach))}
}

function inSwing(plan,origin,e){
  return plan.radius!=null?dist(origin,e)<=plan.radius:coversStrike(plan,origin,plan.dir,e)
}

export function swingTargets(g,u,v,plan,hidden,position){
  if(plan.kind==='thunder')return [...new Set(thunderHits(g,u,v,plan,hidden).map(hit=>hit.target))]
  const origin=plan.center??plan.origin??u
  // Mech attacks can also disable a nearby, unlocked defense.
  // A cloud can enter the strike from beyond normal walking range.
  const reach=position?Infinity:strikeRange(plan)+1e-8
  return g.enemies(u,reach,origin).filter(e=>{
    if(structure(e)&&e!==v&&(plan.kind!=='slam'||g.locked(e)))return false
    if(hidden?hidden.has(e):g.concealed(e,u.team))return false
    return inSwing(plan,origin,position?position(e):e)
  })
}

// A held attack can change from punch to bolt or lose its enhancement
// during recovery. Once committed, use the stored direction and release.
function devaraPreview(g,u,v,strike,hidden){
  const t=g.time,lead=g.settings?.leadAim
  const windup=strike&&u.thunderWindup
  if(strike&&(!windup||windup.v!==v||windup.life!==v.life||windup.action!==u.action))return
  const track=lead||visibleMotion(g,hidden)
  const {point,punch,route}=track?attackPositions(g,u,lead):{}
  const moving=g.input.move.x||g.input.move.y||g.input.flick
  const start=!strike?impactTime(t,basicDeadline(u)-t):t
  if(!Number.isFinite(start))return
  const lock=start===t||!point||v.halberd?v:point(v,start)
  // A tap can take one steering step before committing the heading.
  // Reuse the same approach as the tower and reflection warnings.
  let origin
  if(!strike&&(moving||route?.(v))){
    const ticks=Math.round((start-t)*tickRate)
    const steps=point&&(ticks>1||route(v))?Array.from({length:ticks},(_,i)=>point(v,advanceTime(t,(i+1)/tickRate))):undefined
    origin=tapPosition(g,v,start,1,steps)
    if(!origin)return
    u=Object.assign(Object.create(u),origin)
  }
  if(!strike&&dist(u,lock)>attackBoundary(g.attackReach(u,start)))return
  const aim=lock===v?v:Object.assign(Object.create(v),lock)
  const plan=strike?strike.sweep:swingPlan(u,aim,start)
  if(!plan)return
  if(origin)plan.origin=origin
  if(plan.kind==='thunder')return thunderPreview(g,u,v,plan,hidden,point)
  return punchPreview(g,u,v,plan,hidden,punch)
}

// These attacks commit to their aim at windup. Some enhanced attacks
// can also catch bystanders while targeting a structure.
export function trackedSwing(u,t,v){
  if(u.hero.id===129&&u.empowered>t||u.hero.id===538&&spearCount(u,t))return true
  return !u.hero.ranged&&
    (!v||!structure(v)||u.hero.id===114&&u.slam>t)
}

// Ying can keep walking while the weapon falls. Preserve its heading
// and translate only the origin, up to the step before contact.
export function movingSwing(g,u,plan,at,start=g.time){
  if(u.hero.id!==538||plan.kind!=='arc'||g.botPlayer||g.replay||!(g.input.move.x||g.input.move.y))return plan
  return {...plan,origin:steerBefore(g,u,at,start)}
}

function swingWindup(g,v,start,point,route){
  const t=g.time
  const ticks=Math.round((start-t)*tickRate)
  const steps=point&&(ticks>1||route(v))?Array.from({length:ticks},(_,i)=>point(v,advanceTime(t,(i+1)/tickRate))):undefined
  const aim=steps?.at(-1)??v
  const lift=g.input.precision&&!g.input.precision.pending&&g.input.precision.target===v
  const origin=tapPosition(lift?afterPrecisionLift(g):g,v,start,1,steps)
  if(!origin)return
  return {origin,aim}
}

// The dash locks at windup. Its arrow and the contact area must use
// the same movement samples, including steps during a queued attack.
export function heroDashGuide(g,guide,hidden){
  const v=guide?.target
  if(!v?.hero)return guide
  g=attackScene(g)
  const {player:u,time:t}=g
  if(!basicReady(u,t+attackTapWindow))return guide
  const start=impactTime(t,basicDeadline(u)-t)
  if(!(u.empowered>start)||!g.canFocus(v,hidden))return
  const lead=g.settings?.leadAim
  const {point,route}=lead||visibleMotion(g,hidden)?attackPositions(g,u,lead):{}
  const pose=swingWindup(g,v,start,point,route)
  if(!pose)return
  const {origin,aim}=pose
  if(origin===u&&aim===v)return guide
  const from={x:origin.x,y:origin.y}
  const landing=u.hero.id===167?staffLanding(from,aim)??from:tempestLanding(from,aim,null,u.armorUntil>start)
  return {target:v,origin:from,landing}
}

function trackedPreview(g,u,v,strike,hidden){
  const t=g.time,lead=g.settings?.leadAim
  const track=lead||visibleMotion(g,hidden)
  const {point,route}=track?attackPositions(g,u,lead):{}
  let at,start=t,plan=strike?.sweep
  if(strike){
    if(plan.kind==='spear')return spearPreview(g,u,v,plan,point,hidden,true)
    if(plan.kind==='cleave'){
      if(!plan.field&&(!u.dianMotion?.cleave||u.dianMotion.lostTarget))return
      return cleavePreview(g,u,v,plan,point,hidden)
    }
    const contact=plan.kind==='slam'?u.mechJump&&u.mechJump.start+slamContact:u.swingMotion?.contact
    if(!(contact>t))return
    at=impactTime(t,contact-t)
  }else{
    start=impactTime(t,basicDeadline(u)-t)
    if(!Number.isFinite(start))return
    const pose=swingWindup(g,v,start,point,route)
    if(!pose)return
    const {origin,aim}=pose
    const actor=origin===u?u:Object.assign(Object.create(u),origin)
    plan=swingPlan(actor,aim===v?v:Object.assign(Object.create(v),aim),start)
    if(!plan)return
    if(plan.kind==='spear')return spearPreview(g,actor,v,plan,point,hidden)
    if(plan.kind==='cleave')return cleavePreview(g,actor,v,plan,point,hidden)
    if(origin!==u)plan.origin??=origin
    u=actor
    const timing=meleeTiming[plan.kind==='hammer'?'hammer':u.hero.id]
    const delay=plan.kind==='slam'?slamContact:plan.tempest?followContact:
      u.hero.id===167&&u.empowered>start?staffWindup:timing.contact/(1000*attackRate(u,start))
    at=impactTime(start,delay)
  }
  const position=point&&(e=>point(e,at))
  plan=movingSwing(g,u,plan,at,start)
  // Overcharge strikes a fixed circle independently of the primary.
  const slam=plan.kind==='slam',origin=plan.center??plan.origin??u
  const contact=!slam&&swingContact(g,u,v,plan,at,{hidden,point,start:strike?u.attackAt:start})
  if(contact.interrupted||contact.lost){
    const warning=contact.lost?'Attack dodged':'Attack interrupted'
    const description=contact.lost?v.hero.name+' dodges attack':contact.interrupted.hero.name+' interrupts attack'
    return {...contact,plan:{...plan,warning},at,description}
  }
  const lock=slam?position?position(v):v:contact.lock
  const connects=slam?inSwing(plan,origin,lock):contact.connects
  if(!slam&&!connects&&lock===v&&u.hero.id!==538)return
  const active=slam||connects
  const targets=slam?swingTargets(g,u,v,plan,hidden,position).filter(e=>e!==v):contact.targets
  const trails=[]
  if(v.hero&&lock!==v)trails.push({target:v,p:lock,inside:connects})
  if(point&&active){
    for(const e of g.heroes){
      if(e===v||!slam&&e.halberd||!g.canFocus(e,hidden))continue
      const p=position(e),inside=targets.includes(e)
      if(p!==e&&(inside||inSwing(plan,origin,e)))trails.push({target:e,p,inside})
    }
  }
  if(!connects)plan=missWarning(plan,targets)
  const landings=contact.landings,notes=[]
  if(landings)for(const [target,p] of landings){
    trails.push({target,p,inside:true})
    notes.push(target.hero.name+' hit on landing')
  }
  const isolated=connects&&u.hero.id===193&&!targets.length
  const bonus=isolated?'Isolated · ×'+isolatedMultiplier:undefined
  if(isolated)notes.push('Isolated target · '+isolatedMultiplier+'× sword damage')
  return {plan,targets,trails,at,landings,bonus,description:notes.join(' · ')||undefined}
}

function missWarning(plan,targets){
  const extra=targets.filter(e=>e.hero).length
  const others=extra?' · +'+extra+(extra===1?' hero':' heroes'):''
  return {...plan,warning:'Likely miss'+others}
}

function spearPreview(g,u,v,plan,point,hidden,committed=false){
  const live=committed?pendingSpear(g,u):undefined
  if(committed&&!live)return
  const {hits,origin,first}=spearSweep(g,u,v,plan,{point,hidden,live,manual:true})
  if(first==null)return
  const counts=new Map(),trails=[]
  for(const {target,position} of hits){
    if(target.hero&&!counts.has(target)&&position!==target)trails.push({target,p:position,inside:true})
    counts.set(target,(counts.get(target)??0)+1)
  }
  const targets=[...counts.keys()].filter(e=>e!==v)
  const past=live?.seen?.has(v)||live?.windows?.some(w=>w.seen.has(v))
  // Only the guide uses the launch point. Reflection and tower fire
  // still follow Ying even after the wave has left her spear.
  plan={...plan,origin,draw:committed,lo:live?.origin?Math.max(0,live.previous+live.form.lo):plan.lo}
  if(!past&&!counts.has(v)){
    plan=missWarning(plan,targets)
    const p=point&&point(v,first)
    if(v.hero&&p&&p!==v)trails.push({target:v,p,inside:false})
  }
  return {plan,targets,trails,hits,counts}
}

function cleavePreview(g,u,v,plan,point,hidden){
  const trails=[]
  const hits=cleaveHits(g,u,v,plan,point,hidden,trails)
  if(!hits)return
  const targets=hits.filter(h=>h.target!==v).map(h=>h.target)
  if(!plan.field?.seen.has(v)&&!hits.some(h=>h.target===v))plan=missWarning(plan,targets)
  return {plan,targets,trails,hits}
}

export function swingPreview(g,u,v,strike,hidden){
  if(!strike&&u===g.player&&bufferedCast(u,g.time)){
    const scene=attackScene(g)
    if(scene===g)return
    const sweep=swingPreview(scene,scene.player,v,null,hidden)
    if(sweep){
      sweep.plan.origin??={x:scene.player.x,y:scene.player.y}
      if(g.input.bufferedAttack?.target===v)sweep.plan.draw=true
    }
    return sweep
  }
  const t=g.time
  if(!strike&&dist(u,v)>attackBoundary(g.attackReach(u)))return
  if(piercingLane(u))return piercePreview(g,u,v,strike,hidden)
  if(strike?.sweep?.kind==='spear')return trackedPreview(g,u,v,strike,hidden)
  if(u.stun>t||u.moonUntil>t||u.recall>t)return
  if(u.hero.id===537)return devaraPreview(g,u,v,strike,hidden)
  if(!strike&&trackedSwing(u,t,v))return trackedPreview(g,u,v,null,hidden)
  const plan=strike?strike.sweep:swingPlan(u,v,t)
  if(!plan)return
  if(strike&&(plan.kind==='cleave'||plan.kind==='slam'||plan.kind==='arc'||plan.kind==='hammer'))
    return trackedPreview(g,u,v,strike,hidden)
  const targets=swingTargets(g,u,v,plan,hidden).filter(e=>e!==v&&!plan.field?.seen.has(e))
  return {plan,targets}
}

function spearPlan(n,dir,start){
  const {lo,width,reach}=spearForms[n]
  return {kind:'spear',start,dir,n,lo:n===3?0:lo,hi:reach,width}
}

// A directional tap has no portrait marker. Draw the captured heading
// during its reservation and follow Ying only until the wave detaches.
function openSpearGuide(g){
  const {input:i,player:u,time:t}=g
  if(u.hero?.id!==538||!u.hp||g.replay||g.botPlayer||g.winner!=null||
     i.preview||i.aiming||i.precision||i.movePreview||i.cancel)return
  if(i.bufferedAttack?.spear){
    const scene=attackScene(g),order=queuedAttack(scene)
    if(order)return {...spearPlan(order.spear,order.direction,t),origin:scene.player,draw:true}
  }
  const spin=pendingFlurry(u,t)
  if(spin?.free)return {...spearPlan(spin.n,spin.v,u.attackAt),draw:true}
  const fire=g.queue.find(job=>job.u===u&&job.life===u.life&&job.fn.wildfire?.free)?.fn.wildfire
  if(fire&&(fire.origin||fire.uninterrupted()))
    return {...spearPlan(3,fire.v,u.attackAt),origin:fire.origin,lo:Math.max(0,fire.previous+fire.form.lo),draw:true}
}

// Reuse the projected skill strips on both rendering paths. The targeting
// circle still represents how far the primary lock can reach.
export function swingGuide(g,marker,displayPoint){
  const plan=openSpearGuide(g)??marker?.sweep?.plan,i=g.input
  if(!plan||plan.kind==='thunder'||!plan.draw&&!i.attack&&!i.movePreview&&(!i.precision||i.precision.pending))return
  if(plan.radius)return [{name:'zone',point:plan.center,radius:plan.radius,angle:0,opacity:.55}]
  const {origin,dir,lo,hi,width}=plan
  const point=ahead(origin??displayPoint(g.player),dir,(lo+hi)/2)
  return [{name:'line',point,radius:width,depth:(hi-lo)/2,
    angle:Math.atan2(dir.y,dir.x)-Math.PI/2,opacity:.6}]
}
