import {canUseCommon,commonSkills,smitePreview,smiteThreshold} from './common.js'
import {secondsLeft} from './match-clock.js'
import {targetable} from './targeting.js'
import {dist} from './kits.js'

// A ready or soon-ready Smite can justify an extra ten units of travel.
// Use the same allowance for player orders and autonomous river groups.
export const smitePriority=(u,deadline)=>u.common==='smite'&&!u.retreat&&
  !u.teleport&&u.commonReady<=deadline?10:0

// Start closing the gap before the finishing hit. Ranged heroes can
// otherwise stay outside Smite range for the entire fight.
export function closingForSmite(g,u,b){
  return u.common==='smite'&&(b.boss||b.sideObjective||b.kind==='golem')&&
    b.hp>0&&!b.returning&&u.commonReady<=g.time+2&&!g.concealed(b,u.team)&&
    b.hp<=Math.max(.2*b.max,2*smiteThreshold(u,b,g.time))
}

function readiness(g,u){
  if(!u.hp)return 'Revive in '+secondsLeft(u.deadUntil,g.time)+'s'
  if(u.recall)return 'Recalling'
  if(u.teleport||g.portal.channel?.u===u)return 'Traveling'
  const left=secondsLeft(u.commonReady,g.time)
  if(left)return left+'s'
  if(!canUseCommon(g,u))return 'Locked'
  return ''
}

export function smiteResponse(g,u){
  const status=readiness(g,u)
  const image=status?'assets/signal-smite-cooldown.png':'assets/skills/common-smite.png'
  return {text:'Smite · '+(status||'Ready'),image,icon:status?'smite-cooldown':'smite'}
}

// Only surface allied casts against a target the team can see. Prefer
// one real, in-range hit over adding up several hypothetical casts.
export function objectiveSmite(g,b,readyOnly=false){
  if(g.replay||g.winner!==null||!b.hp||b.returning||!readyOnly&&g.concealed(b,g.player.team))return null
  let best=null
  const t=g.time,radius=commonSkills.smite.radius
  for(const u of g.heroes){
    if(u.team!==g.player.team||u.common!=='smite')continue
    if(readyOnly){
      if(!u.hp||u.recall||u.teleport||g.portal.channel?.u===u||secondsLeft(u.commonReady,t))continue
      const distance=dist(u,b)
      if(distance>radius||!canUseCommon(g,u))continue
      const hit=smitePreview(g,u,{smiteUnit:b})
      if(!hit)continue
      if(best&&(best.rank<0||hit.damage<=best.damage))continue
      best={u,status:hit.lethal?'Lethal':'In range',distance,rank:0,damage:Math.floor(hit.damage),lethal:!!hit.lethal}
      continue
    }
    const state=readiness(g,u)
    const distance=dist(u,b)
    const near=distance<=radius
    const hit=!state&&near&&smitePreview(g,u,{smiteUnit:b})
    const status=hit?(hit.lethal?'Lethal':'In range'):state||(near?'Blocked':'Out of range')
    const rank=hit?0:!state?1:u.hp?2:3
    if(best&&(rank>best.rank||rank===best.rank&&(hit?hit.damage<=best.damage:distance>=best.distance)))continue
    best={u,status,distance,rank,damage:hit?Math.floor(hit.damage):null,lethal:!!hit?.lethal}
  }
  return best
}

// A personal marker also previews out-of-range hits. An ally marker
// always means that one teammate can cast here, on this combat tick.
// Replays have omniscient cameras and no live ability cooldowns.
export function monsterSmite(g,b,view){
  if(g.replay)return b.replaySmite??null
  if(!b.buff||!b.hp||b.returning)return null
  const p=g.player,t=g.time
  if(p.common==='smite'){
    if(!canUseCommon(g,p)||!targetable(b,t)||g.damageBlocked(b,false)||g.concealed(b,p.team,view))return null
    const damage=smiteThreshold(p,b,t)
    return {ally:false,damage,lethal:b.hp<=damage&&dist(p,b)<=commonSkills.smite.radius}
  }
  if(g.practice||!b.boss&&!b.sideObjective&&b.kind!=='golem')return null
  const hit=objectiveSmite(g,b,true)
  return hit?{ally:true,damage:hit.damage,lethal:hit.lethal}:null
}
