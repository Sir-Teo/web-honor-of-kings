import {fork} from './unit.js'
import {active,planRecovery} from './heal-plans.js'
import {soulConversion} from './lu-bu.js'
export {planRecovery}
import {wardDuration} from './song-timing.js'
import {caiYanActions} from './assets/cai-yan-actions.js'
import {magicDamage} from './effect-values.js'
import {recoveryRate,restore} from './kits.js'
import {linkGrant} from './starburst.js'
import {lowestHealth,pulseOrder,teamEvents} from './song-flow.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {spiritTick} from './lian-po.js'
import {nextRegenAt,regenerate,regenCount} from './regeneration.js'
import {insideFountain,springRecovery} from './fountain.js'
import {bladeRecovery} from './movement.js'
import {vanguardHeal} from './arthur.js'
import {itemFlow,healingItems} from './item-healing.js'
import {fluxHealing} from './sun-bin.js'

export const recoveryDuration=5
const count=recoveryDuration
export const hymnHeal=u=>magicDamage(caiYanActions.passive.heal,u.level-1,u.magic||0)
const hpPulse=(u,plan)=>plan.key==='hymn'?hymnHeal(u):plan.health??u.max*.03
const mpPulse=(u,plan)=>plan.mana??u.maxMana*.03

// Dew snapshots the collector's stats. Recovery uses the recipient's
// current maximum at each pulse. Both have independent interruption keys.
export function startRecovery(g,u,key,grant){
  const start=g.time
  u[key]=advanceTime(start,count)
  const plan=planRecovery(g,u,key,{next:start,left:count,health:grant?.health,mana:grant?.mana})
  const pulse=()=>{
    if(!active(u,plan,g.time)||!u.healPlans.includes(plan))return
    restore(g,u,hpPulse(u,plan),grant?.source)
    u.mana=Math.min(u.maxMana,u.mana+mpPulse(u,plan))
    plan.left--
    plan.next=advanceTime(start,count-plan.left)
    g.healingPulse(u,grant?'dew':'recovery',grant?1.8:1.6,key)
  }
  // Dew applies immediately on contact. Recovery's first job runs on the
  // next queue pass, which can be a tick later than the button press.
  if(grant)pulse()
  for(let i=grant?1:0;i<count;i++)g.later(u,i,pulse)
}

// Keep HP on one private record per recipient. A pulse that changes
// one hero's percentage can redirect the very next Tune to someone else.
function patient(u,t,events,extra,external=false,replaceFluxAt=Infinity){
  const a={u,hp:u.hp,max:u.max,mana:u.mana??0,rows:[],flux:0}
  // An incoming hit sequence advances its own item and passive
  // clocks. Keep interruptible channels here with the other team heals.
  if(!external&&u.hero){
    a.u=fork(u)
    a.flow=itemFlow(a.u,t)
    a.nextTick=advanceTime(t,1/tickRate)
    const id=u.hero.id
    // Off-grid starts must retain the live clock's repeated additions
    // at exact debuff deadlines.
    a.batchRegen=Math.round(t*tickRate)/tickRate===t&&!a.flow&&
      !u.auraRegen&&!u.auraMana&&!(u.azure>t)&&!u.magicItems?.has(1226)&&
      id!==105&&id!==193&&!(u.team!=null&&insideFountain(u,u.team))
  }
  function add(plan){
    const row={key:plan.key,left:plan.left,hp:0,mana:0,next:plan.next}
    a.rows.push(row)
    if(plan.key==='soulUntil')a.soul=[u.shield,u.shieldUntil]
    for(let i=0;i<plan.left;i++){
      // A new Recovery waits for the queue, even if its nominal time
      // is now. A prospective Dew pickup applies its first grant now.
      const due=advanceTime(plan.next,i)
      const at=plan===extra&&!i&&plan.key!=='recoverUntil'?due:impactTime(t,due-t)
      events.push({at,order:plan.order,a,row,plan})
    }
  }
  if(u.healPlans)for(const p of u.healPlans)if(p.key!==extra?.key&&active(u,p,t)&&!(external&&p.key==='hymn'))add(p)
  if(extra)add(extra)
  // Only an incoming hit sequence can add to the recorded damage.
  // Resolve Bloodline, healing reductions and the HP cap at payout.
  if(u.flux?.until>t&&u.flux.until<=replaceFluxAt&&(external||u.flux.damage)){
    a.timeFlux=external?{...u.flux}:u.flux
    events.push({at:u.flux.until,order:u.flux.order,a})
  }
  return a
}

// Queued heals precede regeneration on a shared tick. After the final
// pulse, advance only as long as an equipment heal still has room.
function before(a,at){
  if(a.nextTick==null||a.nextTick>=at-1e-8||at===Infinity&&!a.flow)return
  const u=a.u,frame=1/tickRate
  u.hp=a.hp
  u.mana=a.mana
  while(a.nextTick<at-1e-8){
    if(at===Infinity&&(a.flow.next===Infinity||u.hp>=u.max))break
    let t=a.nextTick,dt=frame
    // With constant mana gain, jump to the next HP tick, Vanguard
    // pulse or last frame before the next queued heal.
    if(a.batchRegen){
      const start=advanceTime(t,-frame)
      const last=advanceTime(start,Math.ceil((at-t)*tickRate-1e-8)*frame)
      t=Math.min(last,nextRegenAt(start))
      if(u.hero.id===166)t=Math.min(t,impactTime(start,(u.vanguardAt??2)-start))
      dt=t-start
    }
    a.nextTick=advanceTime(t,frame)
    if(u.auraRegen)u.hp=Math.min(u.max,u.hp+u.max*u.auraRegen*dt/5*recoveryRate(u,t))
    if(u.auraMana)u.mana=Math.min(u.maxMana,u.mana+u.auraMana*dt/5)
    if(a.flow?.next<=t+1e-8)u.hp=a.flow.apply(u.hp)
    if(u.hero.id===193&&u.armorHealth&&t>=u.armorUntil){
      u.max-=u.armorHealth
      u.armorHealth=0
      u.hp=Math.min(u.max,u.hp)
    }
    const fraction=u.hero.id===193&&bladeRecovery(u,t,dt)
    if(fraction){
      u.hp=Math.min(u.max,u.hp+u.max*fraction*recoveryRate(u,t))
      u.mana=Math.min(u.maxMana,u.mana+u.maxMana*fraction)
    }
    const ticks=regenCount(t-dt,t)
    const gain=regenerate(u,t,dt,ticks)
    if(ticks)a.natural=gain
    if(u.hero.id===105){
      const amount=spiritTick(u,t,dt)
      if(amount)u.hp=Math.min(u.max,u.hp+amount*recoveryRate(u,t))
    }
    if(u.team!=null)springRecovery(u,t,dt)
    if(u.hero.id===166&&t>=(u.vanguardAt??2)){
      u.hp=Math.min(u.max,u.hp+vanguardHeal(u,t)*recoveryRate(u,t))
      u.vanguardAt=(u.vanguardAt??2)+2
      if(u.vanguardAt<=t)u.vanguardAt=t+2
    }
  }
  a.hp=u.hp
  a.max=u.max
  a.mana=u.mana
}

// Include only the actual grants from committed effects in the green bar.
// Passive recovery can consume room but never earns credit for a cast.
function result(a){
  before(a,Infinity)
  const {trace=0,punisher=0,guardian=0}=a.flow||{}
  const hp=a.rows.reduce((sum,row)=>sum+row.hp,a.flux+trace+punisher+guardian)
  const mana=a.rows.reduce((sum,row)=>sum+row.mana,0)
  return {hp,mana,flux:a.flux,trace,punisher,guardian,rows:a.rows}
}

function projectHeal(a,amount){
  const gain=Math.max(0,Math.min(a.max-a.hp,amount))
  a.hp+=gain
  return gain
}

function grant(a,row,at,health,mana){
  const {u}=a
  const gain=projectHeal(a,health*recoveryRate(u,at,a.hp))
  const mp=u.maxMana?Math.max(0,Math.min(u.maxMana-a.mana,mana)):0
  a.mana+=mp
  row.hp+=gain
  row.mana+=mp
}

function personal({a,at,plan,row}){
  before(a,at)
  const {u}=a
  if(!plan){
    a.flux=projectHeal(a,fluxHealing(a.timeFlux)*recoveryRate(u,at,a.hp))
    return
  }
  // Souleater trades a quarter of the remaining shield even at full HP.
  // During hit projection this is the same private layer damage spends.
  if(plan.key==='soulUntil'){
    if(!a.soul[0]||a.soul[1]!==plan.until||at>=plan.until)return
    const {cost,heal}=soulConversion({shield:a.soul[0]})
    a.soul[0]-=cost
    const prior=row.hp
    grant(a,row,at,heal,0)
    if(row.first==null){
      row.first=row.hp-prior
      row.cost=cost
      row.at=at
    }
    return
  }
  if(plan.key==='recoverUntil'&&a.hit||plan.key==='dewUntil'&&a.lostHP)return
  grant(a,row,at,hpPulse(u,plan),mpPulse(u,plan))
}

function starburst(a,{key,u,at}){
  let row=a.rows.find(r=>r.key===key)
  if(!row){
    row={key,left:0,hp:0,mana:0,next:at}
    a.rows.push(row)
  }
  const amount=linkGrant(u,a.u,at,a.combat)
  grant(a,row,at,amount.hp,amount.mana)
  row.left++
}

function song(a,{key,pulse,at}){
  if(key==='tune'){
    a.ward=pulse.defense
    a.wardEnd=advanceTime(at,wardDuration)
  }
  const gain=projectHeal(a,pulse.amount*recoveryRate(a.u,at,a.hp))
  if(!gain)return
  let row=a.rows.find(r=>r.key===key)
  if(!row){
    row={key,left:0,hp:0,mana:0,next:at,first:gain}
    a.rows.push(row)
  }
  row.hp+=gain
  row.left++
  row.end=at
}

function teamQueue(g,events,{focus,extras,watch=focus,include,replaceFluxAt}){
  const members=new Map()
  // Collect all candidates before appending their personal events.
  for(const e of events)for(const u of e.targets)members.set(u,null)
  if(watch)members.set(watch,null)
  if(include)for(const u of include)members.set(u,null)
  for(const u of members.keys())members.set(u,patient(u,g.time,events,extras?.get(u),u===focus,u===focus?replaceFluxAt:undefined))
  events.sort(pulseOrder)
  let i=0
  return {
    members,
    get next(){return events[i]?.at??Infinity},
    get order(){return events[i]?.order},
    step(){
      const e=events[i++]
      if(e.a)return personal(e)
      const candidates=e.targets.map(h=>members.get(h))
      for(const a of candidates)before(a,e.at)
      if(e.key==='starburst'){
        for(const a of candidates)starburst(a,e)
      }else if(e.key==='tune'){
        const target=lowestHealth(candidates)
        if(target)song(target,e)
      }else for(const a of candidates)if(a.hp)song(a,e)
    }
  }
}

// A prospective opening pulse is registered after all current jobs.
// Resolve their actual HP gains before choosing Tune's lowest percentage.
// Recasting a song replaces its remaining jobs after the release tick.
export function openingSong(g,u,slot,targets,at,amount,position){
  const key=slot===2?'tune':'song'
  const events=teamEvents(g,u.team,u.team,at,{caster:u,position})?.filter(e=>
    e.u!==u||e.key!==key||e.at<at-1e-8)??[]
  const queue=teamQueue(g,events,{include:targets})
  while(queue.next<=at+1e-8)queue.step()
  const patients=targets.map(target=>queue.members.get(target))
  for(const a of patients)before(a,at)
  const recipient=slot===2&&lowestHealth(patients)
  const rows=[]
  for(const [i,a] of patients.entries()){
    if(!a.hp||slot===2&&a!==recipient)continue
    const gain=projectHeal(a,amount*recoveryRate(a.u,at,a.hp))
    rows.push({target:targets[i],amount:Math.round(gain)})
  }
  return rows
}

// One pass for the entire team's health bars, also used when recording.
// Never keep the forecast across ticks, roster changes or replay seeks.
export function teamHealing(g,team,extras,trial){
  const events=teamEvents(g,team,team,Infinity,trial)
  if(!events)return
  const queue=teamQueue(g,events,{extras})
  while(queue.next<Infinity)queue.step()
  const estimates=new Map()
  for(const [u,a] of queue.members)estimates.set(u,result(a))
  return estimates
}

// Pause can inspect the next five-second tick even without an active cast.
// Run all earlier grants, including spells queued for this exact tick.
export function nextRegeneration(g){
  const u=g.player,t=g.time
  if(!u.hp||u.hp>=u.max||g.replay)return
  const at=nextRegenAt(t)
  const events=teamEvents(g,u.team,u.team,at)??[]
  const queue=teamQueue(g,events,{watch:u})
  while(queue.next<=at+1e-8)queue.step()
  const a=queue.members.get(u)
  before(a,advanceTime(at,1/tickRate))
  return {at,hp:a.natural}
}

// A damage projection owns its victim's HP, regeneration and passive.
// Reinsert that HP before every scheduled pulse so later damage can
// change the recipient of both the next heal and its defense buff.
export function incomingHealing(g,h,viewer,until,shield,replaceFluxAt){
  let events=teamEvents(g,h.team,viewer,until)
  if(!events?.some(e=>e.targets.includes(h))){
    // Personal pulses also run without a nearby team cast. Hymn's
    // passive has its own clock in the hit simulation.
    const flux=h.flux?.until>g.time&&h.flux.until<=until+1e-8
    if(!flux&&!h.healPlans?.some(p=>p.key!=='hymn'&&active(h,p,g.time)&&
        impactTime(g.time,p.next-g.time)<=until+1e-8))return
    if(g.replay||viewer!==h.team&&g.concealed?.(h,viewer))return
    events=[]
  }
  const queue=teamQueue(g,events,{focus:h,replaceFluxAt})
  const a=queue.members.get(h)
  if(a.soul&&shield)a.soul=shield
  return {
    get next(){return queue.next},
    get order(){return queue.order},
    interrupt(source,amount,at){
      a.hit=true
      if(amount>0&&a.timeFlux?.until>at+1e-8)a.timeFlux.damage=(a.timeFlux.damage||0)+amount
      if(source.hero&&source.team!==h.team)a.combat=at
      if(amount>0&&source.team!==h.team&&(source.hero||source.kind==='base'||source.kind==='tower'))a.lostHP=true
    },
    apply(hp,defender){
      a.hp=hp
      a.u=defender
      a.max=defender.max
      queue.step()
      if(a.wardEnd){
        defender.ward=a.ward
        defender.wardEnd=a.wardEnd
      }
      return a.hp
    }
  }
}

// Forecast committed heals only. An idle hero must not grow a green
// segment for ordinary regeneration or a possible future cast.
export function healingForecast(u,t,g){
  if(!u.hp)return
  return teamHealing(g,u.team)?.get(u)??individual(u,t)
}

// Preserve an active channel's queue position or model a new press.
// A pulse on the impact tick runs before the shot interrupts Recovery.
export function recoveryEstimate(g,until=Infinity){
  const u=g.player,key='recoverUntil'
  // Resetting cooldowns in Practice makes a press replace the old plan.
  const current=u.recoveryReady>g.time&&u.healPlans?.find(p=>p.key===key&&active(u,p,g.time))
  const extra=current?{...current}:{key,next:g.time,left:count,order:Infinity}
  if(Number.isFinite(until)){
    while(extra.left&&impactTime(g.time,advanceTime(extra.next,extra.left-1)-g.time)>until+1e-8)extra.left--
  }
  if(!extra.left)return
  const plan=teamHealing(g,u.team,new Map([[u,extra]]))?.get(u)??individual(u,g.time,extra)
  return plan.rows.find(row=>row.key===key)
}

// Both sides of a Dew pickup change the very next Tune decision.
// Include both grants before attributing the HP left under either cap.
export function pickupEstimates(g,grants){
  const extras=new Map()
  for(const {u,key,grant} of grants)extras.set(u,{key,next:g.time,left:count,
    health:grant.health,mana:grant.mana,order:Infinity})
  const team=teamHealing(g,grants[0].u.team,extras)
  return grants.map(({u,key})=>{
    const plan=team?.get(u)??individual(u,g.time,extras.get(u))
    return plan.rows.find(r=>r.key===key)
  })
}

function individual(u,t,extra){
  if(!extra&&!(u.flux?.until>t&&fluxHealing(u.flux))&&!healingItems(u,t)&&
    !u.healPlans?.some(p=>active(u,p,t)))return
  const events=[]
  const a=patient(u,t,events,extra)
  for(const e of events.sort(pulseOrder))personal(e)
  return result(a)
}

// A conversion restores real HP but costs more of the shield already
// drawn on the bar. Never add it a second time beyond that shield.
export function barHealing(forecast){
  if(!forecast)return
  const soul=forecast.rows?.find(row=>row.key==='soulUntil')
  return soul?Math.max(0,forecast.hp-soul.hp):forecast.hp
}

export function pulseEstimate(row){
  const hp=Math.round(row.hp),mp=Math.round(row.mana)
  if(!mp)return hp+' HP'
  return (hp?hp+' HP · ':'')+mp+' MP'
}
