import {advanceTimeFlight,bombHit,bombPayload,fieldDamage,fieldBlast,lapseDelay,timeSlow,timeTargets} from './sun-bin.js'
import {timeBomb,timeLapse} from './projectiles.js'
import {advanceNimbus,copyNimbus,endRecall,nimbusBefore,advanceLeap,leapPoint,shroudGuardEnd,vaultDuration} from './wukong.js'
import {projectSpellSequence} from './team-aid.js'
import {darkCurtain} from './weapons.js'
import {halberdPosition,projectHalberd} from './lu-bu.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {dist} from './kits.js'
import {sweepPoint} from './dash-sweep.js'
import {dianPoint} from './dian-motion.js'
import {hammerPoint,hammerReach} from './wuyan.js'
import {excaliburPath} from './whirl-contacts.js'
import {open} from './nav.js'
import {walkPending} from './stride.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
const friendly=(a,team)=>a?.team===team&&!a.retired
const flying=(s,team)=>!s.drawing&&friendly(s.u,team)
const carrier=(e,team)=>e.hp&&e.bomb?.owner&&friendly(e.bomb.owner,team)

// Burst Ram and Cloudchaser have a fixed route. A rider approaching
// the first vault contact still depends on the opposing side's vision.
const fixedSweep=e=>e.sweepDash&&!e.sweepDash.intercept
export const projectileMover=e=>!!(strikeDash(e)||e.nimbus||e.leap||e.excalibur||e.dianMotion||fixedSweep(e))

export function pendingTime(g,team){
  if(g.replay)return false
  return g.timeShots.some(s=>flying(s,team))||g.timeFields.some(f=>friendly(f.shot?.u,team))||
    g.bombUntil>g.time&&g.units.some(e=>carrier(e,team))
}

// A moving carrier can bring a bomb or the last Legacy link into
// range. Keep the full route, then check the exact pose at impact.
export function projectileReach(g,e,seconds,travel){
  const dash=e.tempestDash,dian=e.dianMotion,sword=e.excalibur&&excaliburPath(g,e)
  const target=dash?.to??e.staffDash?.to??e.chargeDash?.to??e.lightningDash?.end??
    e.halberd?.to??dian?.end??(fixedSweep(e)&&e.sweepDash.to)
  return e.nimbus?dist(e,nimbusBefore(e,g.time,Math.ceil(seconds*tickRate)+1)):
    e.leap?dist(e,leapPoint(e.leap,e.leap.start+vaultDuration)):
    sword?Math.max(dist(e,sword.p),dist(e,e.excalibur.center)):e.hammerDash?hammerReach:
    target?Math.max(dist(e,target),dash?.mid?dist(e,dash.mid):dian?.back?dist(e,dian.back):0):travel(e)
}

// The carrier can move towards the victim before the fuse expires.
// Include the whole blast area even when the first hit itself is lethal.
export function timeZones(g,team,seconds,travel,include){
  if(g.replay)return
  const end=g.time+seconds+1e-8
  const shots=[]
  for(const s of g.timeShots){
    if(!flying(s,team))continue
    const path=s.ultimate?timeLapse:timeBomb
    if(include(s,Math.hypot(s.left+s.front,s.width)+path.blast,s.u))shots.push({...s})
  }
  const fields=g.timeFields.filter(f=>friendly(f.shot?.u,team)&&f.until<=end&&include(f,f.radius,f.shot.u))
  const carriers=g.bombUntil>g.time?g.units.filter(e=>{
    if(!carrier(e,team)||g.concealed(e,team))return false
    const reach=projectileReach(g,e,seconds,travel)
    return include(e,e.bomb.radius+reach,e.bomb.owner)
  }):[]
  if(shots.length||fields.length||carriers.length)return {shots,fields,carriers,end}
}

export function projectileMotion(g,frame,bodies){
  // Dashes move after Sling, before the arrow and flame sweeps.
  // A prior Earworm stun on the same private body stops the next step.
  const jumps=[],dashes=[],vaults=[],charges=[],hammers=[],swords=[],rides=[]
  for(const [e,b] of bodies)if(e!==b){
    if(e.halberd)jumps.push([e,b])
    if(e.nimbus){
      copyNimbus(b,e)
      if(walkPending(g,e))fly(b,g.time)
      if(b.nimbus)rides.push(b)
    }
    if(e.leap){
      if(walkPending(g,e))advanceLeap(b,g.time)
      if(b.leap)vaults.push(b)
    }
    if(e.excalibur){
      const path=excaliburPath(g,e)
      if(path)swords.push([b,path])
    }
    if(e.hammerDash&&!(e.stun>impactTime(g.time,0)))hammers.push(b)
    if(e.dianMotion)charges.push({b,d:e.dianMotion,safe:e.dianMotion.safe})
    if(!e.hammerDash&&strikeDash(e))dashes.push([e,b])
    else if(fixedSweep(e)){
      const d=e.sweepDash
      if(e.life===d.life&&e.action===d.action&&!(e.stun>impactTime(g.time,0)))dashes.push([e,b,d])
    }
  }
  function fly(b,at){
    if(b.stun>at||b.silence>at||b.noteStopped)return endRecall(b)
    advanceNimbus(b,at)
    if(at>=b.recall){
      endRecall(b)
      Object.assign(b,b.spawn)
    }
  }
  function lift(){
    // A committed vault advances after projectile contacts. On this
    // tick the first blocker is still at the previous movement sample.
    if(vaults.length||rides.length){
      const at=advanceTime(frame.time,-1/tickRate)
      if(at>g.time+1e-8){
        for(const b of vaults)if(b.leap&&!b.noteStopped)advanceLeap(b,at)
        for(const b of rides)if(b.nimbus)fly(b,at)
      }
    }
    for(const [e,b] of jumps)projectHalberd(b,e,frame.time)
  }
  function move(){
    // Fury commits through control. A stopped Cleave returns to
    // the last open sample, which can change a nearby arrow's path.
    for(const charge of charges){
      const {b,d}=charge
      if(!d)continue
      const stop=d.cleaveTarget&&(b.stun>frame.time||b.noteStopped)
      const p=stop?(open(b.x,b.y)?b:charge.safe??d.start):dianPoint(d,frame.time)
      b.x=p.x;b.y=p.y
      if(stop||frame.time+1e-8>=d.until)charge.d=null
      else if(d.cleaveTarget&&open(p.x,p.y))charge.safe=p
    }
    for(const [e,b,sweep] of dashes)if(!b.noteStopped){
      const p=sweep?sweepPoint(sweep,frame.time):strikeDashPoint(g,e,frame.time)
      b.x=p.x;b.y=p.y
    }
    for(const [b,path] of swords)if(!b.noteStopped){
      const p=path.point(frame.time)
      b.x=p.x;b.y=p.y
    }
    // Slide the copied hero around terrain one live tick at a time.
    // Storm and Stress can expire partway through the final step.
    for(const b of hammers)if(b.hammerDash&&!b.noteStopped){
      const p=hammerPoint(b,advanceTime(frame.time,-1/tickRate),1/tickRate)
      b.x=p.x;b.y=p.y
      if(frame.time+1e-8>=b.hammerDash.end)b.hammerDash=null
    }
  }
  return {lift,move}
}

// A hero hit on the outward fan can lose a shield or die before
// the return. Keep that history with other hits on a bomb carrier.
export function heroSpellHit(g,b,hit){
  const e=b.original,at=hit.at
  if(!b.hp||b.invulnerable>at)return false
  if(e.teleportGuards||g.practice?.guard.has(e))hit.power=0
  b.spellHits??=[]
  b.spellHits.push(hit)
  const {events,curtainUntil}=projectSpellSequence(g,e,b.spellHits,hit.u.team)
  const event=events.at(-1)
  if(event?.hit!==hit)return false
  if(event.blocked==='Shroud'){
    b.shroud=0
    b.invulnerable=shroudGuardEnd(at)
  }
  if(event.blocked)return false
  if(b.nimbus)endRecall(b)
  b.hp=event.hp
  if(curtainUntil>at)darkCurtain(b,at)
  return event
}

// Barrage has already reduced this lane for a repeat hit. Project
// Burning, shields and saves before the next lane checks this hero.
export function flameBlocker(g,b,power,p,at,clock){
  const hit={u:p.u,at,power,spell:true,magic:true,shot:{burn:p.burn}}
  if(!heroSpellHit(g,b,hit))return false
  if(!b.hp)clock?.explode(b,'fire')
  return true
}

export function timeFlight(g,plan,frame,bodies,hit,schedule){
  const {shots,fields,carriers,end}=plan
  const {lift,move}=projectileMotion(g,frame,bodies)
  // Keep bomb ownership separate from the copied bodies. The live
  // explode callback closes over the real match and must never run here.
  const bombs=new Map()
  for(const e of carriers)if(bodies.has(e))bombs.set(bodies.get(e),e.bomb)
  // A hero can absorb the throw or die on contact. The throw still
  // attaches on a lethal hit and detonates before the next projectile.
  function land(a,b,power,kind,phase,center,bomb){
    if(!b.hero)return hit(a,b,power,kind,{phase,center,bomb})
    if(!heroSpellHit(g,b,{u:a,at:frame.time,power,magic:true,spell:true}))return false
    if(!b.hp)explode(b,kind)
    return true
  }
  function pulse(a,center,radius,power,kind,ultimate,slow=0,bomb){
    const phase=ultimate?(slow?'lapse':'close'):'burst'
    for(const b of timeTargets(frame,a,center,radius,ultimate)){
      if(b.hp&&land(a,b,power,kind,phase,center,bomb))timeSlow(b,frame.time,ultimate,slow)
    }
  }
  function explode(b,kind){
    const bomb=bombs.get(b)
    if(!bomb)return
    bombs.delete(b)
    // Airborne heroes cannot take hits, but their existing fuse travels
    // with them before the landing tick.
    const center=b.halberd?.from?halberdPosition(b,frame.time):b
    pulse(bomb.owner,center,bomb.radius,bomb.damage,kind,false,bomb.slow,bomb)
  }
  // Sling and Soul Impact can hit before the throw attaches, including
  // earlier in the same tick. Let the live sweep choose its first body.
  const canCarry=b=>bombs.has(b)||shots.some(s=>!s.ultimate)
  function carrierHit(a,b,power,kind,spell){
    if(!canCarry(b))return
    const hit={u:a,at:frame.time,power,magic:!!spell,spell:true}
    if(spell)hit.shot={reduction:spell.reduction}
    if(heroSpellHit(g,b,hit)&&!b.hp)explode(b,kind)
  }
  function carrierBasic(source,b,power,{magic,secondary,tempest}){
    if(!canCarry(b)||!magic&&b.immune>frame.time)return
    if(!heroSpellHit(g,b,{u:source.u,source,at:frame.time,power,magic,secondary,tempest}))return
    if(!b.hp)explode(b,'homing')
  }
  function fuses(){
    for(const [b,bomb] of bombs)if(frame.time+1e-8>=bomb.until)explode(b,'fuse')
  }
  function advance(){
    // The old field closes before new projectiles move on this tick.
    for(let i=0;i<fields.length;){
      const f=fields[i]
      if(frame.time+1e-8<f.until){i++;continue}
      fields.splice(i,1)
      pulse(f.shot.u,f,f.radius,fieldBlast(f.shot),'timeShot',true)
    }
    for(let i=0;i<shots.length;){
      const s=shots[i],impact=advanceTimeFlight(frame,s,1/tickRate)
      if(!impact){i++;continue}
      shots.splice(i,1)
      const {contact:b,center}=impact
      if(s.ultimate){
        const field={x:center.x,y:center.y,shot:s,until:frame.time+lapseDelay,radius:timeLapse.blast}
        if(field.until<=end)fields.push(field)
        pulse(s.u,field,field.radius,fieldDamage(s),'timeShot',true,1)
      }else if(b&&land(s.u,b,bombHit(s.rank,s.magic),'timeShot','bomb')){
        bombs.set(b,bombPayload(s,frame.time))
        if(!b.hp)explode(b,'timeShot')
      }
    }
  }
  // A long fuse alone need not march the entire wave each draw.
  // Other ongoing spells still call explode when they kill a carrier.
  function pending(){
    if(shots.length||fields.length)return true
    if(!bombs.size)return false
    if(schedule?.size)return true
    for(const bomb of bombs.values())if(bomb.until<=end)return true
    return false
  }
  return {lift,move,explode,fuses,advance,pending,carrierHit,carrierBasic}
}
