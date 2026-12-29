import {halberdPosition,projectHalberd} from './lu-bu.js'
import {advanceThunderWaves,thunderSlices,echoTarget,echoLimit,echoReach,echoDamage,echoDelay} from './devara.js'
import {impactTime,tickRate} from './match-clock.js'
import {targetable} from './targeting.js'

const friendly=(u,team)=>u.team===team&&!u.retired
const bolt=(s,team,pack)=>s.thunder&&!s.launch&&!s.done&&s.life===s.v.life&&friendly(s.u,team)&&
  ((pack?pack.includes(s.v):s.v.kind==='minion')||s.legacy&&s.v.kind!=='base'&&s.v.kind!=='tower')
const arc=(j,team)=>j.fn.echo&&j.u.life===j.life&&friendly(j.u,team)

export function pendingThunder(g,team){
  return g.thunderWaves.some(p=>friendly(p.u,team))||g.shots.some(s=>bolt(s,team))||g.queue.some(j=>arc(j,team))
}

// Include all visible candidates up to the last possible link. A hero
// or monster can be the nearest relay even when only soldiers need bars.
export function thunderZones(g,team,zones,travel,pack){
  const waves=g.thunderWaves.filter(p=>friendly(p.u,team))
  for(const p of waves){
    let radius=0
    thunderSlices(p.wave,p.age,p.wave.launch+p.wave.span,(_,hi,width)=>{
      radius=Math.max(radius,Math.hypot(hi,width))
    })
    zones.push({center:p.origin,radius})
  }
  const bolts=[],arcs=[]
  function zone(center,left){
    const radius=echoReach*left+travel(center)
    zones.push({center,radius})
    if(center.halberd)zones.push({center:center.halberd.to,radius})
  }
  for(const [seq,s] of g.shots.entries()){
    if(!bolt(s,team,pack)||!s.v.hp||g.concealed(s.v,team))continue
    zone(s.v,s.legacy?echoLimit-1:0)
    bolts.push({s,seq,x:s.x,y:s.y})
  }
  for(const [order,j] of g.queue.entries()){
    if(!arc(j,team))continue
    const {from,seen,shot}=j.fn.echo
    if(g.concealed(from,team))continue
    zone(from,echoLimit-seen.size)
    arcs.push({from,seen,shot,order,at:j.at})
  }
  if(waves.length||bolts.length||arcs.length)return {waves,bolts,arcs}
}

export function thunderFlight(g,plan,frame,bodies,hit){
  const {waves,bolts}=plan
  const jumping=[...bodies].filter(([e,b])=>e.halberd&&b!==e)
  const copy=e=>bodies.get(e)??e
  const visits=seen=>new Set(Array.from(seen,copy))
  // Wish is a separate sweep, even if the locked bolt loses its target.
  frame.thunderWaves=waves.map(p=>({...p,seen:visits(p.seen)}))
  frame.hurt=(a,b,power)=>hit(a,b,power,'wave',{secondary:true})
  // A dead relay's position still anchors the queued bounce.
  const arcs=plan.arcs.filter(j=>!j.from.hp||bodies.has(j.from))
    .map(j=>({...j,from:copy(j.from),seen:visits(j.seen)}))
  const present=b=>!(b.recall>g.time&&b.recall<frame.time-1e-8)
  function bounce(shot,from,seen,kind,seq,order){
    const b=echoTarget(frame,shot.u,from,seen,present)
    if(!b)return
    seen.add(b)
    hit(shot.u,b,echoDamage(shot.damage),kind,{magic:false,secondary:true,seq,echo:true,order})
    if(seen.size<echoLimit)arcs.push({shot,from:b,seen,at:impactTime(frame.time,echoDelay)})
  }
  function queued(){
    for(const [e,b] of jumping){
      halberdPosition(e,frame.time,b)
      projectHalberd(b,e,frame.time)
    }
    for(let i=0;i<arcs.length;){
      const j=arcs[i]
      if(j.at>frame.time+1e-8){i++;continue}
      arcs.splice(i,1)
      bounce(j.shot,j.from,j.seen,'echo',undefined,j.order)
    }
  }
  function land(s,b,seq){
    if(!b.hp)return
    if(s.enhanced)hit(s.u,b,s.bonus,'homing',{secondary:true,seq})
    if(b.hp)hit(s.u,b,s.damage,'homing',{magic:false,basic:true,secondary:s.secondary,seq})
    if(s.legacy)bounce(s,b,new Set([b]),'homing',seq)
  }
  // Re-aim at the pre-walk position. Insert the hit alongside other
  // homing projectiles in launch order, including any immediate arc.
  function fly(schedule,tick){
    const t=frame.time
    for(let i=0;i<bolts.length;){
      const p=bolts[i],{s,seq}=p,b=bodies.get(s.v)
      if(!b||!targetable(b,t,s.life)||!present(b)){bolts.splice(i,1);continue}
      const step=s.speed*Math.min(1/tickRate,Math.max(0,t-s.flyAt))
      const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)
      if(d>step+1e-8){
        p.x+=dx*step/d;p.y+=dy*step/d
        i++
        continue
      }
      bolts.splice(i,1)
      if(!schedule.has(tick))schedule.set(tick,[])
      const due=schedule.get(tick)
      const index=due.findIndex(h=>h.seq>seq)
      due.splice(index<0?due.length:index,0,{seq,land:()=>land(s,b,seq)})
    }
  }
  return {
    queued,fly,wave:()=>advanceThunderWaves(frame),
    pending:()=>bolts.length||arcs.length||frame.thunderWaves.length
  }
}
