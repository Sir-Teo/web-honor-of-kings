import {tempestBox,tempestPoint,isolatedMultiplier} from './kaizer.js'
import {tempestCuts,tempestRecovery} from './kaizer-motion.js'
import {advanceTime,tickRate} from './match-clock.js'
import {coversStrike} from './strike-shapes.js'
import {enemyDistance} from './targeting.js'
import {inSight} from './vision.js'

// The queue opens each box at its authored pose. Subsequent scans
// follow the caster, even through the last two ticks after recovery.
function frames(t,{dash,cut,v},u,h){
  const result=[],start=dash.start,motion=u?u.tempestDash:dash
  const first=Math.max(1,Math.ceil((start+cut.at-t)*tickRate-1e-8))
  for(let n=first;;n++){
    const at=advanceTime(t,n/tickRate)
    if(at+1e-8>=start+cut.until||u?.stun>at)break
    if(h?.immune>at)continue
    const point=motion?tempestPoint(motion,at):u
    const origin=n===first&&t+1e-8<start+cut.at?tempestPoint(dash,start+cut.at):point
    result.push({at,n,point,...tempestBox(cut,origin,v)})
  }
  return result
}

export function pendingTempest(g,job,h){
  const {u}=job,source=job.fn.field,{dash}=source
  if(!u.hp||u.retired||job.life!==u.life||dash.cancelled||
     g.time+1e-8<dash.end&&(u.tempestDash!==dash||u.action!==dash.action||u.stun>advanceTime(g.time,1/tickRate)))return
  return frames(g.time,source,u,h)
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
    if(e===h||e.kind==='tower'||e.kind==='base'||enemyDistance(u,e,f.origin,radius,f.at)<0||
       !coversStrike(f,f.origin,f.v,e)||g.concealed(e,h.team))continue
    return source.power
  }
  return source.power*isolatedMultiplier
}

// The held guide includes queue time. Practice reports time from
// release, so use the same samples with a different clock origin.
export function tempestPlan(now,start,u,v,path){
  const dash={from:path.origin??u,mid:path.mid,to:path.end,start,end:advanceTime(start,tempestRecovery)}
  const armored=u.armorUntil>start||u.summoning>now&&u.summoning<=start
  const cuts=tempestCuts[Number(armored)].map(cut=>frames(now,{dash,cut,v}))
  return {dash,armored,cuts}
}

export function tempestDrill(now,start,u,p,v,path){
  return tempestPlan(now,start,u,v,path).cuts.map(steps=>{
    const hit=steps.find(f=>coversStrike(f,f.origin,v,p))
    return hit&&(hit.at-start).toFixed(2)+'s'
  })
}
