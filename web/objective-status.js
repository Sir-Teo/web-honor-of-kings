import {opening,shadow} from './river-clock.js'
import {bossName} from './river.js'
import {defeatVisible} from './vision.js'

// The same actor represents both river stages. During the gap the
// advertised name already belongs to the next stage, before b.dark flips.
export function objectiveDeparture(site){
  const b=site?.target
  if(b?.buff==='sprite')return 600
  if(!b?.boss||b.buff==='storm')return
  return site.name===bossName({buff:b.buff,dark:true})?shadow.until:opening.until
}

// A committed walk outlasts its signal. Never use a hidden health bar,
// a reset, or the loss of sight to infer what happened at the destination.
export function objectiveStatus(g,site){
  const b=site?.target
  if(!b)return
  if(b.kind==='golem'){
    if(!g.camps.includes(b))return 'Left'
    // Only a witnessed clear publishes a timer. A visit to the empty
    // camp later cannot retroactively reveal a kill in fog.
    if(defeatVisible(g,b.defeat)&&b.life>site.life)return 'Taken'
    return
  }
  if(b.sideObjective?b!==g.falcon&&b!==g.sprite:!g.bosses.includes(b))return 'Left'
  const until=objectiveDeparture(site)
  if(until!=null&&(b.boss?g.time+1e-8:g.time)>=until)return 'Left'
  // Boss and lane kills are announced to both teams. Ordinary spawns
  // keep their life, including the tick before the unit update runs.
  if(b.life>site.life&&g.objectives.some(event=>event.name===site.name&&
     (site.spawnAt==null||event.time+1e-8>=site.spawnAt)))return 'Taken'
}
