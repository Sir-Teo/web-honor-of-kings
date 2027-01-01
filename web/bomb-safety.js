import {bombHit} from './sun-bin.js'
import {minionMagicDamage} from './strikes.js'
import {bossMultiplier} from './river-rewards.js'
import {projectSpellSequence} from './team-aid.js'
import {blastMotion,pulseRoute} from './river-motion.js'
import {halberdPoint,halberdPosition} from './lu-bu.js'
import {insideBlast,steering,steeringPath} from './ground-steering.js'
import {dist} from './kits.js'
import {reacted} from './difficulty.js'
import {travel} from './nav.js'
import {crossesRing} from './ground-route.js'
import {covered} from './structures.js'
import {visibleWarning} from './vision.js'

// Time Bomb detonates at the contact position when the direct hit
// kills its carrier. Use only a visible interceptor. Reuse the combat
// forecast for shields, healing, Shroud and lethal damage protection.
export function instantBomb(g,u,e,at,point,shot,viewer=u.team){
  if(!e.hp||e.invulnerable>at||e.shroud>at||e.teleportGuards||g.practice?.guard.has(e))return false
  const rank=shot?.rank??u.ranks[0]-1
  if(rank<0)return false
  const power=bombHit(rank,shot?.magic??u.magic??0)
  if(!e.hero)return minionMagicDamage(g,u,e,power*bossMultiplier(u,e,at),at,e.hp,point)>=e.hp
  const hit={u,at,slot:0,power,magic:true,spell:true}
  const {events}=projectSpellSequence(g,e,[hit],viewer)
  return events[0]?.hp===0&&!events[0].blocked
}

// The countdown belongs to the carrier. It remains visible when the
// caster leaves sight, and a neutral monster can carry either team's bomb.
function exposed(u,b){
  return u.hp>0&&!(u.invulnerable>b.until||u.untargetableUntil>b.until)&&!!halberdPoint(u,b.until)
}

// The fuse and the heroes in its blast move before the detonation job.
// A Flash preview supplies a fixed destination for the blinking hero.
export function bombPoint(g,e,at){
  if(!e.hero||g.replay)return e
  // Lu Bu can carry a live fuse through the air even though the
  // explosion cannot hurt him between takeoff and landing.
  if(e.halberd)return halberdPosition(e,at)
  if(e.nimbus)return pulseRoute(g,e).targetAt(at)
  const dash=blastMotion(g,e)
  if(dash)return dash(at)
  // Project the local stick only inside the defense warning window.
  return at-g.time<=.9+1e-8&&steering(g,e)?steeringPath(g,e)(at):e
}

export function bombAdvice(g,carrier){
  const p=g.replay?g.input.spectator??g.player:g.player
  const b=carrier.bomb
  if(!b)return
  const team=b.owner?.team??b.team
  if(!(b.until>g.time)||team==null||team===p.team||!p.hp||!carrier.hp)return
  const center=bombPoint(g,carrier,b.until)
  if(carrier!==p){
    if(exposed(p,b)&&dist(bombPoint(g,p,b.until),center)<=b.radius)return 'Move out'
  }else if(g.heroes.some(h=>h!==p&&h.team===p.team&&exposed(h,b)&&dist(bombPoint(g,h,b.until),center)<=b.radius)){
    return 'Spread out'
  }
}

export function blastAllies(g,u,point){
  const b=u.bomb
  return g.heroes.filter(h=>h!==u&&h.team===u.team&&exposed(h,b)&&
    !(h.shroud>b.until||h.teleportGuards||g.practice?.guard.has(h))&&dist(bombPoint(g,h,b.until),point)<=b.radius)
}

// The fuse belongs to the carrier, even if Sun Bin has left vision.
// Flash moves an attached blast with the hero. A bot may still Flash
// away from teammates when its own hit is unavoidable.
export function flashBomb(g,u,point,bot,consider){
  if(!(g.bombUntil>g.time))return
  for(const e of g.units){
    const b=e.bomb
    if(!b?.owner||!e.hp||b.owner.team===u.team||b.owner.retired||b.until<=g.time||g.concealed(e,u.team))continue
    const at=b.until
    if(e===u){
      if(blastAllies(g,u,point).length)consider({at,clear:false,label:'Blast near ally'})
      else if(!bot&&exposed(u,b)&&!(u.shroud>at))consider({at,clear:false,label:'Bomb follows'})
    }else if(exposed(u,b)&&!(u.shroud>at)){
      const center=bombPoint(g,e,at)
      if(dist(point,center)<=b.radius)consider({at,clear:false,label:'In bomb blast'})
      else if(dist(bombPoint(g,u,at),center)<=b.radius)consider({at,clear:true,label:'Clears blast'})
    }
  }
}

export function nearbyBomb(g){
  if(!(g.bombUntil>g.time))return
  let first
  for(const e of g.units){
    if(e===g.player||!e.bomb||g.concealed(e,g.player.team)||!bombAdvice(g,e))continue
    if(!first||e.bomb.until<first.bomb.until)first=e
  }
  return first
}

// Trace the same bank slides as walking. On a carrier the circles to
// leave are centered on teammates. Choose one way out of the whole group
// without dragging the explosion onto another hero on the far side.
function separation(g,u,b,centers,carrying){
  const radius=b.radius,nearest=centers.reduce((a,c)=>dist(u,c)<dist(u,a)?c:a)
  let angle=Math.atan2(u.y-nearest.y,u.x-nearest.x)
  if(u.x===nearest.x&&u.y===nearest.y)angle=(u.team===0)===carrying?Math.PI*.75:-Math.PI*.25
  const towers=g.defenses.filter(d=>d.team!==u.team&&d.hp&&!(d.stun>g.time)&&
    dist(u,d)<=d.range+6&&!covered(g,d))
  const warnings=g.warnings.filter(w=>w.team!==u.team&&w.at<=b.until&&visibleWarning(g,w,u))
  const outside=centers.filter(c=>dist(c,u)>radius).map(c=>({x:c.x,y:c.y,range:radius}))
  const count=p=>centers.reduce((n,c)=>n+(dist(p,c)<=radius),0)
  const initial=count(u)
  let best=-Infinity,heading
  for(let i=0;i<16;i++){
    const a=angle+i*Math.PI/8,v={x:Math.cos(a),y:Math.sin(a)}
    const max=Math.min(6,g.walkSpeed(u,v)*(b.until-g.time))
    const probe={x:u.x,y:u.y}
    for(let d=0;d<max-1e-8;){
      const step=Math.min(.3,max-d)
      const from={x:probe.x,y:probe.y}
      travel(probe,v,step)
      d+=step
      if(dist(from,probe)<1e-6||towers.some(t=>dist(from,t)>t.range?crossesRing(from,probe,t):dist(probe,t)<dist(from,t)))break
      if(warnings.some(w=>insideBlast(w,probe)&&dist(probe,w)<=dist(from,w)))break
      // Check the entire crossing. Death or Purify can trigger the
      // explosion on the way past a teammate who started outside.
      if(outside.some(c=>crossesRing(from,probe,c)))break
      const remaining=count(probe)
      if(remaining>=initial)continue
      const clear=centers.every(c=>dist(c,probe)>radius+.28)
      const score=(initial-remaining)*10+(clear?1:0)-d*.1
      if(score>best){best=score;heading=v}
      if(clear)break
    }
  }
  return heading
}

export function evadeBomb(g,u,dt){
  if(!(g.bombUntil>g.time))return false
  for(const e of g.units){
    const b=e.bomb
    if(!b?.owner||!e.hp||b.owner.team===u.team||b.until<=g.time||u.recall&&u.recall<b.until||
      g.concealed(e,u.team)||!reacted(g,u,b,dt))continue
    const carrying=e===u
    if(!carrying&&!exposed(u,b))continue
    // A wounded carrier can die and detonate early. Otherwise keep
    // fighting until there is time for a full crossing and a turn.
    const left=b.until-g.time
    if(e.hp>e.max*.35&&left>.6+b.radius/g.walkSpeed(u))continue
    const centers=carrying?g.heroes.filter(h=>h!==u&&h.team===u.team&&exposed(h,b)&&dist(h,u)<=b.radius+6):[e]
    const close=centers.some(c=>dist(u,c)<=b.radius)
    if(!close){
      if(left<.6&&!u.retreat&&!u.recall&&centers.some(c=>dist(u,c)<=b.radius+.4))return true
      continue
    }
    // A new ally can step into the route between two decisions.
    const heading=separation(g,u,b,centers,carrying)
    if(heading){
      g.walk(u,heading,dt)
      return true
    }
  }
  return false
}
