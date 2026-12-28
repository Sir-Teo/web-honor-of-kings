import {skillDelay} from './skill-buffer.js'
import {shape} from './aim.js'
import {strikeOrigin,queuedHeading} from './dash.js'
import {strikeCast,strikeRoute,shadowDamage} from './gao.js'
import {strikeFrames} from './gao-motion.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {sweepGuide} from './sweep-aim.js'
import {coversStrike} from './strike-shapes.js'
import {slingMark,slingBurst} from './contact-control.js'
import {dist} from './kits.js'

function available({player:u,input:i,botPlayer,replay,winner}){
  return u.hero.id===153&&u.hp&&!u.retired&&!u.teleport&&!botPlayer&&!replay&&winner==null&&!i.cancel&&!i.castError
}

export function strikePlan(g){
  if(!available(g))return
  const {player:u,input:i,time:t}=g
  const spec=shape(u.hero,2)
  const held=i.preview&&i.shape===spec&&i.dashPath
  const q=!i.preview&&i.bufferedSkill?.i===2&&i.bufferedSkill
  if(!held&&!q||!u.ranks[2]||u.cd[2]>t||u.mana<u.hero.cost[2])return
  const delay=skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=delay?.ticks??0,at=advanceTime(t,wait/tickRate)
  let path=held,target=i.castTarget
  if(q){
    if(q.until<at-1e-8)return
    const origin=strikeOrigin(g,u,wait/tickRate)
    const aim=queuedHeading(g,q,origin)
    if(!aim)return
    target=aim.target
    path=strikeRoute(origin,aim.dir)
  }
  const dash=strikeCast(u,path,at,shadowDamage(u.ranks[2]-1,u.bonus?.attack||0,2))
  return {origin:path.origin,to:path.end,dash,target,wait,path,spec}
}

// Sling detonates before the moving box on a shared tick. The label
// counts Strike alone, while the projected HP includes the prior burst.
function preceding(g,v,frames,points,hit){
  const mark=v.dagger
  if(!mark||mark.owner!==g.player||!mark.base||mark.until>hit.at||v.teleportGuards||g.practice?.guard.has(v))return []
  const at=impactTime(g.time,mark.until-g.time)
  if(v.invulnerable>at||v.immune>at)return []
  return [{u:mark.owner,at,slot:1,source:mark,power:slingBurst(mark,v.max,v.hp),dagger:mark,requiresContact:true}]
}

function hitAt(u,v,{at,area,p},point,dash){
  if(v.untargetableUntil>at||!coversStrike(area,area.origin,area.v,point))return
  const stun=!!slingMark(u,v,at)
  return {u,at,slot:2,source:dash,attackPoint:p,power:dash.power,spell:true,requiresContact:true,stun,sling:stun}
}

export function gaoGuide(g,hidden){
  if(!available(g))return
  const {player:u,input:i,time:t}=g
  const plan=strikePlan(g)
  if(!plan&&(i.preview||i.aiming||i.bufferedSkill))return
  // Movement ends before the last three scans. The queued field owns
  // the hit history and its position stays fixed through displacement.
  const tail=!plan&&!u.strike
  const dash=plan?.dash??u.strike??g.queue.find(job=>job.u===u&&job.life===u.life&&job.fn.field?.kind==='gao')?.fn.field.strike
  if(!dash||dash.life!==u.life)return
  const frames=[]
  for(const area of strikeFrames(t,dash,tail,plan?.wait)){
    frames[area.n]={area,n:area.n,p:area.point,at:area.at}
  }
  if(!frames.length)return
  const reach=Math.hypot(dist(dash.origin,dash.end)+dash.front,dash.width)
  return sweepGuide(g,hidden,{plan,frames,dash,origin:dash.origin,reach,hitAt,preceding})
}
