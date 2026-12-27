import {advanceTimeFlight,bombHit,bombPayload,fieldDamage,fieldBlast,lapseDelay,timeSlow,timeTargets} from './sun-bin.js'
import {timeBomb,timeLapse} from './projectiles.js'
import {tickRate} from './match-clock.js'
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

export function laneTime(plan,frame,bodies,hit,schedule){
  const {shots,fields,carriers,end}=plan
  // Keep bomb ownership separate from the copied bodies. The live
  // explode callback closes over the real match and must never run here.
  const bombs=new Map()
  for(const e of carriers)if(bodies.has(e))bombs.set(bodies.get(e),e.bomb)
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
  // A long fuse alone need not march the entire wave each draw.
  // Other ongoing spells still call explode when they kill a carrier.
  function pending(){
    if(shots.length||fields.length)return true
    if(!bombs.size)return false
    if(schedule?.size)return true
    for(const bomb of bombs.values())if(bomb.until<=end)return true
    return false
  }
  return {explode,fuses,advance,pending}
}
