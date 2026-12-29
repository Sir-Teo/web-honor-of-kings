import {iceArmorGrant,visibleIceAbsorption} from './contact-control.js'
import {controlDuration} from './boots.js'
import {coversStrike} from './strike-shapes.js'
import {shape} from './aim.js'
import {queuedHeading} from './dash.js'
import {halberdPosition,halberdLandingPoint} from './lu-bu.js'
import {strikeCaption,strikeLaunch,mechOrigin,strikePoint,strikeRelease,tapSmash} from './strike-aim.js'
import {skillDelay} from './skill-buffer.js'
import {mechDamage,mechSlow} from './liu-shan.js'
import {ahead,clawArea,clawShape,clawContact,slamContact,mechPulseAt,slowingPulse,spinRadius,spinTicks} from './mech-timing.js'
import {advanceTime,impactCountdown,impactTime,pulseLabel,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {dist,shieldTotal} from './kits.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

function opening(g,slot){
  const {player:u,input:i,time:t}=g,q=i.bufferedSkill
  if(i.preview?i.shape!==shape(u.hero,slot):q?.i!==slot||q.life!==u.life)return
  if(!u.ranks[slot]||u.cd[slot]>t||u.mana<u.hero.cost[slot]||u.teleport||u.recall)return
  const delay=skillDelay(g,slot)
  if(delay&&(!delay.queue||!delay.ticks))return
  const start=advanceTime(t,(delay?.ticks??0)/tickRate)
  if(!i.preview&&start>q.until+1e-8)return
  // Rebuild a reserved tap or portrait from its release pose. A drag
  // retains its chosen heading even when another hero crosses the box.
  let face=i.preview||q?.aim
  if(slot===1&&!i.preview&&q.move){
    const release=strikeRelease(g,1,start-t)
    const aim=queuedHeading(g,q,release?.origin??u,release?.point)
    if(!aim)return
    face=aim.dir
    const locked=q.lock?.target===aim.target
    if(aim.target?.hero&&!q.portrait&&(g.settings.leadAim||g.settings.groupAim&&!locked))
      face=tapSmash(g,aim.target,face,locked)??face
  }
  if(slot===1&&!(face?.x||face?.y))return
  return {start,count:0,face,damage:mechDamage(u,slot)}
}

const percent=rate=>Math.round(rate*1000)/10+'% slow'

function contact(g,target,point,plan){
  const {at,center,damage,slow,smash}=plan
  const guard=target.teleportGuards||g.practice?.guard.has(target)
  // The mech checks physical immunity before spending a Shroud.
  const immune=target.immune>at||target.invulnerable>at
  const strike={at,u:g.player,slot:smash?1:2,stun:smash,attackPoint:center,spell:true,power:guard?0:damage}
  const event=immune?{blocked:'Immune'}:projectSequence(g,target,[strike])[0]
  if(!event||event.blocked==='Recall')return
  let remaining=event.hp??target.hp,absorbed=0,result=event.blocked
  if(!result){
    const grant=smash&&!event.controlImmune&&iceArmorGrant(target,at)
    const spent=Math.max(0,event.damage-event.hpLoss)
    absorbed=Math.min(shieldTotal(target,g.time),grant?visibleIceAbsorption(target,at,grant,event.damage,spent):spent)
    if(guard)result='Guarded'
    else if(!remaining){
      if(curtainReady(target,at)){result='Destiny';remaining=1}
      else result=sanctuaryReady(target,at)?'Revive':'KO'
    }else if(!event.hpLoss)result='Shielded'
  }
  const control=remaining&&!event.blocked&&!event.cleansed&&!event.controlImmune&&!(target.indomitable>at)
  const rate=control?slow:0
  const stun=control&&smash?controlDuration(target,at):0
  let effect=rate?percent(rate):'Pulse'
  if(smash){
    effect=event.cleansed?'Cleansed':event.controlImmune?'Unstoppable':'Smash'
    if(stun)effect='Stun '+Number(stun.toFixed(2))+'s'
  }
  const label=effect+' · '+(result||'−'+Math.round(event.hpLoss)+' HP')
  const color=result==='KO'?'#ffab98':result?'#b5d9ec':rate?'#ffda72':'#a3ffb7'
  return {target,point,at,remaining,absorbed,label,color,slow:rate,stun}
}

// The last half second of the spin is recovery. Stop showing contacts
// after the last pulse even while the rotor is still visible.
export function mechSpinGuide(g,hidden,flash){
  return forecast(g,hidden,flash,2)
}

export function mechGuide(g,hidden,flash){
  return forecast(g,hidden,flash,1)??mechSpinGuide(g,hidden,flash)
}

function forecast(g,hidden,flash,slot){
  const {player:u,input:i,time:t}=g,smash=slot===1
  if(u.hero.id!==114||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  if(i.preview&&!flash&&i.shape!==shape(u.hero,slot))return
  const cast=(smash?u.claw:u.mechSpin)??opening(g,slot)
  if(!cast||!smash&&cast.count>=spinTicks)return
  const at=impactTime(t,(smash?cast.start+clawContact:mechPulseAt(cast,cast.count))-t)
  const jump=u.mechJump&&impactTime(t,u.mechJump.start+slamContact-t)
  const position=time=>mechOrigin(g,time,jump,flash||u)
  const launch=strikeLaunch(g,hidden,at,position)
  const center=launch?.point??position(at)
  const slow=!smash&&slowingPulse(cast.count)?mechSlow(u):0
  const face=smash?(flash?.face||cast.face):undefined
  const plan={center,at,damage:cast.damage,slow,smash,face,slot:flash?3:slot}
  const contacts=new Map(),trails=[]
  if(launch&&launch.at<=cast.start){
    const hint=launch.target.hero.name+' interrupts '+(smash?'Smash':'Spin')
    return {plan,contacts,trails,hint,description:hint,interrupted:launch}
  }
  let dodge
  // On a tie the claw lands first, then the slam, then the spin. Wait
  // for earlier hits to settle Shroud and shields before shading HP.
  const spin=u.mechSpin
  const earlier=smash?jump&&jump<at||spin?.count<spinTicks&&impactTime(t,mechPulseAt(spin,spin.count)-t)<at:
    jump&&jump<=at||u.claw&&impactTime(t,u.claw.start+clawContact-t)<=at
  const searchCenter=smash?ahead(center,face,clawShape.offset):center
  const radius=smash?Math.hypot(clawShape.depth,clawShape.width)+1e-8:spinRadius
  const insideArea=p=>smash?coversStrike(clawArea,center,face,p):dist(center,p)<=spinRadius
  if(!earlier)for(const v of g.heroes){
    if(v.team===u.team||!v.hp||hidden.has(v))continue
    const point=strikePoint(g,v,at)
    if(!point){
      if(insideArea(halberdPosition(v,at)))dodge=v
      continue
    }
    const inside=enemyDistance(u,v,searchCenter,radius,at,point)>=0&&(!smash||insideArea(point))
    if(point!==v&&(inside||insideArea(v)))trails.push({target:v,p:point,inside})
    if(!inside)continue
    const hit=contact(g,v,point,plan)
    if(!hit)continue
    if(v.halberd&&halberdLandingPoint(v,at)){
      hit.landing=point
      hit.label='Landing · '+hit.label
    }
    contacts.set(v,hit)
  }
  const pulses=smash?undefined:pulseLabel(spinTicks-cast.count)
  const timer=(smash?'Smash ':'Spin ')+impactCountdown(at,t)
  const showSlow=slow&&(!contacts.size||[...contacts.values()].some(h=>h.slow))
  const hint=dodge&&!contacts.size?dodge.hero.name+' dodges':showSlow?timer+' · '+percent(slow):timer
  const lines=Array.from(contacts.values(),hit=>hit.target.hero.name+' · '+hit.label)
  return strikeCaption({plan,contacts,trails,pulses,hint,description:[hint,pulses,...lines].filter(Boolean).join(' · ')})
}
