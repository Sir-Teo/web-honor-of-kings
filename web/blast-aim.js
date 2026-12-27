import {areaLanding,shape,skillLockChange} from './aim.js'
import {blastSlot,blastOrigin,tapArea,groundPoint} from './area-aim.js'
import {afterglowDamage,afterglowScale,afterglowSlow} from './hou-yi.js'
import {grenadeDamage,ordnanceSlow} from './luban.js'
import {airBomb,blowfish} from './projectiles.js'
import {skillDelay} from './skill-buffer.js'
import {tickRate,advanceTime,impactTime,impactCountdown} from './match-clock.js'
import {dist,shieldTotal} from './kits.js'
import {enemyDistance} from './targeting.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Rerank a tap at the predicted release point. Never call lockedHero here,
// since losing a mark while rendering must not change the pending request.
function queuedAim(g,q,origin,spec){
  const change=skillLockChange(g,q)
  if(change==='changed'||change==='lost')return
  if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
  if(!q.portrait&&q.aim)return q.aim
  const lock=q.lock?.target.hero&&q.lock.target
  const target=q.portrait||lock||g.tapTarget(q.i,spec,false,origin)
  if(!target)return g.player.face
  const distance=dist(origin,target)
  const direct={x:(target.x-origin.x)/(distance||1),y:(target.y-origin.y)/(distance||1),distance}
  if(q.portrait||!target.hero)return direct
  return tapArea(g,spec,target,direct,lock,origin)??direct
}

export function blastPreview(g){
  const {player:u,input:i,time:t}=g,slot=blastSlot(u.hero.id)
  if(slot==null||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const q=i.bufferedSkill,spec=shape(u.hero,slot)
  if(i.preview?i.shape!==spec:q?.i!==slot||q.life!==u.life||q.until<t)return
  if(!u.ranks?.[slot]||u.cd[slot]>t||u.mana<u.hero.cost[slot]||u.teleport||u.recall)return
  const delay=skillDelay(g,slot)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=(delay?.ticks??0)/tickRate
  if(!i.preview&&t+wait>q.until+1e-8)return
  const origin=blastOrigin(g,slot,wait)
  const aim=i.preview||queuedAim(g,q,origin,spec)
  if(!aim)return
  return {spec,origin,wait,center:areaLanding(origin,spec,aim),at:impactTime(t,wait+spec.delay),
    rank:u.ranks[slot]-1,bonus:u.bonus?.attack||0}
}

// Keep the original location, rank and damage through recovery or a
// subsequent upgrade. A stun can only cancel the draw, never the flight.
function pending(g,slot){
  const {player:u,input:i,time:t}=g
  if(i.preview||i.aiming||i.bufferedSkill)return
  const spec=shape(u.hero,slot),grenade=spec===blowfish
  const shot=grenade?u.grenadeCast:u.afterglow
  if(shot){
    const next=advanceTime(t,1/tickRate)
    if(shot.sourceLife!==u.life||u.stun>next||u.silence>next||u.moonUntil>next)return
    const at=impactTime(t,shot.release+(grenade?spec.flight:spec.warning)-t)
    return {spec,center:shot.center,at,rank:shot.rank,bonus:shot.bonus,damage:shot.damage,drawing:true}
  }
  if(grenade){
    const bomb=g.bombs.find(b=>b.kind==='grenade'&&b.u===u&&b.sourceLife===u.life&&b.at>t+1e-8)
    if(bomb)return {spec,bomb,center:bomb.center,at:impactTime(t,bomb.at-t),rank:bomb.rank,damage:bomb.damage}
    return
  }
  const zone=g.warnings.find(w=>w.kind==='afterglow'&&w.strike?.u===u&&w.at>t+1e-8)
  if(zone)return {spec,center:zone,at:impactTime(t,zone.at-t),rank:zone.strike.rank,power:zone.strike.power}
}

// Earlier Air Support bombs and unlimited Practice throws can use up
// Shroud or a shield. Equal-tick blasts resolve in launch order.
function priorBombs(g,v,plan){
  const hits=[]
  for(const b of g.bombs){
    if(b===plan.bomb)break
    if(b.u!==g.player)continue
    const at=impactTime(g.time,b.at-g.time)
    if(at>plan.at)continue
    const radius=b.kind==='grenade'?blowfish.width:airBomb.radius
    if(enemyDistance(b.u,v,b.center,radius,at,groundPoint(g,v,at-g.time))<0)continue
    hits.push({at,u:b.u,power:b.damage,spell:true})
  }
  return hits
}

function contact(g,v,plan,point,priority){
  const {at,center,rank,bonus}=plan,grenade=plan.spec===blowfish
  const scale=grenade?1:afterglowScale(center,point)
  const power=grenade?plan.damage??grenadeDamage(rank,bonus):
    plan.power?plan.power(point):afterglowDamage(rank,bonus)*scale
  const guard=v.teleportGuards||g.practice?.guard.has(v)
  const hits=grenade?priorBombs(g,v,plan):[]
  const strike={at,u:g.player,spell:true,magic:!grenade,slowAfterDamage:true,power}
  hits.push(strike)
  if(guard)for(const hit of hits)hit.power=0
  const event=projectSequence(g,v,hits).find(e=>e.hit===strike)
  if(!event||event.blocked==='Recall')return
  let result=event.blocked,remaining=event.hp??v.hp,absorbed=0
  const rate=grenade?ordnanceSlow(rank):afterglowSlow(rank,scale)
  const slow=!result&&remaining>0&&!event.controlImmune?rate:0
  if(!result){
    if(guard)result='Guarded'
    else if(grenade&&v.immune>at)result='Immune'
    else{
      absorbed=Math.min(shieldTotal(v,g.time),Math.max(0,event.damage-event.hpLoss))
      if(!remaining){
        if(curtainReady(v,at)){result='Destiny';remaining=1}
        else result=sanctuaryReady(v,at)?'Revive':'KO'
      }else if(!event.hpLoss)result='Shielded'
    }
  }
  // Physical immunity prevents the damage, but only a spell block or
  // invulnerability prevents the grenade from revealing its victim.
  const effect=grenade?(event.blocked?'':'Reveal'):scale===1?'Center':'Rim'
  const label=(effect?effect+' · ':'')+(result||'−'+Math.round(event.hpLoss)+' HP')
  const strong=grenade?v===priority:scale===1
  const color=result==='KO'?'#ffab98':result?'#b5d9ec':strong?'#ffda72':'#a3ffb7'
  return {target:v,point,label,color,remaining,absorbed,slow,scale}
}

const percent=rate=>Math.round(rate*1000)/10+'%'
export function blastGuide(g,hidden,preview){
  const {player:u,input:i,time:t}=g,slot=blastSlot(u.hero.id)
  if(slot==null||!u.hp||g.replay||g.botPlayer||g.winner!=null||i.cancel||i.castError)return
  const plan=preview||pending(g,slot)
  if(!plan)return
  const {center,at,spec}=plan,contacts=new Map(),trails=[]
  for(const v of g.heroes){
    if(v.team===u.team||!v.hp||hidden.has(v))continue
    const point=groundPoint(g,v,at-t)
    const inside=enemyDistance(u,v,center,spec.width,at,point)>=0
    if(point!==v&&(inside||v===i.castTarget||dist(v,center)<=spec.width))
      trails.push({target:v,p:point,inside})
    if(!inside)continue
    const hit=contact(g,v,plan,point,i.castTarget)
    if(hit)contacts.set(v,hit)
  }
  const hits=[...contacts.values()]
  const rates=[...new Set(hits.map(h=>h.slow).filter(Boolean))].sort((a,b)=>b-a)
  const grenade=spec===blowfish
  const detail=rates.length?' · '+rates.map(percent).join('/')+' slow':grenade?' · Sight 2s':''
  const timer=(grenade?'Grenade ':'Afterglow ')+impactCountdown(at,t)
  const lines=hits.map(h=>h.target.hero.name+' · '+h.label+(h.slow?' · '+percent(h.slow)+' slow':''))
  const motion=u.swingMotion
  const cancel=grenade&&preview&&!plan.wait&&motion?.strafe!=null&&motion.pulse<2
  const warning=cancel?'Stops Strafe':undefined
  if(grenade)lines.unshift('Sight 2s')
  if(warning)lines.unshift(warning)
  return {plan,contacts,trails,hint:timer+(warning?' · '+warning:detail),description:[timer,...lines].join(' · ')}
}
