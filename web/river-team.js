import {manualHero} from './difficulty.js'
import {travel} from './nav.js'
import {bossName} from './river.js'
import {dist} from './kits.js'
import {activeCall,liveCall} from './signals.js'
import {inSight} from './vision.js'
import {dangerGap,dangerSources} from './river-attacks.js'
import {smitePriority,closingForSmite} from './objective-smite.js'
import {rememberMessage} from './team-messages.js'
import {nearbyThreat} from './objective-response.js'

// A jungler approaching a pit can ask for help before the first hit. A player
// engaging a boss also gets support even when the jungler is elsewhere.
function lead(g,b,team){
  const p=manualHero(g)
  if(team===p?.team&&p.hp&&!p.recall&&b.playerHit>g.time-4&&dist(p,b)<=14)return p
  return g.heroes.find(u=>u.team===team&&u.hp&&!u.retreat&&!u.recall&&
    u.camp===b&&dist(u,b)<=22)
}

function neededInLane(g,u,b){
  if(u.heroCombat>g.time-2&&dist(u,b)>12)return true
  return g.defenses.some(d=>d.hp&&d.team===u.team&&d.underAttackUntil>g.time&&
    (d.kind==='base'||d.lane===u.lane)&&dist(u,d)<=19)
}

function eligible(g,u,b){
  return u!==manualHero(g)&&u.hp>=u.max*.4&&u.mana>=u.maxMana*.12&&!u.recall&&!u.retreat&&
    !activeCall(g,u)&&!neededInLane(g,u,b)
}

export function organizeRiver(g){
  if(g.nextRiverCheck>g.time)return
  g.nextRiverCheck=g.time+.5
  g.riverTeams??=[null,null]
  for(const team of [0,1]){
    const last=g.riverTeams[team]
    g.riverTeams[team]=null
    if(team===g.player.team&&liveCall(g))continue
    let target,leader
    for(const b of g.bosses){
      if(!b.hp)continue
      const ally=lead(g,b,team)
      if(ally){
        target=b;leader=ally
        if(ally===manualHero(g))break
      }else if(!target&&b.aggro?.hp&&inSight(g,b,team))target=b
    }
    if(!target)continue
    const helpers=g.heroes.filter(u=>u.team===team&&u!==leader&&eligible(g,u,target)&&
      dist(u,target)<=28&&(!u.camp?.boss||u.camp===target))
    const covered=leader&&smitePriority(leader,g.time+7)
    const cost=u=>dist(u,target)-(covered?0:smitePriority(u,g.time+7))-(u.hero.lane==='Roaming'?5:0)-(last?.responders.has(u)?3:0)
    helpers.sort((a,b)=>cost(a)-cost(b))
    const responders=new Map(helpers.slice(0,2).map(u=>[u,u.life]))
    const same=last?.objective===target&&last.life===target.life
    if(team===g.player.team&&leader&&leader!==g.player&&!same&&!(g.nextRiverPing>g.time)){
      g.riverPing={type:'attack',x:target.x,y:target.y,objective:target,life:target.life,
        label:leader.hero.name+' · Attack '+bossName(target),at:g.time,until:g.time+3}
      g.nextRiverPing=g.time+18
      rememberMessage(g,'Attack '+bossName(target),'assets/signal-attack.png',leader)
    }
    g.riverTeams[team]={type:'attack',objective:target,life:target.life,responders,
      x:target.x,y:target.y,leader}
  }
}

export function riverPing(g){
  const ping=g.riverPing
  if(ping&&ping.until>g.time&&!liveCall(g)&&ping.objective.hp&&ping.objective.life===ping.life&&
    g.riverTeams[g.player.team]?.objective===ping.objective)return ping
}

export function riverOrder(g,u){
  const group=g.riverTeams?.[u.team]
  if(!group||group.responders.get(u)!==u.life)return null
  const b=group.objective
  if(!b.hp||b.life!==group.life||(u.team===g.player.team&&liveCall(g)))return null
  if(!group.leader&&!inSight(g,b,u.team))return null
  return group
}

// Screen for the jungler against visible enemies. Once the boss is in
// finishing range, help secure it instead of chasing a retreating hero.
export function riverTarget(g,u,order){
  const b=order.objective
  if(b.hp>b.max*.2&&!closingForSmite(g,u,b)){
    const threat=nearbyThreat(g,u,b)
    if(threat)return threat
  }
  return dist(u,b)<=14?b:null
}

// Probe the same collision grid and wall sliding as normal movement. Among
// similarly short escapes, favor staying in attack range on the safe side.
export function escapeHeading(u,b,zone,unsafe){
  let best=-Infinity,heading
  const away=u.x===zone.x&&u.y===zone.y&&u.spawn?
    Math.atan2(u.spawn.y-u.y,u.spawn.x-u.x):Math.atan2(u.y-zone.y,u.x-zone.x)
  for(let i=0;i<24;i++){
    const angle=away+i*Math.PI/12
    const v={x:Math.cos(angle),y:Math.sin(angle)}
    const probe={x:u.x,y:u.y}
    let steps=0
    while(steps<(zone.kind==='pulse'?32:24)&&dangerGap(probe,zone)<.35){
      travel(probe,v,.3)
      steps++
    }
    if(unsafe?.(probe))continue
    const gap=dangerGap(probe,zone)
    const score=(gap>0?10:gap)-steps*.3-(b?Math.max(0,dist(probe,b)-u.range)*.18:0)
    if(score>best){best=score;heading=v}
  }
  return heading
}

export function evadeSlam(g,u,dt){
  for(const b of dangerSources(g)){
    const zone=b.impact
    if(zone?.kind==='gust'&&u.indomitable>zone.at)continue
    // A dodge step can carry the bot beyond the warning margin.
    // Hold it clear so it cannot dash back into the slam before impact.
    if(!b.hp||!zone||zone.hit||zone.at<g.time)continue
    const gap=dangerGap(u,zone)
    if(gap>(u.dodge?.zone===zone?1.5:.5))continue
    if(u.invulnerable>zone.at||u.recall&&u.recall<zone.at||!inSight(g,zone,u.team))continue
    if(gap>.15){
      // Don't immediately path back into the warning to resume combat.
      const call=activeCall(g,u)
      const engaged=call?call.objective===b:u.camp===b||riverOrder(g,u)?.objective===b
      if(!u.recall&&!u.retreat&&engaged&&dist(u,b)<=u.range)g.attack(u,b)
      return true
    }
    if(u.dodge?.zone!==zone||u.dodge.recheck<=g.time)
      u.dodge={zone,heading:escapeHeading(u,b,zone),recheck:g.time+.2}
    g.walk(u,u.dodge.heading,dt)
    return true
  }
  u.dodge=null
  return false
}
