import {smiteTarget} from './common.js'
import {smiteWindow} from './hunt-forecast.js'
import {objectiveMonster} from './targeting.js'

// Use the same recipient as the button and ground ring. Only an
// intentional hold can mark a lane minion or override hidden hints.
export function smiteBarTarget(g,held,idle){
  if(g.botPlayer||g.replay)return
  if(held)return held.target.hero?undefined:held.target
  const {input:i,player:u}=g
  if(!idle?.target.buff||g.settings.lastHitHints===false||
     i.aiming||i.preview||i.cancel||i.precision||i.movePreview||i.camera||i.inspectRoam||
     u.recall||u.teleport||g.portal.channel?.u===u||u.moonUntil>g.time)return
  return idle.target
}

// Reserve idle countdowns for major monsters. HP gaps belong on hold.
export function idleSmiteWindow(g,hit){
  if(!objectiveMonster(smiteBarTarget(g,null,hit)))return
  const cue=smiteWindow(g,hit)
  if(hit.lethal||cue?.at!=null)return cue
}

// Keep the identity of a valid tap priority separately from a drag mark.
// A thumb can slide away and return, even between two rendered frames.
export function smitePress(g){
  const {player:u,input:{lock}}=g
  if(u.common!=='smite'||!lock||!objectiveMonster(lock.target)||lock.life!==lock.target.life||
     !g.canLock(lock.target,lock.source)||!smiteTarget(g,u,{smiteUnit:lock.target}))return
  return {target:lock.target,life:lock.life,lock}
}

// Invalidity is sticky for this press or this exact aim. A monster can
// leave range and return during a single catch-up batch. Neither that nor
// a replacement life should transfer a pending spell to a new target.
export function smiteExpired(g,mark){
  if(!mark?.target)return false
  if(mark.expired)return true
  const {target,life,lock}=mark
  if(target.life!==life||lock&&(g.input.lock!==lock||!g.canLock(target,lock.source))||
     !smiteTarget(g,g.player,{smiteUnit:target}))mark.expired=true
  return !!mark.expired
}
