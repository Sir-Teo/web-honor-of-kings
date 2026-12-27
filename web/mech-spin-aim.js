import {shape} from './aim.js'
import {blastPoint} from './area-aim.js'
import {steerBefore} from './ground-steering.js'
import {skillDelay} from './skill-buffer.js'
import {mechDamage,mechSlow} from './liu-shan.js'
import {clawContact,slamContact,mechPulseAt,slowingPulse,spinRadius,spinTicks} from './mech-timing.js'
import {advanceTime,impactCountdown,impactTime,pulseLabel,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {dist,shieldTotal} from './kits.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

function opening(g){
  const {player:u,input:i,time:t}=g,q=i.bufferedSkill
  if(i.preview?i.shape!==shape(u.hero,2):q?.i!==2||q.life!==u.life)return
  if(!u.ranks[2]||u.cd[2]>t||u.mana<u.hero.cost[2]||u.teleport||u.recall)return
  const delay=skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const start=advanceTime(t,(delay?.ticks??0)/tickRate)
  if(!i.preview&&start>q.until+1e-8)return
  return {start,count:0,damage:mechDamage(u,2)}
}

const percent=rate=>Math.round(rate*1000)/10+'% slow'

function contact(g,target,point,plan){
  const {at,center,damage,slow}=plan
  const guard=target.teleportGuards||g.practice?.guard.has(target)
  // The mech checks physical immunity before spending a Shroud.
  const immune=target.immune>at||target.invulnerable>at
  const strike={at,u:g.player,slot:2,attackPoint:center,spell:true,power:guard?0:damage}
  const event=immune?{blocked:'Immune'}:projectSequence(g,target,[strike])[0]
  if(!event||event.blocked==='Recall')return
  let remaining=event.hp??target.hp,absorbed=0,result=event.blocked
  if(!result){
    absorbed=Math.min(shieldTotal(target,g.time),Math.max(0,event.damage-event.hpLoss))
    if(guard)result='Guarded'
    else if(!remaining){
      if(curtainReady(target,at)){result='Destiny';remaining=1}
      else result=sanctuaryReady(target,at)?'Revive':'KO'
    }else if(!event.hpLoss)result='Shielded'
  }
  const rate=remaining&&!event.blocked&&!event.cleansed&&!(target.indomitable>at)?slow:0
  const label=(rate?percent(rate):'Pulse')+' · '+(result||'−'+Math.round(event.hpLoss)+' HP')
  const color=result==='KO'?'#ffab98':result?'#b5d9ec':rate?'#ffda72':'#a3ffb7'
  return {target,point,at,remaining,absorbed,label,color,slow:rate}
}

// The last half second is recovery. The rotor can still be visible
// after the sixth hit, but the forecast and damage ring have ended.
export function mechSpinGuide(g,hidden,flash){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==114||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  if(i.preview&&!flash&&i.shape!==shape(u.hero,2))return
  const spin=u.mechSpin??opening(g)
  if(!spin||spin.count>=spinTicks)return
  const at=impactTime(t,mechPulseAt(spin,spin.count)-t)
  const jump=u.mechJump&&impactTime(t,u.mechJump.start+slamContact-t)
  // An Overcharge slam releases movement before the walk on its own tick.
  const origin=flash||u,resume=jump?jump-1/tickRate:t
  const center=i.move.x||i.move.y?steerBefore(g,u,at,resume,origin):origin
  const slow=slowingPulse(spin.count)?mechSlow(u):0
  const plan={center,at,damage:spin.damage,slow,slot:flash?3:2}
  const contacts=new Map(),trails=[]
  // Both other attacks resolve before a tied pulse. Wait for the hit
  // and its control, shield and Shroud changes before shading HP.
  const earlier=jump&&jump<=at||u.claw&&impactTime(t,u.claw.start+clawContact-t)<=at
  if(!earlier)for(const v of g.heroes){
    if(v.team===u.team||!v.hp||hidden.has(v))continue
    const point=g.settings.leadAim?blastPoint(g,u,v,at-t):v
    const inside=enemyDistance(u,v,center,spinRadius,at,point)>=0
    if(point!==v&&(inside||dist(center,v)<=spinRadius))trails.push({target:v,p:point,inside})
    if(!inside)continue
    const hit=contact(g,v,point,plan)
    if(hit)contacts.set(v,hit)
  }
  const pulses=pulseLabel(spinTicks-spin.count)
  const timer='Spin '+impactCountdown(at,t)
  const showSlow=slow&&(!contacts.size||[...contacts.values()].some(h=>h.slow))
  const hint=showSlow?timer+' · '+percent(slow):timer
  const lines=Array.from(contacts.values(),hit=>hit.target.hero.name+' · '+hit.label)
  return {plan,contacts,trails,pulses,hint,description:[hint,pulses,...lines].join(' · ')}
}
