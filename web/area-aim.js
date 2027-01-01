import {strikeDash,strikeDashPoint,committedMove} from './strike-motion.js'
import {open,travel} from './nav.js'
import {previewWait,castOrigin} from './skill-buffer.js'
import {areaLanding,arrowsOfGold,breeze,shape,targetedLeap} from './aim.js'
import {takeoffTick,halberdLandingPoint,halberdPoint} from './lu-bu.js'
import {windZone,windContact} from './qiao-timing.js'
import {goldSchedule} from './garuda-motion.js'
import {fieldClock,nextScan} from './pulse-fields.js'
import {iceContact,iceRelease,winterSchedule} from './zhaojun-timing.js'
import {tickRate,advanceTime,impactTime} from './match-clock.js'
import {ordnancePath} from './ordnance-path.js'
import {steerBefore} from './ground-danger.js'
import {trackedStride,stridePoint,projectileStride,strideSamples,blastPoint} from './stride.js'
import {enemyDistance,targetable} from './targeting.js'

// Ground spells only. Moving the center of a leap would move the hero.
export const groundSpell=(hero,spec)=>spec.kind==='area'&&!spec.snap&&!targetedLeap(hero.id,2)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const eligible=(g,u,v)=>v.team!==u.team&&targetable(v,g.time)&&!(v.invulnerable>g.time)

// Use first contact for fields with repeated scans. Wuyan's fixed reach
// still applies to the projected heading, just as it does to a drag.
export function groundDelay(hero,spec){
  if(!groundSpell(hero,spec))return
  if(hero.id===152)return iceContact[areaSlot(hero,spec)]
  return spec.delay
}

// Only a new placement waits for recovery. Projections for a warning
// already on the field keep counting from the current frame.
function leadDelay(g,spec){
  const hero=g.player.hero
  const delay=g.settings?.leadAim&&groundDelay(hero,spec)
  if(!delay)return
  const slot=areaSlot(hero,spec)
  return slot==null?delay:delay+previewWait(g,slot)
}

export const areaSlot=(hero,spec)=>[0,1,2].find(i=>spec===shape(hero,i))
export const blastSlot=id=>id===112||id===110?0:id===169||id===106||id===117?1:undefined

// All three ice spells share the ground cast rules. Other heroes
// have only one placement that can steer while waiting to cast.
export const groundCast=(id,i)=>id===152?i>=0&&i<3:i!=null&&i===blastSlot(id)

export {blastPoint}

// Breeze can catch a runner after the opening scan. Replay only visible
// movement, using the same pre-walk positions as the match queue.
export function breezePoint(g,v,zone){
  if(v.halberd){
    const at=windContact(g.time,zone,v)
    const dodge=at==null&&takeoffTick(v,g.time)!==Infinity&&distance(v,zone)<=zone.radius
    return {at,point:at==null?v:halberdLandingPoint(v,at)??v,dodge}
  }
  if(strikeDash(v)){
    const position=at=>strikeDashPoint(g,v,at)
    const at=windContact(g.time,zone,v,position)
    return {at,point:position(at??impactTime(g.time,zone.at-g.time))}
  }
  const track=g.settings?.leadAim&&projectileStride(g,g.player,v)
  const first=Math.ceil((zone.at-g.time)*tickRate-1e-8)
  const count=1+Math.round((zone.lastScan-zone.at)*tickRate)
  let points
  if(track&&count>0){
    const steps=Array.from({length:count},(_,i)=>({n:first+i}))
    points=open(v.x,v.y)?strideSamples(v,track,steps):
      steps.map(({n})=>stridePoint(v,track,(n-1)/tickRate))
  }
  const position=at=>points?points[Math.round((at-g.time)*tickRate)-first]:v
  const at=windContact(g.time,zone,v,position)
  return {at,point:at==null?points?.[0]??v:position(at)}
}

export function goldZone(center,start){
  return {x:center.x,y:center.y,radius:goldSchedule.radius,...fieldClock(start,goldSchedule)}
}

export function winterZone(center,release){
  return {x:center.x,y:center.y,radius:winterSchedule.radius,...fieldClock(release,winterSchedule)}
}

// A late arrival has its own repeat clock. Walk only as far as the
// first eligible contact, using the position before that tick's walk.
export function pulsePoint(g,v,field,start=0,speedAt){
  const first=Math.max(start,nextScan(v,field)),{times,stride,radius}=field
  if(first>=times.length)return {point:v}
  // Missing a scan in flight doesn't spend the target's repeat interval.
  if(v.halberd||strikeDash(v)){
    for(let i=first;i<times.length;i++){
      const at=times[i],point=strikeDashPoint(g,v,at)
      if(point&&enemyDistance(g.player,v,field,radius,at,point)>=0)
        return {point,index:i,at,left:Math.ceil((times.length-i)/stride)}
    }
    return {point:strikeDash(v)?strikeDashPoint(g,v,times[first]):halberdLandingPoint(v,times.at(-1))??v}
  }
  const track=g.settings?.leadAim&&projectileStride(g,g.player,v)
  const point=track?{x:v.x,y:v.y}:v
  const dir=track&&{x:track.dx,y:track.dy}
  let walked=0,initial
  for(let i=first;i<times.length;i++){
    if(track){
      const tick=Math.round((times[i]-g.time)*tickRate)
      while(walked<tick-1){
        walked++
        const speed=speedAt?speedAt(advanceTime(g.time,walked/tickRate),track.speed,dir):track.speed
        travel(point,dir,speed/tickRate)
      }
    }
    if(enemyDistance(g.player,v,field,radius,times[i],point)>=0)
      return {point,index:i,at:times[i],left:Math.ceil((times.length-i)/stride)}
    if(!track)break
    initial??={...point}
  }
  return {point:initial??v}
}

// Both fields open after takeoff and keep scanning through landing.
// Single blasts have only one chance to connect. Breeze uses windContact.
export function leapPlacement(v,hero,slot,start){
  if(!v.halberd)return v
  if(hero.id===110&&slot===0||hero.id===152&&slot===2)return v.halberd.to
  if(groundCast(hero.id,slot)&&hero.id!==106)
    return halberdPoint(v,impactTime(start,groundDelay(hero,shape(hero,slot))))
  return v
}

function placementSlot(hero,spec){
  const slot=hero.id===152?areaSlot(hero,spec):blastSlot(hero.id)
  if(slot!=null&&spec!==breeze&&spec===shape(hero,slot))return slot
}

// A committed leap is visible even with walking prediction turned off.
// No point means the blast resolves in the untargetable window.
export function groundImpact(g,v,at){
  return v.halberd?halberdPoint(v,at):groundPoint(g,v,at-g.time)
}

export function groundPoint(g,v,delay){
  // Committed dashes advance before every blast, including the first scan of a
  // new field. Instant effects still sample the current cast position.
  if(strikeDash(v)&&delay>0)return strikeDashPoint(g,v,impactTime(g.time,delay))
  if(v.halberd&&g.player.hero.id===106)return v
  if(delay&&g.player.hero.id===112&&(v.nimbus||committedMove(v,g.time)))return ordnancePath(g,impactTime(g.time,delay))(v)??v
  if(!g.settings?.leadAim||!delay)return v
  // Predict through an earlier shell or a slow wearing off. Keep the
  // normal stride for an isolated shot and for runners inside terrain.
  if(g.player.hero.id===112){
    const at=impactTime(g.time,delay)
    const changes=v.bombSlow>g.time&&v.bombSlow<at||v.grenadeSlow>g.time&&v.grenadeSlow<at||
      g.bombs?.some(b=>b.u===g.player&&impactTime(g.time,b.at-g.time)<at)
    if(changes&&open(v.x,v.y)){
      const p=ordnancePath(g,at)(v)
      if(p)return p
    }
  }
  if(g.player.hero.id===152||blastSlot(g.player.hero.id)!=null)return blastPoint(g,g.player,v,delay)
  const track=trackedStride(g,g.player,v)
  return track?stridePoint(v,track,delay):v
}

// A runner crossing the caster can flip the heading by 180°. Check
// both bearings and their bisector on the actual fixed-distance arc.
function fixedLead(u,spec,target,p,direct,full,balanced){
  const x=direct.x+full.x,y=direct.y+full.y,d=Math.hypot(x,y)
  const mid=d>1e-6?{x:x/d,y:y/d}:{x:-full.y,y:full.x}
  let best=-1,error=Infinity,lead
  for(const aim of [direct,mid,balanced,full]){
    const center=areaLanding(u,spec,aim)
    const now=distance(center,target),next=distance(center,p)
    if(next>spec.width)continue
    // Keep both possible positions inside the swing when feasible.
    // Then favor the predicted center hit, then a center hit on a stop.
    const rank=(now<=spec.width?4:0)+(next<=spec.inner?2:0)+(now<=spec.inner?1:0)
    const worst=Math.max(now,next)
    if(rank>best||rank===best&&worst<error){
      best=rank
      error=worst
      lead=aim
    }
  }
  return lead
}

// Split the difference with a possible stop while retaining the forecast
// hit and its damage tier. Validate again after clipping to casting range.
function balancedLead(u,spec,target,p,direct){
  function toward(q){
    const d=distance(u,q)
    if(d>1e-6)return {x:(q.x-u.x)/d,y:(q.y-u.y)/d,distance:d}
  }
  const full=toward(p)
  // A dive directly onto the caster has no bearing. Keep the facing
  // for the animation and center the spell under the caster.
  if(!full)return strikeDash(target)||p===target.halberd?.to?{...direct,distance:0}:undefined
  const error=distance(areaLanding(u,spec,full),p)
  if(error>spec.width)return
  if(strikeDash(target)||p===target.halberd?.to)return full
  const radius=error<=spec.inner?spec.inner:spec.width
  const shift=Math.min(.5,(radius-margin)/distance(target,p))
  const mid=toward({x:p.x+(target.x-p.x)*shift,y:p.y+(target.y-p.y)*shift})
  const balanced=mid&&distance(areaLanding(u,spec,mid),p)<=radius-margin+1e-8?mid:full
  return spec.fixed?fixedLead(u,spec,target,p,direct,full,balanced):balanced
}

// A silence can delay the cast without stopping the caster's feet.
export function blastOrigin(g,slot,wait=previewWait(g,slot)){
  const u=g.player,landing=u.hammerDash&&castOrigin(u,slot,g.time)
  // Storm and Stress slides along the bank before the queued slam.
  // If silence lasts longer, walk only the time left after landing.
  if(!wait)return landing||u
  const resume=landing?u.hammerDash.end:g.time
  return steerBefore(g,u,advanceTime(g.time,wait),resume,landing||u)
}

export function previewCenter(g,spec,aim){
  const u=g.player
  const slot=u.hero.id===152?areaSlot(u.hero,spec):blastSlot(u.hero.id)
  const origin=slot!=null&&spec===shape(u.hero,slot)?blastOrigin(g,slot):spec.fixed&&castOrigin(u,1,g.time)
  return areaLanding(origin||u,spec,aim)
}

// The release tick already includes that frame's dash step, even
// with walking lead disabled. Preserve manual world placements.
export function blastRelease(g,slot){
  const wait=previewWait(g,slot)
  if(!wait)return
  const at=advanceTime(g.time,wait)
  return v=>strikeDash(v)?strikeDashPoint(g,v,at):v
}

export function tapArea(g,spec,target,direct,locked,origin=g.player){
  const {hero,team}=g.player
  const u=origin===g.player?origin:{...origin,team,hero}
  const delay=leadDelay(g,spec)
  const slot=placementSlot(hero,spec)
  const start=slot==null?g.time:advanceTime(g.time,previewWait(g,slot))
  const release=!delay&&g.heroes.some(e=>strikeDash(e)&&e.team!==team&&e.hp&&!g.concealed(e,team))&&blastRelease(g,areaSlot(hero,spec))
  const predict=delay?v=>slot!=null&&v.halberd?leapPlacement(v,hero,slot,start)??v:groundPoint(g,v,delay):release||null
  const p=predict?predict(target):target
  const lead=delay&&p!==target?balancedLead(u,spec,target,p,direct):undefined
  if(!locked&&g.settings.groupAim)
    return groupAim(g,u,spec,target,lead||direct,predict,{start,protectStop:!strikeDash(target)&&(!!spec.fixed||blastSlot(g.player.hero.id)!=null&&p!==target)})||lead
  return lead
}

// A candidate center must be inside the caster's range and inside a
// radius-sized disk around each intended victim. Where two such boundaries
// meet, both possible sides matter, especially at the outer cast limit.
function crossings(a,b,visit){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
  if(d<1e-8||d>a.r+b.r||d<Math.abs(a.r-b.r))return
  const along=(d*d+a.r*a.r-b.r*b.r)/(2*d)
  const side=Math.sqrt(Math.max(0,a.r*a.r-along*along))/d
  const x=a.x+dx*along/d,y=a.y+dy*along/d
  visit(x-dy*side,y+dx*side)
  visit(x+dy*side,y-dx*side)
}

// Keep a little room for motion between input and contact. A graze on a
// second hero should never pull a centered hit off the priority target.
const margin=.15
export function groupAim(g,u,spec,primary,original,predict,{start=g.time,drift=0,protectStop=true}={}){
  // Never widen a tap to include an airborne body at its old location.
  const slot=placementSlot(u.hero,spec)
  function escapes(v){
    if(!v.halberd)return false
    if(spec===breeze)return windContact(g.time,
      windZone(v,g.time+(u===g.player?previewWait(g,1):0)),v)==null
    if(slot==null)return false
    const point=leapPlacement(v,u.hero,slot,start)
    return !point||point!==v&&!predict
  }
  if(!eligible(g,u,primary)||g.concealed(primary,u.team)||escapes(primary))return
  const first=predict?predict(primary):primary
  const base=areaLanding(u,spec,original)
  const gap=distance(base,first)
  if(gap>spec.width)return
  const points=[first]
  for(const v of g.heroes){
    if(v===primary||!eligible(g,u,v))continue
    if(!predict&&distance(first,v)>2*spec.width)continue
    if(g.concealed(v,u.team)||escapes(v))continue
    const p=predict?predict(v):v
    if(distance(first,p)<=2*spec.width&&distance(u,p)<=spec.reach+spec.width)points.push(p)
  }
  if(points.length===1)return
  const radius=gap<=spec.inner?spec.inner:spec.width
  const limit=Math.max(gap,radius-drift)
  if(!limit)return
  const stopLimit=predict&&protectStop?Math.max(limit,distance(base,primary)):Infinity
  const radii=spec.inner?[spec.width,spec.inner]:[spec.width]
  function score(p){
    let hits=0,bonus=0,slack=Infinity
    for(const v of points){
      const d=distance(v,p)
      if(d>spec.width)continue
      hits++
      const inner=d<=spec.inner
      if(inner)bonus++
      slack=Math.min(slack,(inner?spec.inner:spec.width)-d)
    }
    return {hits,bonus,slack}
  }
  const current=score(base)
  if(current.hits===points.length&&(!spec.inner||current.bonus===points.length))return
  let best=current,result
  function consider(x,y){
    // Aim as far toward the group as the primary target's movement
    // allowance permits. Recheck the clipped ground point below.
    const offset=drift&&Math.hypot(first.x-x,first.y-y)
    if(offset>limit){
      x=first.x+(x-first.x)*limit/offset
      y=first.y+(y-first.y)*limit/offset
    }
    const d=Math.hypot(x-u.x,y-u.y)
    if(d<1e-8&&spec.fixed)return
    const aim={x:(x-u.x)/(d||1),y:(y-u.y)/(d||1),distance:Math.min(d,spec.reach)}
    // Check the actual clipped placement, including map edges and the
    // fixed offset of Shock and Awe. Never grant a longer cast.
    const p=areaLanding(u,spec,aim)
    // A moving opponent may stop or reverse on seeing the warning.
    // Retain the current position too if the bot's original lead covers it.
    if(distance(first,p)>limit+1e-8)return
    if(predict&&distance(p,primary)>stopLimit+1e-8)return
    const rank=score(p)
    if(rank.slack<margin-1e-7)return
    if(rank.hits>best.hits||rank.hits===best.hits&&(rank.bonus>best.bonus||
       result&&rank.bonus===best.bonus&&rank.slack>best.slack+1e-7)){
      best=rank
      result=aim
    }
  }
  const disks=[{x:u.x,y:u.y,r:spec.reach}]
  for(let j=0;j<points.length;j++){
    const p=points[j]
    consider(p.x,p.y)
    for(let k=0;k<j;k++){
      const q=points[k],x=(p.x+q.x)/2,y=(p.y+q.y)/2
      consider(x,y)
      // One inner and one outer hit have unequal radii. Balance the
      // distance each hero can move before losing that hit.
      if(spec.inner){
        const d=distance(p,q)
        if(d<=spec.width-spec.inner)continue
        const scale=(spec.width-spec.inner)/(2*d)
        const dx=(q.x-p.x)*scale,dy=(q.y-p.y)*scale
        consider(x+dx,y+dy)
        consider(x-dx,y-dy)
      }
    }
    for(const radius of radii){
      const disk={x:p.x,y:p.y,r:radius-margin}
      for(const other of disks)crossings(disk,other,consider)
      disks.push(disk)
    }
  }
  return result
}

// Distinguish a visible exit from a drag which was never in range.
// The path coordinate is also the world anchor for a dash contact.
export function blastDash(guide,center,radius){
  if(!guide)return
  for(const trail of guide.trails){
    const {target,p,inside}=trail
    if(!strikeDash(target)||distance(p,target)<1e-8)continue
    const hit=Array.isArray(guide.contacts)?guide.contacts.find(h=>h.target===target):guide.contacts.get(target)
    if(inside&&hit){
      hit.position=p
      guide.description+=' · '+target.hero.name+' · Dash path'
    }else if(!hit&&distance(center,target)<=radius){
      ;(guide.misses??=[]).push(trail)
      const notice=target.hero.name+' dashes clear'
      if(guide.hint&&guide.misses.length===1)guide.hint+=' · '+notice
      guide.description+=' · '+notice
    }
  }
  return guide
}

// Manual placement stays exact. Only the coverage estimate moves.
export function areaHighlights(g,spec,center,hidden,mark,trace){
  const zone=spec===breeze&&windZone(center,g.time+previewWait(g,1))
  const hero=g.player.hero
  const slot=placementSlot(hero,spec)
  const delay=slot!=null?groundDelay(hero,spec)+previewWait(g,slot):leadDelay(g,spec)
  const field=spec===arrowsOfGold?goldZone(center,g.time+previewWait(g,0)):
    hero.id===152&&spec===shape(hero,2)&&winterZone(center,advanceTime(g.time,previewWait(g,2)+iceRelease[2]))
  for(const v of g.heroes){
    if(hidden.has(v))continue
    const landing=(zone||slot!=null)&&v.halberd&&v.hp&&v.team!==g.player.team
    if(!landing&&!eligible(g,g.player,v))continue
    const scan=field?pulsePoint(g,v,field):zone&&breezePoint(g,v,zone)
    const p=scan?scan.point:landing?leapPlacement(v,hero,slot,advanceTime(g.time,previewWait(g,slot))):groundPoint(g,v,delay)
    if(!p)continue
    const d=distance(center,p)
    const inside=scan?scan.at!=null:d<=spec.width
    if(p!==v&&trace&&(v===g.input.castTarget||inside||distance(center,v)<=spec.width))
      trace(v,p,inside)
    if(inside)mark(v,d<=spec.inner||!spec.inner&&v===g.input.castTarget)
  }
}
