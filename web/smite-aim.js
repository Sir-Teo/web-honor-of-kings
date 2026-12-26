import {smiteTarget} from './common.js'
import {smiteWindow} from './hunt-forecast.js'
import {objectiveMonster} from './targeting.js'

// While moving or attacking, only highlight an immediate or timed finish
// on the major monster a tap would actually hit. HP gaps belong on hold.
export function idleSmiteWindow(g,hit){
  const {input:i,player:u}=g
  if(!objectiveMonster(hit?.target)||g.settings.lastHitHints===false||g.botPlayer||g.replay||
     i.aiming||i.preview||i.cancel||i.precision||i.movePreview||i.camera||i.inspectRoam||
     u.recall||u.teleport||g.portal.channel?.u===u||u.moonUntil>g.time)return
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
