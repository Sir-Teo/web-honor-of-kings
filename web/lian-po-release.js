import {shape,areaLanding,skillLockChange} from './aim.js'
import {castOrigin,skillDelay} from './skill-buffer.js'
import {advanceTime,tickRate} from './match-clock.js'
import {steerBefore} from './ground-danger.js'
import {sweepPoint,sweepStrip} from './dash-sweep.js'
import {coversStrike} from './strike-shapes.js'
import {ramPower,ramDamage} from './lian-po.js'
import {ramDistance,ramDepth,ramWidth,ramDuration,ramTravel} from './lian-po-timing.js'
import {dashLanding} from './nav.js'
import {dist} from './kits.js'

// Both follow-ups can be aimed during Burst Ram. Keep the cast point
// through the handoff from a held gesture to the skill queue.
export function lianRelease(g,slot){
  const {player:u,time:t,input:i}=g
  if(u.hero.id!==105||!u.hp||g.winner!=null||g.botPlayer||g.replay||i.cancel||i.castError)return
  const q=i.bufferedSkill
  if(i.preview?i.shape!==shape(u.hero,slot):q?.i!==slot||q.life!==u.life||q.until<t)return
  if(!u.ranks?.[slot]||u.cd[slot]>t||u.mana<u.hero.cost[slot]||u.teleport||u.recall)return
  const delay=skillDelay(g,slot)
  if(delay&&(!delay.queue||!delay.ticks))return
  const ticks=delay?.ticks??0,start=advanceTime(t,ticks/tickRate)
  if(!i.preview&&start>q.until+1e-8)return
  // Silence can allow steering before release. The actual skill request
  // fires before the movement sample on its first playable tick.
  const landing=castOrigin(u,slot,t)
  const origin=landing&&u.sweepDash.end<start-1/tickRate?
    steerBefore(g,{...u,...landing},start,u.sweepDash.end):landing??(ticks?steerBefore(g,u,start):{x:u.x,y:u.y})
  return {origin,ticks,start,rank:u.ranks[slot]-1}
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
    const target=q.portrait??(lock?.target.hero?lock.target:g.tapTarget(slot,spec,false,origin))
    if(target){
      if(!g.canFocus(target))return
      const distance=dist(origin,target)
      aim={x:(target.x-origin.x)/(distance||1),y:(target.y-origin.y)/(distance||1),distance}
    }else if(!slot)aim=u.face
    else{
      if(g.settings.noTarget==='cancel')return
      const {x,y}=q.move,length=Math.hypot(x,y)
      aim=length?{x:x/length,y:y/length}:u.face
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
  const wave={p:origin,end:origin,r:ramWidth,start}
  const dash={wave,dir:aim,to:dashLanding(origin,aim,ramDistance),end:start+ramDuration,
    travel:ramTravel,depth:ramDepth,base:ramDamage(rank,g.player)}
  return {...plan,dash}
}

// A ram can strike before the next hit of either skill. Keep
// the real swept strip and its one-hit history, without spending either.
export function ramFrames(g,ticks,plan){
  const dash=plan?.dash??g.player.sweepDash
  if(!dash||!plan&&castOrigin(g.player,1,g.time)!==dash.to)return
  const frames=[]
  let from=dash.wave.end
  for(let n=(plan?.ticks??0)+1;n<=ticks;n++){
    const at=advanceTime(g.time,n/tickRate),p=sweepPoint(dash,at)
    frames[n]={at,n,p,area:sweepStrip(dash,from,p)}
    if(at+1e-8>=dash.end)break
    from=p
  }
  return frames
}

export function ramHit(u,v,f,point,dash=u.sweepDash){
  if(!f?.area||v.untargetableUntil>f.at||!coversStrike(f.area,f.area.origin,f.area.v,point))return
  return {at:f.at,u,source:dash,slot:0,spell:true,stun:true,
    attackPoint:f.p,power:ramPower(dash.base,u,v)}
}
