import {skillCost} from './skill-mana.js'
import {airSupport,scansLeft,supportPosition,canMark} from './projectiles.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {lineRelease} from './line-release.js'
import {maxStrideSpeed} from './stride.js'
import {enemyDistance} from './targeting.js'
import {committedMove} from './strike-motion.js'
import {ordnancePath} from './ordnance-path.js'

// The ordnance pass precedes queued casts and walking. A new ship
// therefore gets its first search one tick after release, even on tap.
function opening(g,hidden){
  const {player:u,time:t}=g
  if(u.teleport||u.cd[2]>t||u.mana<skillCost(u,2))return
  const release=lineRelease(g,hidden,2,airSupport)
  if(!release)return
  const {origin:start,dir,at}=release
  return {start,dx:dir.x,dy:dir.y,until:advanceTime(at,airSupport.duration),next:at}
}

// A scout can reveal new enemies at the next scan. Only show candidates
// visible now, never sample a target or turn the count into hit odds.
export function supportAim(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==112||!u.hp||!u.ranks[2]||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const held=!!i.preview,queued=!held&&i.bufferedSkill?.i===2
  if(!held&&!queued&&(i.aiming||i.bufferedSkill||u.recall||u.teleport))return
  const live=!held&&!queued
  const ship=live&&g.airships.findLast(a=>a.u===u&&a.team===u.team&&a.until>t)
  if(live&&(!ship||ship.next>=ship.until))return
  const lead=g.settings.leadAim
  const plan=ship||opening(g,hidden)
  if(!plan)return
  const at=live?impactTime(t,plan.next-t):advanceTime(plan.next,1/tickRate)
  if(at>=plan.until)return
  const point=ordnancePath(g,at)
  const center=supportPosition(plan,at),radius=airSupport.width
  const reach=radius+(lead?maxStrideSpeed*(at-t):0)
  const pool=[],trails=[],names=[]
  for(const e of g.units){
    if(e.team===u.team||hidden.has(e)||e.retired||e.kind==='tower'||e.kind==='base'||!canMark(plan,e))continue
    // Committed flights can cross the circle faster than the walking limit.
    const dash=committedMove(e,t),flying=e.nimbus||e.halberd||dash
    if(!flying&&enemyDistance(u,e,center,reach,at)<0)continue
    const p=point(e)
    if(!p)continue
    const inside=!flying&&reach===radius||enemyDistance(u,e,center,radius,at,p)>=0
    if(inside){
      pool.push(e)
      if(e.hero)names.push(e.hero.name)
    }
    if((lead||dash)&&e.hero&&p!==e&&(inside||enemyDistance(u,e,center,radius,t)>=0))trails.push({target:e,p,inside})
  }
  const index=airSupport.scans-scansLeft(plan)+1
  const hint='Scan '+index+'/'+airSupport.scans+' · '+pool.length+' eligible'
  // A live flight already draws its remaining route from the ship.
  const route=live?undefined:{origin:{x:plan.start.x,y:plan.start.y},dir:{x:plan.dx,y:plan.dy}}
  return {at,center,radius,pool,trails,held,route,hint,description:[hint,...names].join(' · ')}
}
