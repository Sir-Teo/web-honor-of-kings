import {skillDelay} from './skill-buffer.js'
import {queuedHeading,yingOrigin} from './dash.js'
import {sweepGuide} from './sweep-aim.js'
import {coversStrike} from './strike-shapes.js'
import {chase,chargeLevel} from './ying-timing.js'
import {cloudPath,cloudScans,tapCloud} from './cloud-assist.js'
import {cloudReach,spearDamage} from './ying.js'
import {tickRate,advanceTime} from './match-clock.js'
import {controlDuration} from './boots.js'
import {dashLanding,travel} from './nav.js'

// The slow changes the first walking step after impact. Follow the
// observed heading through terrain without changing the live stride.
export function slowPath(v,points,track,frame,dash){
  const {at,n}=frame
  const speed=track.speed/(v.featherSlow>at?1-v.featherRate:1)
  const pace={speed,rate:dash.slow,end:at+controlDuration(v,at)}
  followStride(points,track,n,at,pace)
  return pace
}

// A launch pauses the runner, while the slow's own clock keeps going.
export function followStride(points,track,n,at,pace,stun=0){
  const pos={...points[n]},dir={x:track.dx,y:track.dy}
  for(let i=n+1;i<points.length;i++){
    const walk=advanceTime(at,(i-n-1)/tickRate)
    const rate=pace?.end>walk?1-pace.rate:1
    if(walk>=stun)travel(pos,dir,(pace?.speed??track.speed)*rate/tickRate)
    points[i]={...pos}
  }
}

function showCloud({player:u,input:i,botPlayer,replay,winner}){
  return u.hero.id===538&&u.hp&&!botPlayer&&!replay&&winner==null&&!i.cancel&&!i.castError&&!u.teleport
}

export function cloudHit(u,v,{at,area,p},point,dash){
  if(v.untargetableUntil>at||!coversStrike(area,area.origin,area.v,point))return
  return {u,at,slot:1,source:dash,attackPoint:p,power:dash.power,spell:true,slowAfterDamage:true,slow:dash.slow}
}

// Only time actually spent charging increases range and damage. A
// queued tap during recovery still releases at minimum strength.
export function cloudPlan(g){
  const {player:u,input:i,time:t}=g
  if(!showCloud(g))return
  const held=i.preview&&i.shape?.trail&&i.dashPath
  const q=!i.preview&&i.bufferedSkill?.i===1&&i.bufferedSkill
  if(!held&&!q||!u.ranks[1]||u.cd[1]>t||u.mana<u.hero.cost[1])return
  const delay=skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=delay?.ticks??0,start=advanceTime(t,wait/tickRate)
  const origin=held?.origin??(wait?yingOrigin(g,u,1,wait/tickRate):{x:u.x,y:u.y})
  let dir=i.preview,target=i.castTarget
  if(q){
    if(q.until<start-1e-8)return
    const aim=queuedHeading(g,q,origin)
    if(!aim)return
    dir=aim.dir
    target=aim.target
    if(target?.hero&&!q.portrait)dir=tapCloud(g,target,dir,q.lock?.target===target,origin,wait)??dir
  }
  const to=held?held.end:dashLanding(origin,dir,cloudReach(u,t))
  const rank=u.ranks[1]-1,damage=spearDamage(rank,u.bonus?.attack||0)
  const dash=cloudPath(origin,to,dir,start,damage,chargeLevel(u,t),rank)
  return {origin,to,dash,target,wait,queued:!!q}
}

// A queued follow-up can start while the final slash is still live.
export function activeCloud(u){
  const d=u.cloudStrike
  if(d&&d.life===u.life&&(d===u.sweepDash?d.action===u.action:u.walkFrom===d.end))return d
}

export function cloudGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  if(!showCloud(g))return
  const plan=cloudPlan(g),dash=plan?.dash??activeCloud(u)
  if(!dash||!plan&&(i.preview||i.aiming||i.bufferedSkill))return
  const frames=cloudScans(t,dash,u.stun,plan?.wait)
  if(!frames.length)return
  const reach=Math.hypot(dash.length+chase.slash.hi,chase.slash.width)
  const view=sweepGuide(g,hidden,{plan,frames,dash,origin:dash.wave.p,reach,hitAt:cloudHit})
  // Damage badges can stack below the same hero in a close fight.
  // Match the priority ring, keeping blocked hits and KOs distinct.
  if(plan?.target?.hero&&g.settings.groupAim)for(const b of view.contacts.values()){
    if(!b.target.hero||b.blocked)continue
    b.primary=b.target===plan.target
    if(b.remaining)b.color=b.primary?'#ffda72':'#a3ffb7'
  }
  return view
}
