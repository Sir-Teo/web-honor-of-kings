import {halberdLandingPoint} from './lu-bu.js'
import {drawInterrupted} from './control.js'
import {shape} from './aim.js'
import {queuedThrow} from './skill-buffer.js'
import {strikeDash} from './strike-motion.js'
import {timeLanding} from './time-aim.js'
import {bombHit,bombDamage,bombDelay,fieldDamage} from './sun-bin.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {impactTime} from './match-clock.js'

// The field can be left before its second pulse. Only predict the opening
// hit. An attached bomb follows its carrier, so include its delayed blast.
function contacts(u,e,plan,pending=false){
  const {at,ultimate,shot}=plan
  const rank=shot?.rank??u.ranks[ultimate?2:0]-1,magic=shot?.magic??u.magic??0
  const hit={u,at,spell:true,magic:true,pending,slot:ultimate?2:0}
  if(ultimate)return [{...hit,power:fieldDamage({rank,magic}),silence:true}]
  const direct={...hit,power:bombHit(rank,magic)}
  const blast={...hit,power:bombDamage(rank,magic),slowAfterDamage:true}
  if(plan.instant)return e===plan.target?[direct]:[{...blast,splash:true}]
  return [direct,{...blast,burst:true,at:impactTime(at,bombDelay)}]
}

function forecast(g,u,e,plan,earlier){
  if(e.teleportGuards||g.practice?.guard.has(e))return {protection:'Immune'}
  const hits=contacts(u,e,plan)
  for(const p of earlier)if(p.victims.some(v=>v.target===e))
    hits.unshift(...contacts(u,e,p,true))
  if(e.bomb?.owner===u&&plan.ultimate)
    hits.unshift({u,at:e.bomb.until,spell:true,magic:true,power:e.bomb.damage,pending:true})
  let loss=0,burst=false,blocked,lethal=false,silence=false,splash=false
  for(const event of projectSequence(g,e,hits)){
    const {hit,hp}=event
    if(hit.pending){
      if(hp===0&&!loss)return {protection:'Earlier hit'}
      continue
    }
    if(event.blocked){
      blocked=event.blocked
      break
    }
    loss+=event.hpLoss
    burst=!!hit.burst
    splash=!!hit.splash
    silence=!!hit.silence&&hp>0&&!event.controlImmune&&!event.cleansed
    if(!hp){
      if(curtainReady(e,hit.at))return {protection:'Destiny'}
      if(sanctuaryReady(e,hit.at))return {protection:'Revive'}
      lethal=true
    }
  }
  if(!loss&&blocked)return {protection:blocked}
  return {loss,lethal,silence,burst,splash}
}

export function timeCaption(hit){
  if(hit.protection)return hit.protection
  const label=hit.silence?'Silence':hit.splash?'Blast':hit.burst?'Hit + blast':'Hit'
  const outcome=hit.lethal?'KO':hit.loss?'−'+Math.round(hit.loss)+' HP':'Shielded'
  return label+' · '+outcome
}

// Keep the field cue short. The skill description also names the
// carrier and gives the same damage detail as each visible badge.
function describe(g,plan){
  if(plan.interrupted)return plan.interrupted.target.hero.name+' interrupts launch'
  const {at,target,ultimate,dodges,victims}=plan
  const delay=(at-g.time).toFixed(1)+'s'
  const carrier=target&&(target.hero?.name??(target.kind==='minion'?'Minion':'Monster'))
  const parts=[]
  if(ultimate)parts.push('Field in '+delay)
  else if(carrier)parts.push((plan.instant?'Blast in ':'Bomb in ')+delay)
  if(carrier)parts.push(carrier)
  if(victims.length>1)parts.push(victims.length+' heroes')
  if(victims.some(h=>halberdLandingPoint(h.target,at)))parts.push('Landing')
  if(plan.misses?.length)parts.push(plan.misses[0].target.hero.name+' dashes clear')
  if(dodges.length)parts.push(dodges[0].hero.name+' dodges')
  return parts.join(' · ')||'No contact'
}

// A held second cast has priority over a bomb already in flight. Keep the
// launch bearing when Flash moves the caster and ignore it after release.
export function timeGuide(g,flash,hidden){
  const {player:u,input}=g
  if(u.hero.id!==118||!u.hp||g.botPlayer||g.replay||g.winner!=null||input.cancel||input.castError)return
  const bomb=shape(u.hero,0),lapse=shape(u.hero,2)
  const slot=input.bufferedSkill?.i
  const queued=(slot===0||slot===2)&&queuedThrow(g,slot)
  const held=queued||input.preview&&(input.shape===bomb||input.shape===lapse)
  if(input.preview&&!held&&!flash)return
  const next=impactTime(g.time,0)
  const shots=g.timeShots.filter(b=>b.u===u&&b.sourceLife===u.life&&!(b.drawing&&drawInterrupted(u,next)))
  const shot=!held&&g.settings.leadAim&&shots.at(-1)
  if(!held&&!shot)return
  function flight(b){
    const v={x:b.dx,y:b.dy}
    const origin=b.drawing?flash||u:b
    const spec=b.ultimate?lapse:bomb
    return {...timeLanding(g,u,v,spec,b,origin,hidden),v,origin,spec}
  }
  const spec=queued?shape(u.hero,slot):input.shape
  const plan=held?timeLanding(g,u,queued||input.preview,spec,null,u,hidden):flight(shot)
  if(queued)Object.assign(plan,{v:queued,spec})
  if(u.ranks[plan.ultimate?2:0]&&plan.victims.length){
    const earlier=shots.filter(b=>b!==shot).map(flight)
    for(const victim of plan.victims)victim.hit=forecast(g,u,victim.target,plan,earlier)
  }
  plan.hint=describe(g,plan)
  const details=plan.victims.filter(h=>h.hit).map(({target,hit})=>
    (target===plan.target?'':target.hero.name+' · ')+timeCaption(hit))
  // The path is already marked on the map. Keep its description for
  // assistive technology without running the timer across the ring.
  if(plan.victims.some(h=>strikeDash(h.target)))details.unshift('Dash path')
  plan.description=[plan.hint,...details].join(' · ')
  return plan
}
