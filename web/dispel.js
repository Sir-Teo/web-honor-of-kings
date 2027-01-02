import {fork} from './unit.js'
import {actives,sky} from './item-skills.js'
import {canUseActive,dispelProtection} from './active-items.js'
import {incomingHits,projectIncoming} from './team-aid.js'
import {reacted} from './difficulty.js'
import {controlEnd} from './purify.js'
import {controlStatus} from './control.js'
import {clearControl} from './kits.js'
import {clearSlows} from './traits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

const sightings=new WeakMap()
export const dispelEquipped=u=>actives[u.activeItem]===sky

// Preserve the target's identity for repeat hits and marks. Only the
// copy receives the new protection and Sky Dome's immediate cleanse.
function protectedCopy(u,t){
  const copy=Object.assign(fork(u),dispelProtection(u,t))
  if(copy.dome){
    clearControl(copy)
    clearSlows(copy)
  }
  copy.recall=0
  return copy
}

function outcome(events){
  let loss=0,first
  for(const {hit,blocked,damage,hpLoss,hp} of events){
    if(blocked)continue
    loss+=hpLoss
    if(!hit.pure&&damage>0)first??=hit
    if(!hp)return {loss,first,lethal:hit}
  }
  return {loss,first}
}

export function dispelPlan(g,u,dt){
  const t=g.time
  if(!dispelEquipped(u)||g.replay||u.teleportGuards||g.practice?.guard.has(u)||
    dt==null&&g.settings.shotWarnings===false||!canUseActive(g,u))return
  const end=controlEnd(u)
  if(u.activeItem===1157&&end>t+1e-8){
    // The control is visible to its victim even when its source is not.
    if(dt==null||reacted(g,u,u,dt,sightings)&&end>t+.25)
      return {clear:controlStatus(u,t)[1],at:end}
  }
  let hits=incomingHits(g,u)
  if(dt!=null)hits=hits?.filter(hit=>reacted(g,u,hit.source,dt,sightings))
  if(!hits?.length)return
  const before=outcome(projectIncoming(g,u,hits))
  const hit=before.first
  if(!hit||dt!=null&&hit.at>t+.2+1e-8)return
  // Ignore chip damage. The smaller threshold at low HP is still
  // measured against maximum HP, so a single weak tick cannot spend it.
  const threshold=u.max*(u.hp<u.max*.45?.02:.05)
  if(!before.lethal&&before.loss<threshold)return
  const after=outcome(projectIncoming(g,u,hits,protectedCopy(u,t)))
  const saved=before.loss-after.loss
  if(after.lethal||!before.lethal&&saved<threshold)return
  const at=before.lethal?.at
  const prevent=at==null?null:curtainReady(u,at)?'Destiny':sanctuaryReady(u,at)?'Revive':'KO'
  return {hit,at:hit.at,saved:Math.round(saved),loss:Math.round(after.loss),prevent}
}
