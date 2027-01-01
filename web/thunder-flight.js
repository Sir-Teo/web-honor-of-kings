import {legacyRelease} from './thunder-contacts.js'
import {halberdPosition,projectHalberd} from './lu-bu.js'
import {advanceThunderWaves,thunderSlices,echoTarget,echoLimit,echoReach,echoDamage,echoDelay} from './devara.js'
import {heroSpellHit,projectileReach} from './lane-time.js'
import {boltRange,echoLanding,nextBolt} from './millennium-echo.js'
import {echoRadius} from './devara-motion.js'
import {impactTime,tickRate} from './match-clock.js'
import {targetable} from './targeting.js'

const friendly=(u,team)=>u.team===team&&!u.retired
const bolt=(s,team,pack)=>s.thunder&&!s.launch&&!s.done&&s.life===s.v.life&&friendly(s.u,team)&&
  ((pack?pack.includes(s.v):s.v.kind==='minion')||s.legacy&&s.v.kind!=='base'&&s.v.kind!=='tower')
const arc=(j,team)=>j.fn.echo&&j.u.life===j.life&&friendly(j.u,team)

export const activeEcho=({fn,u,life},team)=>(fn.echoBolt||fn.echoBlast)&&
  u.hp&&life===u.life&&friendly(u,team)

// Keep already spent visits, but choose the next bolt only after earlier
// impacts and movement. Like the live Echo guide, sample the current
// flight position and return to the last walkable point for the blast.
export function echoFields(g,team,seconds,include){
  if(g.replay)return
  const fields=[],visits=new Map(),end=g.time+seconds+1e-8
  for(const [order,job] of g.queue.entries()){
    if(!activeEcho(job,team))continue
    const {u,fn}=job,at=impactTime(g.time,job.at-g.time)
    if(at>end)continue
    const blast=fn.echoBlast,point=blast?echoLanding(u):u
    if(!include(point,blast?echoRadius:boltRange,u,u))continue
    const cast=blast||fn.echoBolt
    if(!visits.has(cast))visits.set(cast,new Set(cast.struck))
    fields.push({u,at,point,order,blast:!!blast,seen:visits.get(cast),power:blast?cast.blast:cast.bolt})
  }
  if(!fields.length)return
  return {last:Math.max(...fields.map(f=>f.at)),advance(frame,units,hit,clock){
    for(const f of fields){
      const {u,point,power,at,seen}=f
      if(Math.abs(at-frame.time)>1e-8)continue
      const strike=b=>{
        if(b.invulnerable>at)return
        if(!b.hero)return hit(f,b)
        if(heroSpellHit(g,b,{u,at,power,magic:true,spell:true,attackPoint:point})&&!b.hp)clock?.explode(b,'pulse')
      }
      if(f.blast){
        for(const b of frame.enemies(u,echoRadius,point))strike(b)
      }else{
        const b=nextBolt({time:at,units},u,{has:e=>seen.has(e.original)},point)
        if(!b)continue
        seen.add(b.original)
        strike(b)
      }
    }
  }}
}

export function pendingThunder(g,team,pack){
  return g.thunderWaves.some(p=>friendly(p.u,team))||g.shots.some(s=>bolt(s,team,pack))||g.queue.some(j=>arc(j,team))||
    g.heroes.some(u=>u.team===team&&u.thunderWindup?.legacy&&!u.thunderWindup.enhanced&&!u.thunderWindup.melee)
}

// Only Legacy can jump from a moving hero to a soldier or camp.
export const legacyFlight=plan=>plan&&(plan.arcs.length||plan.bolts.some(({s})=>s.legacy))

// Include all visible candidates up to the last possible link. A hero
// or monster can be the nearest relay even when only soldiers need bars.
export function thunderZones(g,team,zones,travel,seconds,pack){
  const waves=g.thunderWaves.filter(p=>friendly(p.u,team))
  for(const p of waves){
    let radius=0
    thunderSlices(p.wave,p.age,Math.max(p.age,p.wave.launch+p.wave.span),(_,hi,width)=>{
      radius=Math.max(radius,Math.hypot(hi,width))
    })
    zones.push({center:p.origin,radius})
  }
  const bolts=[],arcs=[]
  function zone(center,left){
    const radius=echoReach*left+(left&&center.hero?projectileReach(g,center,seconds,travel):travel(center))
    zones.push({center,radius})
    if(center.halberd)zones.push({center:center.halberd.to,radius})
  }
  for(const [seq,s] of g.shots.entries()){
    if(!bolt(s,team,pack)||!s.v.hp||g.concealed(s.v,team))continue
    zone(s.v,s.legacy?echoLimit-1:0)
    bolts.push({s,seq,x:s.x,y:s.y})
  }
  // The ordinary Legacy hit enters shot order at release, after
  // existing projectiles. Its primary can move until that tick.
  for(const [i,u] of g.heroes.entries()){
    if(u.team!==team||!u.thunderWindup?.legacy)continue
    const s=legacyRelease(g,u,team)
    if(!s||s.at>g.time+seconds+1e-8||s.v.kind==='base'||s.v.kind==='tower')continue
    zone(s.v,echoLimit-1)
    bolts.push({s,seq:g.shots.length+i})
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
  frame.thunderWaves=waves.map(p=>({...p,recovery:null,seen:visits(p.seen)}))
  frame.hurt=(a,b,power,magic)=>hit(a,b,power,'wave',{secondary:true,magic})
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
    if(b.hp)hit(s.u,b,s.damage,'homing',{magic:false,basic:true,secondary:s.secondary,seq,shot:s})
    if(s.legacy)bounce(s,b,new Set([b]),'homing',seq)
  }
  // Re-aim at the pre-walk position. Insert the hit alongside other
  // homing projectiles in launch order, including any immediate arc.
  function fly(schedule,tick){
    const t=frame.time
    for(let i=0;i<bolts.length;){
      const p=bolts[i],{s,seq}=p,b=bodies.get(s.v)
      if(s.direct&&t<s.at-1e-8){i++;continue}
      if(!b||!targetable(b,t,s.life)||!present(b)){bolts.splice(i,1);continue}
      if(!s.direct){
        const step=s.speed*Math.min(1/tickRate,Math.max(0,t-s.flyAt))
        const dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy)
        if(d>step+1e-8){
          p.x+=dx*step/d;p.y+=dy*step/d
          i++
          continue
        }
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
