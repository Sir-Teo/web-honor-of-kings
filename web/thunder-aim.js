import {skillCost} from './skill-mana.js'
import {recastMode} from './recast.js'
import {shape} from './aim.js'
import {skillDelay} from './skill-buffer.js'
import {queuedHeading,thunderOrigin,thunderStop} from './dash.js'
import {strikePath} from './gao.js'
import {thunderBox,thunderDamage,thunderContact,thunderFrames} from './devara.js'
import {tapThunder} from './thunder-assist.js'
import {sweepGuide} from './sweep-aim.js'
import {coversStrike} from './strike-shapes.js'
import {tickRate,advanceTime} from './match-clock.js'
import {rimRecovery} from './lu-bu.js'
import {thunderPoint} from './devara-motion.js'
import {dist} from './kits.js'

// Resolve can fund a second dash on the landing tick. A Shroud spent
// on the first one can still cover the opening of the second.
function prior(g,v,frames,points,hit){
  const u=g.player,active=u.lightningDash
  const first=hit.source!==active&&thunderContact(g,u,v,points)
  const hits=first?[first]:[]
  if(v.halberd||v.arena){
    const position=t=>{
      const d=active&&t<hit.source.at?active:hit.source
      return thunderPoint(d.start,d.end,d.length,Math.max(0,t-d.at))
    }
    const rim=rimRecovery(g,v,u,position,hit.at-1/tickRate)
    if(rim)first&&rim.at<first.at?hits.unshift(rim):hits.push(rim)
  }
  return hits
}
function hitAt(u,v,{at,area,p},point,dash){
  if(v.untargetableUntil>at||!coversStrike(area,area.origin,area.v,point))return
  return {u,at,slot:0,source:dash,attackPoint:p,power:dash.power,magic:true,spell:true}
}

function available(g){
  const {player:u,input:i}=g
  return u.hero.id===537&&u.hp&&!g.botPlayer&&!g.replay&&g.winner==null&&!i.cancel&&!i.castError&&!u.teleport
}

export function thunderPlan(g,hidden){
  if(!available(g))return
  const {player:u,input:i,time:t}=g
  const held=i.preview&&i.shape===shape(u.hero,0)&&i.dashPath
  const q=!i.preview&&i.bufferedSkill?.i===0&&i.bufferedSkill
  if(!held&&!q)return
  const delay=skillDelay(g,0)
  if(!u.ranks[0]||delay&&(!delay.queue||!delay.ticks||delay.expires))return
  if(recastMode(u,0,t)!=='free'&&(u.cd[0]>t||u.mana<skillCost(u,0)))return
  const wait=delay?.ticks??0
  const at=advanceTime(t,wait/tickRate)
  let path=held,dir=i.preview,target=i.castTarget
  if(q){
    if(q.until<at-1e-8||q.follow!==recastMode(u,0,t))return
    const origin=thunderOrigin(g,u,wait/tickRate)
    const aim=queuedHeading(g,q,origin)
    if(!aim)return
    dir=aim.dir
    target=aim.target
    if(target?.hero&&!q.portrait)dir=tapThunder(g,target,dir,q.lock?.target===target,origin,wait)??dir
    path=strikePath(origin,dir,shape(u.hero,0).reach)
  }
  const dash={start:path.origin,end:path.end,length:path.left,at,dir,power:thunderDamage(u,0)}
  const stop=thunderStop(g,u,dash,hidden)
  return {origin:dash.start,to:stop?.to??dash.end,dash,target,wait,path,stop}
}

export function thunderGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  const plan=thunderPlan(g,hidden)
  if(!plan&&(!available(g)||i.preview||i.aiming||i.bufferedSkill||!u.lightningDash))return
  const dash=plan?.dash??u.lightningDash,wait=plan?.wait??0
  const stop=plan?plan.stop:thunderStop(g,u,dash,hidden)
  if(stop?.before){
    const hint=stop.target.hero.name+' interrupts dash'
    return {hint,description:hint,contacts:new Map(),trails:[],interrupted:stop}
  }
  const frames=[]
  for(const area of thunderFrames(t,dash,plan?0:dist(u,dash.start),wait,plan?0:u.stun,stop)){
    frames[area.n]={area,n:area.n,p:area.point,at:area.at}
  }
  if(!frames.length)return
  const reach=Math.hypot(dash.length+thunderBox[1],thunderBox[2])
  const view=sweepGuide(g,hidden,{plan,frames,dash,origin:dash.start,reach,hitAt,preceding:prior})
  if(stop){
    const warning=stop.target.hero.name+' stops dash'
    if(!view)return {hint:warning,description:warning,contacts:new Map(),trails:[]}
    view.hint=view.contacts.size?view.hint+' · Dash stops':warning
    view.description=warning+' · '+view.description
  }
  return view
}
