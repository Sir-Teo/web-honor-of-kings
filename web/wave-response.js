import {dist} from './kits.js'
import {targetable} from './targeting.js'
import {needsRetreat} from './difficulty.js'
import {walkReadyAt} from './travel-time.js'
import {waveIntercept,wavePaths} from './wave-intercept.js'

function legal(g,u,m){
  return m.kind==='minion'&&!m.flight&&m.team===1-u.team&&targetable(m,g.time)&&
    !g.concealed(m,u.team)&&g.canPressure(u,m)
}

const inReach=(g,c,u,reach)=>c.squad.find(m=>dist(u,m)<=reach&&legal(g,u,m))

export function waveInRange(g,c,u){
  return !!inReach(g,c,u,g.attackReach(u))
}

// Hit a reachable soldier first, keeping the marked one first on ties.
// Outside attack range walk toward the member used for this bot's ETA,
// even before the squad reaches the usual local targeting radius.
export function clearTarget(g,u,c){
  const reach=g.attackReach(u),preferred=c.waveChecks.get(u)?.target
  let nearest=14,other=null,planned
  for(const m of c.squad){
    if(!legal(g,u,m))continue
    const gap=dist(u,m)
    if(gap<=reach)return m
    if(m===preferred)planned=m
    if(gap<=nearest&&(!other||gap<nearest)){other=m;nearest=gap}
  }
  return planned||other
}

function available(g,c,u,life){
  if(u.life!==life||!u.hp||u.retired||u.recall||u.retreat||needsRetreat(u)||u.teleport||
    g.portal.channel?.u===u||u.stun>=c.until||u.moonUntil>=c.until||u.beam>=c.until)return false
  // Clearing a different lane must not strip the last gate of its
  // defender. A wave already at the defended structure is local.
  const post=g.defenders?.get(u)
  const d=post?.life===life&&post.order.objective
  return !d?.hp||d.lane===c.waveTarget.lane||c.squad.some(m=>dist(d,m)<=d.range+2)
}

function estimate(g,c,u,paths){
  const reach=g.attackReach(u),lock=walkReadyAt(u)
  // A committed swing delays walking but can still clear the wave
  // from here. Stun, stasis and stationary spells delay either action.
  const ready=Math.max(u.stun||0,u.moonUntil||0,u.beam||0,u.walkFrom||0,u.shotReady||0,u.star?.returnAt||0)
  let target=ready<=g.time&&inReach(g,c,u,reach)
  let at=target?g.time:c.until
  if(!target)for(const m of c.squad){
    const eta=waveIntercept(g,u,m,reach,at,paths)
    if(eta<at){target=m;at=eta}
  }
  if(target)return {u,at,target,lock,reach,x:u.x,y:u.y,mx:target.x,my:target.y,
    moving:target.moving,count:c.squad.length,next:g.time+.5}
}

function record(c,choice){
  c.waveChecks.set(choice.u,choice)
  c.waveArrivals.set(choice.u,choice.at)
}

// Refresh twice per second, or sooner when a walk is interrupted,
// the target changes its march or someone is displaced across terrain.
function current(g,c,u,last){
  const m=last.target
  return last.next>g.time&&last.count===c.squad.length&&last.lock>=walkReadyAt(u)&&
    last.reach===g.attackReach(u)&&last.moving===m.moving&&dist(u,last)<=4&&
    Math.hypot(m.x-last.mx,m.y-last.my)<=4&&legal(g,u,m)
}

export function assignWave(g,c,allies){
  c.responders=new Map()
  c.waveArrivals=new Map()
  c.waveChecks=new Map()
  c.waveReserve=new Map()
  c.replyUntil=Math.min(c.until,g.time+3)
  for(const u of allies)if(available(g,c,u,u.life))c.waveReserve.set(u,u.life)
  updateWave(g,c)
}

// Share a march projection across responders and reserves. Retain a
// healthy commitment even if another ally moves closer to the squad.
export function updateWave(g,c){
  let paths,changed=false
  const route=u=>estimate(g,c,u,paths??=wavePaths(g,c.squad,g.player.team,c.until))
  for(const [u,life] of c.responders){
    if(available(g,c,u,life)){
      if(current(g,c,u,c.waveChecks.get(u)))continue
      const choice=route(u)
      if(choice){record(c,choice);continue}
    }
    c.responders.delete(u)
    c.waveArrivals.delete(u)
    c.waveChecks.delete(u)
    changed=true
  }
  if(c.responders.size<2&&c.waveReserve.size&&(changed||!(c.nextWaveFill>g.time))){
    const choices=[]
    for(const [u,life] of c.waveReserve){
      if(!available(g,c,u,life)||!c.squad.some(m=>dist(u,m)<=34))continue
      const choice=route(u)
      if(choice)choices.push(choice)
    }
    choices.sort((a,b)=>a.at-b.at||dist(a.u,c)-dist(b.u,c))
    for(const choice of choices){
      if(c.responders.size>=2)break
      const {u}=choice
      c.waveReserve.delete(u)
      c.responders.set(u,u.life)
      record(c,choice)
      changed=true
    }
    c.nextWaveFill=g.time+.5
  }
  if(changed)c.replyUntil=Math.min(c.until,g.time+3)
}
