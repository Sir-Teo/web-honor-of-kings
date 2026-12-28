import {skillDelay} from './skill-buffer.js'
import {queuedDash,cloudOrigin} from './dash.js'
import {sweepGuide} from './sweep-aim.js'
import {coversStrike} from './strike-shapes.js'
import {chase,chargeLevel} from './ying-timing.js'
import {cloudReach,spearDamage,cloudSweep,cloudFrames} from './ying.js'
import {tickRate,advanceTime} from './match-clock.js'
import {dashLanding} from './nav.js'

function showCloud({player:u,input:i,botPlayer,replay,winner}){
  return u.hero.id===538&&u.hp&&!botPlayer&&!replay&&winner==null&&!i.cancel&&!i.castError&&!u.teleport
}

function hitAt(u,v,{at,area,p},point,dash){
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
  const origin=held?.origin??(wait?cloudOrigin(g,u,wait/tickRate):{x:u.x,y:u.y})
  let dir=i.preview,target=i.castTarget
  if(q){
    if(q.until<start-1e-8)return
    const aim=queuedDash(g,q,origin)
    if(!aim)return
    dir=aim.dir
    target=aim.target
  }
  const to=held?held.end:dashLanding(origin,dir,cloudReach(u,t))
  const rank=u.ranks[1]-1,damage=spearDamage(rank,u.bonus?.attack||0)
  const dash={wave:{start,p:origin,end:origin},duration:chase.travel,end:start+chase.travel,to,
    ...cloudSweep(origin,to,dir,damage,chargeLevel(u,t),rank)}
  return {origin,to,dash,target,wait,queued:!!q}
}

export function cloudGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  if(!showCloud(g))return
  const plan=cloudPlan(g),dash=plan?.dash??u.cloudStrike
  if(!plan&&(!dash||i.preview||i.aiming||i.bufferedSkill||dash.life!==u.life||
    (dash===u.sweepDash?dash.action!==u.action:u.walkFrom!==dash.end)))return
  const frames=cloudFrames(t,dash,u.stun,plan?.wait).map(area=>({area,n:area.n,p:area.point,at:area.at}))
  if(!frames.length)return
  const reach=Math.hypot(dash.length+chase.slash.hi,chase.slash.width)
  return sweepGuide(g,hidden,{plan,frames,dash,origin:dash.wave.p,reach,hitAt})
}
