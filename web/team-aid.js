import {wildfireFactor,spearHeal} from './ying-stats.js'
import {passiveInterval,passivePulses} from './song-timing.js'
import {springRecovery,insideFountain} from './fountain.js'
import {skillCost} from './skill-mana.js'
import {pitPenalty} from './river-attacks.js'
import {monsterThreats} from './monster-threats.js'
import {crimsonPulse} from './crimson.js'
import {stormThreat} from './storm-forecast.js'
import {firstlightDuration} from './firstlight.js'
import {mirrorContacts} from './mirror-contacts.js'
import {capeFrame,capeContact} from './cape-contacts.js'
import {takeoffTick,landing} from './lu-bu.js'
import {thunderBoltArrival,pendingLegacy} from './thunder-contacts.js'
import {strafeThreats} from './strafe-danger.js'
import {arrowThreats} from './piercing-danger.js'
import {boltHits,visibleBolt,volleySpeed,homingMotion,homingArrival,retimeVolley} from './homing-arrival.js'
import {iceArmorGrant,iceArmorDuration,iceArmorCooldown,slingMark,slingBurst} from './contact-control.js'
import {canUseCommon,commonSkills,frozenBonus,healAmount} from './common.js'
import {curtainReady,darkCurtain,punisher} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {canUseRoam,roamRange,mirrorDamage,rescueDuration,rescueShield} from './roaming.js'
import {roamAid} from './roam-aid.js'
import {dist,shieldTotal,recoveryRate,applyImperil} from './kits.js'
import {controlLock} from './control.js'
import {motionBlocksSkill} from './skill-buffer.js'
import {fluxCovers,fluxRate,fluxDuration} from './sun-bin.js'
import {lanes} from './lane-routes.js'
import {adjustedDamage} from './strikes.js'
import {towerPenalty} from './structures.js'
import {iceCapacity,chill} from './zhaojun.js'
import {earthShield,earthInterval,gainSpinStack,hammerPulseAt,spinDuration,spinPulses,spinShield} from './wuyan.js'
import {armorBlock} from './kaizer.js'
import {spiritContact,spiritTick,spiritReduction} from './lian-po.js'
import {bootScale} from './boots.js'
import {bloodPayment,equipmentThreats} from './defensive-actives.js'
import {defenseMultiplier} from './mitigation.js'
import {veilBeforeHit,veilCooldown,guardianHit} from './defense-items.js'
import {incomingHealing} from './recovery.js'
import {itemFlow} from './item-healing.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {shieldDelay,stormCapacity,stormDamage} from './awakening.js'
import {bladeRecovery} from './movement.js'
import {pendingHymn,hymnCooldown,hymnHeal} from './cai-yan.js'
import {furyDamage,furyDuration} from './dian-wei.js'
import {vanguardHeal} from './arthur.js'
import {nextRegenAt} from './regeneration.js'
import {healthRegen} from './progression.js'
import {manaShield,manaShieldReady} from './magic-items.js'
import {clearSlows,slowFromVanguard} from './traits.js'
import {swingThreat,pendingMelee,hasPendingMelee} from './melee-threats.js'
import {horizon,skillThreats,echoThreat} from './skill-threats.js'
import {staffShield,recallTick,shroudGuardEnd} from './wukong.js'
import {repeatFlame,burningLimit,burningDuration} from './angela.js'
import {captivate,repeatHeart} from './daji.js'
import {rocketBonus,slowOrdnance} from './luban.js'

// Resolve the committed hits in match order, including simultaneous volleys.
// Nothing here advances a cooldown, consumes a shield or rolls an item proc.
export function incomingHits(g,h,includeWave=false,flightOnly=false){
  const t=g.time
  let hits,walk,volley,variableSpeed
  const takeoff=takeoffTick(h,t),land=h.halberd&&h.halberd.start+landing
  const eligible=at=>at<=t+horizon+1e-8&&!(h.untargetableUntil>at)&&!(h.invulnerable>at)&&
    (at<takeoff||at+1e-8>=land)
  function add(hit){
    if(eligible(hit.at))
      (hits??=[]).push(hit)
  }
  // A first impact can slow a sprint before later shots land. Keep
  // each arrow in registration order until we can recheck the volley.
  function deferBolt(hit){
    volley??=new Set()
    hits??=[]
    volley.add(hit)
    hits.push(hit)
  }
  // The attached dagger resolves before the dash on its expiry tick.
  // It needs no new target lock and does not consume a spell block.
  const mark=h.dagger
  if(!flightOnly){
    if(mark?.base>0&&!mark.owner.retired&&mark.until<=t+horizon+1e-8&&
       !g.concealed(mark.owner,h.team)){
      const at=impactTime(t,mark.until-t)
      if(!(h.invulnerable>at||h.immune>at))
        hits=[{at,u:mark.owner,slot:1,power:mark.base,source:mark,dagger:mark,requiresContact:true}]
    }
    if(g.warnings.length||g.pulseFields.length)equipmentThreats(g,h,add)
    // Roaming contacts resolve before the projectile pass and hero movement.
    for(const u of g.heroes)if(u.mirror)mirrorContacts(g,u,h,t+horizon,add)
    pendingMelee(g,h,add)
    skillThreats(g,h,add)
  }else if(h.nimbus){
    // Sample melee contacts along the ride, including sweeps aimed
    // at a nearby unit. Other ground checks still use the boarding point.
    pendingMelee(g,h,add)
    // Keep spell blocks in the timeline for subsequent waves.
    const hidden={has:e=>g.concealed(e,h.team)}
    if(g.feathers?.length)for(const [p,at] of arrowThreats(g,h,null,hidden,true))
      add({at,u:p.u,power:p.damage,magic:true,slot:p.seen?null:2,spell:!p.seen,shot:p,source:p})
    if(g.strafes?.length)strafeThreats(g,h,add)
  }
  for(const s of g.shots){
    const u=s.u
    if(s.meleeAt!=null){
      if(!flightOnly||h.nimbus)swingThreat(g,h,s,add)
      continue
    }
    if(flightOnly&&s.v!==h)continue
    if(s.v!==h&&(!s.thunder||!s.legacy||g.concealed(s.v,h.team)))continue
    if(s.life!==s.v.life||s.done||s.launch||u.retired||u.team===h.team)continue
    // Match.tick drops a lost lock before advancing the flight, even
    // if the target will be vulnerable again by the expected arrival.
    if(s.v.untargetableUntil>impactTime(t,0))continue
    if(u.kind!=='tower'&&u.kind!=='base'&&u.kind!=='fountain'&&!visibleBolt(g,h,s,includeWave))continue
    // Defensive items and the health strip must use the same contact
    // tick, even when steering swaps the order of two incoming shots.
    if(s.v===h)walk??=homingMotion(g,h)
    const at=s.v===h?homingArrival(s,t,h,s.flyAt,walk):thunderBoltArrival(g,s)
    // A tracking bolt lost on takeoff cannot reconnect on landing.
    if(s.v.halberd&&at>=takeoffTick(s.v,t))continue
    const retime=s.v===h&&walk&&g.shots.length>1&&(variableSpeed??=volleySpeed(g,h))
    if(!retime&&s.expires<at-1e-8)continue
    if(s.v!==h){
      const arc=echoThreat(g,h,s,at)
      if(arc)add(arc)
    }else boltHits(s,at,retime?deferBolt:add)
  }
  for(const u of g.heroes)if(u.thunderWindup?.legacy){
    const link=pendingLegacy(g,u,h)
    if(!link)continue
    if(link.v===h)boltHits(link,link.at,add)
    else if(!flightOnly){
      const arc=echoThreat(g,h,link,link.at)
      if(arc)add(arc)
    }
  }
  if(volley){
    retimeVolley(g,h,volley)
    hits=hits.filter(hit=>!volley.has(hit)||eligible(hit.at)&&!(hit.source.expires<hit.at-1e-8))
    if(!hits.length)hits=undefined
  }
  // A Cape pulse follows released shots, including a tie with a bolt.
  if(!flightOnly)for(const u of g.heroes)if(u.capeAt!=null){
    const f=capeFrame(g,u,h,horizon)
    if(capeContact(g,h,f))add({u,source:u,at:f.at,power:f.power,attackPoint:f.center,magic:true,
      secondary:true,item:'Conflagration',imperil:1331})
  }
  const pulse=crimsonPulse(h,t,t+horizon)
  if(pulse)(hits??=[]).push(pulse)
  // Storm strikes in hero order after every projectile and Cape pulse.
  // It follows the rider during Nimbus, including the final walking step.
  for(const u of g.heroes)if(u.team!==h.team&&u.stormUntil>t){
    const hit=stormThreat(g,u,h,horizon)
    if(hit)add(hit)
  }
  if(includeWave)monsterThreats(g,h,horizon,add)
  // The next hit from Gao spends Sling's mark before damage. A skill
  // and a basic swing can overlap, so choose by contact time.
  if(mark&&!mark.triggered&&hits){
    // Blocking the first cut of Split can still leave the shadow
    // outside Shroud's brief invulnerability. Only a landed hit stuns.
    let shroud=h.shroud,guard=0
    for(const hit of hits.slice().sort((a,b)=>a.at-b.at)){
      if(hit.at<guard||hit.requiresContact&&!hit.pure&&h.immune>hit.at)continue
      if(hit.spell&&shroud>hit.at){
        shroud=0
        guard=shroudGuardEnd(hit.at)
        continue
      }
      const weapon=hit.melee||hit.spell&&(hit.slot===0||hit.slot===2)
      if(weapon&&!hit.secondary&&hit.power>0&&!(h.immune>hit.at)&&slingMark(hit.u,h,hit.at)){
        hit.stun=true
        break
      }
    }
  }
  return hits
}

// Only use hits visible to the recipient. Recovery survives control
// alone, but even a fully shielded damaging hit ends its remaining pulses.
export function utilityThreats(g,p,until=Infinity){
  if(!p.hp||g.winner!==null||g.replay||p.teleportGuards||g.practice?.guard.has(p))return
  // Only include threats that follow the ride. A ground check at
  // the boarding point can be stale by impact.
  if(p.nimbus&&!p.burn&&!g.shots.some(s=>s.v===p&&!s.done)&&!hasPendingMelee(g,p)&&
    !g.feathers?.some(f=>!f.hand&&f.u.team!==p.team)&&!g.strafes?.length&&
    !g.heroes.some(u=>u.team!==p.team&&u.stormUntil>g.time)&&
    !(g.falcon?.impact&&!g.falcon.impact.hit)&&
    !g.camps?.some(u=>u.monsterStrike)&&!g.bosses?.some(u=>u.monsterStrike||u.impact&&!u.impact.hit||u.retaliation&&!u.retaliation.hit))return
  const hits=incomingHits(g,p,true,!!p.nimbus)?.filter(hit=>hit.at<=until+1e-8)
  if(!hits?.length)return
  let risk
  for(const {hit,blocked,controlImmune} of projectIncoming(g,p,hits)){
    if(blocked)continue
    const damage=hit.power>0&&(hit.magic||hit.pure||!(p.immune>hit.at))
    const control=(hit.stun||hit.silence)&&!controlImmune&&!(p.indomitable>hit.at)
    if(!risk&&(damage||control)){
      risk={recall:hit.at}
      if(hit.gust)risk.gust=true
    }
    if(damage){
      risk.recovery=hit.at
      return risk
    }
  }
  return risk
}

// Save long team cooldowns for lethal minion or monster attacks.
// Include earlier contacts when deciding whether a shield or heal
// can prevent the KO.
function aidHits(g,h,capacity,heal){
  const hits=incomingHits(g,h,true)
  if(!hits?.some(hit=>hit.u.kind==='minion'||hit.u.buff))return {hits}
  const end=projectIncoming(g,h,hits).at(-1)
  if(end?.hp===0&&!curtainReady(h,end.hit.at)&&!sanctuaryReady(h,end.hit.at)){
    // The manual preview still needs to show an unsavable hit. For a
    // cast recommendation, try the available aid before spending either.
    if(!capacity&&!heal)return {hits}
    function attempt(hp,shield){
      const rescue=shield?[shield,g.time+rescueDuration]:undefined
      return simulateHits(g,h,hits,hp,h,{events:[],rescue,viewer:h.team})
    }
    const protectedHit=capacity&&attempt(h.hp,capacity)
    if(protectedHit?.health>0)return {hits}
    if(heal){
      const hp=Math.min(h.max,h.hp+healAmount(h)*recoveryRate(h,g.time))
      if(attempt(hp).health>0)return {hits,preferHeal:true}
      // Rescue must carry the ally past the next impact pass before
      // this same bot gets a second decision to cast Heal.
      if(protectedHit?.last>g.time+1/tickRate+1e-8&&attempt(hp,capacity).health>0)return {hits}
    }
  }
  const other=hits.filter(hit=>hit.u.kind!=='minion'&&!hit.u.buff)
  return {hits:other.length?other:undefined}
}

export function incomingFire(g,h,capacity,heal,fluxCaster){
  const {hits,preferHeal}=capacity||heal?aidHits(g,h,capacity,heal):{hits:incomingHits(g,h)}
  if(!hits)return {damage:0,hpLoss:0,health:h.hp,remaining:h.hp+shieldTotal(h,g.time),last:g.time}
  const fire=simulateHits(g,h,hits,h.hp,h,{fluxAt:advanceTime(g.time,fluxDuration)})
  if(fluxCaster)fire.flux=fluxProjection(g,fluxCaster,h,g.time,hits)
  if(preferHeal)fire.preferHeal=true
  return fire
}

// A first hit can trigger a heal before the next shot. Track the rolling
// loss window privately and spend only HP damage, never a shield payment.
function projectedItems(h,t,hits){
  const guardian=h.defenseItems?.has(1347)
  if(hits.length<2||!guardian&&!h.weapons?.has(11210)&&!hits.some(hit=>hit.imperil))return itemFlow(h,t)
  const u=Object.create(h)
  if(guardian)u.guardHits=h.guardHits?.slice()
  let flow=itemFlow(u,t)
  return {
    get next(){return flow?.next??Infinity},
    apply(hp){return flow.apply(hp)},
    impair(at,item){applyImperil(u,at,item)},
    hit(at,hp,lost,attacker,secondary){
      const guard=u.guardHeal,weapon=u.punisherHeal
      u.hp=hp
      if(guardian)guardianHit(u,at,lost)
      punisher(u,at)
      if(!secondary&&attacker?.weapons?.has(11210))applyImperil(u,at,11210)
      if(guard===u.guardHeal&&weapon===u.punisherHeal)return
      // Keep the contact tick for an older heal. Newly triggered
      // recovery pays only for time elapsed after this hit.
      const first=impactTime(t,at-t)
      flow=itemFlow(u,advanceTime(first,-1/tickRate))
    }
  }
}

// Movement happens after spring recovery. Sample the pre-walk point
// at each due pulse, retaining the original 250 ms phase on a 30 Hz clock.
function activeSpring(g,h){
  if(!h.springPulseAt||h.recall||h.nimbus||!insideFountain(h,h.team))return
  const motion=homingMotion(g,h)
  const body={team:h.team,springPulseAt:h.springPulseAt}
  return {
    next:impactTime(g.time,h.springPulseAt-g.time),
    apply(hp,maximum){
      const p=motion?motion(this.next):h
      body.x=p.x;body.y=p.y;body.hp=hp;body.max=maximum
      springRecovery(body,this.next,1/tickRate)
      this.next=body.springPulseAt?impactTime(this.next,body.springPulseAt-this.next):Infinity
      return body.hp
    }
  }
}

// Queued heals precede projectile impacts. Regeneration and equipment
// heals follow them. Advance clocks even at full HP to avoid reusing a pulse.
function passiveHeals(v,t,convert,includeRegen,hymn,healing,items,platform){
  let regen=includeRegen?nextRegenAt(t):Infinity
  let holy=includeRegen&&v.hero.id===166?Math.max(t+1/tickRate,v.vanguardAt??2):Infinity
  let spirit=v.hero.id===105?advanceTime(t,1/tickRate):Infinity
  let blade=includeRegen&&v.hero.id===193?advanceTime(t,1/tickRate):Infinity
  return (hp,at,unit=v,afterTurn=false)=>{
    if(!Number.isFinite(at))return hp
    while(true){
      const next=Math.min(regen,holy,blade,spirit,platform?.next??Infinity,items?.next??Infinity,hymn?.next??Infinity,healing?.next??Infinity)
      const queued=next===hymn?.next||next===healing?.next
      if(queued||afterTurn?next>at+1e-8:next>=at-1e-8)break
      if(convert)hp=convert(hp,next)
      if(next===healing?.next&&(next!==hymn?.next||healing.order<hymn.order)){
        hp=healing.apply(hp,unit)
      }else if(queued){
        hp=Math.min(v.max,hp+hymnHeal(v)*recoveryRate(unit,next,hp))
        hymn.next=--hymn.left?advanceTime(next,passiveInterval):Infinity
      }else if(next===items?.next)hp=items.apply(hp)
      else if(next===spirit&&spirit<regen){
        const amount=spiritTick(unit,next,1/tickRate)
        if(amount)hp=Math.min(unit.max,hp+amount*recoveryRate(unit,next,hp))
        spirit=advanceTime(next,1/tickRate)
      }else if(next===blade){
        // Armor expires before the passive heal, after shots on this tick.
        if(unit.armorHealth&&next>=unit.armorUntil){
          unit.max-=unit.armorHealth
          unit.armorHealth=0
          hp=Math.min(hp,unit.max)
        }
        const fraction=bladeRecovery(unit,next,1/tickRate)
        if(fraction&&hp<unit.max)hp=Math.min(unit.max,hp+unit.max*fraction*recoveryRate(unit,next,hp))
        blade=advanceTime(next,1/tickRate)
      }else if(next===platform?.next&&next<regen)hp=platform.apply(hp,unit.max)
      else if(regen<=holy){
        if(hp<unit.max)hp+=healthRegen(unit)*recoveryRate(unit,regen,hp)
        regen+=5
      }else{
        if(hp<v.max)hp+=vanguardHeal(unit,holy)*recoveryRate(unit,holy,hp)
        holy+=2
      }
    }
    return Math.min(unit.max,hp)
  }
}

// Aimed damage labels need post-contact HP as well as damage alone.
// Advance regeneration and Blood Fury in their actual order even if a
// heal falls between two contacts of the same cast.
export function projectCast(g,h,hits){
  const events=[]
  const result=simulateHits(g,h,hits,h.hp,h,{events})
  if(events.some(event=>event.cleansed))result.cleansed=true
  return result
}

// A held cast may follow an earlier spell. Keep the HP cost of each
// contact separate while spending the same shields across the sequence.
export function projectSequence(g,h,hits,protection=h,viewer){
  const events=[]
  simulateHits(g,h,hits,h.hp,protection,{events,viewer})
  return events
}

// Repeated spells can still finish the target after Dark Curtain.
// Keep the save private and let later hits spend the remaining shields.
export function projectSpellSequence(g,h,hits,viewer){
  const events=[],save=Object.create(h)
  const result=simulateHits(g,h,hits,h.hp,h,{events,viewer,save})
  return {...result,events,curtainUntil:save.curtainReady!==h.curtainReady?save.curtainUntil:0}
}

// A defender sees its own healer even when the attacker is the player
// and the healer is hidden from the player's aim preview.
export function projectIncoming(g,h,hits,protection=h){
  return projectSequence(g,h,hits,protection,h.team)
}

export function projectHits(g,h,hits,startHP=h.hp,protection=h){
  return simulateHits(g,h,hits,startHP,protection)
}

// Preview the extra layer in its actual position in the damage order.
// Preserve target identity for homing shots and linked healing.
export function rescueForecast(g,h,capacity){
  if(h.teleportGuards||g.practice?.guard.has(h))return
  const {hits}=aidHits(g,h)
  if(!hits)return
  const rescue=[capacity,g.time+rescueDuration]
  const after=simulateHits(g,h,hits,h.hp,h,{events:[],rescue,viewer:h.team})
  const absorbed=capacity-rescue[0]
  if(!(absorbed>0))return
  const lethal=after.health<=0
  const before=lethal?after:simulateHits(g,h,hits,h.hp,h,{events:[],viewer:h.team})
  const backup=curtainReady(h,before.last)||sanctuaryReady(h,before.last)
  return {absorbed,lethal:lethal&&!backup,saves:!lethal&&!before.health&&!backup}
}

// Impact and an attached Sling resolve in the opening pass, before
// Hurricane Hammer. Other early contacts carry their phase from the sweep.
const beforeHammer=hit=>!!(hit.beforeHammer||hit.dagger||hit.item==='Impact')
const pastTurn=(hit,end)=>hit.at>end||hit.at===end&&hit.afterTurn

function simulateHits(g,h,hits,startHP,protection,{events,rescue,viewer,fluxAt,save,fluxStart}={}){
  const t=g.time
  // A shield expiring between two shots can absorb the first but not the
  // second. Spend local copies in the same order as Match.hurt.
  const blood=h.bloodConversion&&{...h.bloodConversion}
  const fury=[h.furyShield,h.bloodUntil]
  // Conversion runs before attacks. It lowers the target's real HP for
  // missing-health damage but never contributes to the attacker's damage.
  function convert(hp,at){
    const payment=bloodPayment(blood,at,hp)
    fury[0]+=payment.shield
    return hp-payment.cost
  }
  const hammer=h.hurricane&&{...h.hurricane}
  const spinEnd=hammer&&impactTime(t,hammer.start+spinDuration-t)
  hits.sort((a,b)=>a.at-b.at||Number(!!a.afterTurn)-Number(!!b.afterTurn)||
    (hammer?beforeHammer(b)-beforeHammer(a):0))
  const until=fluxStart!=null?fluxAt:hits.at(-1)?.at
  viewer??=events&&g.player&&hits.some(hit=>hit.u===g.player)?g.player.team:h.team
  const shield=[h.shield,h.hero.id===117?Infinity:h.shieldUntil]
  const healing=until>t&&incomingHealing(g,h,viewer,until,shield,fluxStart)
  const hymn=h.hero.id===184&&{ready:h.hymnReady||0,next:Infinity,...pendingHymn(h,t)}
  const items=projectedItems(h,t,hits)
  const platform=until>t&&activeSpring(g,h)
  const heal=(h.hero.id===105||events||items||hymn||healing||platform)&&
    passiveHeals(h,t,blood&&convert,!!events,hymn,healing,items,platform)
  const mana=[h.manaShield,h.manaShieldUntil]
  const iceBarrier=[h.iceBarrier,h.iceUntil]
  const light=[h.lightShield,h.lightUntil]
  const storm=[h.stormShield,h.stormUntil]
  let refill=h.refreshStorm?impactTime(t,h.refreshStorm-t):Infinity
  const layers=[
    storm,rescue??[h.rescue,h.rescueUntil],light,
    fury,iceBarrier,mana,shield
  ]
  // Passive shields refresh after projectile impacts on each tick.
  // An earlier hit restarts Zhaojun's out-of-combat timer.
  const ice=h.hero.id===152,earth=h.hero.id===117
  let refresh=ice||earth?impactTime(t,((ice?h.combatUntil:h.earth)??t)-t):Infinity
  let spin=h.spinBarrier||0,iceReady=h.iceReady,indomitable=protection.indomitable
  let hp=startHP,maximum=h.max,damage=0,hpLoss=0,veil=h.veil||0,veilReady=h.veilReady||0,last=t
  let burning=h.burning,burningUntil=h.burningUntil,shroud=h.shroud,guard=0,groups,furyUntil
  let fluxLoss=0
  let holyMark=h.holyMark
  const blade=events&&h.hero.id===193
  const spirit=h.hero.id===105
  let defender=spirit||healing||blade||events&&protection!==h?Object.create(protection):h
  let cleansed,chills
  function grantIce(at){
    const barrier=iceArmorGrant(h,at,iceReady)
    if(!barrier)return
    iceBarrier[0]=barrier
    iceBarrier[1]=advanceTime(at,iceArmorDuration)
    iceReady=advanceTime(at,iceArmorCooldown)
  }
  function apply(hit,power,magic=hit.magic,secondary=hit.secondary,pure=hit.pure){
    const {u,at}=hit
    let amount=power
    if(!pure){
      if(!magic&&protection.immune>at)return
      // A dash can cross a protection boundary before its first hit.
      // Keep the real attacker for marks and count it once at contact.
      const scene=at===t?g:{time:at,paths:g.paths,defenses:g.defenses,heroes:g.heroes}
      amount=adjustedDamage(scene,u,defender,power,hp,hit.tempest,hit.attackPoint)+frozenBonus(u,defender,at)
      if(!hit.structure)amount*=1-towerPenalty(scene,u,undefined,hit.attackPoint)
      if(h.boots===1421&&!magic)amount*=1-.06*bootScale(h)
      if(h.armorUntil>at)amount=Math.max(0,amount-armorBlock(h))
      if(!hit.structure)amount*=defenseMultiplier(u,defender,at,magic,secondary)
      if(h.hero.id===105)amount*=1-spiritReduction(defender)
      if(magic&&(veil||h.defenseItems)){
        if(at>=veilReady&&h.defenseItems?.has(1335)){
          veil=veilBeforeHit(h,at)
          veilReady=advanceTime(at,veilCooldown)
        }
        const absorbed=Math.min(veil,amount)
        amount-=absorbed
        veil-=absorbed
      }
    }
    // The burn applies Imperil even if a shield absorbs all its damage.
    if(hit.imperil){
      if(defender===h)defender=Object.create(h)
      applyImperil(defender,at,hit.imperil)
      items?.impair?.(at,hit.imperil)
    }
    if(blade||spirit)defender.combatUntil=advanceTime(at,5)
    // Storm refills after shots on its tick. A contact restarts the
    // timer even when another shield absorbs all of the damage.
    if(h.stormUntil>at){
      if(pastTurn(hit,refill))storm[0]=stormCapacity(h,refill)
      refill=advanceTime(at,shieldDelay)
    }
    if(!amount){
      if(healing)healing.interrupt(u,0,at)
      return
    }
    if(ice)refresh=Infinity
    last=at
    damage+=amount
    for(const layer of layers){
      // Match.hurt spends the current generic shield until the unit
      // update actually clears it, including casts on its expiry tick.
      if(!layer[0]||!(layer[1]>at||at===t&&layer===layers.at(-1)))continue
      const absorbed=Math.min(amount,layer[0])
      if(ice&&layer===layers.at(-1)&&!magic&&!pure&&absorbed>0)chills=true
      if(spin&&layer===layers.at(-1))spin=Math.max(0,spin-absorbed)
      layer[0]-=absorbed
      // Breaking Angela's beam shield ends only its own immunity.
      if(!layer[0]&&h.hero.id===142&&layer===layers.at(-1)&&indomitable===h.shieldUntil)
        indomitable=Math.max(protection.preBeamImmunity||0,protection.purifyUntil||0)
      amount-=absorbed
      if(amount<=0)break
    }
    if(save&&amount>=hp&&curtainReady(save,at)){
      darkCurtain(save,at)
      guard=save.curtainUntil
      amount=Math.max(0,hp-1)
    }
    if(healing)healing.interrupt(u,amount,at)
    hp-=amount
    if(amount>0&&hp>0){
      items?.hit?.(at,hp,amount,u,secondary)
      // The private defender carries new healing penalties into later
      // queued heals, including Time Flux on its expiration tick.
      if((healing||fluxAt)&&!secondary){
        const attack=hit.melee||hit.source?.handX!=null||hit.source?.yuBolt
        const item=u.weapons?.has(11210)?11210:(attack||hit.spell)&&u.magicItems?.has(12211)?12211:0
        if(item){
          if(defender===h)defender=Object.create(h)
          applyImperil(defender,at,item)
        }
      }
    }
    if(hymn&&amount>0&&hp>0&&at>=hymn.ready){
      hymn.ready=advanceTime(at,hymnCooldown)
      hymn.order=Infinity
      hymn.next=advanceTime(at,passiveInterval)
      hymn.left=passivePulses
    }
    // Shark Cannon and enhanced attacks can trigger Mana Shield on
    // the initial impact and spend it on bonus damage in the same tick.
    if(amount>0&&hp>0&&manaShieldReady(defender,at)){
      if(defender===h)defender=Object.create(h)
      defender.hp=hp
      if(manaShield(defender,at)){
        mana[0]=defender.manaShield
        mana[1]=defender.manaShieldUntil
        clearSlows(defender)
        defender.frozen=defender.stun=0
        cleansed=true
      }
    }
  }
  // Activating Redemption cancels the caster's own recall. Casting on
  // another hero leaves that hero's channel intact until contact.
  let recall=rescue&&h===g.player?0:recallTick(defender,t),spring
  const lock=events&&hits[hits.length-1]?.meteorLock
  for(const hit of hits){
    const {shot,at}=hit
    if(events){
      if(recall>t&&recall<at-1e-8){
        // A selected meteor follows its target to spawn. A fan or a
        // placed whirlwind at the old position can no longer connect.
        if(lock==null||recall<lock-1e-8){
          events.push({hit,blocked:'Recall'})
          break
        }
        if(!spring){
          const returned=impactTime(t,recall-t)
          spring={...h.spawn,team:h.team,max:maximum,springPulseAt:returned}
          defender=Object.assign(Object.create(defender),h.spawn)
        }
      }
      if(spring){
        if(hit.meteorLock==null&&hit.source?.kind!=='meteor')continue
        // The queue lands before healing on the contact tick. Account
        // for the immediate spring pulse and completed intervals only.
        spring.hp=hp
        springRecovery(spring,advanceTime(at,-1/tickRate),at-t)
        hp=spring.hp
      }
    }
    if(heal&&hp>0)hp=heal(hp,at,defender,hit.afterTurn)
    if(blood&&hp>0)hp=convert(hp,at)
    // A guaranteed recovery between two contacts uses its own tick,
    // without consuming a spell guard or counting as another strike.
    if(hit.spiritContact){
      spiritContact(defender,at)
      continue
    }
    if(hit.rimHeal){
      hp=Math.min(maximum,hp+hit.rimHeal*recoveryRate(defender,at,hp))
      continue
    }
    // A defense alert still needs HP at an immune arrival. Advance
    // heals up to that tick without spending a shield or breaking Recall.
    if(hit.prevented){
      events?.push({hit,hp,blocked:'Immune'})
      continue
    }
    // On-hit recovery precedes the queued Spikemail return. Spend it
    // separately on each contact so a later hit cannot save an earlier KO.
    // Only grant Firstlight once its triggering attack has connected.
    // A closer secondary arrow may already have returned damage.
    const grant=hit.counterShield
    if(grant&&!(light[1]>grant.at&&light[0]>grant.amount)){
      light[0]=grant.amount
      light[1]=advanceTime(grant.at,firstlightDuration)
    }
    if(hit.counterHeal)hp=Math.min(maximum,hp+hit.counterHeal*recoveryRate(h,at,hp))
    if(hit.thrusts)for(const thrust of hit.thrusts){
      const amount=spearHeal(h,thrust.pass,hp)
      hp=Math.min(maximum,hp+amount*recoveryRate(h,thrust.at,hp))
    }
    if(hit.counterGrowth){
      maximum+=hit.counterGrowth
      hp+=hit.counterGrowth
    }
    if(events&&(at<guard||h.invulnerable>at||!hit.dagger&&!hit.crimson&&h.untargetableUntil>at)){
      events.push({hit,blocked:'Immune'})
      continue
    }
    // The final turn protects through the shot pass. Only the unused
    // spin portion drops after that tick, leaving the earth layer intact.
    const spinning=hammer&&!pastTurn(hit,spinEnd)
    if(hammer&&spin&&!spinning){
      shield[0]-=spin
      spin=0
    }
    if(pastTurn(hit,refresh)){
      shield[0]=ice?iceCapacity(h):earthShield(h)+spin
      shield[1]=Infinity
      // A delayed cast can cross multiple Earth refills. Preserve the
      // shot-before-refresh order on each boundary, even across gaps.
      if(earth){
        const cycles=Math.floor((at-refresh)/earthInterval)
        refresh=advanceTime(refresh,cycles*earthInterval)
        if(pastTurn(hit,refresh))refresh=advanceTime(refresh,earthInterval)
      }else refresh=Infinity
    }
    if(spinning&&at>t){
      const cutoff=beforeHammer(hit)?at-1/tickRate:at
      while(hammer.count<spinPulses&&cutoff+1e-8>=hammerPulseAt(hammer,hammer.count)){
        if(!gainSpinStack(hammer))continue
        const stack=spinShield(h)
        spin+=stack
        shield[0]+=stack
      }
    }
    if(at<guard||hit.requiresContact&&!hit.pure&&protection.immune>at)continue
    if(hit.spell&&shroud>at){
      if(events)events.push({hit,blocked:'Shroud'})
      shroud=0
      guard=shroudGuardEnd(at)
      layers[layers.length-1]=[staffShield(h),Infinity]
      continue
    }
    let power=hit.dagger?slingBurst(hit.dagger,maximum,hp):hit.power
    if(hit.mirror)power=mirrorDamage(hp)
    if(hit.crimson)power+=frozenBonus(hit.u,defender,at)
    if(hit.storm)power=stormDamage(defender)+frozenBonus(hit.u,defender,at)
    if(hit.wildfire)power*=wildfireFactor(hp,h.max)
    if(shot?.struck){
      groups??=new Set()
      if(shot.struck.has(h)||groups.has(shot.struck))power*=shot.reduction?repeatHeart:repeatFlame
      groups.add(shot.struck)
    }
    if(shot?.burn){
      if(!(burningUntil>at))burning=0
      power+=burning*shot.burn
      burning=Math.min(burningLimit,burning+1)
      burningUntil=advanceTime(at,burningDuration)
    }
    // A river slam checks for launch only after the hit has landed.
    let resistsStun=indomitable>at
    if(hit.stun&&!hit.pit&&!resistsStun)grantIce(at)
    if(hit.item==='Impact'&&!resistsStun){
      if(defender===h)defender=Object.create(h)
      defender.frozen=Math.max(defender.frozen||0,advanceTime(at,hit.freeze))
    }
    const beforeHP=hp,missing=h.max-hp
    const before=damage
    cleansed=chills=false
    if(power>0)apply(hit,power)
    if(hit.pit&&hp>0&&damage>before){
      if(hit.u.dark){
        if(defender===h)defender=Object.create(h)
        pitPenalty(defender,hit.u,hit.source,at)
      }
      resistsStun=indomitable>at
      if(hit.stun&&!resistsStun)grantIce(at)
    }
    // A blocked leap never starts Fury. The stomp can already be
    // committed while the axe is still waiting for first contact.
    if(hit.grantsFury){
      furyUntil??=new Map()
      furyUntil.set(hit.u,advanceTime(at,furyDuration))
    }
    // Whirl and Excalibur already include separate hits for live marks.
    // A charge that lands during the forecast can add or refresh one
    // before a later scan. A swing blocked by Winds never applies it.
    if(hp>0&&hit.u.hero?.id===166){
      const marked=holyMark?.owner===hit.u&&holyMark.until>at
      if(hit.melee&&damage>before){
        if(marked)apply(hit,.01*h.max,true,true)
        if(hit.source?.valiant)holyMark={owner:hit.u,until:at+5}
      }else if(hit.spell&&power>0&&marked&&!(h.holyMark?.owner===hit.u&&h.holyMark.until>at)){
        apply(hit,.01*h.max,true,true)
      }
    }
    if(hp>0&&damage>before){
      if((hit.melee||hit.spell)&&!hit.secondary&&!hit.pure&&(hit.u.fury>at||furyUntil?.get(hit.u)>at))
        apply(hit,furyDamage(h),false,false,true)
    }
    if(shot?.kind==='rocket'&&missing>0&&hp>0)apply(hit,rocketBonus(shot.rank,missing),true,true)
    if(shot?.reduction){
      if(defender===h)defender=Object.create(h)
      captivate(defender,at,shot.reduction)
    }
    const loss=Math.max(0,beforeHP)-Math.max(0,hp)
    hpLoss+=loss
    // A queued cast runs after this tick's impacts. Earlier hits still
    // spend shields, change healing modifiers and can be lethal.
    if(fluxStart!=null&&at>fluxStart&&at<fluxAt)fluxLoss+=loss
    if(events){
      recall=0
      const event={hit,damage:damage-before,hpLoss:beforeHP-Math.max(0,hp),hp:Math.max(0,hp)}
      if(chills)event.chills=true
      if(hit.silence||hit.slowAfterDamage?indomitable>at:hit.stun&&resistsStun)event.controlImmune=true
      events.push(event)
      if(hp<=0)break
      if(cleansed){
        event.cleansed=true
        event.freeze=0
        continue
      }
      // Holy Vanguard samples slows after impacts on the same tick.
      if(hit.u?.vanguard&&h.hero.id===166&&!(indomitable>at||protection.immune>at)){
        if(defender===h)defender=Object.create(h)
        slowFromVanguard(defender,at)
      }
      if(hit.ordnance&&h.hero.id===166&&!event.controlImmune){
        if(defender===h)defender=Object.create(h)
        slowOrdnance({time:at},defender,hit.ordnance,hit.rank)
      }
      // Freeze only amplifies later impacts.
      if(hit.chill&&h.hero.id===166){
        if(defender===h)defender=Object.create(h)
        chill(hit.u,defender,at)
      }
      if(hit.freeze&&!resistsStun){
        if(defender===h)defender=Object.create(h)
        event.freeze=hit.freeze
        defender.frozen=Math.max(defender.frozen||0,advanceTime(at,hit.freeze))
      }
    }
  }
  // A surviving shield counts toward effective HP but never toward
  // Time Flux. A lethal forecast cannot be undone by a delayed heal.
  const health=Math.max(0,hp)
  for(const [value,until] of layers)if(value&&until>last)hp+=value
  const result={damage,hpLoss,health,remaining:hp,last}
  if(fluxStart!=null){
    // Earlier queued heals can take the last missing HP on this tick.
    // Passive regeneration on the same tick follows the Flux grant.
    const atGrant=health&&heal(health,fluxAt,defender)
    result.fluxLoss=fluxLoss
    result.fluxRoom=defender.max-atGrant
    result.fluxRecoveryRate=recoveryRate(defender,fluxAt,atGrant)
  }else if(fluxAt)result.fluxRecoveryRate=recoveryRate(defender,fluxAt,health)
  return result
}

function underAttack(g,h){
  const t=g.time
  if(g.defenses.some(d=>d.team!==h.team&&d.hp&&d.focus===h&&!(d.stun>t)&&dist(d,h)<=d.range))return true
  return h.lastFight>t-2&&g.heroes.some(e=>e.team!==h.team&&e.hp&&
    dist(e,h)<=Math.max(7,e.range+2)&&!g.concealed(e,h.team))
}

function fluxReady(g,u){
  const t=g.time
  return u.hero.id===118&&u.ranks[1]>0&&u.cd[1]<=t&&u.mana>=skillCost(u,1)&&
    !(u.flux?.until>t||u.beam>t||controlLock(u,t,'skill')||motionBlocksSkill(u,1,t))
}

// The caller checks range at activation. Resolve lethal saves privately
// so the immediate Heal and Rescue decisions keep their own urgency.
export function fluxProjection(g,u,h,start,hits=incomingHits(g,h)){
  if(!hits?.length||!u.ranks[1]||h.teleportGuards||g.practice?.guard.has(h))return
  const events=[]
  const {health,remaining,fluxLoss,fluxRoom,fluxRecoveryRate}=simulateHits(g,h,hits,h.hp,h,{
    events,viewer:h.team,save:Object.create(h),fluxStart:start,fluxAt:advanceTime(start,fluxDuration)
  })
  if(!health&&events.at(-1)?.hit.at<=start)return {fallen:true}
  const amount=health?Math.min(fluxRoom,fluxLoss*fluxRate(u.ranks[1]-1)*fluxRecoveryRate):0
  return {remaining,loss:fluxLoss/h.max,recovery:Math.round(amount)}
}

export function fluxEstimate(g,u,h,fire){
  if(!fluxCovers(u,h))return 0
  return (fire?.flux??fluxProjection(g,u,h,g.time))?.recovery??0
}

// Speed can help someone escape melee pressure even before the next
// attack is launched. Do not credit the hit that already landed.
export function pursuer(g,h){
  const e=h.lastAttacker
  if(!e?.hp||h.invulnerable>g.time||h.hp>=h.max*.65&&!h.retreat||g.concealed(e,h.team))return
  if(dist(e,h)<=Math.max(5,e.range+1.5)&&h.attackers.get(e)?.some(hit=>
    hit.kind==='damage'&&hit.at>g.time-1))return e
}

// Recommend a single cast and its most endangered beneficiary. These skills
// still cover the whole area. Re-evaluate after any ally has intervened.
export function teamAid(g,u){
  if(g.replay||!u.hp||u.recall||u.teleport||g.portal.channel?.u===u||g.winner!==null)return
  const heal=u.common==='heal'&&canUseCommon(g,u)
  const rescue=u.roam?.skill?.name==='Rescue'&&canUseRoam(g,u)
  const flux=fluxReady(g,u)
  if(!heal&&!rescue&&!flux)return roamAid(g,u)
  let best,wounded=0,group,self,rewind,speed
  let affected=0
  for(const h of g.heroes){
    if(h.team!==u.team||!h.hp||h.untargetableUntil>g.time||h.teleportGuards||g.practice?.guard.has(h))continue
    const d=dist(u,h)
    const shield=rescue&&d<=roamRange,restore=heal&&d<=commonSkills.heal.radius&&h.hp<h.max
    const cover=flux&&fluxCovers(u,h)&&!(h.flux?.until>g.time)
    if(!shield&&!restore&&!cover||dist(h,lanes[1][8*u.team])<8)continue
    const fire=incomingFire(g,h,shield&&rescueShield(u),restore,cover&&u)
    const {damage,remaining,last}=fire
    const fraction=remaining/h.max
    if(cover&&(fire.flux?.remaining??remaining)>0){
      const {loss,recovery}=fire.flux??{}
      if(recovery&&loss>=.04){
        affected++
        if(!rewind||loss>rewind.loss)rewind={skill:'Time Flux',target:h,fraction:fire.flux.remaining/h.max,loss,
          incoming:true,recovery}
      }else if(!h.recall&&remaining<=h.hp&&(!speed||fraction<speed.fraction)&&pursuer(g,h)){
        speed={skill:'Time Flux',target:h,fraction,incoming:false}
      }
    }
    if(!restore&&!shield||fraction>=.7||!damage&&h.invulnerable>g.time)continue
    // Don't spend a second long cooldown on the same rescue unless
    // a committed projectile can still kill the recipient.
    if(remaining>0&&(h.healSpeed>g.time||h.rescue>0&&h.rescueUntil>last))continue
    const pressure=!!damage||underAttack(g,h)
    if(!pressure){
      if(h===u&&restore&&fraction<.4)self={skill:'Heal',target:u,fraction,incoming:false}
      continue
    }
    const skill=shield&&!fire.preferHeal&&fraction<.55?'Rescue':restore&&fraction<.4?'Heal':null
    if(skill){
      if(!best||fraction<best.fraction)best={skill,target:h,fraction,incoming:!!damage}
    }else if(restore){
      wounded++
      if(!group||fraction<group.fraction)group={skill:'Heal',target:h,fraction,incoming:!!damage}
    }
  }
  if(best||wounded>=2)return best??group
  if(rewind&&(rewind.loss>=.08||affected>=2))return rewind
  return self??speed??roamAid(g,u)
}
