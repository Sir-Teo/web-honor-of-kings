import {skillCost} from './skill-mana.js'
import {meleeRoute} from './support-motion.js'
import {shape} from './aim.js'
import {whirl} from './arthur-timing.js'
import {whirlDamage} from './arthur.js'
import {whirlContacts,whirlHits} from './whirl-contacts.js'
import {strikeDash} from './strike-motion.js'
import {arthurPosition,arthurRelease} from './arthur-release.js'
import {advanceTime,impactCountdown,tickRate} from './match-clock.js'
import {skillDelay} from './skill-buffer.js'
import {enemyDistance} from './targeting.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

const guarded=(g,v)=>v.teleportGuards||g.practice?.guard.has(v)

// Preview only the opening scan. Multiplying by six would presume that
// every enemy stays in the circle and keeps the same defenses for 5s.
function opening(g,target,frame,point,before){
  const hits=[],at=frame.at
  before(target,point,hit=>hits.push(hit))
  whirlHits(frame,target,hit=>hits.push(hit))
  let remaining=target.hp,loss=0,absorbed=0,protection
  if(guarded(g,target))protection='Guarded'
  else{
    const events=target.hero?projectSequence(g,target,hits):farmHits(g,target,hits)
    for(const event of events){
      if(event.hit.source!==whirl){
        if(event.blocked==='Recall'||event.hp===0)return
        if(!event.blocked)absorbed+=Math.max(0,event.damage-event.hpLoss)
        continue
      }
      if(event.blocked){protection=event.blocked;break}
      loss+=event.hpLoss
      absorbed+=Math.max(0,event.damage-event.hpLoss)
      remaining=event.hp
      if(!remaining){
        if(target.hero&&curtainReady(target,at)){remaining=1;protection='Destiny'}
        else protection=target.hero&&sanctuaryReady(target,at)?'Revive':'KO'
        break
      }
    }
    if(!loss&&!protection)protection=absorbed?'Shielded':'Immune'
    absorbed=Math.min(shieldTotal(target,g.time),absorbed)
  }
  const mark=frame.marked&&target.immune>at
  const label=protection||(mark?'Mark · ':'')+'−'+Math.round(loss)+' HP'
  const color=protection==='KO'?'#ffab98':protection?'#b5d9ec':frame.marked?'#ffda72':'#9ffff7'
  return {target,at,remaining,absorbed,label,color}
}

export function whirlAim(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==166||!i.preview||i.shape!==shape(u.hero,1)||i.cancel||i.castError||
    !u.hp||g.replay||g.botPlayer||g.winner!=null||u.teleport||u.moonUntil>t||
    !u.ranks[1]||u.cd[1]>t||u.mana<skillCost(u,1))return
  const delay=skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  const n=delay?.ticks??0,at=advanceTime(t,n/tickRate)
  const {origin,before}=arthurRelease(g,at,hidden)
  const power=whirlDamage(u.ranks[1]-1,u),contacts=new Map(),trails=[],details=[]
  for(const target of g.units){
    if(!target.hp||target.team===u.team||target.retired||target.returning||hidden.has(target)||
      target.kind==='tower'||target.kind==='base')continue
    const point=arthurPosition(g,target,n)
    const inside=enemyDistance(u,target,origin,whirl.radius,at,point)>=0
    if(point!==target&&(inside||enemyDistance(u,target,origin,whirl.radius,at)>=0))trails.push({target,p:point,inside})
    if(!inside)continue
    const marked=target.holyMark?.owner===u&&target.holyMark.until>at
    const hit=opening(g,target,{u,spin:whirl,center:origin,at,power,marked},point,before)
    if(!hit)continue
    contacts.set(target,hit)
    if(target.hero)details.push(target.hero.name+' · '+hit.label)
  }
  const count=contacts.size
  const hint=count?'First hit · '+count+(count===1?' target':' targets'):'No visible hit'
  return {origin,contacts,trails,hint,description:[hint,...details].join(' · ')}
}

// Moving the caster with Flash preserves each victim's visit clock.
// Show the next contact, including one that will spend a spell block.
export function whirlTimers(g,hidden,flashPoint,strike){
  const {player:u,input:i,time:t}=g
  if(!u.whirls||!u.hp||g.replay||g.botPlayer||g.winner!=null||i.cancel||i.preview&&!flashPoint)return
  const timers=[]
  for(const v of g.heroes){
    if(!v.hp||v.team===u.team||v.retired||hidden.has(v)||guarded(g,v))continue
    // Check the flight before each scan. A rider can cross the entire
    // circle between the opening hit and the next eligible visit.
    const dash=meleeRoute(g,v)
    const path=dash?{targetAt:dash}:v.nimbus||strikeDash(v)?{targetAt:at=>arthurPosition(g,v,Math.round((at-t)*tickRate))}:undefined
    let [hit]=whirlContacts(g,u,v,v,Infinity,flashPoint||u,path)
    // During a committed attack, use the exact same moving victim as
    // the strike preview. Later visits still use the ordinary timer.
    if(strike?.committed&&strike.target===v&&strike.forecast){
      const first=strike.forecast.whirl
      if(first||hit?.at<=strike.at)hit=first
      if(strike.forecast.finish&&!first)continue
    }
    if(!hit||v.recall&&v.recall<hit.at-1e-8)continue
    const {at,marked}=hit
    const title=v.shroud>at?'Shroud':v.immune>at?(marked?'Mark':'Immune'):'Whirl'
    const label=(flashPoint?'Flash · ':'')+title+' · '+impactCountdown(at,t)
    timers.push({target:v,at,label,color:hit.blocked?'#b5d9ec':marked?'#ffda72':'#9ffff7'})
  }
  if(!timers.length&&!flashPoint)return
  const description=timers.map(b=>b.target.hero.name+' · '+b.label).join(' · ')||'No visible hero in Whirl after Flash'
  return {timers,description,radius:whirl.radius}
}
