import {thunderInterrupt} from './thunder-preview.js'
import {thunderSlices,echoTarget,echoDelay,echoLimit,echoDamage} from './devara.js'
import {homingArrival,homingMotion} from './homing-arrival.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {projectSpellSequence} from './team-aid.js'
import {inSight} from './vision.js'
import {coversStrike} from './strike-shapes.js'
import {targetable} from './targeting.js'
import {halberdPoint,takeoffTick} from './lu-bu.js'
import {dist} from './kits.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'

// Ordinary Legacy attacks have no homing phase. Keep the committed
// windup visible to defenders until the release tick takes over.
export function pendingLegacy(g,u,h){
  if(u.team!==h.team)return legacyRelease(g,u,h.team)
}

export function legacyRelease(g,u,team){
  const a=u.thunderWindup
  if(!a?.legacy||a.enhanced||a.melee||!u.hp||u.retired||
     u.stun>g.time||u.action!==a.action||g.concealed(u,team))return
  const {v,life,power}=a,at=impactTime(g.time,a.at-g.time)
  if(!targetable(v,at,life)||g.concealed(v,u.team)||g.concealed(v,team)||at>=takeoffTick(v,g.time))return
  if(thunderInterrupt(g,u,{t:u.attackAt,release:a.at-u.attackAt},null,team))return
  return {u,v,at,life,x:u.x,y:u.y,roll:a.roll,damage:power,direct:true,thunder:true,legacy:true}
}

// A moving primary changes both the lock's arrival and Echo's first
// selection tick. Its piercing wave keeps its original heading.
export function thunderBoltArrival(g,s){
  return homingArrival(s,g.time,s.v,s.flyAt,homingMotion(g,s.v))
}

// The primary bolt has a separate lock. Its released wave keeps travelling
// along the original direction, widening in Legacy and striking each unit once.
export function waveContact(g,h,p,visible,point=h){
  const {origin,dir,wave}=p
  let last=p.age
  if(!h.hp||h.retired||p.seen.has(h))return
  // Allies know their own wave at release. An opponent must first see
  // its leading edge, which appears after the launch delay.
  if(visible){
    if(last<wave.launch)return
    let tip
    thunderSlices(wave,last,last,(_,hi)=>{tip={x:origin.x+hi*dir.x,y:origin.y+hi*dir.y}})
    if(!tip||!visible(tip,p.u))return
  }
  if(point===h&&strikeDash(h))point=homingMotion(g,h)
  for(let i=1;last+1e-6<wave.end;i++){
    const at=advanceTime(g.time,i/tickRate),age=(at-p.at)*1000
    if(age+1e-6<wave.launch)continue
    let hit=false
    const pos=h.halberd?halberdPoint(h,at):typeof point==='function'?point(at):point
    if(pos&&targetable(h,at))thunderSlices(wave,last,age,(lo,hi,width)=>{
      if(coversStrike({lo,hi,width},origin,dir,pos))hit=true
    })
    if(hit)return {at,u:p.u,source:p,power:p.splash,magic:true,secondary:true}
    last=age
  }
}

export function waveHits(contact){
  return [contact,{...contact,power:contact.source.physical,magic:false}]
}

// The independent wave can eliminate a relay before selection. If an
// arc defeats it instead, the next queued link starts where it fell.
function lastMove(g,e,team,wave,arc){
  if(!wave&&!arc||e.teleportGuards||g.practice?.guard.has(e))return
  const hits=wave?waveHits(wave):[]
  if(arc)hits.unshift(arc)
  const {health,last}=projectSpellSequence(g,e,hits,team)
  if(health<=0)return last
}

// The first arc lands with the locked bolt. Later links run as queued
// effects and keep their own origin even after the primary disappears.
export function echoContact(g,h,shot,at,team,from=shot.v,struck,until=Infinity,landing){
  const t=g.time
  if(g.concealed(from,team))return
  if(!struck&&(from.kind==='tower'||from.kind==='base'||
     at>=takeoffTick(from,t)||!targetable(from,shot.direct?at:advanceTime(t,1/tickRate),shot.life)||from.recall>t&&from.recall<at-1e-8))return
  const seen=new Set(struck??[from])
  if(seen.has(h))return
  // Keep unit identity and tie order intact. Flash cancels only the
  // moving hero's Recall. Eligibility can change between bounces.
  if(!landing&&strikeDash(h))landing=homingMotion(g,h)
  const visible=e=>!g.concealed(e,team)&&(landing&&e===h||!(e.recall>t&&e.recall<at-1e-8))
  // A relay can move after being hit. Include competitors dashing into
  // range even if they started beyond the selection circle.
  let margin=0,moving
  const wave=shot.enhanced&&g.thunderWaves.find(p=>p.u===shot.u&&p.at===shot.flyAt)
  for(const e of g.heroes){
    if(e===h||!strikeDash(e)||!e.hp||e.team===shot.u.team||!visible(e))continue
    margin=Math.max(margin,dist(e,strikeDashPoint(g,e,Infinity)))
    const hit=wave&&waveContact(g,e,wave,p=>inSight(g,p,team,h))
    moving??=new Map()
    moving.set(e,{hit,stop:lastMove(g,e,team,hit)})
  }
  let queued=!!struck
  while(seen.size<echoLimit&&at<=until+1e-8){
    const p=typeof landing==='function'?landing(at):landing
    const position=e=>{
      if(e===h&&p)return p
      const body=moving?.get(e)
      return body?strikeDashPoint(g,e,body.stop<at?body.stop:at):e
    }
    // A queued link runs before the wave. The first hop runs after it.
    const available=e=>{
      const stop=moving?.get(e)?.stop
      return !(stop<at||stop===at&&!queued)&&visible(e)
    }
    from=echoTarget(g,shot.u,from,seen,available,position,Math.max(margin,p?dist(h,p):0),at)
    if(!from)return
    const arc={at,u:shot.u,source:shot,power:echoDamage(shot.damage),secondary:true}
    if(from===h)return arc
    seen.add(from)
    const body=moving?.get(from)
    if(body&&seen.size<echoLimit)body.stop=lastMove(g,from,team,body.hit,arc)
    queued=true
    at=impactTime(at,echoDelay)
  }
}
