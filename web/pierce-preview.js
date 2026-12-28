import {nextSwing} from './heroes.js'
import {attackRate,basicDeadline} from './attack-speed.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {leapFacing} from './dian-wei.js'
import {featherBox,featherOrigin,featherCovers,featherImpact,featherReach,featherSpeed,featherBack,featherDepth} from './garuda.js'
import {barrageReady,barrageRounds,barrageShape,canStrafe,strafeImpact,strafePath,strafeCovers} from './luban.js'
import {maxStrideSpeed,stridePositions,sweepFrames,walkPending} from './stride.js'
import {dist} from './kits.js'
import {enemyDistance} from './targeting.js'
import {basicBlocked} from './strikes.js'
import {advanceNimbus,copyNimbus,endRecall,recallTick} from './wukong.js'

// The tap ring normally lasts 350 ms. Keep the committed bearing for
// the rest of that attack, including a released round after interruption.
export function piercingActive(g,u){
  if(u.hero.id===110)return g.feathers.some(p=>p.u===u&&p.seen&&p.attackAt===u.attackAt&&p.life===u.life)
  if(u.hero.id===112&&u.lastStrike?.strafe)
    return u.swingMotion?.strafe!=null&&u.swingMotion.pulse<2||
      g.strafes.some(p=>p.u===u&&p.attackAt===u.attackAt)
  return false
}

function featherLane(g,u,strike,dir,start){
  const shot=strike&&g.feathers.find(p=>p.u===u&&p.seen&&p.attackAt===u.attackAt&&p.life===u.life)
  if(strike&&!shot)return
  const swing=shot?u.swing:nextSwing(u,start)
  const {side,width,reach}=featherBox(swing)
  const flying=shot&&!shot.hand
  if(shot)dir=shot.v
  const origin=featherOrigin(flying?shot:u,dir,side)
  const hi=shot?shot.left:reach,front=flying?0:featherReach
  const release=flying?g.time:shot?.release??start+featherImpact(attackRate(u,start),0)
  const steps=sweepFrames(g.time,{release,front,speed:featherSpeed,
    duration:(hi-front)/featherSpeed,area:{lo:front,hi,width}})
  const lo=flying?-featherBack(shot):0
  for(const step of steps)step.lo=Math.max(lo,step.lo-featherDepth)
  const plan={kind:'feather',dir,origin,lo,hi,width,swing,draw:!!shot?.hand}
  return {plan,rounds:[{steps,seen:shot?.seen}]}
}

function strafeLane(g,u,strike,dir,start){
  const shots=[]
  const count=barrageRounds(g,u)
  if(strike){
    if(!strike.strafe)return
    for(const p of g.strafes)if(p.u===u&&p.attackAt===u.attackAt)shots.push(p)
    const m=u.swingMotion
    // Releases run before walking. A fresh steering order cannot cancel
    // a shot already due next tick. Continuous steering gets one round.
    if(m?.strafe!=null&&canStrafe(u,g.time)){
      const newStep=count===1&&(!m.startedMoving||m.pulse>=0)
      for(const job of g.queue){
        const p=job.fn.strafe
        if(p?.u!==u||job.life!==u.life||p.lane!==m.lane)continue
        if(newStep&&job.at>g.time+1/tickRate+1e-8)break
        shots.push(p)
        if(count===1)break
      }
    }
    if(!shots.length)return
    dir=shots[0].v
  }else{
    const rate=attackRate(u,start)
    for(let i=0;i<count;i++)shots.push({release:start+strafeImpact(rate,i,0),distance:0})
  }
  const {width,reach:hi}=barrageShape
  const {front,back,travelLimit,velocity:speed}=strafePath
  const rounds=shots.map(({release,seen,distance})=>{
    const steps=sweepFrames(g.time,{release,front,speed,duration:travelLimit/speed,area:{lo:back,hi,width}})
    steps[0].lo=distance+back
    return {steps,seen}
  })
  const plan={kind:'strafe',origin:shots[0].start??u,dir,width,lo:0,hi,draw:!!strike}
  return {plan,rounds}
}

// Trace the same sweeps for hit rings, remaining rounds and Sunpool.
// Each round can touch a unit only once, even if that contact is blocked.
export function piercePreview(g,u,v,strike,hidden){
  if(!strike&&(u.stun>g.time||u.moonUntil>g.time||u.recall>g.time))return
  const start=strike?g.time:impactTime(g.time,basicDeadline(u)-g.time)
  if(!Number.isFinite(start)||!strike&&u.hero.id===112&&!barrageReady(u,start))return
  const point=g.settings?.leadAim&&stridePositions(g,u)
  return pierceAt(g,u,v,start,point,{strike,hidden})
}

// Cache each position before movement. A damaging round grounds the
// rider before later rounds, including when the hit is over a wall.
function ridePath(g,e){
  const body={x:e.x,y:e.y},points=[e],until=recallTick(e,g.time)
  const pending=walkPending(g,e)?1:0
  copyNimbus(body,e)
  let landed
  function before(at){
    if(landed&&at>=landed.at)return landed.p
    if(at>until)return e.spawn
    const n=Math.round((at-g.time)*tickRate)-1+pending
    while(points.length<=n){
      advanceNimbus(body,advanceTime(g.time,(points.length-pending)/tickRate))
      points.push({x:body.x,y:body.y})
    }
    return points[Math.max(0,n)]
  }
  function ground(at){
    if(landed)return
    endRecall(body)
    landed={at,p:{x:body.x,y:body.y}}
  }
  return {before,ground,away:at=>!landed&&at>until}
}

// The defense preview already has a windup clock and a shared path
// from the current tick. Do not insert another tick before the sweep.
export function pierceAt(g,u,v,start,point,{strike,hidden,clock=g}={}){
  // A visible flight is committed even with walking lead disabled.
  let rides
  for(const e of g.heroes)if(e.nimbus&&g.canFocus(e,hidden))
    (rides??=new Map()).set(e,ridePath(clock,e))
  const walk=point
  if(rides)point=(e,at)=>rides.get(e)?.before(at)??(walk?walk(e,at):e)
  const gone=!strike&&rides?.get(v)?.away(start)
  const lock=point&&!strike&&!gone?point(v,start):v
  const dir=leapFacing(u,lock)
  const feather=u.hero.id===110
  const lane=feather?featherLane(g,u,strike,dir,start):strafeLane(g,u,strike,dir,start)
  if(!lane)return
  const {plan,rounds}=lane
  const {origin,width,hi,dir:heading}=plan
  const targets=[],trails=[],hits=[]
  const preview={plan,targets,trails,hits,point}
  if(gone||!strike&&dist(u,lock)>g.attackReach(u,start)){
    plan.warning='Leaving range'
    if(v.hero&&lock!==v)trails.push({target:v,p:lock,inside:false})
    return preview
  }
  const horizon=walk?(rounds.at(-1).steps.at(-1).n-1)/tickRate:0
  const along=p=>(p.x-origin.x)*heading.x+(p.y-origin.y)*heading.y
  const across=p=>(p.x-origin.x)*heading.y-(p.y-origin.y)*heading.x
  const covers=(d,x,lo,end)=>feather?featherCovers(d-lo,x,end-lo,width):
    strafeCovers(d,x,lo-strafePath.back,end-strafePath.front)
  const radius=Math.hypot(Math.max(hi,-plan.lo),width)+1e-7+maxStrideSpeed*horizon
  // A rider can enter from outside walking reach. Preserve unit order
  // for same-tick Strafe contacts and shared weapon effects.
  for(const e of g.units){
    const ride=rides?.get(e)
    if(!ride&&enemyDistance(u,e,origin,radius,g.time)<0)continue
    if(!g.canFocus(e,hidden))continue
    let count=0,near,gap=Infinity
    for(const {steps,seen} of rounds){
      if(seen?.has(e))continue
      for(const step of steps){
        if(ride?.away(step.at))break
        const p=point?point(e,step.at):e,d=along(p)
        // A cloud can outrun even the tip. Mark its closest approach
        // when the shot never reaches the rider along the firing axis.
        if(ride){
          const miss=Math.hypot(Math.max(0,d-step.hi,step.lo-d),Math.max(0,Math.abs(across(p))-width))
          if(miss<gap){gap=miss;near=p}
        }else if(!near&&d<=step.hi)near=p
        if(!covers(d,across(p),step.lo,step.hi))continue
        const hit={target:e,along:d,at:[step.at]}
        // Tower aggression is checked before a rider lands on safe ground.
        if(ride)hit.position=p
        hits.push(hit)
        if(!count&&e.hero&&p!==e)trails.push({target:e,p,inside:true})
        if(ride&&!basicBlocked(u,e,step.at)&&!g.practice?.guard.has(e))ride.ground(step.at)
        count++
        break
      }
    }
    if(count){
      if(e===v){plan.primary=true;plan.count=count}
      else targets.push(e)
    }else if(e.hero&&near&&near!==e&&covers(along(e),across(e),plan.lo,hi))
      trails.push({target:e,p:near,inside:false})
  }
  hits.sort((a,b)=>a.at[0]-b.at[0]||(feather?a.along-b.along:0))
  if(!plan.primary&&!rounds.some(r=>r.seen?.has(v))&&(walk||rides?.has(v)))plan.warning='Likely miss'
  return preview
}
