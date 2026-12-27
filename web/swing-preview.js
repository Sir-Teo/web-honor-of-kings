import {basicAttacks,nextSwing} from './heroes.js'
import {swingInReach} from './melee.js'
import {axeExtension,boxArea,structure,swingBox} from './melee-area.js'
import {meleeActions} from './assets/melee-actions.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {staffLanding} from './wukong.js'
import {tempestLanding} from './kaizer.js'
import {cleaveCenter,cleaveMotion,leapFacing} from './dian-wei.js'
import {cleaveRadius} from './dian-motion.js'
import {ahead,slamForward,slamRadius} from './mech-timing.js'
import {featherBox,featherOrigin,featherCovers,featherImpact,featherReach,featherSpeed} from './garuda.js'
import {blastPoint,maxStrideSpeed,projectileStride,strideSamples,sweepFrames} from './stride.js'
import {attackRate,basicDeadline} from './attack-speed.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {inPunchRange,punchBox,punchReach,thunderWave,thunderImpact,thunderRange} from './devara.js'
import {thunderHits,thunderPreview} from './thunder-preview.js'
export {thunderHits}
import {spearCount,spearForms} from './ying.js'
import {dist} from './kits.js'

export const canSweep=u=>u.hero.range<=4||u.hero.id===537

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
    return {kind:'cleave',dir,center:cleaveCenter(motion,v),radius:cleaveRadius}
  }
  if(id===538){
    const n=spearCount(u,t)
    if(n){
      const {lo,width,reach}=spearForms[n]
      return {kind:'spear',dir,n,lo:n===3?0:lo,hi:reach,width}
    }
  }
  if(structure(v))return
  if(id===537){
    if(!inPunchRange(u,v,t)){
      const legacy=u.legacyUntil>t,enhanced=u.thunderHit>t
      if(!enhanced&&!legacy)return
      const rate=attackRate(u,t)
      const release=thunderImpact(u,v,t,rate,0).delay
      const main=impactTime(t,thunderImpact(u,v,t,rate,dist(u,v)).delay)
      return {kind:'thunder',dir,t,main,release,legacy,wave:enhanced&&thunderWave(legacy)}
    }
    return {kind:'punch',dir,...boxArea(punchBox(u.thunderHit>t))}
  }
  if(id===117&&u.hammer>t)return {kind:'hammer',dir,reach:u.range,...boxArea(meleeActions.boxes.hammer)}
  const powered=u.empowered>t
  const origin=powered&&id===167?staffLanding(u,v):
    powered&&id===193?tempestLanding(u,v,null,u.armorUntil>t):undefined
  if(id===167)action??=basicAttacks(id)[nextSwing(u,t)]
  const box=swingBox(u,action,powered)
  return {kind:'arc',dir,origin,reach:u.range,...boxArea(box,axeExtension(u,u.range))}
}

export function swingTargets(g,u,v,plan,hidden){
  if(plan.kind==='thunder')return [...new Set(thunderHits(g,u,v,plan,hidden).map(hit=>hit.target))]
  const origin=plan.center??plan.origin??u
  // Mech attacks can also disable a nearby, unlocked defense.
  return g.enemies(u,strikeRange(plan)+1e-8,origin).filter(e=>{
    if(structure(e)&&e!==v&&(plan.kind!=='slam'||g.locked(e)))return false
    if(!plan.radius&&!coversStrike(plan,origin,plan.dir,e))return false
    return !(hidden?hidden.has(e):g.concealed(e,u.team))
  })
}

// The first frame sweeps out from Garuda's body. Later frames begin
// at the last leading edge, so a late crossing behind the dart misses.
function featherSteps(t,release,reach,width){
  const front=featherReach,speed=featherSpeed
  const steps=sweepFrames(t,{release,front,speed,duration:(reach-front)/speed,
    area:{lo:front,hi:reach,width}})
  steps[0].lo=0
  return steps
}

function featherPass(plan,e,track,steps,trails){
  const {origin,dir,width,hi}=plan
  const along=p=>(p.x-origin.x)*dir.x+(p.y-origin.y)*dir.y
  const across=p=>(p.x-origin.x)*dir.y-(p.y-origin.y)*dir.x
  const inside=featherCovers(along(e),across(e),hi,width)
  if(!track)return inside
  const points=strideSamples(e,track,steps)
  let near
  for(let i=0;i<steps.length;i++){
    const p=points[i],d=along(p),step=steps[i]
    if(featherCovers(d-step.lo,across(p),step.hi-step.lo,width)){
      if(e.hero)trails.push({target:e,p,inside:true})
      return true
    }
    if(!near&&d<=step.hi)near=p
  }
  if(e.hero&&inside)trails.push({target:e,p:near??points.at(-1),inside:false})
  return false
}

// Dragging selects a future swing. A committed feather keeps its
// heading while the release point follows Garuda until the hand opens.
function featherPreview(g,u,v,strike,hidden){
  const shot=strike&&g.feathers.find(p=>p.u===u&&p.hand&&p.life===u.life)
  if(strike&&!shot)return
  const next=impactTime(g.time,basicDeadline(u)-g.time)
  if(!shot&&!Number.isFinite(next))return
  const swing=shot?u.swing:nextSwing(u,next)
  const lead=g.settings?.leadAim
  const lock=lead&&!shot?blastPoint(g,u,v,next-g.time):v
  const dir=shot?shot.v:leapFacing(u,lock)
  const {side,width,reach}=featherBox(swing)
  const origin=featherOrigin(u,dir,side)
  const plan={kind:'feather',dir,origin,lo:0,hi:reach,width,swing,draw:!!shot}
  const targets=[],trails=[]
  if(lock!==v&&dist(u,lock)>g.attackReach(u,next)){
    plan.warning='Leaving range'
    if(v.hero)trails.push({target:v,p:lock,inside:false})
    return {plan,targets,trails}
  }
  const steps=lead&&featherSteps(g.time,shot?.release??next+featherImpact(attackRate(u,next),0),reach,width)
  const horizon=steps?(steps.at(-1).n-1)/tickRate:0
  const radius=Math.hypot(reach,width)+1e-7
  for(const e of g.enemies(u,radius+maxStrideSpeed*horizon,origin)){
    if(!g.canFocus(e,hidden))continue
    const track=lead&&projectileStride(g,u,e)
    if(lead&&dist(origin,e)>radius+(track?.speed??0)*horizon)continue
    if(!featherPass(plan,e,track,steps,trails))continue
    if(e===v)plan.primary=true
    else targets.push(e)
  }
  if(lead&&!plan.primary)plan.warning='Likely miss'
  return {plan,targets,trails}
}

// A held attack can change from punch to bolt or lose its enhancement
// during recovery. Once committed, use the stored direction and release.
function devaraPreview(g,u,v,strike,hidden){
  const t=g.time,lead=g.settings?.leadAim
  const windup=strike&&u.thunderWindup
  if(strike&&(!windup||windup.v!==v||windup.life!==v.life||windup.action!==u.action))return
  const start=!strike&&lead?impactTime(t,basicDeadline(u)-t):t
  if(!Number.isFinite(start))return
  const lock=start===t?v:blastPoint(g,u,v,start-t)
  if(!strike&&lead&&dist(u,lock)>g.attackReach(u,start)-u.range+thunderRange(u,start))return
  const aim=lock===v?v:Object.assign(Object.create(v),lock)
  const plan=strike?strike.sweep:swingPlan(u,aim,start)
  if(!plan)return
  if(plan.kind==='thunder')return thunderPreview(g,u,v,plan,hidden)
  const enhanced=windup?windup.enhanced:u.thunderHit>start
  if(!lead){
    if(strike&&dist(u,v)>punchReach(enhanced))return
    return {plan,targets:swingTargets(g,u,v,plan,hidden).filter(e=>e!==v)}
  }
  const release=windup?windup.at:start+thunderImpact(u,aim,start,attackRate(u,start),0).delay
  const delay=impactTime(t,release-t)-t
  if(dist(u,blastPoint(g,u,v,delay))>punchReach(enhanced))return
  const targets=[],trails=[]
  for(const e of g.enemies(u,strikeRange(plan)+maxStrideSpeed*delay+1e-8)){
    if(e===v||structure(e)||(hidden?hidden.has(e):g.concealed(e,u.team)))continue
    const p=blastPoint(g,u,e,delay)
    if(!coversStrike(plan,u,plan.dir,p))continue
    targets.push(e)
    if(e.hero&&p!==e)trails.push({target:e,p,inside:true})
  }
  return {plan,targets,trails}
}

export function swingPreview(g,u,v,strike,hidden){
  const t=g.time
  if(u.stun>t||u.moonUntil>t||u.recall>t)return
  if(!strike&&dist(u,v)>g.attackReach(u))return
  if(u.hero.id===110)return featherPreview(g,u,v,strike,hidden)
  if(u.hero.id===537)return devaraPreview(g,u,v,strike,hidden)
  const plan=strike?strike.sweep:swingPlan(u,v,t)
  if(!plan)return
  if(strike){
    // Cleave stays fixed after impact. Only show bystanders that can
    // still enter on a future tick, even after the charge has ended.
    if(plan.kind==='cleave'){
      if(plan.field){
        if(impactTime(t,0)+1e-8>=plan.field.until)return
      }else if(!u.dianMotion?.cleave||u.dianMotion.lostTarget)return
    }
    if(plan.kind==='slam'&&!u.mechJump)return
    if(plan.kind==='arc'||plan.kind==='hammer'){
      const origin=plan.origin??u
      if(!(u.swingMotion?.contact>t)||!swingInReach({v,reach:plan.reach},origin))return
      // Blade Tempest requires full reach at landing before it queues the swing.
      if(u.tempestDash?.shot?.v===v&&dist(origin,v)>u.range)return
    }
  }
  const targets=swingTargets(g,u,v,plan,hidden).filter(e=>e!==v&&!plan.field?.seen.has(e))
  return {plan,targets}
}

// Reuse the projected skill strips on both rendering paths. The targeting
// circle still represents how far the primary lock can reach.
export function swingGuide(g,marker,displayPoint){
  const plan=marker?.sweep?.plan,i=g.input
  if(!plan||plan.kind==='thunder'||!plan.draw&&!i.attack&&!i.movePreview&&(!i.precision||i.precision.pending))return
  if(plan.radius)return [{name:'zone',point:plan.center,radius:plan.radius,angle:0,opacity:.55}]
  const {origin,dir,lo,hi,width}=plan
  const point=ahead(origin??displayPoint(g.player),dir,(lo+hi)/2)
  return [{name:'line',point,radius:width,depth:(hi-lo)/2,
    angle:Math.atan2(dir.y,dir.x)-Math.PI/2,opacity:.6}]
}
