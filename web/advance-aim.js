import {skillCost} from './skill-mana.js'
import {strikeDash} from './strike-motion.js'
import {shape} from './aim.js'
import {advanceHit,vaultStrike} from './wukong.js'
import {dashRelease,dashGuide,queuedHeading,tapAdvance} from './dash.js'
import {impactCountdown} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Keep the reserved heading and tower route visible after lifting the
// skill thumb. Only a smart tap ranks visible enemies again on release.
export function advancePlan(g){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==167||i.cancel||i.castError||!u.hp||g.replay||g.botPlayer||g.winner!=null||
    u.teleport||u.moonUntil>t||!u.ranks[1]||u.mana<skillCost(u,1)||u.cd[1]>t)return
  const delay=skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  if(i.preview){
    if(i.shape===shape(u.hero,1)&&i.dashPath)return {path:i.dashPath,dir:i.preview}
    return
  }
  const q=i.bufferedSkill
  if(q?.i!==1)return
  const frame=dashRelease(g)
  if(frame.start>q.until+1e-8)return
  const aim=queuedHeading(g,q,frame.origin,frame.point)
  if(!aim)return
  const dir=aim.target&&!q.portrait?tapAdvance(g,frame,aim.target,aim.dir):aim.dir
  return {path:dashGuide(g,u,1,dir,true),dir,queued:true}
}

// A block prevents damage but still starts the leap. Use the same body
// and grounded contact as the landing and tower guides, even in a crowd.
export function advanceAim(g,hidden){
  const plan=advancePlan(g)
  if(!plan)return
  const {player:u,time:t}=g,{path}=plan
  const {victim:target,at,contact}=path
  if(!target&&path.stop){
    const hint=path.stop.age<=0?'Launch before cast':'Dash interrupted'
    return {...plan,hint,description:hint+' · Blade Tempest'}
  }
  if(!target&&path.miss&&!hidden.has(path.miss.target))
    return {...plan,misses:[path.miss],hint:'Dash only',description:'Dash only · '+path.miss.target.hero.name+' dashes clear'}
  if(!target)return {...plan,hint:'Dash only',description:'Dash only · No visible contact'}
  if(hidden.has(target)||!target.hp)return
  const rank=u.ranks[1]-1,base=vaultStrike(rank,u.bonus?.attack||0)
  const hit={u,at,slot:1,spell:true,secondary:true,attackPoint:contact,...advanceHit(target,rank,base)}
  const [event]=target.hero?projectSequence(g,target,[hit]):farmHits(g,target,[hit])
  let remaining=target.hp,absorbed=0,protection=event?.blocked
  if(target.teleportGuards||g.practice?.guard.has(target))protection='Guarded'
  else if(!event||!protection&&!event.damage)protection='Immune'
  else if(!protection){
    remaining=event.hp
    absorbed=Math.min(shieldTotal(target,t),Math.max(0,event.damage-event.hpLoss))
    if(!remaining){
      if(target.hero&&curtainReady(target,at)){remaining=1;protection='Destiny'}
      else if(target.hero&&sanctuaryReady(target,at))protection='Revive'
      else protection=hit.pure?'Execute':'KO'
    }else if(!event.hpLoss)protection='Shielded'
  }
  const label=protection||'−'+Math.round(event.hpLoss)+' HP'
  const name=target.hero?.name??(target.kind==='minion'?'Minion':target.boss?'Boss':'Monster')
  const color=!remaining&&protection!=='Revive'?'#ffab98':protection?'#b5d9ec':'#ffda72'
  const hint=path.stop?'Vault interrupted':'Vault in '+impactCountdown(at,t)
  const position=strikeDash(target)&&path.point!==target?path.point:undefined
  return {...plan,target,at,remaining,absorbed,label,color,hint,position,
    description:hint+' · '+name+(position?' · Dash path':'')+' · '+label}
}

// The arrow marks movement. Only the solid strip can hit a unit.
export function drawAdvance(ctx,screen,s,aspect,u,{front,width},v){
  ctx.save()
  ctx.translate(...screen(u))
  ctx.scale(s,s*aspect)
  ctx.rotate(Math.atan2(v.y,v.x))
  ctx.fillStyle='#36cfff30'
  ctx.fillRect(0,-width,front,width*2)
  ctx.strokeStyle='#87efff'
  ctx.lineWidth=1.7/s
  ctx.strokeRect(0,-width,front,width*2)
  ctx.restore()
}
