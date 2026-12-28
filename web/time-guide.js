import {drawInterrupted} from './control.js'
import {shape} from './aim.js'
import {timeLanding} from './time-aim.js'
import {bombHit,bombDamage,fieldDamage} from './sun-bin.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {impactTime} from './match-clock.js'

// The field can be left before its second pulse. Only predict the opening
// hit. An attached bomb follows its carrier, so include its delayed blast.
function contacts(g,u,plan,pending=false){
  const {at,ultimate,shot}=plan
  const rank=shot?.rank??u.ranks[ultimate?2:0]-1,magic=shot?.magic??u.magic??0
  const hit={u,at,spell:true,magic:true,pending}
  return ultimate?[{...hit,power:fieldDamage({rank,magic})}]:[
    {...hit,power:bombHit(rank,magic)},
    {...hit,power:bombDamage(rank,magic),burst:true,at:impactTime(at,3)}
  ]
}

function forecast(g,u,e,plan,earlier){
  if(e.teleportGuards||g.practice?.guard.has(e))return {protection:'Immune'}
  const hits=contacts(g,u,plan)
  for(const p of earlier)if(p.victims.some(v=>v.target===e))
    hits.unshift(...contacts(g,u,p,true))
  if(e.bomb?.owner===u&&plan.ultimate)
    hits.unshift({u,at:e.bomb.until,spell:true,magic:true,power:e.bomb.damage,pending:true})
  let loss=0,burst=false,blocked,lethal=false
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
    if(!hp){
      if(curtainReady(e,hit.at))return {protection:'Destiny'}
      if(sanctuaryReady(e,hit.at))return {protection:'Revive'}
      lethal=true
    }
  }
  if(!loss&&blocked)return {protection:blocked}
  const silence=plan.ultimate&&!lethal&&!(e.indomitable>plan.at)
  return {loss,lethal,silence,burst}
}

export function timeCaption(hit){
  if(hit.protection)return hit.protection
  const label=hit.silence?'Silence':hit.burst?'Hit + blast':'Hit'
  const outcome=hit.lethal?'KO':hit.loss?'−'+Math.round(hit.loss)+' HP':'Shielded'
  return label+' · '+outcome
}

// A held second cast has priority over a bomb already in flight. Keep the
// launch bearing when Flash moves the caster and ignore it after release.
export function timeGuide(g,flash,hidden){
  const {player:u,input}=g
  if(u.hero.id!==118||!u.hp||g.botPlayer||g.replay||g.winner!=null||input.cancel||input.castError)return
  const bomb=shape(u.hero,0),lapse=shape(u.hero,2)
  const held=input.preview&&(input.shape===bomb||input.shape===lapse)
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
  const plan=held?timeLanding(g,u,input.preview,input.shape,null,u,hidden):flight(shot)
  if(u.ranks[plan.ultimate?2:0]&&plan.victims.length){
    const earlier=shots.filter(b=>b!==shot).map(flight)
    for(const victim of plan.victims)victim.hit=forecast(g,u,victim.target,plan,earlier)
  }
  return plan
}
