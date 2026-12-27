import {utilityThreats} from './team-aid.js'
import {tenthsLeft} from './match-clock.js'
import {recallProgress} from './recall.js'

// Shots resolve before the fountain return on a tied tick. A damage
// shield can absorb the whole hit without saving the channel. Immunity
// and a spell block, on the other hand, can prevent contact entirely.
export function recallThreat(g){
  const p=g.player
  if(g.botPlayer||!p.recall||p.nimbus||g.settings.shotWarnings===false)return
  return utilityThreats(g,p,p.recall)?.recall
}

// Use the same simulation time as the button and overhead channel ring.
// A moving return flight doesn't share the stationary impact prediction.
export function recallReadout(g,channel){
  const p=g.player,t=g.time
  if(!p.hp)return
  if(p.recall>t){
    const at=recallThreat(g)
    const left=tenthsLeft(p.recall,t)+'s'
    return {state:at?'danger':'active',progress:recallProgress(p,t),
      text:channel+' · '+left+(at?' · Hit in '+tenthsLeft(at,t)+'s':'')}
  }
  const hint=g.recallHint
  if(hint?.until>t&&hint.life===p.life)return {state:'broken',text:hint.text}
}
