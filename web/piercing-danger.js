import {instantBomb} from './bomb-safety.js'
import {restedBonus} from './movement.js'
import {strikeDash} from './strike-motion.js'
import {combatRunner} from './ground-steering.js'
import {advancing,pulseRoute} from './river-motion.js'
import {physicalSpinFrames,spinRoute} from './spin-contacts.js'
import {combatSpeed,defenseMotion} from './homing-arrival.js'
import {inSight} from './vision.js'
import {manualHero,reacted,dodgeClearance} from './difficulty.js'
import {featherOrigin,featherSpeed,featherCovers,featherBack,featherDepth} from './garuda.js'
import {arrowFlights,arrowArrival,blockedArrows} from './volley-danger.js'
import {strafeFlights,strafeAt,sweepMotion} from './strafe-danger.js'
import {lockedBrand,brandChoice} from './brand-danger.js'
import {brandSpeed,bounceRange} from './kaizer-motion.js'
import {lockedArrival,lockedNote,noteChoice,bounceRisk,sweepRoute} from './note-danger.js'
import {bounceRadius,noteBox,noteSpeed} from './song-timing.js'
import {advanceTime,impactTime,tickRate,inCombat} from './match-clock.js'
import {soulActive,soulFront,soulSpeed} from './daji-timing.js'
import {slingAlong,slingBox,slingBack} from './gao-motion.js'
import {contactOrder,daggerSpeed,timeBomb,timeLapse} from './projectiles.js'
import {oakPath,oakScale} from './yu-timing.js'
import {recallTick,shroudGuardEnd} from './wukong.js'
import {clearLine} from './nav.js'
import {dist} from './kits.js'
import {walkLocked,walkStep,unsafeWalk} from './ground-danger.js'

const step=1/tickRate
const notePath={...noteBox,speed:noteSpeed}
const stopsOnUnit=kind=>kind==='brand'||kind==='note'||kind==='bomb'||kind==='lapse'
const tracksMovement=kind=>kind==='oak'||kind==='sling'||kind==='soul'||stopsOnUnit(kind)

// Sling stops on heroes even through immunity. Sun Bin’s shots, Brand and Earworm stop on any
// vulnerable enemy unit except buildings, including soldiers and monsters.
// Keep the observer out so the same stop works for every walking route.
function intercept(g,u,p,front,ticks,speed,unitStop,width,kind){
  const dx=unitStop?p.dx:p.v.x,dy=unitStop?p.dy:p.v.y
  let stop,earlier=true
  for(const e of unitStop?g.units:g.heroes){
    if(e===u){earlier=false;continue}
    if(e.team===p.u.team||!e.hp||p.seen?.has(e))continue
    let along,px=p.x,py=p.y
    if(unitStop&&(e.kind==='tower'||e.kind==='base'||(kind==='brand'||e.buff)&&e.returning))continue
    const moving=sweepRoute(g,e,kind,p.u)
    if(moving){
      if(g.concealed(e,u.team))continue
    }else if(unitStop){
      const x=e.x-p.x,y=e.y-p.y
      along=x*p.dx+y*p.dy
      if(along<0||Math.abs(x*p.dy-y*p.dx)>width+1e-8)continue
    }else along=slingAlong(p,e)
    if(!moving&&(along>p.left+front+1e-8||g.concealed(e,u.team)))continue
    for(let n=1;n<=ticks;n++){
      const start=(n-1)*step*speed
      let point=e
      if(moving){
        // Accumulate the trailing edge even while airborne. unitContact
        // rejects a landing even a fraction behind the moving box.
        if(unitStop&&n>1){px+=step*speed*dx;py+=step*speed*dy}
        point=moving(advanceTime(g.time,n*step))
        if(!point)continue
        const x=point.x-p.x,y=point.y-p.y
        along=x*dx+y*dy
        const behind=unitStop?(point.x-px)*dx+(point.y-py)*dy<0:along<start-slingBack(p,start)-1e-8
        if(behind||along>p.left+front+1e-8||Math.abs(x*dy-y*dx)>width+1e-8)continue
      }else if(along<start-(unitStop?0:slingBack(p,start)+1e-8))break
      if(along>n*step*speed+front+1e-8)continue
      const at=advanceTime(g.time,n*step)
      if(e.untargetableUntil>at||unitStop&&e.invulnerable>at)continue
      // unitContact assigns zero distance to everyone already inside
      // the front of the box. Ties retain the original unit order.
      const edge=unitStop?start+front:0
      const order=unitStop?Math.max(edge,along):along
      if(!stop||n<stop.n||n===stop.n&&contactOrder(order,stop.order)<0)
        stop={n,along,earlier,order,edge,unit:e,point}
      break
    }
  }
  return stop
}

const names={brand:'Vortex Brand',feather:'Feather',note:'Earworm',sling:'Sling',oak:'Oak Bolt',soul:'Soul Impact',bomb:'Time Bomb',lapse:'Time Lapse'}

// Read only the visible projectile. A muzzle flash, a draw in progress
// and the delay before the child bolt appears give away no heading.
function flight(g,u,p,kind,dt,point){
  const oak=kind==='oak',sling=kind==='sling',lapse=kind==='lapse'
  const brand=kind==='brand',feather=kind==='feather',note=kind==='note',unitStop=stopsOnUnit(kind)
  if(brand&&(p.x==null||p.target===p.u||p.u.team===u.team||g.concealed(p.u,u.team)))return
  if(p.u.team===u.team||p.u.retired||p.drawing||p.flyAt>g.time||p.seen?.has(u)||p.struck?.has(u)||
    !inSight(g,p,u.team,u)||dt!=null&&!reacted(g,u,p,dt))return
  const v=oak||sling||feather?p.v:{x:p.dx,y:p.dy}
  const motion=point===u&&tracksMovement(kind)?sweepRoute(g,u,kind,p.u):null
  if((note||brand)&&p.target){
    const wait=brand?lockedBrand(g,u,p,point):lockedNote(g,u,p,point,p.target===u)
    if(wait==null)return
    const choice=brand?brandChoice(g,u,p,null,wait):noteChoice(g,u,p,null,wait)
    if(p.target!==u&&!choice)return
    return {p,v,kind,point,motion,homing:true,choice,ticks:choice?.n??1,
      lockWait:p.target===u?wait:undefined}
  }
  const origin=feather?featherOrigin(p,v,p.side):p
  const x=point.x-origin.x,y=point.y-origin.y
  const along=x*v.x+y*v.y,side=y*v.x-x*v.y
  const width=brand?p.box.radius:oak?oakPath.radius:p.width
  const path=brand?p.box:note?notePath:lapse?timeLapse:unitStop?timeBomb:oak?oakPath:null
  const front=feather?0:path?.front??(sling?p.front??slingBox.front:soulFront)
  const back=feather?featherBack(p):sling?slingBack(p):unitStop?0:front
  const speed=brand?brandSpeed:feather?featherSpeed:path?.speed??(sling?daggerSpeed:soulSpeed),left=oak?p.reach-p.distance:p.left
  const duration=kind==='soul'?soulActive-p.age:left/speed
  // Include near misses so a dodge cannot exchange one hit for another.
  const radius=lapse?timeLapse.blast:kind==='bomb'?timeBomb.blast:0
  const margin=8*(duration+step)+(brand?bounceRange:note?bounceRadius:radius) // Include splash beyond a possible interception.
  if(!motion&&!(feather&&point===u&&(u.nimbus||advancing(u)||strikeDash(u)||u.halberd))&&
    (Math.abs(side)>width+margin||along< -back-margin||along>left+front+margin))return
  const total=Math.max(1,Math.ceil(duration*tickRate-1e-8))
  const stop=sling||unitStop?intercept(g,u,p,front,total,speed,unitStop,width,kind):undefined
  // If the observer leaves the line, the field opens on the next unit
  // or at the clipped endpoint. The center includes the spawn offset.
  const instant=kind==='bomb'&&!!stop&&instantBomb(g,p.u,stop.unit,advanceTime(g.time,stop.n*step),stop.point,p,u.team)
  const center=lapse?stop?.point??{x:p.origin.x+p.dx*p.reach,y:p.origin.y+p.dy*p.reach}:instant?stop.point:null
  // A late interceptor cannot erase the reach of the preceding sweep.
  const previous=stop?.n>1?(stop.n-1)*step*speed+front:0
  const end=stop?Math.max(previous,stop.along):left+front
  const choice=brand?brandChoice(g,u,p,stop):note?noteChoice(g,u,p,stop):undefined
  return {p,origin,choice,oak,sling,lapse,instant,motion,unitStop,kind,name:names[kind],point,center,radius,
    v,along,side,width,front,back,speed,left,stop,ticks:stop?.n??total,end}
}

// Test each swept box against the position *before* that tick's walk.
// Soul Impact stays active briefly after its center stops travelling.
function contact(g,u,f,{v,travel,limit,pad=0,walk}={}){
  if(f.arrow&&!v&&!walk)return arrowArrival(g,u,f)
  const {along,side,width,front,back,speed,left,ticks,stop}=f
  const feather=f.kind==='feather'
  if(!v&&!walk&&(Math.abs(side)>width+pad+1e-8||along< -back-1e-8||along>left+front+(feather?1e-7:1e-8)))return
  const forward=v?v.x*f.v.x+v.y*f.v.y:0,lateral=v?v.y*f.v.x-v.x*f.v.y:0
  // A live stick can slide along terrain. Test the actual projected
  // position, reserving the straight-line budget for candidate exits.
  let px=f.p.x,py=f.p.y
  for(let i=1;i<=ticks;i++){
    const d=v?Math.min(limit,travel[i]):0
    let x=along+d*forward,y=side+d*lateral
    if(walk){
      const point=walk(advanceTime(g.time,i*step))
      if(f.unitStop&&i>1){px+=step*speed*f.v.x;py+=step*speed*f.v.y}
      if(!point)continue
      const dx=point.x-f.origin.x,dy=point.y-f.origin.y
      x=dx*f.v.x+dy*f.v.y
      y=dy*f.v.x-dx*f.v.y
      // unitContact rejects even a tiny negative projection. Accumulate
      // each step as in the match when entering at the trailing edge.
      if(f.unitStop&&(point.x-px)*f.v.x+(point.y-py)*f.v.y<0)continue
    }
    if(i===stop?.n){
      const order=f.unitStop?Math.max(stop.edge,x):x
      const difference=contactOrder(order,stop.order)
      if(difference>0||difference===0&&stop.earlier)return
    }
    const start=f.arrow?Math.max(f.open,(i-1)*step*speed):Math.min(left,(i-1)*step*speed)
    const end=Math.min(left,i*step*speed)
    if(f.arrow&&start>end+1e-8)continue
    if(feather){
      if(!featherCovers(x-start,y,end-start+pad,width+pad,Math.min(featherDepth,back+start)))continue
    }else if(x<start-(f.sling?slingBack(f.p,start):back)-(f.unitStop&&!walk?0:1e-8)||x>end+front+pad+1e-8||
      Math.abs(y)>width+pad+1e-8)continue
    const at=advanceTime(g.time,i*step)
    if(!(u.untargetableUntil>at||f.unitStop&&u.invulnerable>at))return at
  }
}

// Missing the box can still leave the observer in a field or a lethal carrier's blast.
// Test their position at the opening tick, not where they left the line.
function impact(g,u,f,plan={}){
  if(f.motion)plan={walk:f.motion}
  if(plan.sweep&&(f.arrow||f.kind==='feather'||f.kind==='strafe'))plan={walk:plan.sweep}
  const {v,travel,limit,pad=0,walk}=plan
  if(plan.ride&&(f.arrow||f.kind==='feather'||f.kind==='strafe'))return f.ride&&{f,...f.ride}
  if(f.kind==='strafe'){
    const at=strafeAt(g,u,f,plan)
    if(at!=null)return {f,at,route:walk&&walk(at)}
    return
  }
  if(f.lockWait!=null){
    const at=lockedArrival(g,f,walk)
    if(at!=null)return {f,at,locked:true}
    return
  }
  const direct=f.homing?null:contact(g,u,f,plan)
  if(direct!=null){
    const route=walk&&walk(direct)
    return {f,at:direct,center:f.lapse?route||f.point:null,route}
  }
  if(f.choice)return bounceRisk(g,f,v,travel,limit,pad,walk)
  if(!f.lapse&&!f.instant)return
  const at=advanceTime(g.time,f.ticks*step)
  if(u.untargetableUntil>at||u.invulnerable>at)return
  const d=v?Math.min(limit,travel[f.ticks]):0
  const route=walk&&walk(at),point=route||f.point
  if(f.motion&&!route)return
  const x=point.x-f.center.x+(v?d*v.x:0),y=point.y-f.center.y+(v?d*v.y:0)
  if(Math.hypot(x,y)<=f.radius+pad+(f.lapse?1e-8:0))return {f,at,center:f.center,splash:true,route}
}

// The match resolves both kinds of shot in release order. Keep a
// piercing basic in the same timeline as a Volley or Burst crossing.
function garudaFlights(g,u,point,dt,hidden,ride){
  const basics=[]
  let arrows=false
  for(const [index,p] of g.feathers.entries()){
    if(!p.seen){arrows=true;continue}
    if(p.hand||p.release>g.time+1e-8||hidden?.has(p.u))continue
    const f=flight(g,u,p,'feather',dt,point)
    if(f){f.index=index;basics.push(f)}
  }
  if(!arrows&&!ride)return basics
  const rays=arrowFlights(g,u,point,dt,hidden,ride,basics)
  return basics.length?rays.concat(basics).sort((a,b)=>a.index-b.index):rays
}

// Keep shielded and spell-blocked contacts in the damage timeline.
// Only live steering can lose speed. An explicit Flash landing is fixed.
export function arrowThreats(g,u,walk,hidden,steering){
  const point=walk?walk(impactTime(g.time,0)):u
  const ride=steering&&!!u.nimbus
  const flights=garudaFlights(g,u,point,undefined,hidden,ride)
  const hits=steering?movingContacts(g,u,flights,{walk,ride,sweep:sweepMotion(g,u)}):contacts(g,u,flights,{walk})
  const arrivals=new Map()
  for(const {f,at} of hits)arrivals.set(f.p,at)
  return arrivals
}

// Burst checks its ring after the dash and before this tick's walk
// and arrow flight. An earlier arrow can ground Nimbus or slow Sprint.
export function dreadPath(g,u,at){
  const slow=g.feathers.length&&combatSpeed(u,g.time)
  const frames=physicalSpinFrames(g,u,undefined,at-g.time)
  if(!(frames||slow||u.tempestDash||u.lightningDash||u.chargeDash||u.staffDash||u.nimbus||u.halberd||u.recall))
    return defenseMotion(g,u)
  let path=pulseRoute(g,u)
  const ride=u.nimbus&&!(u===manualHero(g)&&(g.input.move.x||g.input.move.y||g.input.attack))
  const interruptible=!path.fixed||u.recall
  if(interruptible&&g.feathers.length&&(u.recall||slow||frames&&u.shroud>g.time)){
    const hidden={has:e=>g.concealed(e,u.team)}
    const flights=garudaFlights(g,u,u,undefined,hidden,ride)
    const hits=contacts(g,u,flights,ride?{ride}:{walk:path.targetAt})
    if(frames){
      // On ties, the claw and spin resolve before arrow flight.
      for(const hit of hits)if(hit.at<at)frames.push({at:hit.at,arrow:hit.f})
      if(hits.length)frames.sort((a,b)=>a.at-b.at)
    }else{
      const first=exposed(u,hits)[0]
      if(first?.at<at){
        path.targetAt(first.at)
        path.contact(first.at)
      }
    }
  }
  if(frames&&interruptible)path=spinRoute(g,u,frames).route
  return path.returned(at)?()=>undefined:path.targetAt
}

// Use the same intercept and expiry ticks for defensive skill prompts.
// A supplied ground path can be a Flash landing outside the walk margin.
function defensePath(g,u,kind,groundAt){
  if(groundAt)return groundAt
  if((u.halberd||u.tempestDash)&&tracksMovement(kind))return
  return defenseMotion(g,u)
}

export function projectileImpact(g,u,p,kind,groundAt){
  return projectileThreat(g,u,p,kind,groundAt)?.at
}

export function projectileThreat(g,u,p,kind,groundAt){
  const walk=defensePath(g,u,kind,groundAt)
  const point=walk?walk(impactTime(g.time,0)):u
  const f=flight(g,u,p,kind,undefined,point)
  if(!f)return
  // A possible bounce is not a committed hit for shield decisions.
  if(kind==='note'||kind==='brand'){
    const route=f.motion??walk
    const at=f.homing?lockedArrival(g,f,route):contact(g,u,f,{walk:route})
    if(at!=null)return {f,at}
    return
  }
  return impact(g,u,f,{walk})
}

// A late side entry can be closer to the muzzle than an earlier victim.
// Count prior sweeps first, then break same-tick ties by distance and
// unit order. Immunity still spends a visit. Never sample a hidden body.
export function oakThreat(g,u,p,groundAt){
  const walk=defensePath(g,u,'oak',groundAt)
  const f=flight(g,u,p,'oak',undefined,walk?walk(impactTime(g.time,0)):u)
  const hit=f&&impact(g,u,f,{walk})
  if(!hit)return
  const {at,route}=hit
  // Match the live sort from the original muzzle, even for a tied crossing.
  const distance=e=>(e.x-p.origin.x)*f.v.x+(e.y-p.origin.y)*f.v.y
  const along=distance(route||u)
  let count=p.seen.size,earlier=true
  for(const e of g.units){
    if(e===u){earlier=false;continue}
    if(!e.hp||e.team===p.u.team||e.kind==='tower'||e.kind==='base'||e.buff&&e.returning||p.seen.has(e))continue
    const x=e.x-p.x,y=e.y-p.y
    const d=x*f.v.x+y*f.v.y,side=y*f.v.x-x*f.v.y
    const path=sweepRoute(g,e)
    if(!path&&(Math.abs(side)>f.width+1e-8||d< -f.back-1e-8||d>f.end+1e-8))continue
    if(g.concealed(e,u.team))continue
    const when=contact(g,e,{...f,along:d,side},{walk:path})
    if(when<at)count++
    else if(when===at){
      const other=distance(path?path(at):e)
      if(other<along||other===along&&earlier)count++
    }
  }
  return {at,power:p.damage*oakScale(count)}
}

function contacts(g,u,flights,plan){
  const hits=[]
  for(const f of flights){
    const hit=impact(g,u,f,plan)
    if(hit)hits.push(hit)
  }
  if(plan?.ride)return hits
  const blocked=blockedArrows(hits,plan)
  return blocked?.size?hits.filter(hit=>!blocked.has(hit.f)):hits
}

function exposed(u,hits){
  // Match processes Gao, Kaizer, Garuda, Daji, Cai Yan, Sun Bin, Luban, then Yu on the same tick. Shroud can protect
  // both hits, even when the two projectiles approach from opposite sides.
  let shroud=u.shroud,guard=u.invulnerable
  return hits.sort((a,b)=>a.at-b.at).filter(({at,f})=>{
    if(guard>at||(f.sling||f.kind==='brand')&&u.immune>at)return false
    // Keen Feathers is a magical basic attack. Neither a spell block
    // nor physical immunity can absorb it.
    if(f.kind==='feather')return true
    if(f.kind==='strafe')return !(u.immune>at)
    if(shroud>at){shroud=0;guard=shroudGuardEnd(at);return false}
    return !(f.oak&&u.immune>at)
  })
}

// Combat removes rested movement before the walk on the first damaging
// tick. A shield still counts, but an arrow stopped by Shroud does not.
// The first contact cannot change, so one replay covers the whole group.
function movingContacts(g,u,flights,plan){
  const hits=contacts(g,u,flights,plan)
  if(!hits.length||flights.length<2||!plan?.walk&&!plan?.v&&!plan?.sweep||
    !(u.sprintUntil>g.time||restedBonus(u))||!flights.some(f=>f.arrow||f.kind==='strafe'))return hits
  const first=exposed(u,hits)[0]
  if(!first)return hits
  const ticks=plan.travel?plan.travel.length-1:Math.max(...flights.map(f=>f.ticks))
  const until=advanceTime(g.time,ticks*step)
  if(first.at>=until||inCombat(u,until)&&(u.hero.id!==193||u.combatUntil>until))return hits
  if(plan.sweep)return contacts(g,u,flights,{sweep:sweepMotion(g,u,first.at)})
  if(plan.walk)return contacts(g,u,flights,{walk:defenseMotion(g,u,first.at)})
  const n=Math.round((first.at-g.time)*tickRate)
  if(plan.travel[n]>=plan.limit)return hits
  // Many dodge lengths share a first hit. Reuse their walk budgets
  // for this forecast only, including the full-stride clearance check.
  let travel=plan.budgets.get(n)
  if(!travel){
    travel=distances(g,u,plan.v,ticks,plan.dt,first.at)
    plan.budgets.set(n,travel)
  }
  return contacts(g,u,flights,{...plan,travel})
}

function impacts(g,u,flights,plan){
  return exposed(u,movingContacts(g,u,flights,plan))
}

function distances(g,u,v,ticks,dt,fightAt){
  const travel=[0]
  const fighting=combatRunner(u,fightAt)
  let d=0
  for(let i=0;i<ticks;i++){
    const t=advanceTime(g.time,i*step)
    if(i||dt)d+=walkStep(g,fighting&&t>=fightAt?fighting:u,v,t,i?step:dt)
    travel.push(d)
  }
  return travel
}

function escape(g,u,flights,hits,dt){
  if(walkLocked(g,u)||hits.length===1&&hits[0].locked)return
  const ticks=Math.max(...flights.map(f=>f.ticks))
  const common=u.hero.id===153?null:distances(g,u,u.face,ticks,dt)
  const shared=common&&new Map()
  if(common&&!common[ticks])return
  // A center hit that precedes the first available step cannot be
  // avoided. A second incoming shot can still make movement worthwhile.
  const deadline=hits[0].choice?.at??hits[0].at
  if(hits.length===1&&common&&!common[Math.round((deadline-g.time)*tickRate)])return
  const first=hits[0].f
  const center=hits[0].choice?.from??(hits[0].splash?first.center:null)
  const angle=center?Math.atan2(u.y-center.y,u.x-center.x):Math.atan2(first.v.x,-first.v.y)
  let exit,best=Infinity
  for(let i=0;i<16;i++){
    const a=angle+i*Math.PI/8,v={x:Math.cos(a),y:Math.sin(a)}
    const travel=common??distances(g,u,v,ticks,dt)
    const budgets=shared??new Map()
    const lateral=v.y*first.v.x-v.x*first.v.y
    const forward=v.x*first.v.x+v.y*first.v.y
    // Try stopping after each step. This also finds routes out of the
    // far end, and narrow gaps between two intersecting paths.
    for(let j=1;j<=ticks;j++){
      const d=travel[j]
      if(d===travel[j-1])continue
      const side=first.homing?Infinity:first.side+d*lateral
      // With no protection changes, stopping inside a single swept
      // path cannot avoid the hit. Skip the full simulation there.
      if(flights.length===1&&first.lapse&&!(u.shroud>g.time||u.invulnerable>g.time||u.untargetableUntil>g.time)&&
        Math.hypot(u.x+d*v.x-first.center.x,u.y+d*v.y-first.center.y)<=first.radius)continue
      if(flights.length===1&&!first.arrow&&first.kind!=='strafe'&&Math.abs(side)<=first.width&&first.along+d*forward<=first.end&&
        first.along+d*forward>=-first.back&&!(u.invulnerable>g.time||u.shroud>g.time||
        u.untargetableUntil>g.time||(first.oak||first.sling||first.kind==='brand')&&u.immune>g.time))continue
      const end={x:u.x+d*v.x,y:u.y+d*v.y}
      // Bots prefer a lateral dodge to running down the firing lane.
      const endPenalty=dt&&!hits[0].choice&&Math.abs(side)<=first.width+dodgeClearance?5:0
      // A tangential step on the bounce boundary barely clears it.
      // Prefer moving away from the source for equal-length exits.
      const bias=hits[0].choice?.from ? .1*(1-Math.cos(a-angle)) : dt ? .1*Math.abs(forward) : 0
      const cost=d+.01*dist(end,u.spawn)+endPenalty+bias
      if(cost>=best)continue
      const remaining=impacts(g,u,flights,{v,travel,budgets,dt,limit:d})
      if(remaining.length>=hits.length||remaining.some(h=>!hits.some(old=>old.f===h.f)))continue
      // Bots need clearance beyond the edge for the next decision.
      // A player following the arrow may hold the direction through
      // contact. Never lead them straight into a different shot.
      if(dt||first.lapse||first.instant||first.arrow||first.kind==='note'||first.kind==='brand'||first.kind==='strafe'||flights.length>1){
        const check=dt?impacts(g,u,flights,{v,travel,budgets,dt,limit:d,pad:dodgeClearance}):impacts(g,u,flights,{v,travel,budgets,limit:Infinity})
        if(check.some(h=>!remaining.some(r=>r.f===h.f)))continue
      }
      const score=remaining.length*20+cost
      if(score>=best||!clearLine(u,end)||unsafeWalk(g,u,null,v,end,!!dt))continue
      best=score
      exit={...v,d,partial:!!remaining.length}
      if(!remaining.length&&!endPenalty)break
    }
  }
  return exit
}

function flightsAt(g,u,point=u,dt){
  const flights=[]
  for(const p of g.daggers){
    const f=flight(g,u,p,'sling',dt,point)
    if(f)flights.push(f)
  }
  for(const actor of g.heroes)if(actor.blade){
    const f=flight(g,u,actor.blade,'brand',dt,point)
    if(f)flights.push(f)
  }
  const ride=dt==null&&point===u&&!!u.nimbus
  if(g.feathers.length)flights.push(...garudaFlights(g,u,point,dt,undefined,ride))
  for(const p of g.dajiShots)if(!p.i){
    const f=flight(g,u,p,'soul',dt,point)
    if(f)flights.push(f)
  }
  for(const p of g.notes){
    const f=flight(g,u,p,'note',dt,point)
    if(f)flights.push(f)
  }
  for(const p of g.timeShots){
    const f=flight(g,u,p,p.ultimate?'lapse':'bomb',dt,point)
    if(f)flights.push(f)
  }
  if(g.strafes.length||g.queue.length)strafeFlights(g,u,point,dt,flights)
  for(const p of g.oakBolts){
    const f=flight(g,u,p,'oak',dt,point)
    if(f)flights.push(f)
  }
  return flights
}

function tracking(g,u,bot){
  return !g.replay&&g.winner==null&&u.hp&&!u.teleportGuards&&!g.practice?.guard.has(u)&&
    (bot||g.settings.shotWarnings!==false)&&(g.daggers.length||g.dajiShots.length||g.oakBolts.length||g.timeShots.length||
      g.notes.length||g.strafes.length||g.heroes.some(h=>h.team!==u.team&&h.blade?.x!=null&&h.blade.target!==h)||
      g.feathers.some(p=>!p.hand&&(!bot||p.seen||p.scatter))||g.queue.some(job=>job.fn.strafe))
}

// Project the swept boxes at the resolved Flash landing, but use the
// real hero for sight and one-hit history. Flash interrupts Recall.
export function flashPiercing(g,point,actor){
  const u=actor??g.player
  if(!point||!tracking(g,u,!!actor))return
  const [hit]=impacts(g,u,flightsAt(g,u,point))
  if(hit?.f.arrow)return {clear:false,label:hit.f.p.scatter?'In Burst':'In volley',at:hit.at}
  if(hit?.f.kind==='feather')return {clear:false,label:'In feather path',at:hit.at}
  if(hit?.f.kind==='strafe')return {clear:false,label:'In Strafe',at:hit.at}
  if(hit?.locked)return {clear:false,label:'Still targeted',locked:true,at:hit.at}
  if(hit?.f.kind==='brand')return {clear:false,label:hit.choice?'Brand bounce':'In Vortex Brand',at:hit.choice?.at??hit.at}
  if(hit?.f.kind==='note')return {clear:false,label:hit.choice?'Bounce risk':'In Earworm',at:hit.choice?.at??hit.at}
  if(hit?.splash&&hit.f.instant)return {clear:false,label:'Bomb blast',at:hit.at}
  if(hit?.f.lapse)return {clear:false,label:hit.splash?'Lapse splash':'In Time Lapse',at:hit.at}
  if(hit)return {clear:false,label:hit.f.kind==='bomb'?'In bomb path':hit.f.sling?'In Sling':'In wave path',at:hit.at}
  const [stay]=impacts(g,u,flightsAt(g,u),{walk:!actor&&defenseMotion(g,u),ride:!!u.nimbus,sweep:sweepMotion(g,u)})
  if(!stay||u.recall&&recallTick(u,g.time)<stay.at-1e-8)return
  if(stay.f.arrow)return {clear:true,label:'Clears arrows',at:stay.at}
  if(stay.f.kind==='feather')return {clear:true,label:'Clears feather',at:stay.at}
  if(stay.f.kind==='strafe')return {clear:true,label:'Clears Strafe',at:stay.at}
  if(stay.f.kind==='brand')return {clear:true,label:stay.locked?'Blade blocked':stay.choice?'Out of bounce':'Clears Brand',at:stay.at}
  if(stay.f.kind==='note'){
    const covered=stay.locked&&lockedNote(g,u,stay.f.p,point)!=null
    return {clear:true,label:covered?'Note blocked':stay.locked?'Outlasts note':stay.choice?'Out of bounce':'Clears throw',at:stay.at}
  }
  if(stay.splash&&stay.f.instant)return {clear:true,label:'Clears blast',at:stay.at}
  if(stay.f.lapse)return {clear:true,label:'Clears Time Lapse',at:stay.at}
  return {clear:true,label:stay.f.kind==='bomb'?'Clears bomb':stay.f.sling?'Clears Sling':'Clears wave',at:stay.at}
}

export function piercingDanger(g,u,dt,flashPoint,previousShot){
  if(!tracking(g,u,dt!=null))return
  const flights=flightsAt(g,u,u,dt)
  const walk=dt==null&&flights.length&&defenseMotion(g,u)
  const ride=dt==null&&!!u.nimbus
  const sweep=flights.length&&sweepMotion(g,u)
  const hits=impacts(g,u,flights,{walk,ride,sweep})
  if((walk||ride||sweep)&&hits.length){
    // Compare with the current pose to mark entries. A committed dash
    // cannot turn back and must not get a conflicting walk arrow.
    const stopped=impacts(g,u,flights)
    // Volley, Burst and Strafe each share a counter. Stopping can
    // avoid the first arrow while another in that group still hits.
    for(const hit of hits)if(hit.route){
      const {f}=hit
      hit.entering=!stopped.some(s=>s.f===f||f.arrow&&s.f.kind===f.kind||
        f.kind==='strafe'&&s.f.p.lane===f.p.lane)
    }
    if(!flashPoint&&!stopped.length)return {hits}
  }
  if(flashPoint){
    const [landing]=impacts(g,u,flightsAt(g,u,flashPoint))
    if(hits.length||landing)return {hits,landing}
    return
  }
  if(!flights.length)return
  if(!hits.length){
    // Recheck the remaining route against terrain and other shots.
    // A real incoming hit always takes priority over extra clearance.
    if(dt&&previousShot&&!u.recall){
      const f=flights.find(f=>f.p===previousShot&&!f.homing&&!f.lapse&&!f.instant&&
        Math.abs(f.side)>f.width&&Math.abs(f.side)<=f.width+dodgeClearance)
      const at=f&&contact(g,u,f,{pad:dodgeClearance})
      if(at!=null){
        const finish=escape(g,u,flights,[{f,at}],dt)
        if(finish)return {hold:true,finish}
      }
    }
    // Keep a bot from walking back into the box it just cleared.
    if(dt&&!u.recall&&flights.some(f=>(f.lapse||f.instant)&&Math.abs(dist(u,f.center)-f.radius)<.2||
      f.along>=-f.back-.2&&f.along<=f.end+.2&&
      Math.abs(f.side)<=f.width+.2&&(Math.abs(f.side)>f.width||!f.stop&&f.along>f.end)))return {hold:true}
    return
  }
  if(u.recall&&recallTick(u,g.time)<hits[0].at-1e-8)return
  return {hits,exit:escape(g,u,flights,hits,dt)}
}
