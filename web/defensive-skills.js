import {skillCost} from './skill-mana.js'
import {controlLock} from './control.js'
import {motionBlocksSkill} from './skill-buffer.js'
import {skillThreats} from './skill-threats.js'
import {canMoonguard} from './moonguard.js'
import {actives,moon} from './item-skills.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {incomingHits,projectHits,projectIncoming} from './team-aid.js'
import {windsProtection} from './traits.js'
import {reacted} from './difficulty.js'
import {wukongActions} from './assets/wukong-actions.js'

// A projectile can remain visible while its caster disappears. Keep this
// reaction clock independent of the one for sidestepping the projectile.
const sightings=new WeakMap()
const windowSeconds=wukongActions.shroud.block/1000

function ready(g,u,i){
  const t=g.time
  return !g.replay&&g.winner==null&&u.hp&&!u.teleport&&g.portal.channel?.u!==u&&
    !u.teleportGuards&&!g.practice?.guard.has(u)&&u.ranks[i]&&u.cd[i]<=t&&
    u.mana>=skillCost(u,i)&&!controlLock(u,t,'skill')&&!motionBlocksSkill(u,i,t)
}

// A hit on Recall's final tick resolves before arrival at the fountain.
// Start tracking before the bot is close enough to commit to the cast.
function imminent(g,u,hit,dt){
  if(u.recall&&u.recall<hit.at-1e-8)return false
  return dt==null||reacted(g,u,hit.source,dt,sightings)&&hit.at<=g.time+.4+1e-8
}

export function shroudThreat(g,u,dt){
  const t=g.time
  if(u.hero.id!==167||u.shroud>t||!ready(g,u,0))return
  let first
  skillThreats(g,u,hit=>{
    if(!hit.spell||hit.at>=t+windowSeconds||u.invulnerable>hit.at||u.untargetableUntil>hit.at)return
    if(!imminent(g,u,hit,dt))return
    if(!first||hit.at<first.at)first=hit
  })
  return first
}

// Compare two copies of the same visible volley. Winds can prevent a stun
// without touching the magic hit, or block only one part of a mixed hit.
export function windsThreat(g,u,dt){
  if(u.hero.id!==174||!ready(g,u,1))return
  const hits=incomingHits(g,u)?.filter(hit=>imminent(g,u,hit,dt))
  if(!hits?.length)return
  const protection=windsProtection(u,g.time)
  let physical,control
  for(const hit of hits){
    const {at}=hit
    if(hit.pure||hit.requiresContact&&u.immune>at)continue
    const cc=(hit.stun||hit.silence)&&!(u.indomitable>at)
    if(cc&&protection.indomitable>at&&(!control||at<control.at))control=hit
    // A bot can wait until the short control immunity will also work.
    if(dt!=null&&cc&&!hit.requiresContact&&at>=protection.indomitable)continue
    if(!hit.magic&&hit.power>0&&!(u.immune>at)&&(!physical||at<physical.at))physical=hit
  }
  if(!physical&&!control)return
  const before=projectHits(g,u,hits)
  const after=projectHits(g,u,hits,u.hp,protection)
  const saved=before.hpLoss-after.hpLoss
  // Preventing a stun can also suppress Ice Armor. Never recommend a
  // defense that would turn a survivable hit into a lethal one.
  if(!after.health||!control&&saved<=0)return
  const hit=control&&(!physical||control.at<=physical.at||saved<=0)?control:physical
  return {hit,control:hit===control,saved:Math.max(0,Math.round(saved)),loss:Math.round(after.hpLoss)}
}

// A 1.5 s guard covers the whole 0.9 s forecast. Give the deadline
// of the first disabling contact if it precedes lethal damage. An
// absorbed or cleansed stun must not bring that deadline forward.
export const moonEquipped=u=>actives[u.activeItem]===moon
const moonSightings=new WeakMap()
export function moonThreat(g,u,dt){
  if(!moonEquipped(u)||g.replay||u.teleportGuards||g.practice?.guard.has(u)||
    dt==null&&g.settings.shotWarnings===false||!canMoonguard(g,u))return
  let hits=incomingHits(g,u)
  if(dt!=null)hits=hits?.filter(hit=>reacted(g,u,hit.source,dt,moonSightings))
  if(!hits?.length)return
  let control
  for(const {hit,blocked,hp,cleansed} of projectIncoming(g,u,hits)){
    if(blocked)continue
    if(!hp){
      const at=control?.at??hit.at
      if(dt!=null&&at>g.time+.2+1e-8)return
      const outcome=curtainReady(u,hit.at)?'Destiny':sanctuaryReady(u,hit.at)?'Revive':'KO'
      return {hit,at,control,outcome}
    }
    if(!control&&!cleansed&&(hit.stun||hit.silence)&&!(u.indomitable>hit.at))control=hit
  }
}
