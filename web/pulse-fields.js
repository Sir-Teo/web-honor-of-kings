import {impactTime} from './match-clock.js'
import {inSight} from './vision.js'

// A target entering late can be struck on any scan. The repeat window
// belongs to that target's current life. Use scan indices so alternating
// seven/eight-tick gaps do not change the cooldown or shift later hits.
export function scheduleField(g,u,center,spec,strike,onScan){
  const {first,scan,interval,count,warning=0,radius}=spec
  const stride=Math.round(interval/scan)
  const field={...spec,x:center.x,y:center.y,u,life:u.life,show:g.time+warning,
    stride,next:0,times:[],visits:new WeakMap()}
  g.pulseFields.push(field)
  for(let i=0;i<count*stride;i++){
    const delay=first+i*scan
    field.times.push(impactTime(g.time,delay))
    g.later(u,delay,()=>{
      field.next=i+1
      onScan?.(i,stride)
      for(const e of g.enemies(u,radius,center)){
        if(e.kind==='tower'||e.kind==='base')continue
        const last=field.visits.get(e)
        if(last&&last.life===e.life&&i<last.next)continue
        field.visits.set(e,{life:e.life,next:i+stride})
        strike(e,i)
      }
    })
  }
}

export function activeField(f){
  return f.next<f.times.length&&f.u.life===f.life&&f.u.hp&&!f.u.retired
}

// The ground ring remains visible after the caster disappears into
// brush. Only the ring is needed for movement, never the hidden hero.
export function visibleField(g,h,f){
  if(f.u.team===h.team||g.time+1e-8<f.show||!activeField(f))return false
  // Phantom moves with its wearer. Don't reveal a path through brush.
  return f.kind==='phantom'?!g.concealed(f.u,h.team,undefined,h):inSight(g,f,h.team,h)
}

export function nextScan(h,f){
  const last=f.visits?.get(h)
  const same=last&&last.life===h.life
  if(same&&last.count>=f.limit)return f.times.length
  let i=same?Math.max(f.next,last.next):f.next
  // Arthur skips invulnerable bodies without spending a visit.
  while(i<f.times.length&&(h.untargetableUntil>f.times[i]||f.kind==='seal'&&h.invulnerable>f.times[i]))i++
  return i
}

export function scanEnd(h,f,first){
  if(!f.limit)return f.times.length
  const last=f.visits.get(h),used=last&&last.life===h.life?last.count:0
  return Math.min(f.times.length,first+(f.limit-used)*f.stride)
}

export function remainingPulses(h,f){
  const first=nextScan(h,f)
  return Math.max(0,Math.ceil((scanEnd(h,f,first)-first)/f.stride))
}

// A pulse on the arrival tick can interrupt Recall. If Shroud blocks
// it, the next pulse must also arrive before the trip finishes.
export function fieldContact(h,f,recall=h.recall){
  let shroud=h.shroud
  for(let i=nextScan(h,f),end=scanEnd(h,f,i);i<end;i+=f.stride){
    const at=f.times[i]
    if(recall&&recall<at-1e-8)return
    if(h.invulnerable>at)continue
    if(recall&&shroud>at&&f.kind!=='phantom'){shroud=0;continue}
    return at
  }
}
