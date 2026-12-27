import {shape,areaLanding,skillLockChange} from './aim.js'
import {castOrigin,skillDelay} from './skill-buffer.js'
import {advanceTime,tickRate} from './match-clock.js'
import {steerBefore} from './ground-danger.js'
import {sweepPoint,sweepStrip} from './dash-sweep.js'
import {coversStrike} from './strike-shapes.js'
import {ramPower} from './lian-po.js'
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

export function tremorPreview(g){
  const plan=lianRelease(g,2)
  if(!plan)return
  const {player:u,input:i}=g,{origin}=plan,spec=shape(u.hero,2)
  const q=i.bufferedSkill
  if(!i.preview){
    const change=skillLockChange(g,q)
    if(change==='changed'||change==='lost'||q.portrait&&
      (q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
  }
  let aim=i.preview||(q.portrait?null:q.aim)
  if(!aim){
    // A queued tap reselects at release. Read its visible lock without
    // letting a forecast clear that lock or replace the pending input.
    const lock=q.lock
    const target=q.portrait??(lock?.target.hero?lock.target:g.tapTarget(2,spec,false,origin))
    if(target){
      if(!g.canFocus(target))return
      const distance=dist(origin,target)
      aim={x:(target.x-origin.x)/(distance||1),y:(target.y-origin.y)/(distance||1),distance}
    }else{
      if(g.settings.noTarget==='cancel')return
      const {x,y}=q.move,length=Math.hypot(x,y)
      aim=length?{x:x/length,y:y/length}:u.face
    }
  }
  return {...plan,goal:areaLanding(origin,spec,aim)}
}

// A ram can strike before the next hit of either skill. Keep
// the real swept strip and its one-hit history, without spending either.
export function ramFrames(g,ticks){
  const dash=g.player.sweepDash
  if(!dash||castOrigin(g.player,1,g.time)!==dash.to)return
  const frames=[]
  let from=dash.wave.end
  for(let n=1;n<=ticks;n++){
    const at=advanceTime(g.time,n/tickRate),p=sweepPoint(dash,at)
    frames[n]={at,p,area:sweepStrip(dash,from,p)}
    if(at+1e-8>=dash.end)break
    from=p
  }
  return frames
}

export function ramHit(u,v,f,point){
  if(!f?.area||v.untargetableUntil>f.at||!coversStrike(f.area,f.area.origin,f.area.v,point))return
  return {at:f.at,u,source:u.sweepDash,slot:0,spell:true,stun:true,
    attackPoint:f.p,power:ramPower(u.sweepDash.base,u,v)}
}
