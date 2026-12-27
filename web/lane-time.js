import {advanceTimeFlight,bombHit,bombPayload,fieldDamage,fieldBlast,lapseDelay,timeSlow,timeTargets} from './sun-bin.js'
import {timeBomb,timeLapse} from './projectiles.js'
import {tickRate} from './match-clock.js'
import {directShot} from './lane-projectiles.js'
import {adjustedDamage} from './strikes.js'
import {defenseMultiplier} from './mitigation.js'
import {towerHitScale} from './structures.js'

const friendly=(a,team)=>a?.team===team&&!a.retired
const flying=(s,team)=>!s.drawing&&friendly(s.u,team)
const carrier=(e,team)=>e.hp&&e.bomb?.owner&&friendly(e.bomb.owner,team)

export function pendingTime(g,team){
  if(g.replay)return false
  return g.timeShots.some(s=>flying(s,team))||g.timeFields.some(f=>friendly(f.shot?.u,team))||
    g.bombUntil>g.time&&g.units.some(e=>carrier(e,team))
}

// The carrier can move towards the victim before the fuse expires.
// Include the whole blast area even when the first hit itself is lethal.
export function timeZones(g,team,seconds,zones,travel){
  if(g.replay)return
  const shots=g.timeShots.filter(s=>flying(s,team)).map(s=>({...s}))
  const fields=g.timeFields.filter(f=>friendly(f.shot?.u,team)&&f.until<=g.time+seconds+1e-8)
  const carriers=g.bombUntil>g.time?g.units.filter(e=>carrier(e,team)&&!g.concealed(e,team)):[]
  if(!shots.length&&!fields.length&&!carriers.length)return
  for(const s of shots){
    const path=s.ultimate?timeLapse:timeBomb
    zones.push({center:s,radius:Math.hypot(s.left+s.front,s.width)+path.blast})
  }
  for(const f of fields)zones.push({center:f,radius:f.radius})
  for(const e of carriers)zones.push({center:e,radius:e.bomb.radius+travel(e)})
  return {shots,fields,carriers,end:g.time+seconds+1e-8}
}

// A shot at another soldier can clear an interceptor or trigger a blast.
// Never return its damage to the HUD a second time.
function shotSchedule(g,team,bodies){
  const schedule=new Map()
  for(const s of g.shots){
    const a=s.u,m=s.v
    if(s.done||s.meleeAt!=null||!friendly(a,team)||s.life!==m.life||m.kind!=='minion'||
      !bodies.has(m)||m.teleportGuards||g.practice?.guard.has(m)||m.untargetableUntil>g.time+1/tickRate)continue
    directShot(g,s,(n,power,options)=>{
      if(!schedule.has(n))schedule.set(n,[])
      schedule.get(n).push({a,m,b:bodies.get(m),power,...options})
    })
  }
  return schedule
}

export function laneTime(g,team,plan,frame,bodies,hit){
  const {shots,fields,carriers,end}=plan
  // Keep bomb ownership separate from the copied bodies. The live
  // explode callback closes over the real match and must never run here.
  const bombs=new Map()
  for(const e of carriers)if(bodies.has(e))bombs.set(bodies.get(e),e.bomb)
  const schedule=bombs.size||shots.length?shotSchedule(g,team,bodies):null
  function pulse(a,center,radius,power,kind,ultimate,slow=0){
    for(const b of timeTargets(frame,a,center,radius,ultimate)){
      if(b.hp&&hit(a,b,power,kind))timeSlow(b,frame.time,ultimate,slow)
    }
  }
  function explode(b,kind){
    const bomb=bombs.get(b)
    if(!bomb)return
    bombs.delete(b)
    pulse(bomb.owner,b,bomb.radius,bomb.damage,kind,false,bomb.slow)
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
      }else if(b&&hit(s.u,b,bombHit(s.rank,s.magic),'timeShot')){
        bombs.set(b,bombPayload(s,frame.time))
        if(!b.hp)explode(b,'timeShot')
      }
    }
  }
  function projectiles(tick){
    const at=frame.time
    for(const {a,m,b,power,magic,secondary,tempest} of schedule?.get(tick)??[]){
      if(!b.hp||b.invulnerable>at||b.untargetableUntil>at||!magic&&b.immune>at)continue
      const factor=a.kind==='tower'?towerHitScale(m):a.kind==='base'?1:defenseMultiplier(a,m,at,magic,secondary)
      b.hp=Math.max(0,b.hp-adjustedDamage(g,a,m,power,b.hp,tempest)*factor)
      if(!b.hp)explode(b,'homing')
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
  return {explode,fuses,advance,projectiles,pending}
}
