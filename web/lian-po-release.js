import {fork} from './unit.js'
import {skillCost} from './skill-mana.js'
import {shape,areaLanding,skillLockChange} from './aim.js'
import {castOrigin,skillDelay} from './skill-buffer.js'
import {advanceTime,tickRate} from './match-clock.js'
import {steerBefore} from './ground-danger.js'
import {ramPath,ramScans,assistRam} from './ram-assist.js'
import {coversStrike} from './strike-shapes.js'
import {ramPower,ramDamage} from './lian-po.js'
import {dist} from './kits.js'
import {strikeDash,strikeDashPoint,orderedStrikePoint} from './strike-motion.js'
import {projectSequence} from './team-aid.js'
import {halberdPoint} from './lu-bu.js'
import {shroudGuardEnd} from './wukong.js'

export function lianOrigin(g,slot,start){
  const {time:t,player:u}=g
  // Silence can allow steering before release. The actual skill request
  // fires before the movement sample on its first playable tick.
  const landing=castOrigin(u,slot,t)
  return landing&&u.sweepDash.end<start-1/tickRate?
    steerBefore(g,Object.assign(fork(u),landing),start,u.sweepDash.end):landing??(start>t?steerBefore(g,u,start):{x:u.x,y:u.y})
}

// Both follow-ups can be aimed during Burst Ram. Keep the cast point
// through the handoff from a held gesture to the skill queue.
export function lianRelease(g,slot){
  const {player:u,time:t,input:i}=g
  if(u.hero.id!==105||!u.hp||g.winner!=null||g.botPlayer||g.replay||i.cancel||i.castError)return
  const q=i.bufferedSkill
  if(i.preview?i.shape!==shape(u.hero,slot):q?.i!==slot||q.life!==u.life||q.until<t)return
  if(!u.ranks?.[slot]||u.cd[slot]>t||u.mana<skillCost(u,slot)||u.teleport||u.recall)return
  const delay=skillDelay(g,slot)
  if(delay&&(!delay.queue||!delay.ticks))return
  const ticks=delay?.ticks??0,start=advanceTime(t,ticks/tickRate)
  if(!i.preview&&start>q.until+1e-8)return
  const origin=lianOrigin(g,slot,start)
  return {origin,ticks,start,rank:u.ranks[slot]-1}
}

// Manual directions, joystick taps and portrait picks keep their heading.
// Locks let Lead follow a runner, while Group aim needs an unlocked tap.
export function tapRam(g,target,direct,locked,plan){
  const {leadAim:lead,groupAim}=g.settings,group=groupAim&&!locked
  if(!lead&&!group)return
  if(!plan){
    const delay=skillDelay(g,0)
    if(delay&&!delay.queue)return
    const ticks=delay?.ticks??0
    const origin=ticks?lianOrigin(g,0,advanceTime(g.time,ticks/tickRate)):g.player
    plan={origin,ticks}
  }
  return assistRam(g,g.player,target,direct,{lead,group,origin:plan.origin,wait:plan.ticks})
}

// Ram sweeps in hero order, just like a returning Brand. A successful
// launch stops the dash at that sample. Slam and Tremor resolve after
// all the dash steps, even on the same tick as a blocked Ram.
export function ramMotion(g,v,frames){
  if(!strikeDash(v)&&!v.halberd)return
  const u=g.player
  const point=at=>strikeDashPoint(g,v,at)
  if(frames&&!u.sweepDash.seen.has(v))for(const frame of frames){
    if(!frame)continue
    const p=orderedStrikePoint(g,u,v,frame.at)
    const hit=p&&ramHit(u,v,frame,p)
    if(!hit)continue
    if(v.teleportGuards||g.practice?.guard.has(v))hit.power=0
    const [event]=projectSequence(g,v,[hit])
    const stopped=strikeDash(v)&&event&&!event.blocked&&!event.controlImmune&&!event.cleansed&&!(v.indomitable>hit.at)
    return {point:stopped?()=>p:point,hit,event}
  }
  return {point}
}

export function lianTarget(g,ticks){
  if(!ticks)return
  const at=advanceTime(g.time,ticks/tickRate),frames=ramFrames(g,ticks)
  return (v,locked=false)=>{
    if(v.team===g.player.team||!strikeDash(v)&&!v.halberd)return v
    if(g.concealed(v,g.player.team))return
    // Takeoff resolves before the queue. A smart tap can reselect on
    // that tick. Explicit portraits and locks keep their own validation.
    if(v.halberd)return locked?v:halberdPoint(v,at)
    const {hit,event,point}=ramMotion(g,v,frames)
    // Smart taps reselect after a lethal sweep or a triggered Shroud.
    if(!locked&&(event?.hp===0||event?.blocked==='Shroud'&&shroudGuardEnd(hit.at)>at))return
    return point(at)
  }
}

// Keep the reset clock separate from a later miss or a landing hit.
export function lianContacts(view,center,radius){
  for(const target of view.dodges){
    const notice=target.hero.name+' dodges'
    view.description+=' · '+notice
    if(!view.contacts.length)view.hint+=' · '+notice
  }
  for(const trail of view.trails){
    const {target,p,inside}=trail
    if(!target.halberd&&(!strikeDash(target)||dist(p,target)<1e-8))continue
    if(inside){
      const hit=view.contacts.find(h=>h.target===target)
      if(!hit)continue
      hit.position=p
      view.description+=target.halberd?' · Landing':' · Dash path'
    }else if(strikeDash(target)&&dist(target,center)<=radius){
      view.misses??=[]
      view.misses.push(trail)
      const notice=target.hero.name+' dashes clear'
      view.description+=' · '+notice
      if(!view.contacts.length)view.hint+=' · '+notice
    }
  }
  return view
}

function lianAim(g,slot){
  const plan=lianRelease(g,slot)
  if(!plan)return
  const {player:u,input:i}=g,{origin}=plan,spec=shape(u.hero,slot)
  const q=i.bufferedSkill
  if(!i.preview){
    const change=skillLockChange(g,q)
    if(change==='changed'||change==='lost'||q.portrait&&
      (q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
  }
  let aim=i.preview||(q.portrait?null:q.aim)
  if(!aim&&!slot&&!q.portrait&&g.settings.dashAim==='move'){
    const {x,y}=q.move,length=Math.hypot(x,y)
    if(length)aim={x:x/length,y:y/length}
  }
  if(!aim){
    // A queued tap reselects at release. Read its visible lock without
    // letting a forecast clear that lock or replace the pending input.
    const lock=q.lock
    const release=lianTarget(g,plan.ticks)
    const target=q.portrait??(lock?.target.hero?lock.target:g.tapTarget(slot,spec,false,origin,release))
    if(target){
      if(!g.canFocus(target))return
      if(!slot)plan.target=target
      const point=release?release(target,true):target
      const distance=dist(origin,point)
      aim={x:(point.x-origin.x)/(distance||1),y:(point.y-origin.y)/(distance||1),distance}
      if(!slot&&!q.portrait&&target.hero)aim=tapRam(g,target,aim,lock?.target===target,plan)??aim
    }else if(!slot)aim=u.face
    else{
      if(g.settings.noTarget==='cancel')return
      const {x,y}=q.move,length=Math.hypot(x,y)
      aim=length?{x:x/length,y:y/length}:{x:u.face.x,y:u.face.y}
    }
  }
  if(!slot&&!aim.x&&!aim.y)aim=u.face
  return {...plan,aim}
}

export function tremorPreview(g){
  const plan=lianAim(g,2)
  if(plan)return {...plan,goal:areaLanding(plan.origin,shape(g.player.hero,2),plan.aim)}
}

// Keep the travel time separate from the extra contact tick at the end.
// A delayed release can start away from the current hero position.
export function ramPreview(g){
  const plan=lianAim(g,0)
  if(!plan)return
  const {origin,aim,start,rank}=plan
  const dash=ramPath(origin,aim,start)
  dash.base=ramDamage(rank,g.player)
  return {...plan,dash}
}

// A ram can strike before the next hit of either skill. Keep
// the real swept strip and its one-hit history, without spending either.
export function ramFrames(g,ticks,plan){
  const dash=plan?.dash??g.player.sweepDash
  if(!dash||!plan&&castOrigin(g.player,1,g.time)!==dash.to)return
  return ramScans(dash,g.time,ticks,plan?.ticks)
}

export function ramHit(u,v,f,point,dash=u.sweepDash){
  if(!f?.area||v.untargetableUntil>f.at||!coversStrike(f.area,f.area.origin,f.area.v,point))return
  return {at:f.at,u,source:dash,slot:0,spell:true,stun:true,
    attackPoint:f.p,power:ramPower(dash.base,u,v)}
}
