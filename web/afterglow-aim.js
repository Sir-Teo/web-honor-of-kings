import {afterglow,areaLanding,skillLockChange} from './aim.js'
import {afterglowOrigin,tapArea,groundPoint} from './area-aim.js'
import {afterglowDamage,afterglowScale,afterglowSlow} from './hou-yi.js'
import {skillDelay} from './skill-buffer.js'
import {tickRate,advanceTime,impactTime,impactCountdown} from './match-clock.js'
import {dist,shieldTotal} from './kits.js'
import {enemyDistance} from './targeting.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Rerank a tap at the predicted release point. Never call lockedHero here,
// since losing a mark while rendering must not change the pending request.
function queuedAim(g,q,origin){
  const change=skillLockChange(g,q)
  if(change==='changed'||change==='lost')return
  if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
  if(!q.portrait&&q.aim)return q.aim
  const lock=q.lock?.target.hero&&q.lock.target
  const target=q.portrait||lock||g.tapTarget(1,afterglow,false,origin)
  if(!target)return g.player.face
  const distance=dist(origin,target)
  const direct={x:(target.x-origin.x)/(distance||1),y:(target.y-origin.y)/(distance||1),distance}
  if(q.portrait||!target.hero)return direct
  return tapArea(g,afterglow,target,direct,lock,origin)??direct
}

export function afterglowPreview(g){
  const {player:u,input:i,time:t}=g,q=i.bufferedSkill
  if(u.hero.id!==169||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  if(i.preview?i.shape!==afterglow:q?.i!==1||q.life!==u.life||q.until<t)return
  if(!u.ranks?.[1]||u.cd[1]>t||u.mana<u.hero.cost[1]||u.teleport||u.recall)return
  const delay=skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=(delay?.ticks??0)/tickRate
  if(!i.preview&&t+wait>q.until+1e-8)return
  const origin=afterglowOrigin(g,wait)
  const aim=i.preview||queuedAim(g,q,origin)
  if(!aim)return
  return {origin,wait,center:areaLanding(origin,afterglow,aim),at:impactTime(t,wait+afterglow.delay),
    rank:u.ranks[1]-1,bonus:u.bonus?.attack||0}
}

// Freeze the cast point and strength at input. A detached field still
// resolves after an interrupt. The warning owns its original power function.
function pending(g){
  const {player:u,input:i,time:t}=g
  if(i.preview||i.aiming||i.bufferedSkill)return
  const shot=u.afterglow
  if(shot){
    const next=advanceTime(t,1/tickRate)
    if(shot.sourceLife!==u.life||u.stun>next||u.silence>next||u.moonUntil>next)return
    return {center:shot.center,at:impactTime(t,shot.release+afterglow.warning-t),rank:shot.rank,bonus:shot.bonus,drawing:true}
  }
  const zone=g.warnings.find(w=>w.kind==='afterglow'&&w.strike?.u===u&&w.at>t+1e-8)
  if(zone)return {center:zone,at:impactTime(t,zone.at-t),rank:zone.strike.rank,power:zone.strike.power}
}

function contact(g,v,plan,point){
  const {at,center,rank,bonus}=plan
  const scale=afterglowScale(center,point)
  const power=plan.power?plan.power(point):afterglowDamage(rank,bonus)*scale
  const guard=v.teleportGuards||g.practice?.guard.has(v)
  const [event]=projectSequence(g,v,[{at,u:g.player,spell:true,magic:true,slowAfterDamage:true,power:guard?0:power}])
  if(!event||event.blocked==='Recall')return
  let result=event.blocked,remaining=event.hp??v.hp,absorbed=0
  const slow=!result&&remaining>0&&!event.controlImmune?afterglowSlow(rank,scale):0
  if(!result){
    if(guard)result='Guarded'
    else{
      absorbed=Math.min(shieldTotal(v,g.time),Math.max(0,event.damage-event.hpLoss))
      if(!remaining){
        if(curtainReady(v,at)){result='Destiny';remaining=1}
        else result=sanctuaryReady(v,at)?'Revive':'KO'
      }else if(!event.hpLoss)result='Shielded'
    }
  }
  const tier=scale===1?'Center':'Rim'
  const label=tier+' · '+(result||'−'+Math.round(event.hpLoss)+' HP')
  const color=result==='KO'?'#ffab98':result?'#b5d9ec':scale===1?'#ffda72':'#a3ffb7'
  return {target:v,point,label,color,remaining,absorbed,slow,scale}
}

const percent=rate=>Math.round(rate*1000)/10+'%'
export function afterglowGuide(g,hidden,preview){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==169||!u.hp||g.replay||g.botPlayer||g.winner!=null||i.cancel||i.castError)return
  const plan=preview||pending(g)
  if(!plan)return
  const {center,at}=plan,contacts=new Map(),trails=[]
  for(const v of g.heroes){
    if(v.team===u.team||!v.hp||hidden.has(v))continue
    const point=groundPoint(g,v,at-t)
    const inside=enemyDistance(u,v,center,afterglow.width,at,point)>=0
    if(point!==v&&(inside||v===i.castTarget||dist(v,center)<=afterglow.width))
      trails.push({target:v,p:point,inside})
    if(!inside)continue
    const hit=contact(g,v,plan,point)
    if(hit)contacts.set(v,hit)
  }
  const hits=[...contacts.values()]
  const rates=[...new Set(hits.map(h=>h.slow).filter(Boolean))].sort((a,b)=>b-a)
  const detail=rates.length?' · '+rates.map(percent).join('/')+' slow':''
  const timer='Afterglow '+impactCountdown(at,t)
  const lines=hits.map(h=>h.target.hero.name+' · '+h.label+(h.slow?' · '+percent(h.slow)+' slow':''))
  return {plan,contacts,trails,hint:timer+detail,description:[timer,...lines].join(' · ')}
}
