import {skillCost} from './skill-mana.js'
import {arenaRadius,halberdInterrupt,halberdPoint,halberdLandingPoint} from './lu-bu.js'
import {controlDuration} from './boots.js'
import {shape} from './aim.js'
import {advanceBlade,bladeFrame,brandShot,tempestPoint} from './kaizer.js'
import {strikeDash,strikeDashPoint,orderedStrikePoint} from './strike-motion.js'
import {armorDuration,brandBoxes,brandDistance,brandSpeed,brandRelease} from './kaizer-motion.js'
import {skillCooldown} from './skill-cooldown.js'
import {targetable} from './targeting.js'
import {castOrigin,skillDelay,queuedThrow} from './skill-buffer.js'
import {projectileStride,sweepFrames,walkPending} from './stride.js'
import {singleStep,steeringInput,walkStep} from './ground-steering.js'
import {walkGround} from './ground-motion.js'
import {travel} from './nav.js'
import {windows,sweepWindows,facing,turn,margin} from './aim-windows.js'
import {intercept} from './projectiles.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {dist,restorePreview,shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {advanceTime,impactCountdown,tickRate} from './match-clock.js'

const dt=1/tickRate
const ignoreCatch=()=>{}

// The blade advances before Blade Tempest and the walking pass. Keep
// both movement and cooldown changes on a private copy of the caster.
function walker(g,u,cd,hidden){
  const jumps=g.heroes.filter(e=>e.halberd&&e.hp&&!e.retired&&e.team!==u.team&&!hidden(e))
  return Object.assign(Object.create(u),{x:u.x,y:u.y,cd,jumps})
}

function follow(g,caster,at){
  const dash=caster.tempestDash
  if(dash){
    if(!(caster.stun>at)){
      Object.assign(caster,tempestPoint(dash,at))
      if(at+1e-8>=dash.end){
        caster.walkFrom=dash.end
        caster.tempestDash=null
      }
    }else caster.tempestDash=null
  }
  // The arena opens after blade and dash movement, before walking.
  for(const e of caster.jumps){
    const launch=halberdInterrupt(g,caster,e,at)
    if(launch?.at===at&&dist(caster,launch.center)<=arenaRadius+1e-8){
      caster.stun=Math.max(caster.stun||0,advanceTime(at,controlDuration(caster,at)))
      caster.launch??=launch
    }
  }
  if(caster.tempestDash)return
  const move=steeringInput(g)
  if(!move||g.input.attack)return
  if(singleStep(g)&&at!==advanceTime(g.time,walkPending(g,g.player)?0:dt))return
  // Armor can arrive between the cast and release. It adds movement
  // immediately, while the shot keeps its original form.
  const stats=caster.summoning>g.time&&caster.summoning<=at?
    Object.assign(Object.create(caster),{armorUntil:caster.summoning+armorDuration}):caster
  walkGround(caster,move,walkStep(g,stats,move,at,dt,caster))
}

// Before a cast or a late Tempest cut, use the last completed walk.
// A preceding empowered dash can finish between ticks. Reuse Brand's
// movement, armor-change and flick rules on a private caster.
export function tempestPose(g,u,at,dash){
  if(dash&&dash.end>=at-1e-8)return tempestPoint(dash,at)
  const origin=dash?.to??u
  if(u!==g.player||!steeringInput(g)||g.input.attack||u.recall||u.fearUntil>g.time)return origin
  const caster=Object.assign(Object.create(u),{x:origin.x,y:origin.y,tempestDash:null,jumps:[]})
  if(dash)caster.walkFrom=dash.end
  // A connecting empowered strike removes the rested movement bonus
  // before the remaining silence lets Kaizer walk into the cast.
  const shot=dash?.shot
  if(shot&&!shot.done&&targetable(shot.v,dash.end,shot.life)&&!g.concealed(shot.v,u.team)&&
    dist(shot.v,origin)<=shot.reach&&!(shot.v.invulnerable>dash.end))caster.combatUntil=dash.end+5
  const first=dash?Math.max(1,Math.ceil((dash.end-g.time)*tickRate-1e-8)):1
  const end=Math.round((at-g.time)*tickRate)
  for(let n=first;n<end;n++)follow(g,caster,advanceTime(g.time,n*dt))
  return caster.x===origin.x&&caster.y===origin.y?origin:{x:caster.x,y:caster.y}
}

// A return can start partway through a tick. Preserve its exact expiry
// and check each next contact against Kaizer's position before he walks.
export function brandReturn(g){
  const {player:u,time:t}=g,b=u.blade
  if(!b||b.target!==u||!u.hp||g.replay||g.botPlayer||g.winner!=null||g.input.preview)return
  const caster=walker(g,u,u.cd.slice(),e=>g.concealed(e,u.team)),frame={}
  let caught
  caster.blade={...b,u:caster,target:caster,restore:()=>{caught=frame.time}}
  for(let n=1;caster.blade;n++){
    frame.time=advanceTime(t,n*dt)
    advanceBlade(frame,caster,dt)
    if(caster.blade)follow(g,caster,frame.time)
  }
  return caught?'Catch · '+impactCountdown(caught,t):'Out of reach'
}

// Cache each observed route once for all headings. Contact is checked
// before the corresponding walk. Cap extrapolation at nine map units.
function runner(target,track,pending){
  const points=[{x:target.x,y:target.y}],v={x:track.dx,y:track.dy},step=track.speed*dt
  return n=>{
    const k=Math.min(pending?n:n-1,Math.floor(9/step))
    while(points.length<=k){
      const point={...points.at(-1)}
      travel(point,v,step)
      points.push(point)
    }
    return points[k]
  }
}

function scene(g,u,wait,hidden,bot=false){
  const t=g.time,start=advanceTime(t,wait*dt)
  const duration=skillCooldown(u,0,start)
  const caster=walker(g,u,[start+duration],hidden)
  // A queued cast can still walk on its firing tick. A fresh input
  // between ticks has only two walks before the 100 ms release.
  const first=walkPending(g,u)?0:1
  for(let n=first;n<wait;n++)follow(g,caster,advanceTime(t,n*dt))
  if(u.summoning>t&&u.summoning<=start)caster.armorUntil=u.summoning+armorDuration
  caster.swingMotion=null
  caster.shotReady=0
  const release=advanceTime(start,brandRelease)
  if(!bot)for(let n=Math.max(first,wait);advanceTime(t,n*dt)<release-1e-8;n++)
    follow(g,caster,advanceTime(t,n*dt))
  // A knockup before the buffered input fires outlasts its reservation.
  // Once cast, even a knockup during the 100 ms windup leaves it intact.
  if(caster.launch?.at<=start)return {interrupted:caster.launch.target}
  const base=castOrigin(u,0,t)??u
  const origin=caster.x===base.x&&caster.y===base.y?base:{x:caster.x,y:caster.y}
  const box=brandBoxes[Number(caster.armorUntil>start)]
  const frame=bladeFrame(g,u.team,hidden),moving=[]
  for(const b of frame.units){
    if(b.halberd||strikeDash(b)){
      moving.push({b,point:n=>orderedStrikePoint(g,u,b.target,advanceTime(t,n*dt))})
      continue
    }
    const track=(bot||g.settings.leadAim)&&projectileStride(g,u,b.target)
    if(track)moving.push({b,point:runner(b.target,track,walkPending(g,b.target))})
  }
  const visible=frame.units.map(b=>b.target).filter(e=>!(e.untargetableUntil>t))
  return {g,u,frame,moving,visible,origin,t,start,caster,duration,wait,box}
}

// Run the same flight for the tap search and the damage guide. Only
// the latter needs to follow the return all the way to the caster.
function trace(plan,v,land,restore){
  const {caster,start,t,wait,frame,moving,duration}=plan
  const shot=caster.blade=brandShot(caster,start,v,duration,null,restore??ignoreCatch)
  for(let n=wait+1;caster.blade;n++){
    frame.sample(advanceTime(t,n*dt),plan.u)
    for(const {b,point} of moving)if(!b.halberd&&!b.tempestDash){
      // A dash sampled before the first step can return the live unit.
      // Copy only its center so the blade keeps its private target.
      const p=point(n)
      b.x=p.x;b.y=p.y
    }
    const lock=shot.target
    if(restore&&lock?.halberd&&!halberdPoint(lock.target,frame.time))plan.lostBounce=lock.target
    advanceBlade(frame,caster,dt,land)
    if(!restore&&shot.target===caster)break
    if(restore&&caster.blade&&frame.time>=shot.release-1e-8)follow(plan.g,caster,frame.time)
  }
  return shot
}

function throwFrames({start,box,t}){
  const {front,radius:width}=box,release=advanceTime(start,brandRelease)
  const area={lo:0,hi:brandDistance+front,width}
  // The box appears on release but first sweeps on the next tick.
  const steps=sweepFrames(t,{area,release,front,speed:brandSpeed,duration:brandDistance/brandSpeed})
    .filter(f=>f.at>release+1e-9)
  return {area,steps}
}

function firstAtRest(plan,v,rest){
  const {origin,box,caster,t,visible}=plan
  const ray={u:caster,x:origin.x,y:origin.y,dx:v.x,dy:v.y}
  const first=intercept({time:rest?plan.start:t},ray,brandDistance,box,rest||visible)?.first
  return rest?first?.target:first
}

// Keep an unobstructed direct hit. Otherwise search the angular windows
// of the actual forward sweep, including blockers crossing it mid-flight.
// A bounce may replace a missed throw only for unlocked Group aim.
export function tapBrand(g,u,primary,direct,group){
  const delay=skillDelay(g,0)
  if(delay&&(!delay.queue||!delay.ticks))return
  const plan=scene(g,u,delay?.ticks??0,e=>g.concealed(e,u.team))
  return bearing(plan,primary,direct,group)
}

// Bot casts resolve immediately. Never apply the player's buffered
// input or steering to the bot's launch position.
export function botBrand(g,u,primary,direct){
  const plan=scene(g,u,0,e=>g.concealed(e,u.team),true)
  return bearing(plan,primary,direct,true)??null
}

function bearing(plan,primary,direct,group){
  if(plan.interrupted||!group&&!plan.moving.length)return
  const {frame,origin,moving}=plan
  if(!frame.units.some(b=>b.target===primary))return
  // A queued tap compares its moving hit with a stopped target at
  // unlock. Comparing with the old pose can change the bearing again
  // on the firing tick, including the frame of the return catch.
  const rest=plan.wait&&plan.visible.some(strikeDash)&&plan.visible.map(target=>{
    const p=strikeDash(target)?strikeDashPoint(plan.g,target,plan.start):target
    return Object.assign(Object.create(target),{target,x:p.x,y:p.y})
  })
  let best,first
  function consider(v,width){
    const forward=v.x*direct.x+v.y*direct.y
    if(forward<.5)return
    trace(plan,v,({time},blade,b)=>{
      if(v===direct)first??=b.target
      if(b.immune>time||b.invulnerable>time||b.shroud>time||b.recall&&b.recall<time-1e-8)return false
      if(b.target!==primary)return group
      const score=blade.seen.size?1:firstAtRest(plan,v,rest)===primary?3:2
      if(!best||score>best.score||score===best.score&&
        (score===1?time<best.time:width>best.width||width===best.width&&forward>best.forward))
        best={v,score,time,width,forward}
      return false
    })
  }
  consider(direct,Infinity)
  if(best?.score===3)return direct
  // An unrelated runner must not enable Group aim around a stationary
  // blocker. Only lead a moving target or a crossing on this line.
  if(!group){
    const resting=firstAtRest(plan,direct,rest)
    if(!moving.some(({b})=>b.target===primary||b.target===first||b.target===resting))return
  }
  const {area,steps}=throwFrames(plan),cuts=[]
  const reach=Math.hypot(area.hi,area.width)
  for(const b of rest||frame.units){
    const p=rest?b:b.target
    if(dist(p,origin)<=reach+1e-8)windows(cuts,area,origin,p,0)
  }
  for(const {point} of moving){
    for(const [a,b] of sweepWindows(origin,steps,steps.map(s=>point(s.n))))
      cuts.push((a+turn)%turn,b%turn)
  }
  cuts.sort((a,b)=>a-b)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width>=2*margin)consider(facing(cuts[i]+width/2),width)
  }
  // At maximum range the last sweep can clip a dash in a window
  // narrower than the usual steering margin. Verify the committed
  // endpoint against the flight before accepting this fallback.
  if(!best&&strikeDash(primary)){
    const p=strikeDashPoint(plan.g,primary,Infinity)
    const d=dist(origin,p)
    if(d)consider({x:(p.x-origin.x)/d,y:(p.y-origin.y)/d},0)
  }
  return best?.v
}

function missedRunner(plan,v,path){
  if(!plan.moving.length)return
  const target=firstAtRest(plan,v)
  if(!target||path.some(h=>h.target===target))return
  const route=plan.moving.find(r=>r.b.target===target)
  if(!route)return
  const along=(target.x-plan.origin.x)*v.x+(target.y-plan.origin.y)*v.y
  const frame=throwFrames(plan).steps.find(f=>f.hi>=along-1e-8)
  if(frame&&(!path.length||frame.at<=path[0].at)){
    const p=route.point(frame.n)
    return {target,p}
  }
}

export function brandAim(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==193||i.preview&&(i.shape!==shape(u.hero,0)||i.cancel||i.castError)||
     !u.hp||g.replay||g.botPlayer||g.winner!=null||u.teleport||u.moonUntil>t||
     !u.ranks[0]||u.mana<skillCost(u,0)||u.cd[0]>t)return
  const queued=!i.preview&&queuedThrow(g,0)
  const v=i.preview||queued
  if(!v)return
  const delay=skillDelay(g,0)
  if(delay&&(!delay.queue||!delay.ticks))return
  const plan=scene(g,u,delay?.ticks??0,e=>hidden.has(e))
  if(plan.interrupted){
    const hint=plan.interrupted.hero.name+' interrupts throw'
    return {path:[],hint,description:hint,healing:0,refund:0}
  }
  const {caster,origin}=plan,path=[]
  let caught
  function land({time:at},blade,b){
    const target=b.target
    const hit={target,p:{x:b.x,y:b.y},step:path.length+1,at}
    if(strikeDash(target)||halberdLandingPoint(target,at))hit.position=hit.p
    path.push(hit)
    if(target.immune>at||target.invulnerable>at){hit.blocked='Immune';return false}
    const damage={u,at,power:blade.damage,spell:true,slot:0,attackPoint:caster}
    const [event]=target.hero?projectSequence(g,target,[damage]):farmHits(g,target,[damage])
    if(event?.blocked){hit.blocked=event.blocked;return false}
    if(target.teleportGuards||g.practice?.guard.has(target)){hit.protection='Immune';return true}
    caster.lastFight=at
    caster.combatUntil=at+5
    if(event){
      hit.remaining=event.hp
      hit.absorbed=Math.min(shieldTotal(target,t),Math.max(0,event.damage-event.hpLoss))
      hit.hpLoss=event.hpLoss
      if(!event.hp){
        if(curtainReady(target,at)){hit.protection='Destiny';hit.remaining=1}
        else hit.protection=sanctuaryReady(target,at)?'Revive':'KO'
      }
    }
    return true
  }
  const shot=trace(plan,v,land,scene=>{caught=scene.time})
  const runner=missedRunner(plan,v,path)
  const miss=runner?.p?runner:undefined
  const count=shot.seen.size
  const blocked=path.at(-1)?.blocked
  let hint=blocked?blocked+' · No catch':'No visible hit'
  let healing=0
  if(count&&!caught)hint=count+(count===1?' hit':' hits')+' · Out of reach'
  if(caught){
    healing=restorePreview(u,shot.heal,caught)
    hint=count+(count===1?' hit':' hits')+' · Catch in '+impactCountdown(caught,t)
    if(healing)hint+=' · +'+healing+' HP'
  }
  const refund=caught&&!g.practice?.unlimited?.has(u)?shot.refund:0
  const dodge=plan.lostBounce??(!miss?runner?.target:undefined)
  if(dodge&&!count&&!blocked)hint='No catch'
  let description=hint+(refund?' · '+refund.toFixed(1)+'s cooldown refund':'')
  if(dodge)description+=' · '+dodge.hero.name+(plan.lostBounce?' dodges bounce':' dodges')
  if(miss&&strikeDash(miss.target))description+=' · '+miss.target.hero.name+' dashes clear'
  for(const hit of path)if(hit.position)
    description+=' · '+hit.target.hero.name+(strikeDash(hit.target)?' · Dash path':' · Landing')+(hit.hpLoss?' · −'+Math.round(hit.hpLoss)+' HP':'')
  return {path,miss,dodge,origin,queued,box:shot.box,caught,healing,refund,hint,description}
}
