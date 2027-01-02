import {fork} from './unit.js'
import {canUseCommon,commonSkills} from './common.js'
import {controlStatus} from './control.js'
import {advanceTime} from './match-clock.js'
import {incomingHits,projectIncoming} from './team-aid.js'

function controlKind({hit,cleansed,damage}){
  // Both silences apply after damage, including a Mana Shield cleanse.
  // Valiant Charge also needs its physical strike to connect.
  if(hit.silence&&(!hit.melee||damage>0))return 'silence'
  if(cleansed||!hit.stun)return
  const id=hit.u.hero?.id
  if(hit.freeze||id===152&&hit.slot===1)return 'freeze'
  if(id===106&&hit.slot===1||id===114&&hit.slot===0||id===123&&hit.slot===2)return 'knock-up'
  return 'stun'
}

// A manual cast now can protect against visible committed attacks.
// The existing bomb warning and immediate control break take precedence.
export function purifyForecast(g,u=g.player){
  const t=g.time
  if(u.common!=='cleanse'||g.replay||g.botPlayer||g.settings.shotWarnings===false||
     u.bomb||u.teleportGuards||g.practice?.guard.has(u)||controlStatus(u,t)||!canUseCommon(g,u))return
  const until=advanceTime(t,commonSkills.cleanse.duration)
  const hits=incomingHits(g,u)
  // Portal arrivals follow contacts on their final tick. Re-evaluate
  // threats at the destination, or here again if the channel breaks.
  const departure=g.portal.channel?.u===u?g.portal.channel.end:Infinity
  const preventable=hit=>hit.at<until&&hit.at<=departure+1e-8&&(hit.stun||hit.silence)
  if(!hits?.some(preventable))return

  let first
  for(const event of projectIncoming(g,u,hits)){
    const {hit,blocked,hp,cleansed}=event
    if(blocked)continue
    if(!hp&&!hit.dagger)return
    // A later impact can clear earlier control on this very tick.
    if(cleansed&&first?.at===hit.at)first=undefined
    if(first||event.controlImmune||!preventable(hit))continue
    const kind=controlKind(event)
    if(kind)first={at:hit.at,kind}
  }
  if(!first)return
  // Preventing a stun can also prevent Ice Armor's shield. Recheck the
  // whole volley with control immunity and the caster's Recall canceled.
  const protectedUnit=Object.assign(fork(u),{
    indomitable:Math.max(u.indomitable||0,until),purifyUntil:until,recall:0
  })
  // Purify also removes Sling's timed detonation immediately.
  const remaining=u.dagger?hits.filter(hit=>!hit.dagger):hits
  if(projectIncoming(g,u,remaining,protectedUnit).some(event=>event.hp===0))return
  return first
}
