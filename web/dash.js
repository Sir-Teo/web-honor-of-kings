import {tempestPose} from './brand-aim.js'
import {tempestPathWarning,tempestPlan} from './tempest-contacts.js'
import {coversStrike} from './strike-shapes.js'
import {tempestPath} from './kaizer.js'
import {tempestDistance} from './kaizer-motion.js'
import {arenaRadius,halberdInterrupt} from './lu-bu.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {castOrigin,previewWait} from './skill-buffer.js'
import {dashLanding,open} from './nav.js'
import {blastPoint} from './stride.js'
import {steerBefore,steeringInput} from './ground-steering.js'
import {dashDuration,thunderPoint} from './devara-motion.js'
import {lianOrigin} from './lian-po-release.js'
import {hammerLanding,hammerReach} from './wuyan.js'
import {commonSkills,flashLanding} from './common.js'
import {areaLanding,reach,shape as skillShape,skillLockChange} from './aim.js'
import {strikePath,strikeRoute} from './gao.js'
import {advancePoint,approachDelay,approachDuration,leapPoint,nimbusBefore,staffPoint,staffTravel,vaultDuration,vaultPath,vaultReach} from './wukong.js'
import {cloudReach} from './ying.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {returnContact} from './ying-contacts.js'
import {starMode,ultimateShape} from './ying-timing.js'
import {starburn} from './starburn.js'
import {rangePoints} from './movement.js'
import {chargeInRange} from './arthur.js'

// Directional movement only. Targeted leaps, area placement, common spells
// and Ying's second ultimate cast keep their normal targeting rules.
export function directionalDash(u,i,t){
  const id=u.hero.id
  if(i===0)return id===105||id===117||id===166||id===537
  if(i===1)return id===167||id===193||id===538
  return i===2&&(id===153||id===538&&!(u.star?.until>t))
}

// Sweeping attacks choose a heading after movement on the
// release tick. A manual direction never passes through this projection.
export function sweepRelease(g,i){
  const {id}=g.player.hero
  if(!(id===153&&(i===1||i===2)||id===537&&i<2||id===538&&(i<2||i===2&&starMode(g.player.star,g.time)!=='circle')))return
  const wait=previewWait(g,i)
  if(!wait)return
  const at=advanceTime(g.time,wait)
  return (v,locked=false)=>{
    if(v.team===g.player.team||!strikeDash(v)&&(!v.halberd||locked))return v
    if(g.concealed(v,g.player.team))return
    const prior=id===538&&i===2&&returnContact(g,v)
    if(prior?.defeated&&!locked)return
    return prior?.stopped||strikeDashPoint(g,v,at)
  }
}

// A queued tap rechecks its target at release. Preserve the joystick
// heading captured on release and leave the live lock untouched.
export function queuedHeading(g,q,origin,project){
  const {player:u}=g
  const change=skillLockChange(g,q)
  if(q.life!==u.life||change==='changed'||change==='lost')return
  const {portrait,move,aim}=q
  if(portrait&&(portrait.life!==q.portraitLife||!g.portraitVisible(portrait)))return
  if(!portrait&&aim)return {dir:aim.x||aim.y?aim:u.face}
  if(!portrait&&directionalDash(u,q.i,g.time)&&g.settings.dashAim==='move'&&(move.x||move.y)){
    const length=Math.hypot(move.x,move.y)
    return {dir:{x:move.x/length,y:move.y/length}}
  }
  project??=sweepRelease(g,q.i)
  const lock=q.lock?.target
  const spec=u.hero.id===538&&q.i===2?ultimateShape(u,g.time):skillShape(u.hero,q.i)
  const target=portrait??(lock?.hero&&change!=='unrelated'?lock:g.tapTarget(q.i,spec,false,origin,project))
  if(!target)return {dir:u.face}
  if(!g.canFocus(target))return
  const p=project?project(target):target
  if(!p)return
  const x=p.x-origin.x,y=p.y-origin.y,length=Math.hypot(x,y)
  return {target,dir:length?{x:x/length,y:y/length}:u.face}
}

// A queued Furious Advance or Blade Tempest can move its entire
// box before release. Let a previous empowered dash finish first.
export function dashRelease(g,wait=previewWait(g,1)){
  const u=g.player,start=advanceTime(g.time,wait)
  let origin=castOrigin(u,1,g.time)??u
  if(wait&&u.hero.id===193)origin=tempestPose(g,u,start,origin===u?null:u.tempestDash)
  else if(wait&&steeringInput(g)&&!u.leap&&!u.recall&&!(u.fearUntil>g.time)){
    const resume=origin===u?g.time:u.staffDash.start+staffTravel
    const p=steerBefore(g,u,start,resume,origin)
    if(p.x!==origin.x||p.y!==origin.y)origin=p
  }
  // The cast itself runs after every dash but before ordinary walks.
  const point=e=>{
    if(!wait)return e
    if(e.tempestDash||u.hero.id===193&&strikeDash(e))return strikeDashPoint(g,e,start)
    if(e.nimbus)return nimbusBefore(e,g.time,Math.round(wait*tickRate))
    return g.settings.leadAim?blastPoint(g,u,e,wait):e
  }
  return {start,origin,point}
}

// Keep a working tap. Against a committed displacement, change the
// heading only if an actual scan reaches the selected body first.
export function tapAdvance(g,{start,origin},target,direct){
  if(!g.settings.leadAim||!target.hero||!target.tempestDash&&!target.nimbus)return direct
  const u=g.player,wait=Math.round((start-g.time)*tickRate)
  const hits=v=>vaultPath(g,u,v,{start,origin,leadAim:true}).victim===target
  if(hits(direct))return direct
  for(let i=Math.ceil((approachDelay+approachDuration)*tickRate);i>=Math.ceil(approachDelay*tickRate);i--){
    const p=advancePoint(g,u,target,{n:wait+i,at:advanceTime(start,i/tickRate)})
    const x=p.x-origin.x,y=p.y-origin.y,d=Math.hypot(x,y)
    if(!d)continue
    const dir={x:x/d,y:y/d}
    if(hits(dir))return dir
  }
  return direct
}

// A direct Tempest that already connects should keep its landing.
// Otherwise verify a smart tap against the actual moving slash boxes.
export function tapTempest(g,{start,origin},target,direct){
  if(!g.settings.leadAim||!strikeDash(target))return direct
  const u=g.player
  const frames=v=>{
    const {mid,to}=tempestPath(origin,v)
    return tempestPlan(g,start,u,v,{origin,mid,end:to}).cuts.flat()
  }
  const cuts=frames(direct),points=cuts.map(f=>strikeDashPoint(g,target,f.at))
  const hits=path=>path.some((f,i)=>!(target.untargetableUntil>f.at)&&
    coversStrike(f,f.origin,f.v,points[i]??strikeDashPoint(g,target,f.at)))
  if(hits(cuts))return direct
  let last
  for(let i=points.length-1;i>=0;i--){
    const p=points[i]
    if(last&&last.x===p.x&&last.y===p.y)continue
    last=p
    const x=p.x-origin.x,y=p.y-origin.y,d=Math.hypot(x,y)
    if(!d)continue
    const v={x:x/d,y:y/d}
    if(hits(frames(v)))return v
  }
  return direct
}

// A launch runs after the dash scan, before the airborne step. Contact
// on that tick still deals damage even when the vault is stopped short.
function stopAdvance(g,u,v,start,path){
  const origin=path.origin??u
  const approach=approachDelay+approachDuration*path.approach/vaultReach
  const leap={...path.contact,v,start:start+approach}
  const duration=approach+(path.victim?vaultDuration:0)
  for(const job of g.queue){
    const cut=job.fn.field
    if(cut?.kind!=='tempest'||!cut.launch)continue
    const warning=tempestPathWarning(g,job,u,cut)
    if(!warning)continue
    for(const f of warning.frames){
      const age=f.at-start
      if(age>duration+1e-8)break
      let p
      if(age<=0)p=u.staffDash&&f.at<u.staffDash.start+staffTravel?staffPoint(u.staffDash,f.at):
        dashRelease(g,f.at-g.time).origin
      else if(path.at&&f.at>=path.at)p=leapPoint(leap,f.at-1/tickRate)
      else p=dashLanding(origin,v,Math.max(0,age-approachDelay)*vaultReach/approachDuration)
      if(u.untargetableUntil>f.at||!coversStrike(f,f.origin,f.v,p))continue
      if(u.indomitable>f.at||u.invulnerable>f.at||u.shroud>f.at)break
      path.stop={at:f.at,age}
      path.end=p
      if(!path.at||path.at>f.at){
        path.victim=path.at=path.point=undefined
        path.contact=p
        path.front=age<=0?0:Math.hypot(p.x-origin.x,p.y-origin.y)
      }
      return
    }
  }
}

// Strike can finish before silence wears off. Only the unused part of
// the landing tick is available to walk before the buffered throw.
export function gaoOrigin(g,u,i,wait){
  const origin=castOrigin(u,i,g.time)??u
  if(!wait)return origin
  const resume=u.strike&&origin===u.strike.end?u.strike.finish:g.time
  return steerBefore(g,u,advanceTime(g.time,wait),resume,origin)
}

export function thunderOrigin(g,u,wait){
  const origin=castOrigin(u,0,g.time)??u
  if(!wait||u.rising>g.time)return origin
  const dash=u.lightningDash
  const resume=dash&&origin===dash.end?advanceTime(dash.at,dashDuration):g.time
  return steerBefore(g,u,advanceTime(g.time,wait),resume,origin)
}

// Thunderblaze moves before Lu Bu lands, then the queued skill releases.
// A knockup can catch the dash partway even when the endpoint is safe.
export function thunderInterrupt(g,u,e,origin,start,release=start){
  const interrupted=halberdInterrupt(g,u,e,release)
  if(!interrupted)return
  const {at,center}=interrupted,dash=u.lightningDash
  const point=dash&&!(u.stun>impactTime(g.time,0))&&at<=start+1e-8?
    thunderPoint(dash.start,dash.end,dash.length,at-dash.at):origin
  if(Math.hypot(point.x-center.x,point.y-center.y)<=arenaRadius+1e-8)return interrupted
}

// The sweep on the knockup tick still deals damage. On the next tick
// a dash inside terrain snaps back to its last traversable sample.
export function thunderStop(g,u,d,hidden,team=u.team){
  const end=advanceTime(d.at,dashDuration)
  for(const e of g.heroes){
    if(!e.halberd||!e.hp||e.team===u.team||e.retired||(hidden?hidden.has(e):g.concealed(e,team)))continue
    const stop=halberdInterrupt(g,u,e,end)
    if(!stop||stop.at>=end)continue
    if(stop.at<=d.at){
      if(thunderInterrupt(g,u,e,d.start,d.at))return {...stop,before:true}
      continue
    }
    const position=t=>thunderPoint(d.start,d.end,d.length,t-d.at)
    const point=position(stop.at)
    if(Math.hypot(point.x-stop.center.x,point.y-stop.center.y)>arenaRadius+1e-8)continue
    let to=point
    for(let t=stop.at;!open(to.x,to.y);){
      t-=1/tickRate
      if(t<=Math.max(g.time,d.at)+1e-8){
        to=d.safe??d.start
        break
      }
      to=position(t)
    }
    return {...stop,point,to}
  }
}

// Spin interrupts the rush where it stands. Sweep waits through
// the return, then allows any remaining walks before a silence ends.
export function roaringOrigin(g,start){
  const {player:u,time:t}=g,s=u.star
  if(!s)return u
  if(start<s.returnAt-1e-8){
    const p=start>t?s.preview(s,start):u
    return open(p.x,p.y)?p:s.safe
  }
  const origin=s.returning?s.origin:u
  return start>t?steerBefore(g,u,start,Math.max(t,s.returnAt),origin):origin
}

export function yingOrigin(g,u,slot,wait){
  const origin=castOrigin(u,slot,g.time)??u
  if(!wait)return origin
  const resume=origin===u?g.time:u.star?.returnAt>g.time?u.star.returnAt:u.sweepDash.end
  return steerBefore(g,u,advanceTime(g.time,wait),resume,origin)
}

export function dashGuide(g,u,i,v,manual){
  if(!directionalDash(u,i,g.time))return
  const straight=distance=>({end:dashLanding(u,v,distance),distance})
  switch(u.hero.id){
    case 193:{
      const origin=u===g.player?dashRelease(g).origin:u
      const {mid,to}=tempestPath(origin,v)
      return {origin:origin===u?undefined:origin,mid,end:to,distance:tempestDistance}
    }
    case 167:{
      const player=u===g.player
      const {start,origin}=player?dashRelease(g):{start:g.time}
      const path=vaultPath(g,u,v,{start,origin:origin===u?undefined:origin,leadAim:player&&g.settings.leadAim})
      // Hitting a visible unit starts a second jump, not a wall collision.
      if(player)stopAdvance(g,u,v,start,path)
      if(!path.victim&&!path.stop)path.distance=vaultReach
      return path
    }
    case 153:return strikeRoute(gaoOrigin(g,u,i,u===g.player&&previewWait(g,i)),v)
    case 537:{
      const distance=skillShape(u.hero,i).reach
      const wait=u===g.player&&previewWait(g,i)
      const origin=thunderOrigin(g,u,wait)
      return {...strikePath(origin,v,distance),distance}
    }
    case 166:
      if(!manual||chargeInRange(g,u))return
      return straight(skillShape(u.hero,i).reach)
    case 105:{
      const distance=skillShape(u.hero,i).reach
      const wait=u===g.player&&previewWait(g,i)
      if(!wait)return straight(distance)
      const origin=lianOrigin(g,i,advanceTime(g.time,wait))
      return {origin,end:dashLanding(origin,v,distance),distance}
    }
    case 538:{
      const distance=i===1?cloudReach(u,g.time):starburn.reach
      const wait=u===g.player&&previewWait(g,i)
      if(!wait)return straight(distance)
      const origin=yingOrigin(g,u,i,wait)
      return {origin,end:dashLanding(origin,v,distance),distance}
    }
    case 117:{
      const steps=u===g.player?[]:undefined
      return {end:hammerLanding(u,v,Infinity,steps),distance:hammerReach,steps}
    }
  }
}

// Compare endpoints, not intervening cells. A dash that can cross a wall
// and reach open ground on the other side needs no warning.
export function landingWarning(player,slot,{preview,shape,dashPath},enabled,t=0){
  const flash=slot===3&&player.common==='flash'
  if(!flash&&!enabled)return
  const origin=dashPath?.origin??(shape?.snap&&slot===2?castOrigin(player,slot,t):null)??player
  let distance=dashPath?.distance,end=dashPath?.end
  if(flash){
    distance=commonSkills.flash.reach
    end=flashLanding(player,preview)
  }else if(shape.snap){
    distance=reach(shape,preview)
    end=areaLanding(origin,shape,preview,distance)
  }
  if(!distance||(!enabled&&end))return
  const x=origin.x+preview.x*distance,y=origin.y+preview.y*distance
  if(!end)return {point:enabled?{x,y}:undefined,blocked:true,text:'No room to Flash'}
  if(Math.hypot(end.x-x,end.y-y)<=.1)return
  const actual=rangePoints(Math.hypot(end.x-origin.x,end.y-origin.y))
  const full=rangePoints(distance)
  return {point:{x,y},text:actual<full?'Short landing · '+actual+'/'+full:'Landing shifted'}
}

// Geometry-only callers use the marker without the control caption.
export function collisionPoint(player,slot,input){
  return landingWarning(player,slot,input,true)?.point
}
