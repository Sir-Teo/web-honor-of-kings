import {skillCost} from './skill-mana.js'
import {skillDelay} from './skill-buffer.js'
import {shape} from './aim.js'
import {gaoOrigin,queuedHeading} from './dash.js'
import {strikeCast,strikeRoute,shadowDamage} from './gao.js'
import {tapStrike,strikeScans,strikeStop} from './gao-assist.js'
import {advanceTime,tickRate} from './match-clock.js'
import {strikeDash} from './strike-motion.js'
import {sweepTargetPoint} from './sweep-assist.js'
import {sweepGuide} from './sweep-aim.js'
import {coversStrike} from './strike-shapes.js'
import {slingMark,slingExpiry} from './contact-control.js'
import {dist} from './kits.js'

function available({player:u,input:i,botPlayer,replay,winner}){
  return u.hero.id===153&&u.hp&&!u.retired&&!u.teleport&&!botPlayer&&!replay&&winner==null&&!i.cancel&&!i.castError
}

export function strikePlan(g,hidden){
  if(!available(g))return
  const {player:u,input:i,time:t}=g
  const spec=shape(u.hero,2)
  const held=i.preview&&i.shape===spec&&i.dashPath
  const q=!i.preview&&i.bufferedSkill?.i===2&&i.bufferedSkill
  if(!held&&!q||!u.ranks[2]||u.cd[2]>t||u.mana<skillCost(u,2))return
  const delay=skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=delay?.ticks??0,at=advanceTime(t,wait/tickRate)
  let path=held,target=i.castTarget
  if(q){
    if(q.until<at-1e-8)return
    const origin=gaoOrigin(g,u,2,wait/tickRate)
    const aim=queuedHeading(g,q,origin)
    if(!aim)return
    target=aim.target
    let dir=aim.dir
    if(target?.hero&&!q.portrait)dir=tapStrike(g,target,dir,q.lock?.target===target,origin,wait)??dir
    path=strikeRoute(origin,dir)
  }
  const dash=strikeCast(u,path,at,shadowDamage(u.ranks[2]-1,u.bonus?.attack||0,2))
  const stop=strikeStop(g,dash,hidden)
  return {origin:path.origin,to:stop?.to??path.end,dash,target,wait,path,spec,stop}
}

// Sling detonates before the moving box on a shared tick. The label
// counts Strike alone, while the projected HP includes the prior burst.
function preceding(g,v,frames,points,hit){
  const burst=slingExpiry(g,g.player,v,hit.at)
  return burst?[burst]:[]
}

function hitAt(u,v,{area},point,dash){
  const {at,point:p}=area
  if(!point||v.untargetableUntil>at||!coversStrike(area,area.origin,area.v,point))return
  const stun=!!slingMark(u,v,at)
  return {u,at,slot:2,source:dash,attackPoint:p,power:dash.power,spell:true,requiresContact:true,stun,sling:stun}
}

// The landing stays active for three scans after movement ends.
// Its queued callback retains the original cast and hit history.
function liveStrike(g,u){
  return u.strike??g.queue.find(job=>job.u===u&&job.life===u.life&&job.fn.field?.kind==='gao')?.fn.field.strike
}

// Daggers advance before Strike. A shared tick therefore cannot spend
// a shield or remove a blocker before the dagger reaches it.
export function strikeBefore(g,point){
  const u=g.player,dash=liveStrike(g,u)
  if(!dash||dash.life!==u.life)return
  const stop=u.strike&&strikeStop(g,dash)
  const areas=strikeScans(g.time,dash,!u.strike)
  return (v,at)=>{
    if(dash.seen.has(v))return
    for(const area of areas){
      if(area.at>=at||stop&&area.at>stop.at)break
      const p=strikeDash(v)?sweepTargetPoint(g,u,v,area.at,area):point?point(v,area.at):v
      const hit=hitAt(u,v,{area},p,dash)
      if(hit)return hit
    }
  }
}

export function gaoGuide(g,hidden){
  if(!available(g))return
  const {player:u,input:i,time:t}=g
  const plan=strikePlan(g,hidden)
  if(!plan&&(i.preview||i.aiming||i.bufferedSkill))return
  const tail=!plan&&!u.strike
  const dash=plan?.dash??liveStrike(g,u)
  if(!dash||dash.life!==u.life)return
  const stop=plan?plan.stop:!tail&&strikeStop(g,dash,hidden)
  const frames=[]
  for(const area of strikeScans(t,dash,tail,plan?.wait)){
    if(stop&&area.at>stop.at)break
    if(!frames.length)frames.length=area.n
    frames.push({area,n:area.n,p:area.point,at:area.at})
  }
  const warning=stop&&stop.target.hero.name+' interrupts Strike'
  if(!frames.length){
    if(stop)return {hint:warning,description:warning,contacts:new Map(),trails:[],interrupted:stop}
    return
  }
  const reach=Math.hypot(dist(dash.origin,dash.end)+dash.front,dash.width)
  const view=sweepGuide(g,hidden,{plan,frames,dash,origin:dash.origin,reach,hitAt,preceding})
  if(stop){
    if(!view)return {hint:warning,description:warning,contacts:new Map(),trails:[],interrupted:stop}
    view.hint=view.contacts.size?view.hint+' · Strike stops':warning
    view.description=warning+' · '+view.description
    view.interrupted=stop
  }
  if(plan?.target?.hero&&g.settings.groupAim){
    for(const [v,hit] of view.contacts)if(v.hero){
      hit.primary=v===plan.target
      if(hit.primary&&hit.color==='#9ffff7')hit.color='#ffda72'
    }
  }
  return view
}
