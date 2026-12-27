import {homingWait} from './projectiles.js'
import {staffWindup,advanceExecutes,advanceFrames} from './wukong.js'
import {whirlContacts} from './whirl-contacts.js'
import {activeField,cudgelContact,nextScan,scanEnd} from './pulse-fields.js'
import {laneSwing} from './lane-swings.js'
import {dashContact} from './dash-contacts.js'
import {cleaveTime} from './dian-motion.js'
import {pendingBlades,bladeContacts} from './kaizer-farm.js'
import {followContact} from './kaizer-motion.js'
import {chargeContact} from './arthur-timing.js'
import {laneFlight} from './waves.js'
import {attackBuffer,attackRate,basicDeadline,basicReady} from './attack-speed.js'
import {rangedTiming,rangedImpact,icicles,yuImpact} from './ranged.js'
import {structure} from './melee-area.js'
import {meleeTiming,swingInReach} from './melee.js'
import {marchPreview} from './march-preview.js'
import {tapPosition} from './attack-reach.js'
import {steerBefore} from './ground-danger.js'
import {featherImpact,featherContact,featherSpeed} from './garuda.js'
import {oakContact} from './consort-yu.js'
import {pendingLaneSpells,laneSpellContacts} from './lane-spells.js'
import {fallingMeteor} from './meteor-contacts.js'
import {dajiContact} from './daji-contacts.js'
import {captivate,repeatHeart} from './daji.js'
import {waveContact,echoContact} from './thunder-contacts.js'
import {tempestStacks,gainTempest} from './item-effects.js'
import {thunderImpact} from './devara.js'
import {slamContact} from './liu-shan.js'
import {fireDelay} from './ying-timing.js'
import {spearCount,spearContact,spearHits} from './ying.js'
import {iciclesReady} from './zhaojun.js'
import {barrageReady,barrageRounds,strafeImpact,strafeContact,strafePower} from './luban.js'
import {adjustedDamage,lastHitDamage,forecastDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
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
const motion=0,queue=1,fan=2,wave=3,feather=4,fire=5,daji=6,strafe=7,oak=8,homing=9
const spellOrder={wind:queue,fan,fire}
function phase(u,contacts){
  if(!contacts.early)return homing
  switch(u.hero.id){
    case 538:return queue
    case 110:return feather
    case 112:return strafe
    default:return motion
  }
}

// Resolve incoming damage in contact order. Siege Breaker checks HP on
// each shaft, including when our own previous strike crossed half health.
function project(g,u,m,at,shots,delay,windup=g){
  // Only mitigation uses the local copy. Target selection and effects
  // such as Kaizer's isolation must still recognize the original unit.
  const defender=shots.some(s=>s.spell)?Object.create(m):m
  let index=0,hearts
  function incoming(i,hp){
    let total=0
    while(index<shots.length&&shots[index].tick<=at[i]+delay){
      const {a,power,scale,tempest,magic,time,spell,point,advance,pure}=shots[index++]
      if(pure){total+=power;continue}
      // Check the live 15% threshold after earlier allied fire and any
      // previous hits in our own burst. Executions bypass armor.
      if(advance){
        if(advanceExecutes(m,hp-total))return hp
        if(m.immune>time)continue
      }
      let amount=power
      if(spell?.i===2){
        hearts??=new Set()
        if(spell.struck.has(m)||hearts.has(spell.struck))amount*=repeatHeart
        hearts.add(spell.struck)
      }
      const factor=magic?defenseMultiplier(a,defender,time,true):scale
      total+=adjustedDamage(point?{time,paths:g.paths}:g,a,m,amount,hp-total,tempest,point)*factor
      if(spell)captivate(defender,time,spell.reduction)
    }
    return total
  }
  const hp=m.hp-incoming(0,m.hp)
  return forecastDamage(windup,m,u,hp,{between:incoming,defender,at,delay})
}

// A Volley copy can benefit from a stack earned by the main target.
// The main arrow is registered first and wins a tied arrival tick.
function bowStacks(g,s,n){
  const t=g.time,a=s.u
  let count=tempestStacks(a,advanceTime(t,n/tickRate))
  if(!s.secondary||!a.weapons?.has(1159))return count
  for(const p of g.shots){
    if(p===s)break
    if(p.u!==a||!p.bow||p.secondary||p.done||p.launch||p.sourceLife!==s.sourceLife)continue
    const v=p.v
    if(!v.hp||v.life!==p.life||structure(v)||v.teleportGuards||g.concealed(v,a.team))continue
    const at=impactTime(t,homingWait(p,t))
    if(at>advanceTime(t,n/tickRate)||v.invulnerable>at||v.immune>at||v.untargetableUntil>t+1/tickRate)continue
    count=gainTempest(tempestStacks(a,at))
  }
  return count
}

const trackedSwing=s=>s.meleeAt!=null&&s.u.hero!=null
const movingCast=(a,team)=>a.team===team&&(a.whirls||a.tempestDash?.shot||a.sweepDash?.kind==='advance')
const releasedField=(f,team)=>(f.kind==='cudgel'&&f.center||f.kind==='seal')&&f.u.team===team&&activeField(f)

const waitTicks=6
// Bots decide during the current tick. The HUD predicts a press sampled
// on the next tick, after any incoming shots and the remaining cooldown.
export function laneForecast(g,u,m,d,start=0,previews){
  let windup=g
  if(start){
    windup=Object.create(g)
    windup.time=g.time+start/tickRate
    windup.tickStart=windup.time-1/tickRate
  }
  let contacts,shots
  function record(a,n,order,power,{magic=false,secondary=false,tempest,spell,point,advance,pure}={}){
    contacts??=laneContacts(windup,u,m,d)
    if(!contacts)return
    const tick=n+Number(order>phase(u,contacts))-start
    if(tick>contacts.at.at(-1)+(start?0:waitTicks))return
    const at=advanceTime(g.time,n/tickRate)
    if(m.invulnerable>at||m.untargetableUntil>at||!magic&&!advance&&!pure&&m.immune>at)return
    // Daji may change magic resistance between contacts.
    let scale=1
    if(a.kind==='tower')scale=towerHitScale(m)
    else if(a.kind!=='base'&&!magic&&!pure)scale=defenseMultiplier(a,m,at,false,secondary)
    shots??=[]
    shots.push({tick,n,order,a,power,scale,tempest,magic,time:at,spell,point,advance,pure})
  }
  function swing(s){
    laneSwing(g,m,s,hit=>record(s.u,ticks(hit.at-g.time),homing,hit.power,{
      point:hit.attackPoint,pure:hit.pure,secondary:hit.secondary
    }),previews)
  }
  function echo(shot,at,arc){
    const hit=echoContact(g,m,shot,at,u.team,arc?.from,arc?.seen)
    if(!hit)return
    // Only the first bounce lands in the shot loop.
    const order=arc||hit.at>at?queue:homing
    record(hit.u,ticks(hit.at-g.time),order,hit.power,{secondary:true})
  }
  for(const s of g.shots){
    const a=s.u
    if(s.done||s.life!==s.v.life||a.team!==u.team||a.retired)continue
    if(trackedSwing(s)){
      swing(s)
      continue
    }
    if(s.v!==m){
      if(s.thunder&&s.legacy&&!s.launch)echo(s,impactTime(g.time,homingWait(s,g.time)))
      continue
    }
    // A pending cast can still lose its target.
    if(a.kind!=='tower'&&a.kind!=='base'&&a.kind!=='minion'&&!(a.hero&&s.handX!=null&&!s.launch))continue
    let time
    if(a.windup===s){
      const gap=dist(a,m)
      if(!a.hp||a.stun>g.time||a.life!==s.sourceLife||gap>a.range+.5)continue
      time=s.release-g.time+laneFlight(s.laneType,gap)/s.speed
    }else time=homingWait(s,g.time)
    const n=ticks(time)
    if(s.arrows){
      let tempest=bowStacks(g,s,n)
      for(const [i,arrow] of s.arrows.entries()){
        const secondary=s.secondary||i>0
        record(a,n,homing,arrow.damage,{secondary,tempest})
        if(!secondary&&a.weapons?.has(1159))tempest=gainTempest(tempest)
      }
    }else{
      if(s.thunder&&s.bonus)record(a,n,homing,s.bonus,{magic:true,secondary:true})
      record(a,n,homing,s.damage,{magic:s.ice,secondary:s.secondary})
    }
  }
  for(const job of g.queue){
    // Only the fall is committed. Later searches can still choose a hero.
    const meteor=job.fn.meteor
    if(meteor?.target===m&&job.u.team===u.team&&fallingMeteor(meteor,g.time)&&!m.teleportGuards)
      record(job.u,ticks(job.at-g.time),queue,meteor.power,{magic:true,point:job.u})
    const arc=job.fn.echo
    if(arc&&job.u.team===u.team&&!job.u.retired&&job.life===job.u.life)
      echo(arc.shot,impactTime(g.time,job.at-g.time),arc)
  }
  if(pendingLaneSpells(g,u.team)){
    contacts??=laneContacts(windup,u,m,d)
    if(contacts){
      const limit=start+contacts.at.at(-1)+(start?0:waitTicks)
      const hits=laneSpellContacts(g,u.team,limit,previews).get(m)
      if(hits)for(const hit of hits)
        record(hit.a,hit.tick,spellOrder[hit.kind],hit.power,{magic:true,point:hit.point})
    }
  }
  for(const p of g.thunderWaves){
    if(p.u.team!==u.team||p.u.retired)continue
    const hit=waveContact(g,m,p)
    if(hit)record(p.u,ticks(hit.at-g.time),wave,hit.power,{magic:true,secondary:true})
  }
  // Only released basic attacks. A hand can still be interrupted, a
  // future muzzle pulse can be canceled, and Wings arrows stop on impact.
  for(const p of g.feathers){
    if(!p.seen||p.hand||p.u.team!==u.team||p.u.retired)continue
    const along=featherContact(p,m)
    if(along!=null)record(p.u,ticks((along-1e-7)/featherSpeed),feather,p.damage,{magic:true})
  }
  for(const p of g.strafes){
    if(p.u.team!==u.team||p.u.retired)continue
    const at=strafeContact(p,m)
    if(at!=null)record(p.u,ticks(at-g.time),strafe,strafePower(p,m))
  }
  // A heart must have chosen this life. Future launches can roll a
  // different recipient. Oak Bolt's direction is fixed at release.
  for(const p of g.dajiShots){
    if(p.drawing||p.u.team!==u.team||p.u.retired||p.target&&m.untargetableUntil>g.time+1/tickRate)continue
    const wait=dajiContact(g.time,p,m)
    if(wait!=null)record(p.u,ticks(wait),daji,p.power,{magic:true,spell:p})
  }
  for(const p of g.oakBolts){
    if(p.u.team!==u.team||p.u.retired)continue
    const hit=oakContact(g,p,m,u.team)
    if(hit)record(p.u,ticks(hit.wait),oak,hit.power)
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
    if(m.captivated>windup.time)contacts??=laneContacts(windup,u,m,d)
    const {damage}=forecastDamage(windup,m,u,m.hp,contacts)
    return {hp:m.hp,damage,wait:false}
  }
  shots.sort((a,b)=>a.n-b.n||a.order-b.order)
  const {at}=contacts
  const {hp,damage}=project(g,u,m,at,shots,0,windup)
  if(start)return {hp,damage,wait:false}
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
const checkReach=(u,m)=>m.kind==='minion'&&m.lane!=null&&meleeTiming[u.hero.id]&&
  (m.speed>0||m.squad||m.vanguard||u.hero.id===538)

// A reserved tap needs normal reach up to windup. After that the weapon
// gets the same grace distance as meleeReady. Contact resolves before
// troops walk on the final tick. Dashes and special attacks have their
// own movement and hit rules.
export function minionReach(g,m,lead,start){
  const u=g.player
  if(!checkReach(u,m)||start>tickRate||u.chargeDash||u.sweepDash)return
  const at=advanceTime(g.time,start/tickRate)
  if(u.charge>at||u.empowered>at||u.slam>at||u.hero.id===538&&spearCount(u,at))return
  const end=start+ticks(impactDelay(u,m,at,dist(u,m)))
  const scene=marchPreview(g,[m],u.team,end-lead),body=scene.copies.get(m)
  if(!body)return
  const path=lead?[m]:[]
  for(let i=lead;i<start;i++){
    scene.step(i)
    path.push({x:body.x,y:body.y})
  }
  const origin=tapPosition(g,m,at,lead,path)
  const inside=path.every(v=>dist(u,v)<=u.range)
  if(!origin&&!inside)return {escape:{x:body.x,y:body.y}}
  for(let i=start;i<end;i++)scene.step(i)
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
  const hit=laneForecast(g,u,m,d,start,previews)
  if(hit.hp>0&&hit.hp<=hit.damage)hit.reach=minionReach(g,m,lead,start)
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
  return hit?!hit.reach?.escape&&hit.hp>0&&hit.hp<=hit.damage:m.hp<=lastHitDamage(g,m)
}

// Reconsider a minion lost to allied fire, movement or Teleport.
// Never chase a substitute or change manual aim.
export function survivingLastHit(g,chosen,r,lead,previews){
  const u=g.player
  if(!chosen.teleportGuards){
    if(!checkReach(u,chosen)&&
       !g.shots.some(s=>(s.v===chosen||s.thunder&&s.legacy||trackedSwing(s))&&s.u.team===u.team&&!s.done)&&
       !g.queue.some(job=>(job.fn.echo||job.fn.meteor?.target===chosen)&&job.u.team===u.team)&&
       !g.thunderWaves.some(p=>p.u.team===u.team)&&
       !g.feathers.some(p=>p.seen&&!p.hand&&p.u.team===u.team)&&
       !g.strafes.some(p=>p.u.team===u.team)&&
       !g.oakBolts.some(p=>p.u.team===u.team)&&
       !g.heroes.some(a=>movingCast(a,u.team))&&
       !g.pulseFields.some(f=>releasedField(f,u.team))&&
       !pendingLaneSpells(g,u.team)&&!pendingBlades(g,u.team)&&
       !g.dajiShots.some(p=>!p.drawing&&p.u.team===u.team&&(!p.target||p.target===chosen)))return chosen
    const hit=forecast(g,chosen,lead,previews)
    if(!hit||hit.hp>0&&!hit.reach?.escape)return chosen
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
