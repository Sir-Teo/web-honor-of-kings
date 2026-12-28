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
export const roamRange=8,mirrorRange=12
export const roamAllies=(g,u)=>g.heroes.filter(h=>h.hp&&h.team===u.team&&dist(h,u)<=roamRange)
export const rescueDuration=4
export const rescueShield=u=>240*scale(u)+.1*u.max

export const rallyDuration=5,rallyRamp=2,rallyPeak=scale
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

// A hero can enter between pulses, even after the last damaging hit.
// Refreshing sight must neither restart the mark nor shorten another reveal.
function revealMirror(h,wave,t){
  if(t>=wave.end||h.mirrorRevealedUntil>=wave.end)return
  h.mirrorRevealedAt=t
  h.mirrorRevealedUntil=wave.end
  h.mirrorSource=wave.item
  h.revealed=Math.max(h.revealed||0,wave.end)
}

export const mirrorInterval=.5
function pulse(g,u){
  const wave=u.mirror
  for(const e of g.enemies(u,mirrorRange)){
    if(!e.hero||e.invulnerable>g.time)continue
    wave.hit=true
    revealMirror(e,wave,g.time)
    if(!(e.indomitable>g.time)){
      e.mirrorUntil=advanceTime(wave.next,mirrorInterval)
      e.mirrorRate=.25*scale(u)
    }
    g.hurt(u,e,e.hp*.03,true,false,true,'Roaming')
  }
  g.effect('ring',u,u,'#9eeaff',mirrorInterval,mirrorRange)
  wave.next=advanceTime(wave.next,mirrorInterval)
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
      u.mirror={next:t,end:advanceTime(t,2),hit:false,item:u.roam.id}
      pulse(g,u)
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
    if(u.hp&&t<wave.end)for(const h of g.heroes){
      if(h.team!==u.team&&h.hp&&dist(h,u)<=mirrorRange)revealMirror(h,wave,t)
    }
    while(u.hp&&wave.next<=t&&wave.next<wave.end)pulse(g,u)
    if(t>=wave.end||!u.hp){
      if(!wave.hit)g.roaming[u.team].ready-=75*.75
      u.mirror=null
    }
  }
  if(u.rallyEnd>t&&u.hp)grantRally(u,roamAllies(g,u),t)
}

// Only the strongest source of each aura applies. Rebuild from current
// positions so moving away or selling an item removes its effect.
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
    h.guardian=null
    h.roamClock=t
    h.auraDefense=h.auraSpeed=h.auraRegen=h.auraMana=0
    if(h.rescueUntil<=t)h.rescue=0
    if(h.rallyUntil>t)h.rallyRate=ramp(h,t)
    if(h.nextStar!=null||h.link||h.mirror||h.rallyEnd>t)ongoing(g,h)
  }
  for(const u of g.heroes){
    const gear=u.roam
    if(!gear)continue
    const top=gear.tier===3
    if(!u.hp||!gear.aura)continue
    for(const h of roamAllies(g,u)){
      const k=h===u?1:.5
      if(gear.aura==='Guardian'){
        h.auraDefense=Math.max(h.auraDefense,(top?65:36)*scale(u)*k)
        const regen=(top?.006:.004)*k
        if(regen>h.auraRegen){h.auraRegen=regen;h.guardian=u}
      }else{
        h.auraSpeed=Math.max(h.auraSpeed,(top?20:12)*k)
        h.auraMana=Math.max(h.auraMana,(top?15:10)*k)
      }
    }
  }
  for(const h of g.heroes){
    // Signal entry on the receiving ally. Re-entering too soon still
    // grants all stats, and remaining inside never retriggers the burst.
    const aura=!h.hp||h.roam?.aura?null:h.auraDefense?'Guardian':h.auraSpeed?'Agility':null
    if(aura!==h.sharedAura){
      h.sharedAura=aura
      h.sharedAuraAt=null
      if(aura&&!(h.auraReady>t+1e-8)){
        h.sharedAuraAt=t
        h.auraReady=t+30
      }
    }
    if(!h.hp)continue
    if(h.auraRegen)restore(g,h,h.max*h.auraRegen*dt/5,h.guardian,false)
    if(h.auraSpeed)h.mana=Math.min(h.maxMana,h.mana+h.auraMana*dt/5)
  }
}
