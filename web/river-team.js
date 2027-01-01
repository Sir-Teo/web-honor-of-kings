import {manualHero} from './difficulty.js'
import {travel} from './nav.js'
import {bossName} from './river.js'
import {dist} from './kits.js'
import {activeCall,liveCall} from './signals.js'
import {inSight} from './vision.js'
import {dangerGap,dangerZones,riverPending} from './river-attacks.js'
import {smitePriority,closingForSmite} from './objective-smite.js'
import {rememberMessage} from './team-messages.js'
import {nearbyThreat} from './objective-response.js'
import {arrivalAt} from './travel-time.js'
import {basicDeadline} from './attack-speed.js'
import {commonSkills} from './common.js'
import {phaseOf,knownPit} from './river-clock.js'

const radius=28,windowSeconds=7

function occupied(g,u){
  const post=g.defenders?.get(u)
  return u.teleport||g.portal.channel?.u===u||post?.life===u.life&&post.order.objective.hp
}

// A jungler approaching a pit can ask for help before the first hit. A player
// engaging a boss also gets support even when the jungler is elsewhere.
function lead(g,b,team){
  const site=knownPit(g,b,team)
  const p=manualHero(g)
  if(team===p?.team&&p.hp&&!p.recall&&!occupied(g,p)&&b.playerHit>g.time-4&&dist(p,site)<=14)return p
  return g.heroes.find(u=>u.team===team&&u.hp&&!u.retreat&&!u.recall&&
    u.camp===b&&!occupied(g,u)&&dist(u,site)<=22)
}

function neededInLane(g,u,b){
  if(u.heroCombat>g.time-2&&dist(u,b)>12)return true
  return g.defenses.some(d=>d.hp&&d.team===u.team&&d.underAttackUntil>g.time&&
    (d.kind==='base'||d.lane===u.lane)&&dist(u,d)<=19)
}

function eligible(g,u,b){
  return u!==manualHero(g)&&u.hp>=u.max*.4&&u.mana>=u.maxMana*.12&&!u.recall&&!u.retreat&&
    !occupied(g,u)&&!(u.beam>g.time)&&!neededInLane(g,u,b)
}

// A shot windup prevents walking, but still allows Smite in place.
// A cooldown or silence can run out while the helper is on the way.
function smitePlan(g,u,b,until){
  const priority=smitePriority(u,until)
  if(!priority||u.silence>=until||u.beam>g.time)return
  const reach=commonSkills.smite.radius
  const at=dist(u,b)<=reach?Math.max(g.time,u.stun,u.moonUntil||0):arrivalAt(g,u,b,reach)
  if(at<until)return {at,priority}
}

function recruit(g,team,b,leader,last){
  const site=knownPit(g,b,team)
  const end=b.training?Infinity:phaseOf(b).until??Infinity
  // riverPhase retires this boss before heroes act on the departure tick.
  const until=Math.min(g.time+windowSeconds,end-1e-8)
  const covered=leader&&smitePlan(g,leader,site,until)
  const choices=[]
  for(const u of g.heroes){
    if(u.team!==team||u===leader||u.camp?.boss&&u.camp!==b)continue
    const distance=dist(u,site)
    if(distance>radius||!eligible(g,u,site))continue
    const smite=smitePlan(g,u,site,until)
    const reach=g.attackReach(u)
    let at=smite?.at??Infinity
    if(!smite||reach>commonSkills.smite.radius)
      at=Math.min(at,Math.max(basicDeadline(u),arrivalAt(g,u,site,reach)))
    if(!(at<until))continue
    // Score time to a useful position. Keep the existing travel allowances
    // in map units, and only retain a seat for the same life at this pit.
    const bonus=covered?0:smite?.priority??0
    const keep=last?.responders.get(u)===u.life?3:0
    const cost=(at-g.time)*radius/windowSeconds-bonus-(u.hero.lane==='Roaming'?5:0)-keep
    choices.push({u,cost,distance})
  }
  choices.sort((a,b)=>a.cost-b.cost||a.distance-b.distance)
  return new Map(choices.slice(0,2).map(({u})=>[u,u.life]))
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
      }else if(!target&&inSight(g,b,team)&&b.aggro?.hp)target=b
    }
    if(!target)continue
    const same=last?.objective===target&&last.life===target.life
    const responders=recruit(g,team,target,leader,same?last:null)
    const {x,y}=knownPit(g,target,team)
    if(team===g.player.team&&leader&&leader!==g.player&&!same&&!(g.nextRiverPing>g.time)){
      g.riverPing={type:'attack',x,y,objective:target,life:target.life,
        label:leader.hero.name+' · Attack '+bossName(target),at:g.time,until:g.time+3}
      g.nextRiverPing=g.time+18
      rememberMessage(g,'Attack '+bossName(target),'assets/signal-attack.png',leader)
    }
    g.riverTeams[team]={type:'attack',objective:target,life:target.life,responders,
      x,y,leader}
  }
}

export function riverPing(g){
  const ping=g.riverPing
  if(ping&&ping.until>g.time&&!liveCall(g)&&ping.objective.hp&&ping.objective.life===ping.life&&
    g.riverTeams[g.player.team]?.objective===ping.objective)return ping
}

export function riverOrder(g,u){
  const group=g.riverTeams?.[u.team]
  if(!group||group.responders.get(u)!==u.life||occupied(g,u))return null
  const b=group.objective
  if(!b.hp||b.life!==group.life||(u.team===g.player.team&&liveCall(g)))return null
  if(!group.leader&&!inSight(g,b,u.team))return null
  return group
}

// Screen for the jungler against visible enemies. Once the boss is in
// finishing range, help secure it instead of chasing a retreating hero.
export function riverTarget(g,u,order){
  const b=order.objective
  if(knownPit(g,b,u.team)!==b)return null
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
  const zones=dangerZones(g)
  let hold
  for(const [b,zone] of zones){
    if(zone?.kind==='gust'&&u.indomitable>zone.at)continue
    // A dodge step can carry the bot beyond the warning margin.
    // Hold it clear so it cannot dash back into the slam before impact.
    if(!riverPending(zone,u))continue
    const gap=dangerGap(u,zone)
    if(gap>(u.dodge?.zone===zone?1.5:.5))continue
    if(u.invulnerable>zone.at||u.recall&&u.recall<zone.at||!inSight(g,zone,u.team))continue
    // Being clear of the first ring does not make it safe to stop.
    if(gap>.15){hold??=b;continue}
    if(u.dodge?.zone!==zone||u.dodge.recheck<=g.time){
      const unsafe=zones.length>1?point=>zones.some(([,other])=>other!==zone&&riverPending(other,u)&&
        dangerGap(point,other)<.15&&inSight(g,other,u.team)):null
      const heading=escapeHeading(u,b,zone,unsafe)??escapeHeading(u,b,zone)
      u.dodge={zone,heading,recheck:g.time+.2}
    }
    g.walk(u,u.dodge.heading,dt)
    return true
  }
  if(hold){
    // Keep fighting from outside the danger area without walking back in.
    const call=activeCall(g,u)
    const engaged=call?call.objective===hold:u.camp===hold||riverOrder(g,u)?.objective===hold
    if(!u.recall&&!u.retreat&&engaged&&dist(u,hold)<=u.range)g.attack(u,hold)
    return true
  }
  u.dodge=null
  return false
}
