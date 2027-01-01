import {commonSkills,canUseCommon,areaImmune,areaTargets} from './common.js'
import {controlDuration} from './boots.js'
import {exposeAttack} from './vision.js'
import {enemyDistance} from './targeting.js'
import {advanceTime,tenthsLeft} from './match-clock.js'

export function stunWindow(v,t){
  const scale=controlDuration(v,t),skill=commonSkills.stun
  return {end:advanceTime(t,skill.duration*scale),slow:advanceTime(t,skill.slow*scale)}
}

export function intimidatePenalty(v,t){
  return commonSkills.intimidate.penalty*(v.intimidatedUntil>t?.5:1)
}

// The field follows its caster. Count each target life once per cast so
// staying inside can't halve the penalty or undo a successful Purify.
export function scanIntimidate(g,u){
  const t=g.time,skill=commonSkills.intimidate
  if(!u.hp||!(u.guardUntil>t)){
    u.guardContacts=null
    return
  }
  for(const v of areaTargets(g,u,false,'intimidate')){
    if(u.guardContacts.has(v)&&u.guardContacts.get(v)===v.life)continue
    u.guardContacts.set(v,v.life)
    exposeAttack(g,u,v)
    v.weakness=intimidatePenalty(v,t)
    v.intimidatedUntil=advanceTime(t,skill.repeat)
    v.weakenedUntil=u.guardUntil
  }
}

function interruptible(g,v){
  const t=g.time
  if(v.recall>t)return 'Recall'
  if(v.teleport?.end>t)return 'Teleport'
  if(g.portal.channel?.u===v&&g.portal.channel.end>t)return 'Portal'
  if(v.hero.id===142&&v.beam>t)return 'Beam'
  // A released projectile survives a stun. The final muzzle flash and
  // recovery still play after there are no more shots to interrupt.
  const m=v.swingMotion
  if(m?.strafe!=null&&m.pulse<2&&m.contact>t)return 'Barrage'
}

// Keep enemy heroes separate from the blind area hit. A preview or a bot
// decision must never change because a concealed hero crossed the radius.
export function controlTargets(g,u){
  const key=u.common,t=g.time,hits=[]
  for(const target of g.heroes){
    if(enemyDistance(u,target,u,commonSkills[key].radius,t)<0||g.concealed(target,u.team))continue
    if(areaImmune(key,target,t)){
      hits.push({target,immune:true})
    }else if(key==='stun'){
      const {end,slow}=stunWindow(target,t)
      const held=target.stun>t
      const gain=Math.max(0,end-(held?target.stun:t))
      const channel=interruptible(g,target)
      hits.push({target,held,gain,channel,slows:slow>Math.max(t,target.slow||0,target.stun||0)})
    }else{
      const penalty=intimidatePenalty(target,t)
      hits.push({target,penalty,repeat:target.intimidatedUntil>t,replace:target.weakenedUntil>t&&target.weakness>penalty})
    }
  }
  return hits
}

const duration=s=>s<.005?'<0.01s':+s.toFixed(2)+'s'
export function controlCaption(hit){
  if(hit.immune)return 'Immune'
  if(hit.penalty)return hit.replace?'25→12.5%':'−'+100*hit.penalty+'%'
  if(hit.channel)return 'Stop '+hit.channel
  if(hit.gain<1e-8)return hit.slows?'Slow only':'No extension'
  return (hit.held?'+':'Stun ')+duration(hit.gain)
}

export function controlHint(g,u){
  if(g.replay||!canUseCommon(g,u))return
  const hits=controlTargets(g,u)
  if(!hits.length)return
  const valid=hits.filter(h=>!h.immune)
  const stop=valid.find(h=>h.channel)
  if(stop)return {interrupt:true,detail:controlCaption(stop)+' · '+stop.target.hero.name}
  return {detail:controlSummary(g,u,valid)}
}

function controlSummary(g,u,valid){
  if(!valid.length)return u.common==='stun'?'Immune to Stun':'Self only · −20% taken'
  if(u.common==='intimidate'){
    const repeat=valid.filter(h=>h.repeat)
    if(repeat.length===valid.length){
      const next=Math.max(...repeat.map(h=>h.target.intimidatedUntil))
      return 'Half strength · Full in '+tenthsLeft(next,g.time)+'s'
    }
    const count=valid.length===1?'1 hero':valid.length+' heroes'
    return count+' · '+(repeat.length?repeat.length+' at half strength':'Enemy damage −25%')
  }
  if(valid.length===1){
    const hit=valid[0]
    return hit.target.hero.name+' · '+(hit.held&&hit.gain>=1e-8?'Stun ':'')+controlCaption(hit)
  }
  const count=valid.filter(h=>h.gain>=1e-8).length
  if(count)return 'Stun · '+count+(count===1?' hero':' heroes')
  return valid.some(h=>h.slows)?'Slow only':'No extra stun time'
}
