import {fork} from './unit.js'
import {controlTargets} from './area-control.js'
import {canUseCommon,commonSkills} from './common.js'
import {reacted} from './difficulty.js'
import {sanctuaryReady} from './sanctuary.js'
import {incomingHits,projectIncoming} from './team-aid.js'
import {curtainReady} from './weapons.js'

const sightings=new WeakMap()

// Outside debuff range only the caster's guard changes the damage.
// Cover the first damaging contact, even if a later hit delivers the KO.
export function intimidateForecast(g,u,dt){
  if(u.common!=='intimidate'||g.replay||u.recall||u.teleport||g.portal.channel?.u===u||
    u.teleportGuards||g.practice?.guard.has(u)||dt==null&&(g.botPlayer||g.settings?.shotWarnings===false)||
    !canUseCommon(g,u)||controlTargets(g,u).some(h=>!h.immune))return
  const hits=incomingHits(g,u)
  if(!hits)return
  const seen=dt==null?hits:hits.filter(h=>reacted(g,u,h.source,dt,sightings))
  if(!seen.length)return
  const before=projectIncoming(g,u,seen)
  const lethal=before.at(-1)
  if(lethal?.hp!==0||curtainReady(u,lethal.hit.at)||sanctuaryReady(u,lethal.hit.at))return
  const first=before.find(e=>e.damage>0&&!e.hit.pure)
  if(!first||dt!=null&&first.hit.at>g.time+.2+1e-8)return
  // Newly visible shots cannot trigger a cast during the reaction delay,
  // but don't spend the cooldown if the whole volley is still fatal.
  const guard=fork(u)
  guard.guardUntil=g.time+commonSkills.intimidate.duration
  const hp=projectIncoming(g,u,hits,guard).findLast(e=>e.hp!=null)?.hp
  if(hp>0)return {hit:lethal.hit,at:first.hit.at,hp}
}
