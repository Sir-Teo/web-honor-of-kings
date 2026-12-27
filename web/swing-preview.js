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
import {featherBox,featherOrigin,featherCovers} from './garuda.js'
import {attackRate,basicDeadline} from './attack-speed.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {inPunchRange,punchBox,punchReach,thunderSlices,thunderWave,thunderImpact,echoTarget} from './devara.js'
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

// Devara's wave travels independently of the locked bolt. The same
// enemy can take a wave hit and one lightning bounce at different times.
export function thunderHits(g,u,v,plan,hidden){
  const {dir,t,main,release,legacy,wave}=plan,hits=[]
  const visible=e=>!(hidden?hidden.has(e):g.concealed(e,u.team))
  if(wave){
    const seen=new Set([v])
    let last=0
    for(let n=Math.ceil((release+wave.launch/1000)*tickRate-1e-8);last<wave.launch+wave.span;n++){
      const age=(n/tickRate-release)*1000
      thunderSlices(wave,last,age,(lo,hi,width)=>{
        const area={lo,hi,width}
        for(const e of g.enemies(u,strikeRange(area)+1e-8)){
          if(structure(e)||seen.has(e)||!coversStrike(area,u,dir,e)||!visible(e))continue
          seen.add(e)
          hits.push({target:e,at:[advanceTime(t,n/tickRate)],source:'Wave',magic:true})
        }
      })
      last=age
    }
  }
  if(legacy){
    const seen=new Set([v])
    let target=v,at=main
    while(seen.size<4){
      target=echoTarget(g,u,target,seen,visible)
      if(!target)break
      seen.add(target)
      hits.push({target,at:[at],source:'Echo'})
      at=impactTime(at,.11)
    }
  }
  return hits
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

// Dragging selects a future swing. A committed feather keeps its
// heading while the release point follows Garuda until the hand opens.
function featherPreview(g,u,v,strike,hidden){
  const shot=strike&&g.feathers.find(p=>p.u===u&&p.hand&&p.life===u.life)
  if(strike&&!shot)return
  const next=impactTime(g.time,basicDeadline(u)-g.time)
  const swing=shot?u.swing:nextSwing(u,next)
  const dir=shot?shot.v:leapFacing(u,v)
  const {side,width,reach}=featherBox(swing)
  const origin=featherOrigin(u,dir,side)
  const plan={kind:'feather',dir,origin,lo:0,hi:reach,width,swing,draw:!!shot}
  const targets=[]
  for(const e of g.enemies(u,Math.hypot(reach,width)+1e-7,origin)){
    if(!g.canFocus(e,hidden))continue
    const x=e.x-origin.x,y=e.y-origin.y
    if(!featherCovers(x*dir.x+y*dir.y,x*dir.y-y*dir.x,reach,width))continue
    if(e===v)plan.primary=true
    else targets.push(e)
  }
  return {plan,targets}
}

export function swingPreview(g,u,v,strike,hidden){
  const t=g.time
  if(u.stun>t||u.moonUntil>t||u.recall>t)return
  if(!strike&&dist(u,v)>g.attackReach(u))return
  if(u.hero.id===110)return featherPreview(g,u,v,strike,hidden)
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
    if(plan.kind==='slam'&&!u.mechJump||
      (plan.kind==='punch'||plan.kind==='thunder')&&!u.thunderWindup)return
    if(plan.kind==='punch'&&dist(u,v)>punchReach(u.thunderWindup.enhanced))return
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
