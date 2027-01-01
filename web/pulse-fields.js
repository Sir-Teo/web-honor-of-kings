import {halberdPoint} from './lu-bu.js'
import {impactTime} from './match-clock.js'
import {inSight} from './vision.js'

// Round each scan from its absolute offset. Rounding the interval
// separately would shift every other quarter-second contact.
export function fieldClock(start,{first,scan,interval,count}){
  const stride=Math.round(interval/scan)
  const times=Array.from({length:count*stride},(_,i)=>impactTime(start,first+i*scan))
  return {stride,next:0,times}
}

// A target entering late can be struck on any scan. The repeat window
// belongs to that target's current life. Use scan indices so alternating
// seven/eight-tick gaps do not change the cooldown or shift later hits.
export function scheduleField(g,u,center,spec,strike,onScan){
  const {first,scan,warning=0,radius}=spec
  const field={...spec,x:center.x,y:center.y,u,life:u.life,show:g.time+warning,
    ...fieldClock(g.time,spec),visits:new WeakMap()}
  const {stride,times}=field
  g.pulseFields.push(field)
  for(let i=0;i<times.length;i++){
    const visit=()=>{
      if(u.retired)return
      field.next=i+1
      onScan?.(i,stride)
      for(const e of g.enemies(u,radius,center)){
        if(e.kind==='tower'||e.kind==='base')continue
        const last=field.visits.get(e)
        if(last&&last.life===e.life&&i<last.next)continue
        field.visits.set(e,{life:e.life,next:i+stride,count:last&&last.life===e.life?last.count+1:1})
        strike(e,i)
      }
    }
    // Read the registered scan order without firing a queued callback.
    visit.pulseField=field
    visit.scan=i
    g.later(field.detached?null:u,first+i*scan,visit)
  }
}

export function activeField(f){
  return f.next<f.times.length&&!f.u.retired&&(f.detached||f.u.life===f.life&&f.u.hp)
}

// The ground ring remains visible after the caster disappears into
// brush. Only the ring is needed for movement, never the hidden hero.
export function visibleField(g,h,f){
  if(f.u.team===h.team||g.time+1e-8<f.show||!activeField(f))return false
  if(f.item&&nextScan(h,f)===f.times.length)return false
  if(f.kind==='shock'&&!f.next&&!inSight(g,f.position(g.time),h.team,h))return false
  if(f.kind==='cudgel'){
    if(f.seen.has(h))return false
    if(!f.center&&(f.u.stun>f.release||g.concealed(f.u,h.team,undefined,h)))return false
  }
  // Phantom moves with its wearer. Don't reveal a path through brush.
  return f.kind==='phantom'?!g.concealed(f.u,h.team,undefined,h):inSight(g,f,h.team,h)
}

export function nextScan(h,f){
  if(f.kind==='cudgel'&&f.seen.has(h))return f.times.length
  const last=f.visits?.get(h)
  const same=last&&last.life===h.life
  if(same&&last.count>=f.limit)return f.times.length
  let i=same?Math.max(f.next,last.next):f.next
  // Seal and Phantom skip invulnerable bodies without spending a visit.
  while(i<f.times.length&&(h.untargetableUntil>f.times[i]||(f.kind==='seal'||f.kind==='phantom')&&h.invulnerable>f.times[i]))i++
  return i
}

export function scanEnd(h,f,first){
  if(!f.limit)return f.times.length
  const last=f.visits.get(h),used=last&&last.life===h.life?last.count:0
  return Math.min(f.times.length,first+(f.limit-used)*f.stride)
}

// Winter and Arrows of Gold stay at the placement point. Moving
// auras and one-shot strikes have separate collision rules.
export const groundPulse=f=>f.times!=null&&!f.kind&&(f.slot===0||f.slot===2)

// A detached equipment burst is stationary like a ground spell. It
// bypasses spell shields and does not own a hero skill slot.
export const fixedField=f=>groundPulse(f)||!!f.item

// Use the same inclusive radius as the strike, including a grazing walk.
export function insidePulse(f,p){
  const x=p.x-f.x,y=p.y-f.y
  return x*x+y*y<=f.radius*f.radius
}

export function remainingPulses(h,f,at){
  const first=at==null?nextScan(h,f):f.times.indexOf(at)
  return Math.max(0,Math.ceil((scanEnd(h,f,first)-first)/f.stride))
}

export const releasedCudgel=(f,team)=>f?.kind==='cudgel'&&f.center&&f.u.team===team&&activeField(f)

// A detached Cudgel samples the same fixed circle three times. Read the
// queue for tie order and spend a private visit even on a blocked hit.
export function cudgelFields(g,team,seconds,include){
  if(g.replay)return
  const scans=[],visits=new Map(),end=g.time+seconds+1e-8
  for(const [order,{u,life,fn}] of g.queue.entries()){
    const f=fn.pulseField
    if(!releasedCudgel(f,team)||u.life!==life||fn.scan<f.next)continue
    const at=f.times[fn.scan]
    if(at>end)continue
    if(!visits.has(f)){
      if(!include(f.center,f.radius,u,f.center))continue
      visits.set(f,new Set(f.seen))
    }
    scans.push({u,at,order,f,seen:visits.get(f)})
  }
  if(!scans.length)return
  return {last:Math.max(...scans.map(s=>s.at)),advance(frame,hit){
    for(const scan of scans){
      const {u,f,seen,at}=scan
      if(Math.abs(frame.time-at)>1e-8)continue
      for(const b of frame.enemies(u,f.radius,f.center)){
        if(seen.has(b.original))continue
        seen.add(b.original)
        if(!(b.invulnerable>at))hit(scan,b)
      }
    }
  }}
}

// Winds can cover damage and the launch while still leaving marks.
export function cudgelLabel(h,at){
  if(!(h.immune>at))return 'Cudgel'
  return h.indomitable>at?'Cudgel marks':'Cudgel launch'
}

// Untargetability skips a scan. Invulnerability or Shroud consumes
// the whole slam. Damage projections still need the spell that spends
// Shroud before any other spell can reach the defender.
export function cudgelContact(h,f,recall=h.recall,includeBlock=false,position,until=Infinity){
  for(let i=nextScan(h,f);i<f.times.length;i++){
    const at=f.times[i]
    if(at>until+1e-8||recall&&recall<at-1e-8)return
    if(position){
      const point=position(at)
      if(!point||!insidePulse(f,point))continue
    }
    if(h.invulnerable>at||!includeBlock&&h.shroud>at)return
    return at
  }
}

// A pulse on the arrival tick can interrupt Recall. If Shroud blocks
// it, the next pulse must also arrive before the trip finishes.
// A missed scan costs no visit. An invulnerable hero inside a ground
// pulse does spend a visit, even though no damage gets through.
export function fieldContact(h,f,recall=h.recall,position,until=Infinity){
  if(f.kind==='cudgel')return cudgelContact(h,f,recall,false,position,until)
  let shroud=h.shroud
  for(let i=nextScan(h,f),end=scanEnd(h,f,i);i<end;){
    const at=f.times[i]
    if(at>until+1e-8||recall&&recall<at-1e-8)return
    if(h.halberd&&fixedField(f)){
      const p=halberdPoint(h,at)
      if(!p||!insidePulse(f,p)){i++;continue}
    }else if(position){
      const p=position(at)
      if(!p||!insidePulse(f,p)){i++;continue}
    }
    i+=f.stride
    if(h.invulnerable>at)continue
    if(recall&&shroud>at&&f.kind!=='phantom'&&!f.item){shroud=0;continue}
    return at
  }
}
