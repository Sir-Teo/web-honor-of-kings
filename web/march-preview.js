import {fork} from './unit.js'
import {homingStep} from './ranged.js'
import {dist} from './kits.js'
import {advanceTime,tickRate} from './match-clock.js'
import {laneRadius,maxMarchSpeed,marchSpeed,beginLaneMoves,moveMinion,finishLaneMoves,releaseShot} from './waves.js'
import {flightSpeed,projectFlight} from './shadow.js'
import {flee} from './ground-motion.js'
import {brush} from './vision.js'
import {inSpringRange} from './fountain.js'

const dt=1/tickRate

// A lane weapon can lose its lock until release. Keep both the
// release pose and projectile travel independent of the live match.
export function followShot(s,body,source=s.u){
  const shot={...s,v:body}
  let frame
  if(s.u.windup===s){
    frame={concealed:()=>false}
    // A projected soldier can still be stunned or slain before release.
    // Keep reading that private body instead of its state right now.
    shot.u=source===s.u?fork(source):Object.create(source)
    shot.u.windup=shot
    shot.flyAt=s.release
  }
  return at=>{
    if(!body.hp||body.untargetableUntil>at||shot.expires!=null&&at>shot.expires+1e-8)return 'cancel'
    if(frame){
      frame.time=at
      releaseShot(frame,shot)
      if(shot.done)return 'cancel'
      if(shot.u.windup)return
      frame=null
    }
    if(!(shot.speed>0)||homingStep(shot,body,at))return 'hit'
  }
}

// Freeze vision at the start of the forecast. Even for an incoming
// enemy wave, only use actors known to the viewer. Never query enemy
// vision sources to decide whether a hidden ally will draw the wave.
function hiddenAlly(g,h,team){
  if(h.team!==team||!h.hero||h.revealed>g.time)return false
  if(!(h.hiddenUntil>g.time||h.traceUntil>g.time||brush(h)&&!(h.exposed>g.time)))return false
  return !inSpringRange(h,1-team)&&!g.defenses.some(d=>d.team!==team&&d.hp&&dist(d,h)<=d.range)
}

// Choose moves before walking so every troop in a wave encounters
// the same moving opposition. No attacks, rolls or hit
// callbacks run. Only the copies can pop waypoints or release a windup.
// A moving hero can change which opponent a soldier pursues. Return
// a private position for that hero so the caller can step it first.
export function marchPreview(g,subjects,team,ticks,walker,group=false){
  const copies=new Map(),originals=new Map(),targets=[[],[]]
  const seconds=ticks*dt
  // Area attacks also need bystanders when there is no opposing wave.
  let moveAll=group
  for(const actor of g.units){
    if(!actor.hp||actor.buff||actor.team>1)continue
    const troop=actor.kind==='minion'
    const reach=laneRadius+(troop?(actor.flight?flightSpeed:maxMarchSpeed)*seconds:0)
    if(!subjects.some(m=>dist(m,actor)<=reach+(m.flight?flightSpeed:maxMarchSpeed)*seconds))continue
    if(actor.team!==team&&g.concealed(actor,team))continue
    if(!troop&&!actor.hero&&g.locked(actor))continue
    if(hiddenAlly(g,actor,team))continue
    const body=troop?Object.assign(fork(actor),{route:actor.route?.slice()}):actor===walker?fork(actor):actor
    copies.set(actor,body)
    originals.set(body,actor)
    targets[1-actor.team].push(body)
    if(troop&&actor.team!==subjects[0].team)moveAll=true
  }
  const moving=[]
  for(const [actor,m] of copies){
    if(m.kind!=='minion'||!moveAll&&!subjects.includes(actor))continue
    if(m.retaliation&&!copies.has(m.retaliation.attacker))m.retaliation=null
    if(walker&&m.retaliation?.attacker===walker)m.retaliation={...m.retaliation,attacker:copies.get(walker)}
    if(m.windup){
      const target=copies.get(m.windup.v)
      m.windup=target?{...m.windup,u:m,v:target}:null
    }
    moving.push(m)
  }
  const scene={walk:g.walk,walkTo:g.walkTo,walkSpeed:g.walkSpeed,target:g.target,
    laneEnemies:team=>targets[team],locked:()=>false,concealed:()=>false,
    pulseFields:[],attack:(m,v)=>{m.opponent=originals.get(v)}}
  function step(i){
    scene.time=advanceTime(g.time,i*dt)
    beginLaneMoves(scene)
    for(const m of moving){
      m.opponent=null
      if(!m.hp)continue
      if(m.windup){
        releaseShot(scene,m.windup)
        if(m.windup){m.opponent=originals.get(m.windup.v);continue}
      }
      if(m.flight){projectFlight(m,g.defenses,dt);continue}
      if(m.squad)m.speed=marchSpeed(m.lane,scene.time,m.marchBase)
      if(m.fearUntil>scene.time)flee(scene,m,dt)
      if(m.stun>scene.time)continue
      moveMinion(scene,m,dt)
    }
    finishLaneMoves(scene,dt)
  }
  return {copies,originals,step}
}
