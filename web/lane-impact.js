import {fork} from './unit.js'
import {attackBoundary} from './attack-limits.js'
import {burnTick,crimsonHit} from './crimson.js'
import {attackScene} from './attack-landing.js'
import {pendingTremor} from './tremor-farm.js'
import {activeMagma} from './magma-farm.js'
import {jungleShareEnd,jungleDamageEnd} from './farming.js'
import {guardEnd} from './jungle-guard.js'
import {spearFarm} from './spear-farm.js'
import {strikeReach} from './lane-strike.js'
import {slingBurst} from './contact-control.js'
import {frozenBonus} from './common.js'
import {stridePositions} from './stride.js'
import {flightPositions,staffWindup,advanceExecutes} from './wukong.js'
import {piercing} from './attack-contacts.js'
import {hasWeaponEffects} from './weapons.js'
import {attackHits} from './counter-contacts.js'
import {lanePunch,laneSwing} from './lane-swings.js'
import {cleaveTime} from './dian-motion.js'
import {pendingBlades,bladeContacts} from './kaizer-farm.js'
import {isolatedMultiplier} from './kaizer.js'
import {followContact} from './kaizer-motion.js'
import {chargeContact} from './arthur-timing.js'
import {releasedSlows,directShot,hasLaneItems,queuedItem,releasedItems,releasedWeapon,waveFlight} from './lane-projectiles.js'
import {attackBuffer,attackTapWindow,attackRate,basicDeadline,basicReady} from './attack-speed.js'
import {rangedTiming,rangedImpact,icicles,yuImpact} from './ranged.js'
import {structure} from './melee-area.js'
import {meleeTiming,swingInReach} from './melee.js'
import {marchPreview} from './march-preview.js'
import {tapPosition} from './attack-reach.js'
import {steerBefore} from './ground-danger.js'
import {featherImpact} from './garuda.js'
import {pendingLaneSpells,laneSpellContacts} from './lane-spells.js'
import {fallingMeteor} from './meteor-contacts.js'
import {captivate} from './daji.js'
import {thunderImpact} from './devara.js'
import {slamContact} from './liu-shan.js'
import {fireDelay} from './ying-timing.js'
import {spearCount,spearContact,spearHits} from './ying.js'
import {iciclesReady} from './zhaojun.js'
import {barrageReady,barrageRounds,strafeImpact,rocketBonus} from './luban.js'
import {adjustedDamage,lastHitDamage,forecastDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'

// Single contacts with a known impact time, including Valiant Charge.
export function impactDelay(u,m,t,d){
  const id=u.hero.id
  if(id===129&&u.empowered>t)return cleaveTime
  if(id===193&&u.empowered>t)return followContact
  if(id===166&&u.charge>t)return chargeContact
  if(id===167&&u.empowered>t)return staffWindup
  if(u.empowered>t||id===112&&barrageReady(u,t)||
    id===152&&iciclesReady(u,t)||id===174&&u.nextBolt>t&&!structure(m))return
  if(id===114&&u.slam>t)return slamContact
  const rate=attackRate(u,t)
  if(id===537)return thunderImpact(u,m,t,rate,d).delay
  if(id===538&&spearCount(u,t))return spearCount(u,t)===3?fireDelay(rate,d):undefined
  if(!u.hero.ranged)return (u.hammer>t&&!structure(m)?meleeTiming.hammer:meleeTiming[id]).contact/(1000*rate)
  if(id===174)return yuImpact('basic',rangedTiming[174].recovery/(1000*rate),d)
  if(id===110)return featherImpact(rate,d)
  return rangedImpact(id,rate,d)
}

const ticks=seconds=>Math.max(1,Math.ceil(seconds*tickRate-1e-8))

// Queued strikes and hero motion resolve before the shot list. A newly
// fired projectile joins the list behind the tower and minion shots.
export function laneContacts(g,u,m,d,t=g.time){
  const id=u.hero.id
  if(id===537){
    const {melee,delay}=thunderImpact(u,m,t,attackRate(u,t),d)
    return {early:melee,at:[ticks(delay)]}
  }
  if(id===538&&spearCount(u,t)){
    const n=spearCount(u,t),rate=attackRate(u,t)
    if(n===3)return {early:true,at:[ticks(fireDelay(rate,d))]}
    return {early:true,at:Array.from({length:spearHits[n]},(_,i)=>ticks(spearContact(n,i)/rate))}
  }
  if(id===112&&barrageReady(u,t)){
    const rate=attackRate(u,t)
    return {early:true,at:Array.from({length:barrageRounds(g,u)},(_,i)=>ticks(strafeImpact(rate,i,d)))}
  }
  if(id===152&&iciclesReady(u,t)){
    const rate=attackRate(u,t)
    return {early:false,at:icicles.map(at=>ticks(rangedImpact(id,rate,d,at)))}
  }
  if(id===174&&u.nextBolt>t&&!structure(m)){
    const duration=rangedTiming[id].recovery/(1000*attackRate(u,t))
    return {early:false,at:[
      ticks(yuImpact('left',duration,d)),
      ticks(yuImpact('right',duration,d))
    ]}
  }
  const delay=impactDelay(u,m,t,d)
  if(delay==null)return
  return {early:id===110||id===114&&u.slam>t,at:[ticks(delay)]}
}

// Match.tick resolves each list in this order. Older shots win ties.
const motion=0,mech=.5,hammer=.75,halberd=.875,queue=1,fan=2,wave=3,judgment=4,feather=5,fire=6,daji=7,note=8,timeShot=9,strafe=10,rocket=11,ordnance=12,oak=13,sunArrow=14,homing=15,crimson=homing+2.5
const spellOrder={star:-2,sling:-1,strike:motion,excalibur:motion,ram:motion,advance:motion,blaze:motion,mech,hammer,halberd,tail:queue,split:queue,echo:queue,wind:queue,fuse:queue,sun:queue,pulse:queue,beam:queue,fan,wave,judgment,feather,volley:feather,burst:feather,fire,daji,note,timeShot,strafe,rocket,ordnance,oak,sunArrow,homing,cleave:homing+1,cape:homing+2,storm:homing+3}
function phase(u,contacts){
  if(!contacts.early)return homing
  switch(u.hero.id){
    case 114:return mech
    case 538:return queue
    case 110:return feather
    case 112:return strafe
    default:return motion
  }
}

// Ying shares her critical meter across the group. Piercing shots
// need the same contact order when another unit can spend an item.
function sharedStrike(u,t){
  return u.hero.id===538&&spearCount(u,t)||piercing(u,t)&&
    (u.reign>t||hasWeaponEffects(u)||u.defenseItems?.has(1534)||u.magicItems?.has(1234))
}

function laneDamage(g,u,m,hp,options){
  if(options?.hits){
    const hit=forecastDamage(g,m,u,hp,options)
    // The isolation bonus applies only to the sword. Replay the item
    // effects at the new HP so Siege Breaker can cross its threshold.
    if(u.hero.id===193&&hp>hit.damage&&options.hits.some(h=>h.part==='basic'&&h.groupDrain)){
      const hits=options.hits.map(h=>h.part==='basic'?{...h,power:h.power*isolatedMultiplier}:h)
      if(hp<=forecastDamage(g,m,u,hp,{hits,defender:options.defender}).damage)hit.needsIsolation=true
    }
    return hit
  }
  if(sharedStrike(u,g.time)&&hp>0){
    let scene=g
    if(options?.delay){
      scene=Object.create(g)
      scene.time=advanceTime(g.time,options.delay/tickRate)
    }
    if(sharedStrike(u,scene.time)){
      const {targets}=attackHits(scene,u,m,dist(u,m),target=>target===m)
      const hits=targets.get(m)
      if(hits)return forecastDamage(g,m,u,hp,{...options,hits})
    }
  }
  return forecastDamage(g,m,u,hp,options)
}

// Resolve incoming damage in contact order. Siege Breaker checks HP on
// each shaft, including when our own previous strike crossed half health.
function project(g,u,m,at,shots,delay,windup=g,hits){
  // Only mitigation uses the local copy. Target selection and effects
  // such as Kaizer's isolation must still recognize the original unit.
  const defender=shots.some(s=>s.spell||s.freezeEnd)?fork(m):m
  let index=0,spent
  const ownItems=shots.some(s=>s.pool&&s.a===u)?{}:undefined
  function incoming(i,hp,boltAt){
    let total=0
    while(index<shots.length){
      // Reign fires in the next queue pass. A committed melee or spell
      // can beat it there, while a homing shot on that tick comes later.
      const next=shots[index]
      if(boltAt!=null?next.time>boltAt||next.time===boltAt&&next.order>queue:next.tick>at[i]+delay)break
      const {a,power,scale,tempest,magic,time,spell,point,advance,pure,freezeEnd,mark,rocketRank,roll,pool,wildfire}=shots[index++]
      if(pool&&a===u){
        if(ownItems[pool])continue
        ownItems[pool]=true
      }
      if(pure){
        total+=power+(next.order===crimson?frozenBonus(a,defender,time):0)
        continue
      }
      // Check the live 15% threshold after earlier allied fire and any
      // previous hits in our own burst. Executions bypass armor.
      if(advance){
        if(advanceExecutes(m,hp-total))return hp
        if(m.immune>time)continue
      }
      // A dagger may detonate between shafts. Include earlier allied
      // and player damage in the missing-health term at this contact.
      const missing=m.max-(hp-total)
      const amount=mark?slingBurst(mark,m.max,Math.max(0,hp-total)):wildfire?wildfire(hp-total):power
      const factor=magic?defenseMultiplier(a,defender,time,true):scale
      const adjusted=adjustedDamage({time,paths:g.paths},a,m,amount,hp-total,tempest,point)
      total+=(adjusted+frozenBonus(a,defender,time))*factor
      if(roll&&total<hp)releasedWeapon(a,m,time,roll,spent??=new Set(),(power,magic,tempest)=>{
        if(total>=hp||!magic&&m.immune>time)return
        const extra=adjustedDamage({time,paths:g.paths},a,m,power,hp-total,tempest)
        total+=(extra+frozenBonus(a,defender,time))*defenseMultiplier(a,defender,time,magic,true)
      })
      // Both parts land together. The bonus reads HP from before the
      // physical hit, including any earlier shafts of our own attack.
      if(rocketRank!=null&&missing>0&&total<hp){
        const extra=adjustedDamage({time,paths:g.paths},a,m,rocketBonus(rocketRank,missing),hp-total,undefined,point)
        total+=(extra+frozenBonus(a,defender,time))*defenseMultiplier(a,defender,time,true,true)
      }
      if(freezeEnd)defender.frozen=freezeEnd
      if(spell)captivate(defender,time,spell.reduction)
    }
    return total
  }
  const hp=m.hp-incoming(0,m.hp)
  return laneDamage(windup,u,m,hp,{between:incoming,defender,at,delay,hits,spent:ownItems})
}

const trackedSwing=s=>s.meleeAt!=null&&s.u.hero!=null
const movingCast=(a,team)=>a.team===team&&(a.thunderWindup?.melee||a.tempestDash?.shot)

// A moving target can shift an otherwise uncontested shot across a
// reward or damage boundary. Only trace the full two-second chase if
// the clock could change the result.
function timedFlight(u,m,t){
  const near=end=>end>t&&end<=t+2
  return near(guardEnd)||near(jungleShareEnd)||u.jungle&&near(jungleDamageEnd)||u.roam||
    near(u.rageUntil)||near(u.weakenedUntil)||near(u.fearlessUntil)||near(u.pitWeakness)||
    near(u.tempestUntil)||near(u.master?.until)||near(u.excaliburUntil)||near(u.excaliburReady)||
    near(u.blowReady)||near(u.frostbiteReady)||near(m.captivated)||near(m.frozen)
}

// A basic can replace the owner on the pulse tick itself. Reuse the
// live refresh rule and consume only the detached timer. A burn already
// attached to a soldier needs no new lock, even after its source dies.
function burnContacts(g,m,team,refreshes,record){
  if(m.teleportGuards||g.practice?.guard.has(m))return
  const body=fork(m)
  body.burn=m.burn?.owner.team===team?{...m.burn}:null
  const scene={time:g.time,hurt(a,v,power){
    if(!a.retired)record(a,Math.round((scene.time-g.time)*tickRate),crimson,power,{pure:true})
  }}
  function through(limit){
    while(body.burn){
      const n=Math.max(0,Math.ceil((body.burn.next-g.time)*tickRate-1e-8))
      if(n>limit)return
      scene.time=advanceTime(g.time,n/tickRate)
      burnTick(scene,body)
    }
  }
  if(refreshes)for(const {a,n} of refreshes.sort((x,y)=>x.n-y.n||x.order-y.order||x.seq-y.seq)){
    through(n-1)
    crimsonHit(a,body,advanceTime(g.time,n/tickRate))
  }
  through(Infinity)
}

const waitTicks=6
// Bots decide during the current tick. The HUD predicts a press sampled
// on the next tick, after any incoming shots and the remaining cooldown.
export function laneForecast(g,u,m,d,start=0,previews,lead){
  let windup=g
  if(start){
    windup=Object.create(g)
    windup.time=advanceTime(g.time,start/tickRate)
    windup.tickStart=windup.time-1/tickRate
  }
  let contacts,shots,sword,flight,triggers,refreshes
  const spear=lead!=null&&start<=tickRate&&u===g.player&&u.hero.id===538&&spearCount(u,windup.time)
  if(spear&&m.lane!=null&&(m.speed>0||m.squad||m.vanguard||g.input.move.x||g.input.move.y||lead&&g.input.flick)){
    const prediction=spearFarm(g,u,m,start,lead)
    if(prediction){
      const {hits,point}=prediction
      const at=hits.filter(h=>h.part==='basic').map(h=>ticks(h.at-windup.time))
      contacts={early:true,hits,at,point}
      if(!at.length)return result({hp:m.hp,damage:0})
    }
  }
  function result({hp,damage,needsIsolation,finish}){
    const hit={hp,damage,wait:false}
    if(hp<=0)return hit
    if(lead===1&&finish!=null)hit.finish=finish
    if(flight?.reach&&hp<=damage)hit.reach=flight.reach
    else if(sword?.inside)hit.reach=needsIsolation?{inside:true,needsIsolation}:{inside:true}
    else if(sword?.escape&&hp<=damage)hit.reach=sword
    else if(spear&&contacts?.hits){
      if(hp<=damage)hit.reach={inside:true}
      else if(contacts.at.length<spearHits[spear]&&hp<=forecastDamage(windup,m,u,hp).damage)
        hit.reach={escape:contacts.point}
    }
    // Releasing the stick must save the killing blow, including the
    // new swing direction, other soldiers and earlier allied shots.
    if((needsIsolation||hit.reach?.escape)&&(g.input.move.x||g.input.move.y||lead&&g.input.flick)){
      const still=Object.create(g)
      still.input={...g.input,move:{x:0,y:0},flick:null}
      const stopped=laneForecast(still,u,m,d,start,undefined,lead)
      hit.reach.stop=!stopped.reach?.escape&&stopped.hp>0&&stopped.hp<=stopped.damage
    }
    return hit
  }
  function record(a,n,order,power,{magic=false,secondary=false,tempest,spell,point,advance,pure,freezeEnd,mark,rocketRank,roll,pool,wildfire,basic,seq=0}={}){
    contacts??=laneContacts(windup,u,m,d)
    if(!contacts)return
    // Dashes and punches resolve in hero order, as do the Mechs.
    // A slam precedes the same hero's spin pulse on a tied tick.
    const own=phase(u,contacts)
    const samePass=order===own&&(order===mech||order===motion&&(a.excalibur||a.lightningDash||a.sweepDash&&(a.hero?.id===105||a.hero?.id===167)))
    const laterHero=samePass&&g.heroes.indexOf(a)>=g.heroes.indexOf(u===g.player?g.livePlayer??u:u)
    const tick=n+Number(order>own||laterHero)-start
    if(tick>contacts.at.at(-1)+(start?0:waitTicks)+(u.reign>windup.time?1:0))return
    const at=advanceTime(g.time,n/tickRate)
    // A dagger already attached to this life needs no new target lock.
    if(m.invulnerable>at||!mark&&order!==crimson&&m.untargetableUntil>at||rocketRank==null&&!magic&&!advance&&!pure&&m.immune>at)return
    if(basic&&!secondary&&a.crimson>at&&power>0)(refreshes??=[]).push({a,n,order,seq})
    // Daji may change magic resistance between contacts.
    let scale=1
    if(rocketRank!=null&&m.immune>at)scale=0
    else if(a.kind==='tower')scale=towerHitScale(m)
    else if(a.kind!=='base'&&!magic&&!pure)scale=defenseMultiplier(a,m,at,false,secondary)
    shots??=[]
    shots.push({tick,n,order,seq,a,power,scale,tempest,magic,time:at,spell,point,advance,pure,freezeEnd,mark,rocketRank,roll,pool,wildfire})
    return true
  }
  function swing(s,seq){
    laneSwing(g,m,s,hit=>record(s.u,ticks(hit.at-g.time),homing,hit.power,{
      seq,basic:true,point:hit.attackPoint,pure:hit.pure,secondary:hit.secondary
    }),previews)
  }
  if(lead!=null&&start<=tickRate&&u===g.player&&m.lane!=null&&
     (rangedTiming[u.hero.id]&&(start>lead||timedFlight(u,m,windup.time)||g.queue.some(job=>activeMagma(job,u.team))||pendingTremor(g,u.team))||
      g.shots.some(s=>s.v===m&&!s.done&&s.life===m.life&&s.u.team===u.team&&!s.u.retired))){
    contacts??=laneContacts(windup,u,m,d)
    if(contacts){
      flight=waveFlight(g,m,lead,start,contacts)
      if(flight)contacts.at=flight.at
    }
  }
  for(const [seq,s] of g.shots.entries()){
    const a=s.u
    if(s.done||s.life!==s.v.life||a.team!==u.team||a.retired)continue
    if(trackedSwing(s)){
      swing(s,seq)
      continue
    }
    if(s.v!==m||s.thunder)continue
    directShot(g,s,(n,power,options)=>{
      if(record(a,n,homing,power,{...options,seq,basic:a.hero})&&!options.secondary&&a.hero&&hasLaneItems(a))
        (triggers??=[]).push({a,n,seq})
    },flight?.arrival)
  }
  if(triggers){
    const owners=new Map()
    for(const {a,n,seq} of triggers.sort((x,y)=>x.n-y.n||x.seq-y.seq)){
      releasedItems(a,m,advanceTime(g.time,n/tickRate),owners,hit=>
        record(a,n+1,queue,hit.power,{...hit,seq}))
    }
  }
  for(const job of g.queue){
    const item=queuedItem(job,u.team)
    if(item?.target===m&&!m.teleportGuards&&!g.practice?.guard.has(m))
      record(job.u,1,queue,item.power,{magic:item.magic,secondary:true})
    // Only the fall is committed. Later searches can still choose a hero.
    const meteor=job.fn.meteor
    if(meteor?.target===m&&job.u.team===u.team&&fallingMeteor(meteor,g.time)&&!m.teleportGuards)
      record(job.u,ticks(job.at-g.time),queue,meteor.power,{magic:true,point:job.u})
  }
  if(pendingLaneSpells(g,u.team,m)){
    contacts??=laneContacts(windup,u,m,d)
    if(contacts){
      const limit=start+contacts.at.at(-1)+(start?0:waitTicks)+(u.reign>windup.time?1:0)
      const hits=laneSpellContacts(g,u.team,limit,previews).get(m)
      if(hits)for(const hit of hits)
        record(hit.a,hit.tick,spellOrder[hit.kind],hit.power,hit)
    }
  }
  if(!m.teleportGuards&&!g.practice?.guard.has(m)){
    for(const a of g.heroes){
      if(!movingCast(a,u.team)||!a.hp||a.retired||g.concealed(m,u.team))continue
      // Devara punches before queued fields and released missiles.
      if(a.thunderWindup?.melee){
        lanePunch(g,m,a,hit=>record(a,ticks(hit.at-g.time),motion,hit.power,{...hit,basic:!hit.magic}),previews)
        continue
      }
      // Blade Tempest appends its committed follow-up to the shot list
      // on the landing tick, behind strikes already in flight.
      if(a.tempestDash?.shot){
        const dash=a.tempestDash
        if(dash.life===a.life&&a.action==='Spell2_1')swing(dash.shot)
        continue
      }
    }
  }
  if(pendingBlades(g,u.team)){
    contacts??=laneContacts(windup,u,m,d)
    if(contacts){
      const end=start+contacts.at.at(-1)
      let fallen
      bladeContacts(g,u.team,end+(start?0:waitTicks),(a,e,n,cut,power,point,killed)=>{
        if(e===m)record(a,n,cut?queue:motion,power,{point})
        else if(killed&&n<=end&&u.hero.id===193)(fallen??=new Set()).add(e)
      },previews)
      if(fallen){
        // Melee isolation is decided at contact, after both blade phases.
        if(windup===g)windup=Object.create(g)
        windup.enemies=(...args)=>g.enemies(...args).filter(e=>!fallen.has(e))
      }
    }
  }
  // Resolve Kaizer's isolated strike after blade bounces and earlier
  // projectiles have removed any soldiers that would share the swing.
  if(u.hero.id===193&&u===g.player&&lead!=null){
    sword=minionReach(g,m,lead,start,previews)
    if(sword?.inside){
      const {origin,point:aim,copies}=sword
      const actor=origin===u?u:Object.assign(fork(u),origin)
      const clock=Object.assign(Object.create(windup),{player:actor,concealed:g.concealed.bind(g)})
      clock.enemies=(...args)=>windup.enemies(...args).filter(e=>copies.get(e)?.hp!==0)
      const heroPoint=flightPositions(g,g.settings.leadAim&&stridePositions(g,u))
      const point=(e,at)=>e.hero?heroPoint(e,at):copies.get(e)??e
      const {targets}=attackHits(clock,actor,m,dist(origin,aim),e=>e===m,{point,aim,clock:g})
      contacts??=laneContacts(windup,u,m,d)
      contacts.hits=targets.get(m)??[]
    }
  }
  if(m.burn||refreshes)burnContacts(g,m,u.team,refreshes,record)
  if(!shots){
    // Buffs, defenses and the early jungle penalties can all expire
    // between windup and a contact, even with no other shots in play.
    contacts??=laneContacts(windup,u,m,d)
    return result(laneDamage(windup,u,m,m.hp,contacts))
  }
  shots.sort((a,b)=>a.n-b.n||a.order-b.order||a.seq-b.seq)
  const {at}=contacts
  const forecast=project(g,u,m,at,shots,0,windup,contacts.hits)
  if(start||contacts.hits)return result(forecast)
  const {hp,damage}=forecast
  if(at.length===1){
    // Don't ask a bot to slip a single strike between two impacts.
    if(hp<=damage||shots.at(-1).tick<=at[0])return {hp,damage,wait:false}
    const next=project(g,u,m,at,shots,waitTicks)
    return {hp,damage,wait:next.hp>0&&next.hp<=next.damage}
  }
  // A delay only changes the outcome when a shot crosses a contact.
  // Recheck on the next tick so an interrupted windup releases the wait.
  if(hp>damage||hp===0&&damage>0)for(const shot of shots)for(const hit of at){
    const delay=shot.tick-hit
    if(delay<=0||delay>waitTicks)continue
    const next=project(g,u,m,at,shots,delay)
    if(next.hp>0&&next.hp<=next.damage)return {hp,damage,wait:true}
  }
  return {hp,damage,wait:false}
}

export const isolationHint='Needs isolation'
export const leavingRange='Minion leaving range'
const checkReach=(u,m,mayMove=false)=>m.kind==='minion'&&m.lane!=null&&meleeTiming[u.hero.id]&&
  (m.speed>0||m.squad||m.vanguard||u.hero.id===538||u.hero.id===193||mayMove)

// A reserved tap needs normal reach up to windup. After that the weapon
// gets the same grace distance as meleeReady. Contact resolves before
// troops walk on the final tick. Dashes and special attacks have their
// own movement and hit rules.
export function minionReach(g,m,lead,start,previews){
  const u=g.player
  if(!checkReach(u,m,g.judgments.length)||start>tickRate||u.chargeDash||u.sweepDash)return
  const at=advanceTime(g.time,start/tickRate)
  if(u.hero.id===538&&spearCount(u,at))return
  const end=start+ticks(impactDelay(u,m,at,dist(u,m)))
  // A blast resolves before the player's next movement sample and
  // even before a melee hit due on that same tick.
  let pushes
  if(g.judgments.length){
    for(const [target,hits] of laneSpellContacts(g,u.team,end,previews)){
      if(target!==m&&u.hero.id!==193)continue
      for(const {tick,landing} of hits)if(landing?.x!=null&&tick<=end)
        (pushes??=[]).push({target,tick,landing})
    }
  }
  if(!pushes&&!checkReach(u,m))return
  if(u.charge>at||u.slam>at||u.empowered>at||u.hero.id===193){
    const {move,flick}=g.input
    const steer=!!(move.x||move.y||lead&&flick)
    const hit=strikeReach(g,m,lead,start,at,end,pushes,steer)
    if(u.hero.id!==193&&hit?.escape&&steer&&strikeReach(g,m,lead,start,at,end,pushes,false)?.inside)hit.stop=true
    return hit
  }
  const scene=marchPreview(g,[m],u.team,end-lead),body=scene.copies.get(m)
  if(!body)return
  const slow=releasedSlows(g,m,body,u.team)
  function move(i){
    if(i>=lead)scene.step(i)
    if(pushes)for(const hit of pushes)if(hit.tick===i+1)Object.assign(body,hit.landing)
    slow?.(advanceTime(g.time,(i+1)/tickRate))
  }
  if(lead)move(0)
  const path=lead?[{x:body.x,y:body.y}]:[]
  for(let i=lead;i<start;i++){
    move(i)
    path.push({x:body.x,y:body.y})
  }
  const origin=tapPosition(g,m,at,lead,path)
  const reach=g.attackReach(u,at)
  const inside=path.every(v=>dist(u,v)<=attackBoundary(reach))
  if(!origin&&!inside)return {escape:{x:body.x,y:body.y}}
  for(let i=start;i<end;i++)move(i)
  const swing={reach}
  if(origin){
    // Ying keeps walking during her ordinary thrust. Count held input
    // after the windup step, never repeat a released flick.
    const steer=u.hero.id===538&&(g.input.move.x||g.input.move.y)
    const contact=steer?steerBefore(g,Object.assign(fork(u),{x:origin.x,y:origin.y}),advanceTime(g.time,end/tickRate),at):origin
    if(swingInReach(swing,contact,body))return {inside:true}
  }
  return {escape:{x:body.x,y:body.y},stop:inside&&swingInReach(swing,u,body)&&!!(g.input.move.x||g.input.move.y)}
}

// A queued staff or sword dash locks its endpoint when the attack
// starts. Keep the arrow and the Last Hit warning on the same march.
export function laneDashGuide(g,guide){
  if(g.player.tempestDash?.cast||g.player.sweepDash?.attackPose)g=attackScene(g)
  const {player:u,time:t}=g
  if(guide?.target?.kind!=='minion'||!basicReady(u,t+attackTapWindow))return guide
  const start=ticks(basicDeadline(u)-t)
  if(!(u.empowered>advanceTime(t,start/tickRate)))return
  const hit=minionReach(g,guide.target,1,start)
  if(hit?.escape)return
  return hit?.landing?{...guide,origin:hit.origin,landing:hit.landing}:guide
}

// Predict the next tick for the HUD. An attack sampled during playerActions
// can start now. Both can reserve a swing in the final 150 ms of recovery.
function tapForecast(g,m,lead,previews){
  const u=g.player,deadline=basicDeadline(u)
  // During the final second the HUD can count down to a different
  // soldier. Live input still waits for the actual reservation window.
  const press=advanceTime(g.time,lead/tickRate)
  const recovery=!basicReady(u,press+attackBuffer)
  if(u.stun>press||recovery&&(lead!==1||deadline>g.time+1))return
  const d=dist(u,m)
  if(d>attackBoundary(g.attackReach()))return
  const start=deadline<=g.time+1e-8?lead:ticks(deadline-g.time)
  if(d>attackBoundary(g.attackReach(u,g.time+start/tickRate)))return {hp:m.hp,damage:0}
  const hit=laneForecast(g,u,m,d,start,previews,lead)
  if(recovery)hit.recovery=true
  if(!hit.reach&&hit.hp>0&&hit.hp<=hit.damage)hit.reach=minionReach(g,m,lead,start,previews)
  return hit
}

// Both the health bar and the auxiliary button ask about a tap on the
// next tick. Reuse the answer only within a single draw. Actual attacks
// and bots run against the live shot list without a presentation cache.
function forecast(g,m,lead,previews){
  if(!previews)return tapForecast(g,m,lead)
  if(previews.has(m))return previews.get(m)
  const hit=tapForecast(g,m,lead,previews)
  previews.set(m,hit)
  return hit
}

export function lastHitHint(g,m,previews){
  const u=g.player
  if(!u.hp||m.kind!=='minion'||m.team===u.team||!m.hp||m.teleportGuards||m.immune>g.time||m.untargetableUntil>g.time)return false
  const hit=forecast(g,m,1,previews)
  if(hit){
    if(hit.reach?.escape||hit.hp<=0||hit.hp>hit.damage)return false
    if(!hit.recovery)return true
  }
  // A bolt can set up the countdown while the bar is still red.
  // Only whiten it early if the current HP is already low enough.
  if(sharedStrike(u,g.time))return m.hp<=laneDamage(g,u,m,m.hp).damage
  return m.hp<=lastHitDamage(g,m)
}

// Reconsider a minion lost to allied fire, movement or Teleport.
// Never chase a substitute or change manual aim.
export function survivingLastHit(g,chosen,r,lead,previews){
  const u=g.player
  const shared=u.hero.id===193||sharedStrike(u,g.time)
  if(!chosen.teleportGuards){
    if(!shared&&!chosen.burn&&!checkReach(u,chosen)&&
       !g.shots.some(s=>(s.v===chosen||trackedSwing(s))&&s.u.team===u.team&&!s.done)&&
       !g.queue.some(job=>job.u?.team===u.team&&(job.fn.meteor?.target===chosen||job.fn.laneItem?.target===chosen))&&
       !g.heroes.some(a=>movingCast(a,u.team))&&
       !pendingLaneSpells(g,u.team,chosen)&&!pendingBlades(g,u.team))return chosen
    const hit=forecast(g,chosen,lead,previews)
    if(!hit||hit.hp>0&&!hit.reach?.escape&&(!shared||hit.hp<=hit.damage))return chosen
  }
  let best,distance=Infinity
  for(const m of g.units){
    if(m===chosen||m.kind!=='minion'||m.team===u.team||!m.hp||m.teleportGuards||m.immune>g.time)continue
    if(best&&m.hp>best.hp)continue
    const d=dist(u,m)
    if(d>r||m.hp===best?.hp&&d>=distance||!g.canFocus(m))continue
    const next=forecast(g,m,lead,previews)
    if(next&&!next.reach?.escape&&next.hp>0&&next.hp<=next.damage){
      best=m
      distance=d
    }
  }
  return best||chosen
}
