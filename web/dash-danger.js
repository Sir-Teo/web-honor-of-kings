import {fork} from './unit.js'
import {dashPath,starPaths,dashContact,queuedDashPaths,queuedDashHero} from './dash-contacts.js'
import {coversStrike} from './strike-shapes.js'
import {walkLocked,walkStep,unsafeWalk} from './ground-danger.js'
import {clearLine} from './nav.js'
import {tickRate,advanceTime} from './match-clock.js'
import {reacted,dodgeClearance} from './difficulty.js'
import {slingMark} from './contact-control.js'
import {shroudGuardEnd,advanceContact} from './wukong.js'

function incoming(g,h,dt){
  const paths=[]
  let queued=false
  function include(path){
    if(path&&(dt==null||reacted(g,h,path.source,dt)))paths.push(path)
  }
  for(const u of g.heroes){
    if(queuedDashHero(u.hero?.id)&&u.team!==h.team)queued=true
    include(dashPath(g,u,h))
    if(u.star)starPaths(g,u,h,include)
  }
  if(queued)queuedDashPaths(g,h,include)
  return paths
}

function impacts(h,paths,point,track=false){
  const hits=[]
  for(const path of paths){
    const frame=track&&path.tracked?path.contact:dashContact(path,h,point)
    if(frame)hits.push({path,frame,at:frame.at})
  }
  // Movement contacts precede Cloudchaser's scheduled slash. Shroud
  // consumes one skill, then protects every hit inside its guard window.
  let guard=h.invulnerable,shroud=h.shroud
  // Starburn scans before other dashes. Cleave queues a basic hit last.
  const order=path=>path.star?-1:path.melee?3:path.slot
  return hits.sort((a,b)=>a.at-b.at||order(a.path)-order(b.path)).filter(({path,at})=>{
    if(guard>at)return false
    if(!path.burn&&!path.melee&&shroud>at){
      shroud=0;guard=shroudGuardEnd(at)
      return false
    }
    // Physical immunity alone does not prevent a launch or a slow.
    if(path.pure||path.magic||!(h.immune>at))return true
    return !(h.indomitable>at||path.source.kind==='advance'||path.spear&&!path.stun)
  })
}

// Once a hero leaves a stationary circle or a 120° fan on a straight
// line, no later pulse can reach them. Stop just outside the boundary
// instead of requiring three seconds of open ground in that direction.
function fireExit(g,h,hits,dt){
  const {frame,at}=hits[0],{origin,v}=frame
  if(walkLocked(g,h)||!coversStrike(frame,origin,v,h))return
  const away=Math.atan2(h.y-origin.y,h.x-origin.x)
  const limit=hits.at(-1).frame.n
  const fighting=Object.assign(fork(h),{lastFight:at,combatUntil:at+5})
  let best=Infinity,exit
  for(let i=0;i<16;i++){
    const angle=away+i*Math.PI/8,dir={x:Math.cos(angle),y:Math.sin(angle)}
    const pos=d=>({x:h.x+dir.x*d,y:h.y+dir.y*d})
    let d=0
    for(let n=dt?0:1;n<limit;n++){
      const t=advanceTime(g.time,n/tickRate)
      const step=walkStep(g,t>=at?fighting:h,dir,t,n?1/tickRate:dt)
      if(!step)continue
      d+=step
      if(coversStrike(frame,origin,v,pos(d)))continue
      const left=hits.filter(hit=>hit.frame.n<=n).length
      const end=pos(d+dodgeClearance)
      const score=left*20+d+.01*Math.hypot(end.x-h.spawn.x,end.y-h.spawn.y)
      if(score<best&&clearLine(h,end)&&!unsafeWalk(g,h,null,dir,end,!!dt)){
        best=score
        exit={...dir,d:d+dodgeClearance,partial:left>0,left}
      }
      break
    }
  }
  return exit
}

// Movement on an impact tick is too late. Check both stopping at the
// arrow and continuing in its direction until the last active box closes.
function escape(g,h,paths,first,dt){
  if(first.path.locked||walkLocked(g,h)||!dt&&first.frame.n===1)return
  const ticks=Math.max(...paths.map(p=>p.frames.at(-1).n))
  const {v}=first.frame,side=Math.atan2(v.x,-v.y)
  let best=Infinity,exit
  for(let i=0;i<16;i++){
    const a=side+i*Math.PI/8,dir={x:Math.cos(a),y:Math.sin(a)}
    const distances=[0]
    let d=0
    for(let n=0;n<ticks;n++){
      if(n||dt)d+=walkStep(g,h,dir,advanceTime(g.time,n/tickRate),n?1/tickRate:dt)
      distances.push(d)
    }
    if(!distances[first.frame.n])continue
    const point=r=>({x:h.x+dir.x*r,y:h.y+dir.y*r})
    const end=point(d)
    if(!clearLine(h,end)||unsafeWalk(g,h,null,dir,end,!!dt))continue
    const clear=limit=>paths.every(p=>p.locked||p.frames.every(f=>{
      if(h.untargetableUntil>f.at)return true
      // Shroud can cover an opening slash but expire before the
      // launch. A route still has to leave any unguarded later scans.
      if(first.path.source.kind==='tempest'&&first.path.source.launch&&p.source.dash===first.path.source.dash&&
         !p.source.launch&&(h.invulnerable>f.at||paths.length===2&&h.shroud>f.at))return true
      const pos=point(Math.min(distances[f.n],limit))
      if(p.source.kind==='advance')return advanceContact(f,pos)==null
      return !coversStrike(f,f.origin,f.v,pos)
    }))
    if(!clear(d))continue
    for(let n=1;n<=ticks;n++){
      const length=distances[n]
      if(length===distances[n-1]||!clear(length))continue
      const score=length+.1*Math.abs(dir.x*v.x+dir.y*v.y)+.005*Math.hypot(end.x-h.spawn.x,end.y-h.spawn.y)
      if(score<best){best=score;exit={...dir,d:length}}
      break
    }
  }
  return exit
}

export function dashDanger(g,h,dt,flashPoint){
  if(g.replay||g.winner!=null||!h.hp||h.teleportGuards||g.practice?.guard.has(h)||
     dt==null&&g.settings.shotWarnings===false)return
  const paths=incoming(g,h,dt)
  if(!paths.length)return
  const hits=impacts(h,paths,h,true)
  if(hits.length&&h.recall&&h.recall<hits[0].at-1e-8)hits.length=0
  // Compare only the player's actual heading with a stop. Flash has
  // a separate landing check and never inherits the walking projection.
  if(dt==null&&!flashPoint&&paths.some(p=>p.tracked)){
    const stopped=impacts(h,paths,h)
    if(!hits.length&&stopped[0]?.path.tracked)return {hits,clearing:stopped[0]}
    if(hits[0]?.path.tracked&&!stopped.length)return {hits,entering:true}
  }
  // Outline a hazard at the landing even if we are currently safe.
  // Flash has its own caption and replaces the walking arrow.
  if(flashPoint){
    const [landing]=impacts(h,paths,flashPoint)
    if(hits.length||landing)return {hits,landing}
  }else if(hits.length){
    const first=hits[0],{path}=first
    // If the opening hit is already covered, only the shadow's selection
    // deadline matters. A locked shadow cannot be dodged by walking.
    const routes=path.shadow?paths.filter(p=>p.source!==path.split):paths
    if(path.source.kind==='spearFire'&&paths.every(p=>p.source===path.source))
      return {hits,exit:fireExit(g,h,hits,dt)}
    // Both cuts share one fixed strip. A straight walk out cannot
    // re-enter it. When Shroud covers the opener, start walking now
    // instead of waiting for the block to remove that cut from the queue.
    if(path.source.kind==='moonslash'&&!path.stun&&paths.every(p=>p.source===path.source))
      return {hits,exit:escape(g,h,[path],first,dt)}
    const exit=escape(g,h,routes,first,dt)
    // A late sidestep may still clear the launch after an unavoidable
    // first slash. A blocked opener was already excluded above.
    if(!exit&&path.source.kind==='tempest'&&!path.source.launch){
      const launch=hits.find(hit=>hit.path.source.dash===path.source.dash&&hit.path.source.launch)
      if(launch){
        const partial=escape(g,h,paths.filter(p=>p!==path),launch,dt)
        if(partial)return {hits,exit:{...partial,partial:true}}
      }
    }
    if(!exit&&path.split&&!path.shadow){
      if(!(h.indomitable>first.at)&&slingMark(path.u,h,first.at))return {hits}
      // The first cut may be unavoidable but leaving before selection
      // still prevents the second. Mark this as a partial escape.
      const shadow=hits.find(hit=>hit.path.shadow&&hit.path.split===path.split)
      if(shadow){
        const partial=escape(g,h,paths.filter(p=>p!==path),shadow,dt)
        if(partial)return {hits,exit:{...partial,partial:true}}
      }
    }
    return {hits,exit}
  }
}

// A Flash keeps the same one-hit history. A body already struck by
// the trail cannot be hit again by the wider closing slash.
export function flashDash(g,h,point){
  const paths=incoming(g,h)
  if(!paths.length)return
  const [after]=impacts(h,paths,point)
  if(after?.path.locked)return {label:'Still targeted',locked:true,at:after.at,clear:false}
  if(after)return {label:'In '+after.path.name,at:after.frame.chooseAt??after.at,clear:false}
  const [before]=impacts(h,paths,h,true)
  if(before&&(!h.recall||h.recall>=before.at-1e-8))
    return {label:'Clears '+before.path.name,at:before.at,clear:true}
}

// Merge only overlapping boxes on the same axis. Preserve the wider
// closing slash and turns introduced by terrain along the way.
export function dashStrips(frames){
  const strips=[]
  for(const f of frames){
    const prev=strips.at(-1)
    if(prev&&prev.width===f.width&&Math.abs(prev.v.x-f.v.x)+Math.abs(prev.v.y-f.v.y)<1e-7){
      const x=f.origin.x-prev.origin.x,y=f.origin.y-prev.origin.y
      const along=x*f.v.x+y*f.v.y
      if(Math.abs(x*f.v.y-y*f.v.x)<1e-7&&along+f.lo<=prev.hi+1e-7&&along+f.hi>=prev.lo-1e-7){
        prev.lo=Math.min(prev.lo,along+f.lo)
        prev.hi=Math.max(prev.hi,along+f.hi)
        continue
      }
    }
    strips.push({...f})
  }
  return strips
}

export function drawDashWarning(ctx,screen,s,aspect,{path,frame}){
  if(path.locked)return
  if(frame.radius){
    ctx.save()
    ctx.translate(...screen(frame.origin))
    ctx.scale(s,s*aspect)
    ctx.beginPath()
    if(frame.cos>-1){
      const half=Math.acos(frame.cos)
      ctx.rotate(Math.atan2(frame.v.y,frame.v.x))
      ctx.moveTo(0,0)
      ctx.arc(0,0,frame.radius,-half,half)
      ctx.closePath()
    }else ctx.arc(0,0,frame.radius,0,2*Math.PI)
    ctx.fillStyle='#ff704033'
    ctx.fill()
    ctx.strokeStyle='#ff8679'
    ctx.lineWidth=1.7/s
    ctx.stroke()
    ctx.restore()
    return
  }
  const launch=path.source?.kind==='tempest'&&path.source.launch
  for(const {origin,v,width,lo,hi} of dashStrips(path.frames)){
    ctx.save()
    ctx.translate(...screen(origin))
    ctx.scale(s,s*aspect)
    ctx.rotate(Math.atan2(v.y,v.x))
    ctx.fillStyle=launch?'#ff713324':'#ff51442b'
    ctx.fillRect(lo,-width,hi-lo,2*width)
    if(launch)ctx.setLineDash([6/s,3/s])
    ctx.strokeStyle=launch?'#ffad79':'#ff8679'
    ctx.lineWidth=1.7/s
    ctx.strokeRect(lo,-width,hi-lo,2*width)
    ctx.restore()
  }
  // Highlight just the swept area on the predicted hit tick.
  ctx.save()
  ctx.translate(...screen(frame.origin))
  ctx.scale(s,s*aspect)
  ctx.rotate(Math.atan2(frame.v.y,frame.v.x))
  ctx.fillStyle='#ffab6940'
  ctx.fillRect(frame.lo,-frame.width,frame.hi-frame.lo,2*frame.width)
  ctx.fillStyle='#ffdaa7'
  ctx.fillRect(frame.hi-2/s,-frame.width,2/s,2*frame.width)
  ctx.restore()
}
