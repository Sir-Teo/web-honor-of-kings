import {huntPower} from './hunting.js'
import {bossMultiplier} from './river-rewards.js'
import {phaseOf} from './river-clock.js'
import {adjustedDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {frozenBonus,smiteThreshold} from './common.js'
import {advanceTime,impactTime,tenthsLeft} from './match-clock.js'
import {leashRemaining} from './jungle.js'
import {dist} from './kits.js'

function damage(g,u,v,h,at,hp){
  if(!h.magic&&v.immune>at)return 0
  const raw=huntPower(u,v,h)*bossMultiplier(u,v,at)
  const scene={time:at,paths:g.paths}
  const hit=adjustedDamage(scene,u,v,raw,hp)+frozenBonus(u,v,at)
  return hit*defenseMultiplier(u,v,at,h.magic,true)
}

// Heroes act before the camp update. An already due Hunter tick will
// resolve later on this very step. Keep the spell in an uncontested camp.
export function hunterFinishes(g,u,v){
  const h=v.hunters?.get(u)
  if(!h||h.life!==v.life||!h.left||u.retired||!v.hp||v.returning||v.boss||v.sideObjective||
     h.next>g.time+.5+1e-8||g.damageBlocked(v,!h.magic)||g.concealed(v,u.team)||leashRemaining(v)<1)return false
  if(damage(g,u,v,h,Math.max(g.time,h.next),v.hp)<v.hp)return false
  return !g.heroes.some(e=>e.team!==u.team&&e.hp&&dist(e,v)<=12&&!g.concealed(e,u.team))
}

// A held aim projects only already applied allied Hunter effects. Resolve
// simultaneous ticks in insertion order and re-evaluate both the caster's
// Primal Bond and the hunters' damage modifiers at each future contact.
function opening(g,u,v,lethal){
  const t=g.time
  const end=v===g.sprite?600:v.boss&&!v.training?phaseOf(v).until??Infinity:Infinity
  if(!v.boss&&!v.sideObjective&&leashRemaining(v)<0)return
  if(v.boss&&(!v.aggro||g.concealed(v.aggro,u.team)||!v.aggro.hp||dist(v,v.aggro)>v.range))return
  const horizon=advanceTime(t,lethal ? .5 : 2)
  const ticks=[]
  if(v.hunters)for(const [owner,h] of v.hunters){
    if(owner.team!==u.team||owner.retired||h.life!==v.life)continue
    for(let i=0;i<h.left;i++){
      const at=impactTime(t,h.next+i*.5-t)
      if(at>horizon||at>=end)break
      ticks.push({at,owner,h})
    }
  }
  if(!lethal&&v.boss&&u.primalUntil>t&&u.primalUntil<=horizon){
    const at=impactTime(t,u.primalUntil-t)
    if(at<end)ticks.push({at})
  }
  let hp=v.hp
  ticks.sort((a,b)=>a.at-b.at)
  for(const [i,{at,owner,h}] of ticks.entries()){
    if(h)hp-=damage(g,owner,v,h,at,hp)
    if(hp<=0)return {at,reason:'Hunter KO'}
    // A release cannot split two pulses on the same simulation tick.
    if(!lethal&&ticks[i+1]?.at!==at&&hp<=smiteThreshold(u,v,at))
      return {at,reason:h?'Hunter → Smite':'Bond ends'}
  }
}

export function smiteWindow(g,hit){
  const u=g.player,v=hit?.target
  if(!v?.buff||g.replay||g.botPlayer||!v.hp||v.returning||g.concealed(v,u.team))return
  const next=opening(g,u,v,hit.lethal)
  if(next)return {...next,text:next.reason+' · '+tenthsLeft(next.at,g.time)+'s',color:'#89ebff'}
  if(hit.lethal)return {text:'Smite now',color:'#ffdc79'}
  if(g.settings.monsterHealth!=='hide')
    return {text:Math.ceil(v.hp-hit.damage)+' HP to Smite',color:'#ffdb83'}
}
