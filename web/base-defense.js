import {fork} from './unit.js'
import {dist} from './kits.js'
import {opponentLevel,manualHero,needsRetreat} from './difficulty.js'
import {basicDeadline} from './attack-speed.js'
import {defenseTarget} from './defense-response.js'
import {arrivalAt,walkReadyAt} from './travel-time.js'
import {attackEdge} from './ground-route.js'
import {targetable} from './targeting.js'
import {laneShareRadius} from './farming.js'
import {recallDuration} from './recall.js'
import {endRecall,nimbusDelay,nimbusTime} from './wukong.js'
import {activeCall,liveCall,objectiveName} from './signals.js'
import {rememberMessage} from './team-messages.js'
import {covered} from './structures.js'

// A broken inner tower opens the approach to high ground. Only act on
// visible units, public structure damage and the fall of our own towers.
function pressure(g,d,breaches){
  let troops=0,heroes=0,marked=false
  for(const e of g.units){
    if(e.team!==1-d.team||!e.hp||e.flight||(!e.hero&&e.kind!=='minion'))continue
    const gap=dist(e,d)
    if(gap>d.range+10||g.concealed(e,d.team))continue
    if(e.hero)heroes++
    else if(breaches?gap<=d.range||breaches.some(t=>t.lane===e.lane):d.lane===e.lane){
      troops++
      if(g.call?.squad?.includes(e))marked=true
    }
  }
  const hit=d.underAttackUntil>g.time
  if(!hit&&!troops)return
  const score=(hit?20:0)+heroes*3+troops+1-d.hp/d.max
  return {type:'gather',objective:d,x:d.x,y:d.y,score,heroes,troops,hit,marked}
}

function priorities(g,team){
  const base=g.bases[team]
  const high=g.defenses.filter(d=>d.team===team&&d.tier===1)
  const breaches=high.filter(d=>!d.hp)
  const orders=[]
  if(breaches.length){
    const threat=pressure(g,base,breaches)
    const fresh=breaches.some(d=>d.destroyedAt>g.time-8)
    // Cover the short gap in vision after losing a tower. Commit the
    // whole defense to an escorted push or a weakened crystal.
    if(fresh||threat&&(!threat.troops||threat.heroes||base.hp<=base.max/2))
      return [threat||{type:'gather',objective:base,x:base.x,y:base.y}]
    if(threat)orders.push({...threat,waveOnly:true})
  }
  const gates=[]
  for(const d of high){
    if(!d.hp||g.locked(d))continue
    const threat=pressure(g,d)
    if(threat)gates.push(threat)
  }
  return orders.concat(gates.sort((a,b)=>b.score-a.score))
}

function required(g,order){
  const d=order.objective
  if(d.kind==='base'&&!order.waveOnly)return 5
  let count=order.waveOnly?(order.hit?2:1):Math.min(4,1+order.heroes+(order.hit?1:0))
  // A local clear or defense order already covers this post. A bot
  // retreating, on another life or far away cannot replace a guard.
  if(order.marked||g.call?.objective===d){
    for(const u of g.heroes){
      if(u.team===d.team&&u.hp&&!u.retreat&&!needsRetreat(u)&&!u.recall&&
        dist(u,d)<=d.range+10&&activeCall(g,u))count--
    }
  }
  return count
}

function guardArrival(g,u,d,origin=u,depart=g.time){
  // Outside the local scan, estimate the target we'd pick at the post.
  // Only move the scoring position. Team vision and speed stay live.
  const guard=origin===u?u:Object.assign(fork(u),{x:origin.x,y:origin.y})
  const target=defenseTarget(g,guard,d)||defenseTarget(g,Object.assign(fork(u),{x:d.x,y:d.y}),d)
  if(!target)return arrivalAt(g,u,d,2.5,origin,depart)
  const ready=Math.max(depart,basicDeadline(u))
  const reach=g.attackReach(u,ready)
  const at=Math.max(ready,arrivalAt(g,u,target,reach,origin,depart))
  // An empowered attack can expire during the approach.
  const remaining=g.attackReach(u,at)
  return remaining<reach?Math.max(ready,arrivalAt(g,u,target,remaining,origin,depart)):at
}

function returnAt(g,u){
  const end=u.recall||Math.max(g.time,walkReadyAt(u),u.silence||0)+recallDuration
  if(u.hero.id!==167||u.nimbus||dist(u,u.spawn)<1)return end
  const launch=Math.max(g.time,end-recallDuration+nimbusDelay)
  return Math.min(end,launch+nimbusTime(dist(u,u.spawn)))
}

function safeRecall(g,u){
  return !(u.lastFight>g.time-1||g.shots.some(s=>s.v===u&&s.life===u.life&&!s.done)||
    g.heroes.some(e=>e.team!==u.team&&e.hp&&dist(e,u)<=Math.max(12,e.range+2)&&
      !g.concealed(e,u.team)))
}

function journey(g,u,order,previous){
  const d=order.objective
  const walk=u.recall?Infinity:guardArrival(g,u,d)
  const back=returnAt(g,u)
  const home=back<walk&&(u.recall||safeRecall(g,u))?guardArrival(g,u,d,u.spawn,back):Infinity
  // Prefer a defender already on the way when the difference is small.
  const last=previous?.get(u)
  const same=last?.life===u.life&&last.order.objective===d
  const cost=Math.min(walk,home)-g.time-(same?1:0)
  return {u,order,cost,recall:!u.recall&&home<walk}
}

// Allocate the most urgent posts first, then minimize combined travel
// across those posts. Picking the nearest bot independently can send a
// guard across the base and make a distant ally backfill its empty gate.
// There are at most five slots and 120 complete assignments.
function dispatch(g,orders,available,previous){
  const slots=[]
  let player=manualHero(g)
  for(const order of orders){
    const d=order.objective
    let count=required(g,order)
    if(count<=0)continue
    if(player?.team===d.team&&player.hp&&!order.waveOnly&&dist(player,d)<=d.range){
      count--
      player=null
    }
    if(count<=0)continue
    order.label='Defend '+objectiveName(g,d)
    const trips=available.map(u=>journey(g,u,order,previous)).filter(t=>Number.isFinite(t.cost)).sort((a,b)=>a.cost-b.cost)
    for(let i=0;i<count&&i<trips.length&&slots.length<available.length;i++)slots.push(trips)
    if(slots.length===available.length)break
  }
  if(!slots.length)return
  let best=Infinity,plan=[]
  const chosen=[]
  function assign(i,cost){
    if(i===slots.length){
      if(cost<best){best=cost;plan=chosen.slice()}
      return
    }
    for(const trip of slots[i]){
      if(chosen.some(c=>c.u===trip.u))continue
      chosen.push(trip)
      assign(i+1,cost+trip.cost)
      chosen.pop()
    }
  }
  if(slots[0]===slots.at(-1))plan=slots[0].slice(0,slots.length)
  // A displaced hero off the mesh may also be unable to Recall. Keep
  // the more urgent posts staffed if no complete plan is possible.
  else while(slots.length&&!plan.length){
    assign(0,0)
    slots.pop()
  }
  for(const {u,order,recall} of plan)g.defenders.set(u,{life:u.life,order,recall})
}

export function organizeDefense(g){
  if(g.practice||g.nextDefenseCheck>g.time+1e-8)return
  g.nextDefenseCheck=g.time+1/3
  const previous=g.defenders
  g.defenders=new Map()
  for(const team of [0,1]){
    if(!g.defenses.some(d=>d.team===team&&d.tier===2&&!d.hp))continue
    const orders=priorities(g,team)
    if(!orders.length)continue
    const enemy=g.bases[1-team],race=!g.locked(enemy)&&covered(g,enemy)
    const available=[]
    for(const u of g.heroes){
      if(u.team!==team||u===manualHero(g)||!u.hp||u.retreat||activeCall(g,u)||opponentLevel(g,u)==='Easy')continue
      if(race&&dist(u,enemy)<=enemy.range)continue
      available.push(u)
    }
    if(available.length)dispatch(g,orders,available,previous)
  }
  reviewRecalls(g)
  announceDefense(g)
}

// A teammate's gather marker is advisory. It must never consume the
// player's command, radio cooldown, or ability to choose responders.
function announceDefense(g){
  const last=g.defenseSignal
  let speaker,order
  for(const [u,post] of g.defenders){
    if(u.team!==g.player.team||u===g.player)continue
    speaker=u;order=post.order
    break
  }
  if(!speaker||liveCall(g)){g.defenseSignal=null;return}
  if(last?.objective===order.objective)return
  // A breach may supersede a recent tower marker immediately.
  const breach=order.objective.kind==='base'
  if(g.nextDefensePing>g.time&&(!breach||g.nextCrystalPing>g.time)){
    g.defenseSignal=null
    return
  }
  g.nextDefensePing=g.time+15
  if(breach)g.nextCrystalPing=g.nextDefensePing
  g.defenseSignal={...order,at:g.time,until:g.time+3,compact:order.label,label:speaker.hero.name+' · '+order.label}
  rememberMessage(g,order.label,'assets/signal-gather.png',speaker)
}

export function defensePing(g){
  const c=g.defenseSignal
  if(c?.until>g.time&&c.objective.hp&&!liveCall(g))return c
}

export function defenseOrder(g,u){
  const post=g.defenders?.get(u)
  if(!post||post.life!==u.life||!post.order.objective.hp||activeCall(g,u))return
  return post.order
}

// A responder can see a stalled wave before it is close enough to
// threaten the tower. A ranged defender can reach the last hit from
// inside cover. Leave the usual defense target in charge during dives.
export function guardWave(g,u,d,dt){
  if(d.kind!=='tower'||d.stun>g.time||u.hp<u.max*.55||u.range<=5||
     u.heroCombat>g.time-3||dist(u,d)>d.range)return false
  const reach=Math.min(g.attackReach(u),laneShareRadius-.15)
  let target,nearest=Infinity
  for(const m of g.units){
    if(m.team!==1-u.team||m.flight||!m.hp)continue
    if(m.hero){
      if(dist(m,d)<=d.range+10&&!g.concealed(m,u.team))return false
      continue
    }
    if(m.kind!=='minion'||m.lane!==d.lane||!targetable(m,g.time)||m.invulnerable>g.time||
       m.immune>g.time||dist(d,m)>d.range+reach||g.concealed(m,u.team))continue
    const gap=dist(u,m)
    if(gap>=nearest)continue
    // Both endpoints must be in cover and the segment must be walkable.
    // Never take a route around a wall to reach this optional attack.
    const edge=attackEdge(u,m,reach,gap)
    if(!edge||dist(edge,d)>d.range)continue
    target=m
    nearest=gap
  }
  if(!target)return false
  if(nearest>reach)g.walkTo(u,target,dt,true,reach)
  else g.attack(u,target)
  return true
}

// Record only the channel that this order started. A later Recall for
// health, a manual cast or a Nimbus flight has its own destination.
const returns=new WeakMap()
function reviewRecalls(g){
  for(const u of g.heroes){
    const intent=returns.get(u)
    if(!intent)continue
    if(!u.hp||intent.life!==u.life||intent.until!==u.recall||u.nimbus){
      returns.delete(u)
      continue
    }
    // Brief gaps in sight or a change of gate can cost a decision or
    // two. Require a full second without an assignment before resuming.
    if(g.defenders.has(u)||activeCall(g,u)){
      intent.clearAt=null
      continue
    }
    intent.clearAt??=g.time+1
    if(g.time+1e-8<intent.clearAt||u.retreat||u.hp<u.max*.65||u.mana<u.maxMana*.3)continue
    returns.delete(u)
    endRecall(u)
  }
}

export function recallToDefend(g,u){
  if(!g.defenders.get(u)?.recall||!safeRecall(g,u)||!g.toggleRecall(u))return false
  returns.set(u,{life:u.life,until:u.recall})
  return true
}
