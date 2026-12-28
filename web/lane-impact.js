import {spearFarm} from './spear-farm.js'
import {chargeLanding,chargePoint,chargeTrack} from './arthur.js'
import {slingBurst} from './contact-control.js'
import {frozenBonus} from './common.js'
import {staffWindup,advanceExecutes,advanceFrames} from './wukong.js'
import {whirlContacts} from './whirl-contacts.js'
import {activeField,cudgelContact,nextScan,scanEnd} from './pulse-fields.js'
import {piercing} from './attack-contacts.js'
import {hasWeaponEffects} from './weapons.js'
import {attackHits} from './counter-contacts.js'
import {laneSwing} from './lane-swings.js'
import {dashContact} from './dash-contacts.js'
import {cleaveTime} from './dian-motion.js'
import {pendingBlades,bladeContacts} from './kaizer-farm.js'
import {followContact} from './kaizer-motion.js'
import {chargeContact} from './arthur-timing.js'
import {directShot} from './lane-projectiles.js'
import {attackBuffer,attackRate,basicDeadline,basicReady} from './attack-speed.js'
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
    id===152&&iciclesReady(u)||id===174&&u.nextBolt>t&&!structure(m))return
  if(id===114&&u.slam>t)return slamContact
  const rate=attackRate(u,t)
  if(id===537)return thunderImpact(u,m,t,rate,d).delay
  if(id===538&&spearCount(u,t))return spearCount(u,t)===3?fireDelay(rate,d):undefined
  if(u.hero.range<=4)return (u.hammer>t&&!structure(m)?meleeTiming.hammer:meleeTiming[id]).contact/(1000*rate)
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
  if(id===152&&iciclesReady(u)){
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
const motion=0,queue=1,fan=2,wave=3,judgment=4,feather=5,fire=6,daji=7,note=8,timeShot=9,strafe=10,rocket=11,ordnance=12,oak=13,sunArrow=14,homing=15
const spellOrder={sling:-1,strike:motion,tail:queue,split:queue,echo:queue,wind:queue,fuse:queue,sun:queue,pulse:queue,beam:queue,fan,wave,judgment,feather,volley:feather,burst:feather,fire,daji,note,timeShot,strafe,rocket,ordnance,oak,sunArrow,homing}
function phase(u,contacts){
  if(!contacts.early)return homing
  switch(u.hero.id){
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
    (hasWeaponEffects(u)||u.defenseItems?.has(1534)||u.magicItems?.has(1234))
}

function laneDamage(g,u,m,hp,options){
  if(options?.hits)return forecastDamage(g,m,u,hp,options)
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
  const defender=shots.some(s=>s.spell||s.freezeEnd)?Object.create(m):m
  let index=0
  function incoming(i,hp){
    let total=0
    while(index<shots.length&&shots[index].tick<=at[i]+delay){
      const {a,power,scale,tempest,magic,time,spell,point,advance,pure,freezeEnd,mark,rocketRank}=shots[index++]
      if(pure){total+=power;continue}
      // Check the live 15% threshold after earlier allied fire and any
      // previous hits in our own burst. Executions bypass armor.
      if(advance){
        if(advanceExecutes(m,hp-total))return hp
        if(m.immune>time)continue
      }
      // A dagger may detonate between shafts. Include earlier allied
      // and player damage in the missing-health term at this contact.
      const missing=m.max-(hp-total)
      const amount=mark?slingBurst(mark,m.max,Math.max(0,hp-total)):power
      const factor=magic?defenseMultiplier(a,defender,time,true):scale
      const adjusted=adjustedDamage(point?{time,paths:g.paths}:g,a,m,amount,hp-total,tempest,point)
      total+=(adjusted+frozenBonus(a,defender,time))*factor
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
  return laneDamage(windup,u,m,hp,{between:incoming,defender,at,delay,hits})
}

const trackedSwing=s=>s.meleeAt!=null&&s.u.hero!=null
const movingCast=(a,team)=>a.team===team&&(a.whirls||a.tempestDash?.shot||a.sweepDash?.kind==='advance')
const releasedField=(f,team)=>(f.kind==='cudgel'&&f.center||f.kind==='seal')&&f.u.team===team&&activeField(f)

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
  let contacts,shots
  const spear=lead!=null&&start<=tickRate&&u===g.player&&u.hero.id===538&&spearCount(u,windup.time)
  if(spear&&m.lane!=null&&(m.speed>0||m.squad||m.vanguard||g.input.move.x||g.input.move.y||lead&&g.input.flick)){
    const prediction=spearFarm(g,u,m,start,lead)
    if(prediction){
      const {hits,point}=prediction
      const at=hits.filter(h=>h.part==='basic').map(h=>ticks(h.at-windup.time))
      contacts={early:true,hits,at,point}
      if(!at.length)return result(m.hp,0)
    }
  }
  function result(hp,damage){
    const hit={hp,damage,wait:false}
    if(!contacts?.hits||hp<=0)return hit
    if(hp<=damage)hit.reach={inside:true}
    else if(contacts.at.length<spearHits[spear]&&hp<=forecastDamage(windup,m,u,hp).damage){
      hit.reach={escape:contacts.point}
      // Only suggest releasing the stick if the same target can die
      // without steering, including earlier allied hits.
      if(g.input.move.x||g.input.move.y||lead&&g.input.flick){
        const still=Object.create(g)
        still.input={...g.input,move:{x:0,y:0},flick:null}
        const stopped=laneForecast(still,u,m,d,start,undefined,lead)
        if(stopped.hp>0&&stopped.hp<=stopped.damage)hit.reach.stop=true
      }
    }
    return hit
  }
  function record(a,n,order,power,{magic=false,secondary=false,tempest,spell,point,advance,pure,freezeEnd,mark,rocketRank,seq=0}={}){
    contacts??=laneContacts(windup,u,m,d)
    if(!contacts)return
    const tick=n+Number(order>phase(u,contacts))-start
    if(tick>contacts.at.at(-1)+(start?0:waitTicks))return
    const at=advanceTime(g.time,n/tickRate)
    // A dagger already attached to this life needs no new target lock.
    if(m.invulnerable>at||!mark&&m.untargetableUntil>at||rocketRank==null&&!magic&&!advance&&!pure&&m.immune>at)return
    // Daji may change magic resistance between contacts.
    let scale=1
    if(rocketRank!=null&&m.immune>at)scale=0
    else if(a.kind==='tower')scale=towerHitScale(m)
    else if(a.kind!=='base'&&!magic&&!pure)scale=defenseMultiplier(a,m,at,false,secondary)
    shots??=[]
    shots.push({tick,n,order,seq,a,power,scale,tempest,magic,time:at,spell,point,advance,pure,freezeEnd,mark,rocketRank})
  }
  function swing(s,seq){
    laneSwing(g,m,s,hit=>record(s.u,ticks(hit.at-g.time),homing,hit.power,{
      seq,point:hit.attackPoint,pure:hit.pure,secondary:hit.secondary
    }),previews)
  }
  for(const [seq,s] of g.shots.entries()){
    const a=s.u
    if(s.done||s.life!==s.v.life||a.team!==u.team||a.retired)continue
    if(trackedSwing(s)){
      swing(s,seq)
      continue
    }
    if(s.v!==m||s.thunder)continue
    directShot(g,s,(n,power,options)=>record(a,n,homing,power,{...options,seq}))
  }
  for(const job of g.queue){
    // Only the fall is committed. Later searches can still choose a hero.
    const meteor=job.fn.meteor
    if(meteor?.target===m&&job.u.team===u.team&&fallingMeteor(meteor,g.time)&&!m.teleportGuards)
      record(job.u,ticks(job.at-g.time),queue,meteor.power,{magic:true,point:job.u})
  }
  if(pendingLaneSpells(g,u.team,m)){
    contacts??=laneContacts(windup,u,m,d)
    if(contacts){
      const limit=start+contacts.at.at(-1)+(start?0:waitTicks)
      const hits=laneSpellContacts(g,u.team,limit,previews).get(m)
      if(hits)for(const hit of hits)
        record(hit.a,hit.tick,spellOrder[hit.kind],hit.power,hit)
    }
  }
  // Whirl follows Arthur. Each soldier has an independent repeat timer
  // for both the moving shields and the stationary Excalibur seal.
  if(!m.teleportGuards&&!g.practice?.guard.has(m)){
    for(const a of g.heroes){
      if(!movingCast(a,u.team)||!a.hp||a.retired||g.concealed(m,u.team))continue
      // Blade Tempest appends its committed follow-up to the shot list
      // on the landing tick, behind strikes already in flight.
      if(a.tempestDash?.shot){
        const dash=a.tempestDash
        if(dash.life===a.life&&a.action==='Spell2_1')swing(dash.shot)
        continue
      }
      if(a.whirls){
        contacts??=laneContacts(windup,u,m,d)
        if(!contacts)continue
        const horizon=(start+contacts.at.at(-1)+(start?0:waitTicks))/tickRate
        for(const f of whirlContacts(g,a,m,m,horizon)){
          if(!f.blocked)record(a,ticks(f.at-g.time),queue,f.power,{point:f.center})
        }
        continue
      }
      // The first visible interception ends Wukong’s dash, even against a protected body.
      const dash=a.sweepDash
      if(dash.life!==a.life||dash.action!==a.action)continue
      const frames=advanceFrames(g,a,m,dash,{viewer:a})
      const frame=dashContact({source:dash,frames},m)
      if(frame&&!(m.shroud>frame.at))
        record(a,frame.n,motion,dash.power,{advance:true,secondary:true,point:frame.point})
    }
    for(const f of g.pulseFields){
      if(!releasedField(f,u.team)||g.concealed(m,u.team))continue
      if(f.kind==='seal'){
        if(dist(m,f)>f.radius)continue
        for(let i=nextScan(m,f),end=scanEnd(m,f,i);i<end;i+=f.stride){
          const at=f.times[i]
          if(!(m.shroud>at))record(f.u,ticks(at-g.time),queue,f.power,{magic:true,point:f.u})
        }
        continue
      }
      if(dist(m,f.center)>f.radius)continue
      const at=cudgelContact(m,f)
      if(at!=null)record(f.u,ticks(at-g.time),queue,f.power,{point:f.u})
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
      })
      if(fallen){
        // Melee isolation is decided at contact, after both blade phases.
        if(windup===g)windup=Object.create(g)
        windup.enemies=(...args)=>g.enemies(...args).filter(e=>!fallen.has(e))
      }
    }
  }
  if(!shots){
    const t=windup.time
    if(m.captivated>t||u.hero.id===152&&m.frozen>t||u.frostbiteReady>t||u.blowReady>t||
      u.echoReady>t||u.master?.until>t||u.excaliburUntil>t||u.tempestUntil>t)contacts??=laneContacts(windup,u,m,d)
    const {damage}=laneDamage(windup,u,m,m.hp,contacts)
    return result(m.hp,damage)
  }
  shots.sort((a,b)=>a.n-b.n||a.order-b.order||a.seq-b.seq)
  const {at}=contacts
  const {hp,damage}=project(g,u,m,at,shots,0,windup,contacts.hits)
  if(start||contacts.hits)return result(hp,damage)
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

export const leavingRange='Minion leaving range'
const checkReach=(u,m,mayMove=false)=>m.kind==='minion'&&m.lane!=null&&meleeTiming[u.hero.id]&&
  (m.speed>0||m.squad||m.vanguard||u.hero.id===538||mayMove)

// A soldier can switch targets when Arthur steps away. If the strike
// misses, repeat the march without steering before suggesting a stop.
function chargedReach(g,m,lead,start,at,end,pushes,steer){
  const u=g.player,scene=marchPreview(g,[m],u.team,end-lead,u)
  const body=scene.copies.get(m),walker=scene.copies.get(u)
  if(!body)return
  const path=[]
  function step(i,p){
    if(walker&&p){walker.x=p.x;walker.y=p.y}
    if(i>=lead)scene.step(i)
    if(pushes)for(const hit of pushes)if(hit.tick===i+1)Object.assign(body,hit.landing)
  }
  for(let i=0;i<start;i++){
    const p=steer&&i>=lead&&tapPosition(g,m,advanceTime(g.time,i/tickRate),lead,path)
    step(i,p)
    path.push({x:body.x,y:body.y})
  }
  // The dash locks at windup. The sword tests ordinary reach before
  // the target's walk on the contact tick, even at point blank.
  const origin=tapPosition(g,m,at,lead,path,steer)
  if(origin){
    const landing=chargeLanding(origin,body)
    const dash=landing&&chargeTrack(u,origin,landing,at)
    for(let i=start;i<end;i++)
      step(i,dash?chargePoint(dash,advanceTime(g.time,i/tickRate)):origin)
    if(swingInReach({reach:u.range},landing??origin,body))
      return {inside:true,origin,point:path.at(-1)??m}
  }
  return {escape:{x:body.x,y:body.y}}
}

// A reserved tap needs normal reach up to windup. After that the weapon
// gets the same grace distance as meleeReady. Contact resolves before
// troops walk on the final tick. Dashes and special attacks have their
// own movement and hit rules.
export function minionReach(g,m,lead,start,previews){
  const u=g.player
  if(!checkReach(u,m,g.judgments.length)||start>tickRate||u.chargeDash||u.sweepDash)return
  const at=advanceTime(g.time,start/tickRate)
  if(u.empowered>at||u.slam>at||u.hero.id===538&&spearCount(u,at))return
  const end=start+ticks(impactDelay(u,m,at,dist(u,m)))
  // A blast resolves before the player's next movement sample and
  // even before a melee hit due on that same tick.
  const pushes=g.judgments.length&&laneSpellContacts(g,u.team,end,previews).get(m)
    ?.filter(h=>h.landing?.x!=null&&h.tick<=end)
  if(!pushes?.length&&!checkReach(u,m))return
  if(u.charge>at){
    const {move,flick}=g.input
    const steer=!!(move.x||move.y||lead&&flick)
    const hit=chargedReach(g,m,lead,start,at,end,pushes,steer)
    if(hit?.escape&&steer&&chargedReach(g,m,lead,start,at,end,pushes,false)?.inside)hit.stop=true
    return hit
  }
  const scene=marchPreview(g,[m],u.team,end-lead),body=scene.copies.get(m)
  if(!body)return
  function move(i){
    if(i>=lead)scene.step(i)
    if(pushes)for(const hit of pushes)if(hit.tick===i+1)Object.assign(body,hit.landing)
  }
  if(lead)move(0)
  const path=lead?[{x:body.x,y:body.y}]:[]
  for(let i=lead;i<start;i++){
    move(i)
    path.push({x:body.x,y:body.y})
  }
  const origin=tapPosition(g,m,at,lead,path)
  const inside=path.every(v=>dist(u,v)<=u.range)
  if(!origin&&!inside)return {escape:{x:body.x,y:body.y}}
  for(let i=start;i<end;i++)move(i)
  const swing={reach:u.range}
  if(origin){
    // Ying keeps walking during her ordinary thrust. Count held input
    // after the windup step, never repeat a released flick.
    const steer=u.hero.id===538&&(g.input.move.x||g.input.move.y)
    const contact=steer?steerBefore(g,{...u,x:origin.x,y:origin.y},advanceTime(g.time,end/tickRate),at):origin
    if(swingInReach(swing,contact,body))return {inside:true}
  }
  return {escape:{x:body.x,y:body.y},stop:inside&&swingInReach(swing,u,body)&&!!(g.input.move.x||g.input.move.y)}
}

// Predict the next tick for the HUD. An attack sampled during playerActions
// can start now. Both can reserve a swing in the final 150 ms of recovery.
function tapForecast(g,m,lead,previews){
  const u=g.player,deadline=basicDeadline(u)
  if(!basicReady(u,g.time+lead/tickRate+attackBuffer)||u.stun>g.time)return
  const d=dist(u,m)
  if(d>g.attackReach())return
  const start=deadline<=g.time+1e-8?lead:ticks(deadline-g.time)
  if(d>g.attackReach(u,g.time+start/tickRate))return {hp:m.hp,damage:0}
  const hit=laneForecast(g,u,m,d,start,previews,lead)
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
  if(hit)return !hit.reach?.escape&&hit.hp>0&&hit.hp<=hit.damage
  // Keep the white threshold consistent while waiting for recovery.
  if(sharedStrike(u,g.time))return m.hp<=laneDamage(g,u,m,m.hp).damage
  return m.hp<=lastHitDamage(g,m)
}

// Reconsider a minion lost to allied fire, movement or Teleport.
// Never chase a substitute or change manual aim.
export function survivingLastHit(g,chosen,r,lead,previews){
  const u=g.player
  const shared=sharedStrike(u,g.time)
  if(!chosen.teleportGuards){
    if(!shared&&!checkReach(u,chosen)&&
       !g.shots.some(s=>(s.v===chosen||trackedSwing(s))&&s.u.team===u.team&&!s.done)&&
       !g.queue.some(job=>job.fn.meteor?.target===chosen&&job.u.team===u.team)&&
       !g.heroes.some(a=>movingCast(a,u.team))&&
       !g.pulseFields.some(f=>releasedField(f,u.team))&&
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
