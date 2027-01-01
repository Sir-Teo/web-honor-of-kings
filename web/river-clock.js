import {riverPhases,riverSites} from './assets/terrain/camps.js'

export const [opening,shadow,tempest]=riverPhases
const ready=phase=>phase.start+phase.entrance
export const firstSpawn=ready(opening),shadowSpawn=ready(shadow),stormSpawn=ready(tempest)
export const phaseOf=b=>b.buff==='storm'?tempest:b.dark?shadow:opening

// A previous kill can place the next ordinary respawn beyond its phase.
// During the gap the next occupants have a new model stage and life.
export function fixedArrival(b){
  if(b.training)return b.deadUntil
  if(b.dark)return b.deadUntil<shadow.until?b.deadUntil:null
  return b.deadUntil>=opening.until?shadowSpawn:b.deadUntil
}

export function arrivingSite(b){
  if(b.buff==='storm')return riverSites.storm[b.pitIndex]
  return riverSites[b.buff][b.dark||!b.training&&b.deadUntil>=opening.until?1:0]
}

// The occupied pit is public, even when no one can see the chase.
// Replays restore the pit index and stage independently of live spawns.
export function knownPit(g,b,team=g.visionTeam??g.player.team){
  if(b.buff==='overlord'||g.replay&&g.visionTeam==null||!g.concealed(b,team))return b
  if(g.replay)return riverSites[b.buff][b.buff==='storm'?b.pitIndex:+!!b.dark]??b.spawn
  return b.spawn
}

export function riverEntrance(b,t){
  if(b.hp||!Number.isFinite(b.deadUntil))return false
  if(b.buff==='storm'?b.pitIndex==null:fixedArrival(b)!==b.deadUntil)return false
  const left=b.deadUntil-t
  return left>0&&left<=phaseOf(b).entrance+1e-8
}
