import {dist} from './kits.js'
import {opponentLevel} from './difficulty.js'
import {speedToward} from './movement.js'
import {attackEdge} from './ground-route.js'
import {targetable} from './targeting.js'
import {laneShareRadius} from './farming.js'
import {routeLength} from './nav.js'
import {recallDuration} from './recall.js'
import {activeCall,liveCall,objectiveName} from './signals.js'
import {rememberMessage} from './team-messages.js'
import {covered} from './structures.js'

// A broken inner tower opens the approach to high ground. Only act on
// visible units, public structure damage and the fall of our own towers.
function pressure(g,d,breaches){
  let troops=0,heroes=0
  for(const e of g.units){
    if(e.team!==1-d.team||!e.hp||e.flight||(!e.hero&&e.kind!=='minion'))continue
    const gap=dist(e,d)
    if(gap>d.range+10||g.concealed(e,d.team))continue
    if(e.hero)heroes++
    else if(breaches?gap<=d.range||breaches.some(t=>t.lane===e.lane):d.lane===e.lane)troops++
  }
  const hit=d.underAttackUntil>g.time
  if(!hit&&!troops)return
  const score=(hit?20:0)+heroes*3+troops+1-d.hp/d.max
  return {type:'gather',objective:d,x:d.x,y:d.y,score,heroes,troops,hit}
}

function priority(g,team){
  const base=g.bases[team]
  const high=g.defenses.filter(d=>d.team===team&&d.tier===1)
  const breaches=high.filter(d=>!d.hp)
  if(breaches.length){
    const threat=pressure(g,base,breaches)
    if(threat)return threat
    // Cover the short gap in vision between the last tower falling
    // and the wave reaching the crystal's sight ring.
    if(breaches.some(d=>d.destroyedAt>g.time-8))
      return {type:'gather',objective:base,x:base.x,y:base.y}
  }
  let best
  for(const d of high){
    if(!d.hp||g.locked(d))continue
    const threat=pressure(g,d)
    if(threat&&(!best||best.score<threat.score))best=threat
  }
  return best
}

// Re-evaluate team assignments only three times a second. Keep a small
// preference for a defender already en route to avoid swapping each tick.
export function organizeDefense(g){
  if(g.practice||g.nextDefenseCheck>g.time+1e-8)return
  g.nextDefenseCheck=g.time+1/3
  const previous=g.defenders
  g.defenders=new Map()
  for(const team of [0,1]){
    if(!g.defenses.some(d=>d.team===team&&d.tier===2&&!d.hp))continue
    const order=priority(g,team)
    if(!order)continue
    const d=order.objective,enemy=g.bases[1-team]
    order.label='Defend '+objectiveName(g,d)
    const race=!g.locked(enemy)&&covered(g,enemy)
    const choices=[]
    for(const u of g.heroes){
      if(u.team!==team||!u.hp||u.retreat||activeCall(g,u)||opponentLevel(g,u)==='Easy')continue
      if(race&&dist(u,enemy)<=enemy.range)continue
      const gap=dist(u,d)
      const cost=gap-(previous?.get(u)?.order.objective===d?4:0)
      choices.push({u,cost,gap})
    }
    choices.sort((a,b)=>a.cost-b.cost)
    // Don't recall the whole team for an unescorted wave. Keep the
    // full response to a fresh breach, a damaged crystal or a dive.
    const waveOnly=d.kind==='base'&&order.troops&&!order.heroes&&d.hp>d.max/2&&
      !g.defenses.some(t=>t.team===team&&t.tier===1&&t.destroyedAt>g.time-8)
    let count=waveOnly?(order.hit?2:1):d.kind==='base'?choices.length:Math.min(4,1+order.heroes+(order.hit?1:0))
    for(const {u,gap} of choices){
      if(!count)break
      // A distant player can ignore the fight. Reserve the response for
      // a bot too. Only bot() consumes orders, never playerActions().
      if(u!==g.player||!waveOnly&&gap<=d.range)count--
      const speed=speedToward(g,u,d)
      const recall=!u.recall&&gap>speed*recallDuration&&
        routeLength(u,d)>speed*recallDuration+routeLength(u.spawn,d)
      g.defenders.set(u,{life:u.life,order,recall})
    }
  }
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

export function recallToDefend(g,u){
  if(!g.defenders.get(u)?.recall||u.lastFight>g.time-1||
     g.shots.some(s=>s.v===u&&s.life===u.life&&!s.done))return false
  if(g.heroes.some(e=>e.team!==u.team&&e.hp&&dist(e,u)<=Math.max(12,e.range+2)&&
     !g.concealed(e,u.team)))return false
  return g.toggleRecall(u)
}
