import {healingItems} from './item-healing.js'
import {barHealing,healingForecast} from './recovery.js'
import {catchUpPercent,withCatchUp} from './experience.js'
import {attributeState} from './attribute-hud.js'
import {protectionFrame,status,threatIcon} from './health.js'
import {shieldTotal,bloodlineBonus} from './kits.js'
import {passiveXP} from './skill-order.js'
import {monsterSmite} from './objective-smite.js'
import {pitAlertIcon} from './tower-aim.js'
import {coverStatus} from './vision.js'

// Save status changes at the combat tick even when a stationary unit
// needs no position sample. Several skills mutate an existing mark in place.
export function watchBar(g,u,cache,channel,sight,healing){
  const {record}=cache,t=g.time
  const {dagger,mark,flux}=u
  if((dagger||cache.dagger)&&(cache.dagger!==dagger||cache.triggered!==dagger?.triggered)){
    cache.dagger=dagger
    cache.triggered=dagger?.triggered
    channel(record,'dagger',dagger?{owner:g.heroes.indexOf(dagger.owner),
      until:dagger.until,triggered:!!dagger.triggered}:null,t)
  }
  if((mark||cache.mark)&&(cache.mark!==mark||cache.marks!==mark?.left)){
    cache.mark=mark
    cache.marks=mark?.left
    channel(record,'mark',mark?.left?{until:mark.until,left:mark.left}:null,t)
  }
  if((flux||cache.flux)&&(cache.flux!==flux||cache.fluxDamage!==flux?.damage)){
    cache.flux=flux
    cache.fluxDamage=flux?.damage
    channel(record,'flux',flux?{until:flux.until,damage:flux.damage??0,rate:flux.rate}:null,t)
  }
  if(u.buff){
    const marker=monsterSmite(g,u,sight),last=cache.smite
    if(marker?.damage!==last?.damage||marker?.lethal!==last?.lethal||marker?.ally!==last?.ally){
      cache.smite=marker
      channel(record,'replaySmite',marker,t)
    }
  }
  if(!u.hero&&(u.buff||u.kind==='minion')){
    const threat=threatIcon(u,g.player,t)
    const alertAt=threat===pitAlertIcon?u.alertAt:undefined
    if(cache.threat!==threat||cache.alertAt!==alertAt){
      cache.threat=threat
      cache.alertAt=alertAt
      channel(record,'replayThreat',threat?{icon:threat,start:alertAt??t}:null,t)
    }
  }
  if(!u.hero&&!u.boss)return
  // Capture the original player's visible stat badge, not a complete
  // inventory or links to spell owners. Reuse its clock after a seek.
  const state=attributeState(u,g.player,t)
  if(cache.attribute?.icon!==state?.icon||cache.attribute?.count!==state?.count||
     state&&cache.attributeLife!==u.life){
    cache.attribute=state
    cache.attributeLife=u.life
    channel(record,'replayAttribute',state?{...state,start:t}:null,t)
  }
  if(!u.hero)return
  const cover=coverStatus(g,u)
  if(cache.cover!==cover){
    cache.cover=cover
    channel(record,'replayCover',cover,t)
  }
  // The live bonus changes on fractional HP boundaries. Replay HP is
  // rounded up, so it cannot safely determine the original tier.
  const bonus=bloodlineBonus(u)
  if(bonus!==(cache.bloodline??0)){
    cache.bloodline=bonus
    channel(record,'replayBloodline',bonus,t)
  }
  // Preserve the forecast at the live fractional HP and gear tier.
  // Never serialize a queued function or its collector into the replay.
  if(healing||u.healPlans?.length||healingItems(u,t)||u.flux?.until>t||cache.pending!=null){
    const pending=barHealing(healing??healingForecast(u,t))??null
    if(pending!==cache.pending){
      channel(record,'replayPending',pending,t)
      cache.pending=pending
    }
  }
  const active=!!(shieldTotal(u,t)||u.veil)
  if(active!==cache.shielded){
    cache.shielded=active
    channel(record,'replayShieldAt',active?t:null,t)
  }
  // Record the absence of a frame too. An owned item may already be
  // on cooldown when its inventory is first observed.
  const protection=protectionFrame(u,t)??false
  if(protection!==cache.protection){
    cache.protection=protection
    channel(record,'replayProtection',protection,t)
  }
  const badge=u.hp&&(g.portal.channel?.u===u||u.teleport?'transmitting':status(u,t)?.[0])
  if(cache.badge!==badge){
    cache.badge=badge
    channel(record,'replayBadgeAt',badge?t:null,t)
  }
  if(u!==g.player)return
  // Replay the whole-second income ticks from each XP anchor. Only
  // other rewards, level changes and catch-up shifts need new anchors.
  const anchor=cache.experience,xpBonus=catchUpPercent(g,u)
  if(anchor?.xpBonus!==xpBonus||Math.abs(u.xp-anchor.xp-withCatchUp(passiveXP(anchor.at,t),xpBonus))>1e-6){
    cache.experience={at:t,xp:u.xp,xpBonus}
    channel(record,'replayXP',cache.experience,t)
  }
}
