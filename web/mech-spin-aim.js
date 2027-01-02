import {fork} from './unit.js'
import {skillCost} from './skill-mana.js'
import {iceArmorGrant,visibleIceAbsorption} from './contact-control.js'
import {controlDuration} from './boots.js'
import {coversStrike} from './strike-shapes.js'
import {shape} from './aim.js'
import {queuedHeading} from './dash.js'
import {halberdPosition,halberdLandingPoint} from './lu-bu.js'
import {strikeCaption,strikeLaunch,mechOrigin,strikePoint,strikeRelease,tapSmash} from './strike-aim.js'
import {skillDelay} from './skill-buffer.js'
import {mechDamage,mechSlow} from './liu-shan.js'
import {ahead,clawArea,clawShape,clawContact,clawStun,slamContact,slamRadius,
  spinSlowDuration,mechPulseAt,slowingPulse,spinRadius,spinTicks} from './mech-timing.js'
import {advanceTime,impactCountdown,impactTime,pulseLabel,tickRate} from './match-clock.js'
import {enemyDistance} from './targeting.js'
import {dist,shieldTotal} from './kits.js'
import {projectSpellSequence} from './team-aid.js'
import {stridePositions} from './stride.js'
import {strikeDash} from './strike-motion.js'
import {weaponParts} from './strikes.js'
import {sanctuaryReady} from './sanctuary.js'

function opening(g,slot){
  const {player:u,input:i,time:t}=g,q=i.bufferedSkill
  if(i.preview?i.shape!==shape(u.hero,slot):q?.i!==slot||q.life!==u.life)return
  if(!u.ranks[slot]||u.cd[slot]>t||u.mana<skillCost(u,slot)||u.teleport||u.recall)return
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

// The empowered attack rolls its weapon once in spawn order. A
// protected or hidden unit cannot take the roll in a visible guide.
function slamWeapon(g,jump,at,hidden){
  const {player:u}=g,roll=jump.roll
  if(!roll||roll.used||roll.life!==u.life)return
  for(const v of g.units){
    if(!v.hp||v.team===u.team||v.kind==='tower'||v.kind==='base'||hidden.has(v)||v.shroud>at||
      v.immune>at||v.invulnerable>at||v.teleportGuards||g.practice?.guard.has(v))continue
    const point=strikePoint(g,v,at)
    if(point&&enemyDistance(u,v,jump,slamRadius,at,point)>=0)return v
  }
}

// A held or queued skill can overlap an already committed attack.
// Sample the caster separately for every pulse, including a Flash or
// launch between contacts. Ties follow advanceMech's claw, slam, spin.
function overlapping(g,plan,jump,position,flash,hidden){
  const {player:u,time:t}=g,{at,smash}=plan
  const frames=[]
  if(!smash&&u.claw){
    const when=impactTime(t,u.claw.start+clawContact-t)
    if(when<=at)frames.push({at:when,center:position(when),damage:u.claw.damage,slot:1,face:flash?.face||u.claw.face})
  }
  if(jump&&jump<=at)frames.push({at:jump,center:u.mechJump,damage:u.mechJump.damage,slot:0,
    weapon:slamWeapon(g,u.mechJump,jump,hidden)})
  if(smash&&u.mechSpin){
    const spin=u.mechSpin
    for(let n=spin.count;n<spinTicks;n++){
      const when=impactTime(t,mechPulseAt(spin,n)-t)
      if(when>at)break
      frames.push({at:when,center:position(when),damage:spin.damage,slot:2,slow:slowingPulse(n)?mechSlow(u):0})
    }
  }
  return frames.sort((a,b)=>a.at-b.at)
}

function strike(g,target,frame,slot){
  const guard=target.teleportGuards||g.practice?.guard.has(target)
  return {at:frame.at,u:g.player,slot,stun:slot!==2,attackPoint:frame.center,spell:true,
    melee:slot===0,power:guard?0:frame.damage}
}

// Only successful hits change the remaining walk. A blocked pulse
// cannot slow a runner, and a dash keeps its scripted speed.
function approach(g,v,at,frames){
  const hits=[]
  let body,stopped,walk
  function point(time){
    if(stopped)return stopped
    if(walk)return walk(v,time)
    return strikePoint(g,v,time)
  }
  for(const f of frames){
    const p=point(f.at)
    if(!p||v.immune>f.at||v.invulnerable>f.at||v.untargetableUntil>f.at)continue
    if(f.slot===1?!coversStrike(clawArea,f.center,f.face,p):dist(f.center,p)>(f.slot?spinRadius:slamRadius))continue
    const hit=strike(g,v,f,f.slot)
    hits.push(hit)
    if(f.weapon===v)weaponParts(g.player,v,f.at,(power,magic)=>{
      if(power)hits.push({u:g.player,at:f.at,power,magic,secondary:true,slot:0})
    },f.center.roll.master)
    if(f.at===at)continue
    const {events,curtainUntil}=projectSpellSequence(g,v,hits)
    const event=events.find(e=>e.hit===hit)
    if(!event||event.blocked==='Recall')return
    if(event.blocked)continue
    if(!events.at(-1).hp||curtainUntil){
      stopped=p
      break
    }
    if(event.controlImmune||event.cleansed||v.indomitable>f.at)continue
    if(hit.stun){
      stopped=p
      continue
    }
    if(!f.slow||!g.settings.leadAim||v.nimbus||v.halberd||strikeDash(v))continue
    if(!body){
      body=fork(v)
      const from=f.at
      walk=stridePositions(g,g.player,(target,time,dir,speed)=>{
        if(time<from)return speed
        const normal=g.walkSpeed(target,dir,time)
        return normal?speed*g.walkSpeed(body,dir,time)/normal:speed
      })
    }
    body.mechSlow=advanceTime(f.at,spinSlowDuration*controlDuration(v,f.at))
    body.mechRate=f.slow
    body.lastFight=f.at
  }
  return {point:point(at),hits}
}

function contact(g,target,point,plan,hits){
  const {at,slow,smash}=plan
  const guard=target.teleportGuards||g.practice?.guard.has(target)
  // The mech checks physical immunity before spending a Shroud.
  const immune=target.immune>at||target.invulnerable>at
  const focused=strike(g,target,plan,smash?1:2)
  const index=smash?hits.findIndex(h=>h.at===at):-1
  if(index<0)hits.push(focused)
  else hits.splice(index,0,focused)
  const {events,curtainUntil}=immune?{events:[{hit:focused,blocked:'Immune'}]}:projectSpellSequence(g,target,hits)
  const last=events.at(-1)
  if(!last||last.blocked==='Recall')return
  const event=events.find(e=>e.hit===focused)??last
  const remaining=last.hp??target.hp
  let absorbed=0,loss=0,count=0,grant=0
  for(const e of events){
    if(e.blocked)continue
    if(!e.hit.secondary)count++
    loss+=e.hpLoss
    if(e.hit.stun&&!e.controlImmune)grant ||= iceArmorGrant(target,e.hit.at)
    const spent=Math.max(0,e.damage-e.hpLoss)
    absorbed+=grant?visibleIceAbsorption(target,e.hit.at,grant,e.damage,spent):spent
    grant=Math.max(0,grant-spent)
  }
  absorbed=Math.min(shieldTotal(target,g.time),absorbed)
  let result
  if(!count)result=events[0].blocked
  else if(guard)result='Guarded'
  else if(!remaining)result=sanctuaryReady(target,at)?'Revive':'KO'
  else if(curtainUntil)result='Destiny'
  else if(!loss)result='Shielded'
  const control=event.hit===focused&&remaining&&!event.blocked&&!event.cleansed&&!event.controlImmune&&!(target.indomitable>at)
  const rate=control?slow:0
  const stun=control&&smash?clawStun*controlDuration(target,at):0
  let effect=rate?percent(rate):'Pulse'
  if(smash){
    effect=event.cleansed?'Cleansed':event.controlImmune?'Unstoppable':'Smash'
    if(stun)effect='Stun '+Number(stun.toFixed(2))+'s'
  }
  if(event.hit!==focused)effect=['Slam','Smash','Spin'][event.hit.slot]
  if(count>1)effect=count+' hits · '+effect
  const label=effect+' · '+(result||'−'+Math.round(loss)+' HP')
  const color=result==='KO'?'#ffab98':result?'#b5d9ec':rate?'#ffda72':'#a3ffb7'
  return {target,point,at,remaining,absorbed,label,color,slow:rate,stun,count}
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
  const frames=overlapping(g,plan,jump,time=>launch&&time>=launch.at?launch.point:position(time),flash,hidden)
  const searchCenter=smash?ahead(center,face,clawShape.offset):center
  const radius=smash?Math.hypot(clawShape.depth,clawShape.width)+1e-8:spinRadius
  const insideArea=p=>smash?coversStrike(clawArea,center,face,p):dist(center,p)<=spinRadius
  for(const v of g.heroes){
    if(v.team===u.team||!v.hp||hidden.has(v))continue
    const path=approach(g,v,at,frames)
    if(!path)continue
    const {point,hits}=path
    if(!point){
      if(insideArea(halberdPosition(v,at)))dodge=v
      continue
    }
    const inside=enemyDistance(u,v,searchCenter,radius,at,point)>=0&&(!smash||insideArea(point))
    if(point!==v&&(inside||insideArea(v)))trails.push({target:v,p:point,inside})
    if(!inside)continue
    const hit=contact(g,v,point,plan,hits)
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
