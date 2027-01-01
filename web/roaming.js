import {targetable} from './targeting.js'
import {roamingActions} from './assets/roaming-actions.js'
import {startLink,linkGrant,linkInterval,linked} from './starburst.js'
import {advanceTime} from './match-clock.js'
import {awardXP} from './experience.js'
import {wealth,roamOwner,retrieveInterval,teamPickups,roamCap} from './equipment.js'
import {dist,restore} from './kits.js'
import {clearLine} from './nav.js'
import {endRecall} from './wukong.js'

export const roamTeam=()=>({ready:0,drops:[]})
export const roamShare=t=>.25+.25*Math.min(1,t/1200)
// Ties go to the holder. Show the same recipient in Stats as the
// next pulse would pay if no more gold changed hands.
export function roamRecipient(g,owner){
  let poorest=owner
  for(const h of g.heroes)if(h.team===owner.team&&wealth(h)<wealth(poorest))poorest=h
  return poorest
}

const scale=u=>1+(u.level-1)/14
export const roamRange=roamingActions.radius/1000,mirrorRange=roamingActions.mirror.radius/1000
export const roamAllies=(g,u)=>g.heroes.filter(h=>h.hp&&h.team===u.team&&dist(h,u)<=roamRange)
export const rescueDuration=4
export const rescueShield=u=>240*scale(u)+.1*u.max

export const rallyDuration=roamingActions.rally/1000,rallyRamp=2,rallyPeak=scale
const ramp=(u,t)=>u.rallyPeak*Math.min(1,Math.max(0,(t-u.rallyFrom)/rallyRamp))
export const rallyInCombat=u=>u.heroCombat>=u.rallyAt
export function rallySpeed(u,t){
  if(!(u.rallyUntil>t)||t<u.rallyAt)return 0
  if(rallyInCombat(u)&&u.heroCombat<=t)return .2
  // Movement forecasts may query a later tick than the last aura scan.
  return u.roamClock===t?u.rallyRate:ramp(u,t)
}

// The wave shares one acceleration clock and deadline. Each recipient
// keeps accelerating after leaving and has an independent combat penalty.
function grantRally(u,allies,t){
  for(const a of allies){
    if(a.rallyUntil===u.rallyEnd)continue
    a.rallyUntil=u.rallyEnd
    a.rallySource=u.rallyItem
    a.rallyFrom=u.rallyStart
    a.rallyAt=t
    a.rallyPeak=u.rallyPower
    a.rallyRate=ramp(a,t)
  }
}

export function linkTarget(u,allies){
  let best
  for(const a of allies)if(a!==u&&(!best||a.hp/a.max<best.hp/best.max))best=a
  return best
}

const recharge=50
export function roamDuration(g,u){
  const team=g.roaming[u.team]
  return u.roam?.skill?.name==='Starburst'&&u.stars===0&&u.nextStar>team.ready?recharge:team.duration
}

export function roamReadyAt(g,u,skill=u.roam?.skill){
  const team=g.roaming[u.team]
  const charge=skill?.name==='Starburst'&&u.stars===0?u.nextStar:0
  return Math.max(team.ready,charge)
}

export function roamCooldown(g,u){
  return Math.max(0,roamReadyAt(g,u)-g.time)
}

export function dropGold(g,killer,v,baseGold){
  const team=killer.team
  const side=g.roaming[team]
  if(!side||teamPickups(side)>=roamCap(3)||!g.heroes.some(h=>h.team===team&&h.roam?.aura))return
  // Only the tier-three retrieval clock moves coins. A tier-two team
  // can return for an older drop or collect it after upgrading.
  side.drops.push({gold:Math.floor(baseGold/2),x:v.x,y:v.y,start:g.time})
}

export const pickupLimit=h=>roamCap(h.roam?.tier)
export const pickupRemaining=h=>h.roam?.aura?Math.max(0,pickupLimit(h)-teamPickups(h)):0

export function visibleCoins(g){
  if(g.replay)return g.replayCoins
  if(pickupRemaining(g.player))return g.roaming[g.player.team].drops
}

// A roamer without a combat target can take a short detour for a coin.
// Avoid detours through walls or into hostile tower range.
export function nearbyGold(g,u){
  if(!pickupRemaining(u)||u.lastFight>g.time-3)return
  let best,limit=6
  for(const drop of g.roaming[u.team].drops){
    const gap=dist(u,drop)
    if(gap<=2||gap>limit||drop.until<=g.time+1e-8||!clearLine(u,drop))continue
    if(g.defenses.some(d=>d.hp&&d.team!==u.team&&dist(d,drop)<d.range+1.2))continue
    best=drop
    limit=gap
  }
  return best
}

function collectCoin(g,h,drop,retrieved=false){
  const amount=Math.min(drop.gold,pickupRemaining(h))
  if(amount<=0)return false
  h.gold+=amount
  h.collected=(h.collected||0)+amount
  if(h===g.player){
    g.cue(h,'gold')
    const at=retrieved?h:drop
    const fx=g.effect('gold',at,at,'#ffdf79',1.2,1,'+'+amount+'g')
    fx.curve='roamGold'
    fx.retrieved=retrieved
  }
  return true
}

// Compact in place so old drops need neither a new list nor a full
// roster scan each tick. A pickup can change who owns the active item.
function collectGold(g,side,owner){
  let count=0
  for(const drop of side.drops){
    if(drop.until<=g.time+1e-8)continue
    if(owner?.hp&&dist(owner,drop)<=2&&collectCoin(g,owner,drop)){
      owner=roamOwner(side)
      continue
    }
    side.drops[count++]=drop
  }
  side.drops.length=count
  return owner
}

export const mirrorInterval=roamingActions.mirror.interval/1000,mirrorDuration=4*mirrorInterval
export const mirrorDamage=hp=>hp*.03
export const mirrorSlow=u=>.25*scale(u)
// Visibility belongs to the preview. The actual contact also finds heroes in brush.
export const mirrorTarget=(u,h,t)=>h.team!==u.team&&targetable(h,t)&&!(h.invulnerable>t)&&dist(u,h)<=mirrorRange

// A contact lasts for the whole half second with a one-hit limit. Leaving
// and coming back, or cleansing the slow, cannot reset that limit.
function mirrorContact(g,u,wave,candidates=g.heroes){
  const t=g.time
  for(const h of candidates){
    if(wave.touched.has(h)||!mirrorTarget(u,h,t))continue
    wave.touched.add(h)
    wave.hit=true
    if(t<wave.end&&!(h.mirrorRevealedUntil>=wave.end)){
      h.mirrorRevealedAt=t
      h.mirrorRevealedUntil=wave.end
      h.mirrorSource=wave.item
      h.revealed=Math.max(h.revealed||0,wave.end)
    }
    if(!(h.indomitable>t)){
      h.mirrorUntil=wave.next
      h.mirrorRate=mirrorSlow(u)
    }
    g.hurt(u,h,mirrorDamage(h.hp),true,false,true,'Mirror Domain')
  }
}

function scanMirror(g,u,wave){
  if(!u.hp||u.life!==wave.life)return
  if(g.time<wave.next)return mirrorContact(g,u,wave)
  while(wave.next<=g.time&&wave.next<wave.end){
    wave.next=advanceTime(wave.next,mirrorInterval)
    // When an entire sweep was skipped, carry forward only confirmed
    // contacts. A new arrival cannot take damage from an expired window.
    const previous=wave.next<=g.time?wave.touched:undefined
    if(previous)wave.touched=new Set()
    else wave.touched.clear()
    mirrorContact(g,u,wave,previous)
  }
}

export function canUseRoam(g,u){
  const t=g.time
  return !!u.roam?.skill&&!!u.hp&&!(u.moonUntil>t||u.stun>t||u.silence>t||u.teleport||
    g.winner!==null||g.portal.channel?.u===u||roamCooldown(g,u))
}

export function activateRoam(g,u){
  if(!canUseRoam(g,u))return false
  const t=g.time,skill=u.roam.skill
  const allies=roamAllies(g,u)
  switch(skill.name){
    case 'Rescue':
      for(const h of allies){
        h.rescuer=u
        h.rescueItem=u.roam.id
        h.rescue=h.rescueCapacity=rescueShield(u)
        h.rescueUntil=advanceTime(t,rescueDuration)
      }
      break
    case 'Starburst':{
      const ally=linkTarget(u,allies)
      if(!ally){
        if(u===g.player)g.notice('No ally in range')
        return false
      }
      u.stars=(u.stars??2)-1
      u.nextStar??=advanceTime(t,recharge)
      u.link=startLink(u,ally,t)
      break
    }
    case 'Rally':
      u.rallyStart=t
      u.rallyEnd=advanceTime(t,rallyDuration)
      u.rallyItem=u.roam.id
      u.rallyPower=rallyPeak(u)
      grantRally(u,allies,t)
      g.effect('ring',u,u,'#dcaaff',.5,roamRange)
      break
    case 'Mirror Domain':
      u.mirrorEnd=advanceTime(t,mirrorDuration)
      u.mirror={next:t,end:u.mirrorEnd,hit:false,touched:new Set(),item:u.roam.id,life:u.life,refund:skill.cd*.75}
      scanMirror(g,u,u.mirror)
      break
  }
  endRecall(u)
  g.roaming[u.team].duration=skill.cd
  g.roaming[u.team].ready=advanceTime(t,skill.cd)
  return true
}

function ongoing(g,u){
  const t=g.time
  while(u.nextStar!=null&&t>=u.nextStar){
    u.stars++
    u.nextStar=u.stars<2?advanceTime(u.nextStar,recharge):null
  }
  const link=u.link
  if(link){
    const a=link.ally
    if(!linked(u))u.link=null
    else while(link.left&&link.next<=t){
      for(const h of [a,u]){
        const grant=linkGrant(u,h,link.next)
        const hp=restore(g,h,grant.hp,u),before=h.mana
        h.mana=Math.min(h.maxMana,before+grant.mana)
        // An endpoint can gain only mana, or be completely full. Keep the
        // last pulse after the link ends so the tenth heal can finish playing.
        h.starPulse={at:link.next,life:h.life,hp,mana:h.mana-before}
      }
      link.next=advanceTime(link.next,linkInterval)
      if(!--link.left)u.link=null
    }
  }
  const wave=u.mirror
  if(wave){
    scanMirror(g,u,wave)
    if(t>=wave.end||!u.hp||wave.life!==u.life){
      if(!wave.hit)g.roaming[u.team].ready-=wave.refund
      u.mirror=null
      u.mirrorEnd=0
    }
  }
  if(u.rallyEnd>t&&u.hp)grantRally(u,roamAllies(g,u),t)
}

// The main and secondary contacts share an origin but sample independently.
// A skipped frame uses the current positions once, keeping the original phase.
const statInterval=roamingActions.scan/1000,entryInterval=roamingActions.secondary/1000
function auraField(g,u){
  const side=g.roaming[u.team],t=g.time
  let field=side.aura
  if(field?.owner!==u||field.gear!==u.roam||field.life!==u.life){
    field=side.aura={owner:u,gear:u.roam,life:u.life,start:t,stat:-1,entry:-1}
  }
  const elapsed=t-field.start+1e-8
  const stat=Math.floor(elapsed/statInterval),entry=Math.floor(elapsed/entryInterval)
  const check=stat!==field.stat,signal=entry!==field.entry
  field.stat=stat
  field.entry=entry
  const {aura,bonus}=u.roam
  for(const h of g.heroes){
    if(h.team!==u.team||!h.hp)continue
    const own=h===u
    const inside=own||((check||signal)&&dist(h,u)<=roamRange)
    if(signal&&!own)setEntry(h,inside?aura:null,t)
    if(!own&&!(check?inside:h.auraSource===u))continue
    h.auraSource=u
    const k=own?1:.5
    if(aura==='Guardian'){
      h.auraDefense=bonus.defense*scale(u)*k
      h.auraRegen=bonus.regen*k
      h.guardian=u
    }else{
      h.auraSpeed=bonus.speed*k
      h.auraMana=bonus.mana*k
    }
  }
}

// An entrance burst has its own per-recipient cooldown. Neither the
// animation nor its cooldown controls stat eligibility or the HUD badge.
function setEntry(h,aura,t){
  if(aura===h.sharedAura)return
  h.sharedAura=aura
  h.sharedAuraAt=null
  if(aura&&!(h.auraReady>t+1e-8)){
    h.sharedAuraAt=t
    h.auraReady=t+30
  }
}

export function auraRecipients(g,u){
  let count=0
  for(const h of g.heroes)if(h.hp&&h!==u&&h.auraSource===u)count++
  return count
}

export function roamTick(g,dt){
  const t=g.time
  for(const side of g.roaming){
    let owner=roamOwner(side)
    if(side.drops.length)owner=collectGold(g,side,owner)
    // Resolve walking pickups and expiry first. Bring one oldest remaining
    // drop into pickup range. Missed pulses never bank a second collection.
    if(t+1e-8>=side.retrieveAt){
      side.retrieveAt+=retrieveInterval*(1+Math.floor((t+1e-8-side.retrieveAt)/retrieveInterval))
      if(owner?.hp&&owner.roam.tier===3&&side.drops.length&&collectCoin(g,owner,side.drops[0],true)){
        side.drops.shift()
        owner=roamOwner(side)
      }
    }
    if(side.drops.length&&teamPickups(side)>=roamCap(3))side.drops.length=0
    if(!owner)continue
    // Re-rank after each payment, including when stepping over several
    // deadlines. Spending gold on equipment does not lower a hero's rank.
    while(t+1e-8>=side.incomeAt){
      const reward=owner.roam.income
      roamRecipient(g,owner).gold+=reward
      awardXP(g,owner,reward)
      side.incomeAt+=3
      owner=roamOwner(side)
    }
  }
  for(const h of g.heroes){
    if(h.auraLife!==h.life){
      h.auraLife=h.life
      h.auraSource=null
      setEntry(h,null,t)
    }
    h.guardian=null
    h.roamClock=t
    h.auraDefense=h.auraSpeed=h.auraRegen=h.auraMana=0
    if(h.rescueUntil<=t)h.rescue=0
    if(h.rallyUntil>t)h.rallyRate=ramp(h,t)
    if(h.nextStar!=null||h.link||h.mirror||h.rallyEnd>t)ongoing(g,h)
  }
  for(const side of g.roaming){
    const owner=roamOwner(side)
    if(owner?.hp&&owner.roam?.aura)auraField(g,owner)
    else side.aura=null
  }
  for(const h of g.heroes){
    if(!h.auraDefense&&!h.auraSpeed)h.auraSource=null
    if(!h.hp||h.roam?.aura||!g.roaming[h.team].aura)setEntry(h,null,t)
    if(!h.hp)continue
    if(h.auraRegen)restore(g,h,h.max*h.auraRegen*dt/5,h.guardian,false)
    if(h.auraSpeed)h.mana=Math.min(h.maxMana,h.mana+h.auraMana*dt/5)
  }
}
