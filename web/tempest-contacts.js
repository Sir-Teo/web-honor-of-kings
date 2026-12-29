import {tempestPose} from './brand-aim.js'
import {tempestBox,tempestPoint,isolatedMultiplier} from './kaizer.js'
import {tempestCuts,tempestRecovery} from './kaizer-motion.js'
import {advanceTime,tickRate} from './match-clock.js'
import {coversStrike} from './strike-shapes.js'
import {enemyDistance} from './targeting.js'
import {inSight} from './vision.js'
import {arenaRadius,halberdInterrupt,halberdPoint} from './lu-bu.js'

// Kaizer moves before Lu Bu lands. The cut scans run in the queue
// afterwards, so a launch also cancels a scan on the very same tick.
function tempestStop(g,u,dash,until,viewer,hidden){
  let stop
  for(const e of g.heroes){
    if(!e.halberd||!e.hp||e.retired||e.team===u.team||
       (hidden?hidden.has(e):g.concealed(e,viewer)))continue
    const launch=halberdInterrupt(g,u,e,until)
    if(!launch||stop&&stop.at<=launch.at)continue
    const {at,center}=launch
    const before=at<=dash.start
    let point
    if(before)point=u===g.player?tempestPose(g,u,at,u.tempestDash):
      u.tempestDash?tempestPoint(u.tempestDash,at):dash.from
    else point=g.time>=dash.end?u:tempestPoint(dash,at)
    if(Math.hypot(point.x-center.x,point.y-center.y)<=arenaRadius+1e-8)
      stop={...launch,point,before}
  }
  return stop
}

// The queue opens each box at its authored pose. Subsequent scans
// follow the caster, even through the last two ticks after recovery.
function frames(t,{dash,cut,v},u,h,stop,tail){
  const result=[],start=dash.start,motion=u?u.tempestDash:dash
  const first=Math.max(1,Math.ceil((start+cut.at-t)*tickRate-1e-8))
  for(let n=first;;n++){
    const at=advanceTime(t,n/tickRate)
    if(at+1e-8>=start+cut.until||u?.stun>at||stop&&at>=stop.at)break
    if(h?.immune>at)continue
    const point=tail&&at>dash.end?tail(at):motion?tempestPoint(motion,at):u
    const origin=n===first&&t+1e-8<start+cut.at?tempestPoint(dash,start+cut.at):point
    result.push({at,n,point,...tempestBox(cut,origin,v)})
  }
  return result
}

export function pendingTempest(g,job,h){
  const {u}=job,source=job.fn.field,{dash}=source
  if(!u.hp||u.retired||job.life!==u.life||dash.cancelled||
     g.time+1e-8<dash.end&&(u.tempestDash!==dash||u.action!==dash.action||u.stun>advanceTime(g.time,1/tickRate)))return
  const stop=tempestStop(g,u,dash,dash.start+source.cut.until,h?.team??u.team)
  return frames(g.time,source,u,h,stop)
}

export function tempestPathWarning(g,job,h,source){
  const {u}=job,{launch,seen}=source
  if(u.team===h.team||seen.has(h)||g.concealed(u,h.team)||!inSight(g,u,h.team,h))return
  const path=pendingTempest(g,job,h)
  if(path?.length)return {u,slot:1,source,frames:path,requiresContact:true,
    name:launch?'Tempest launch':u.hero.skills[1][0]}
}

// A second body denies the isolation bonus even when already struck
// by this cut. Hidden bodies must not change defensive advice.
export function tempestPower(g,u,h,source,f){
  const radius=Math.hypot(f.hi,f.width)
  for(const e of g.units){
    const p=halberdPoint(e,f.at)
    if(e===h||!p||e.kind==='tower'||e.kind==='base'||enemyDistance(u,e,f.origin,radius,f.at,p)<0||
       !coversStrike(f,f.origin,f.v,p)||g.concealed(e,h.team))continue
    return source.power
  }
  return source.power*isolatedMultiplier
}

// An older Tempest runs first when the two launches share a tick.
// The caster has already moved, but a stun stops even that tick's cut.
function earlierLaunch(g,u,dash,hidden,stop){
  if(u!==g.player)return stop
  for(const job of g.queue){
    const cut=job.fn.field
    if(cut?.kind!=='tempest'||!cut.launch||hidden?.has(job.u))continue
    const warning=tempestPathWarning(g,job,u,cut)
    if(!warning)continue
    for(const {at,origin,v,...box} of warning.frames){
      if(stop&&stop.at<=at)break
      const before=at<=dash.start
      const point=tempestPose(g,u,at,before?u.tempestDash:dash)
      if(u.untargetableUntil>at||!coversStrike(box,origin,v,point))continue
      if(!(u.indomitable>at||u.invulnerable>at||u.shroud>at))
        stop={target:job.u,point,at,before}
      break
    }
  }
  return stop
}

// The held guide includes queue time. Practice reports time from
// release, so use the same samples with a different clock origin.
export function tempestPlan(g,start,u,v,path,hidden){
  const now=g.time
  const dash={from:path.origin??u,mid:path.mid,to:path.end,start,end:advanceTime(start,tempestRecovery)}
  const armored=u.armorUntil>start||u.summoning>now&&u.summoning<=start
  const form=tempestCuts[Number(armored)]
  const knockup=tempestStop(g,u,dash,start+form.at(-1).until-1e-8,u.team,hidden)
  const stop=earlierLaunch(g,u,dash,hidden,knockup)
  // Recovery ends at 600 ms. The final 100 ms of scans can still
  // catch a target on the first step out of the dash.
  const tail=u===g.player?at=>tempestPose(g,u,at,dash):undefined
  const cuts=form.map(cut=>frames(now,{dash,cut,v},null,null,stop,tail))
  return {dash,armored,cuts,stop}
}

export function tempestDrill(plan,start,p,v){
  return plan.cuts.map(steps=>{
    const hit=steps.find(f=>{
      const point=halberdPoint(p,f.at)
      return point&&coversStrike(f,f.origin,v,point)
    })
    return hit&&(hit.at-start).toFixed(2)+'s'
  })
}
