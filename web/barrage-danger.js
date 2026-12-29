import {fireStep} from './angela-path.js'
import {barrageFlight,barrageHits} from './barrage-contacts.js'
import {impactTime,tickRate} from './match-clock.js'
import {reacted} from './difficulty.js'
import {inSight} from './vision.js'
import {exposed} from './bot-common.js'
import {clearLine} from './nav.js'
import {strikeDash} from './strike-motion.js'
import {dist} from './kits.js'

// Precompute the moving collision boxes in the hero's local coordinates.
// A visible teammate can stop one lane while its neighbors fly past.
function sweep(g,h,p,blocker){
  const along=(h.x-p.x)*p.v.x+(h.y-p.y)*p.v.y
  const side=(h.y-p.y)*p.v.x-(h.x-p.x)*p.v.y
  const travel=p.reach-p.left,boxes=[]
  for(let i=1,from=0;from<p.left-1e-7;i++){
    const to=Math.min(p.left,fireStep(travel,i/tickRate))
    const at=impactTime(g.time,i/tickRate)
    const stopped=blocker&&at>=blocker.at
    const hi=stopped?Math.min(blocker.reach,to+p.front):to+p.front
    boxes.push({from,hi,at})
    if(stopped||to<=from)break
    from=to
  }
  return {p,along,side,boxes}
}

// A sidestep can enter a neighboring lane that would otherwise miss.
// Test all visible shots on every candidate route, in simulation order.
function exitFor(g,h,shots,count,manual){
  const blockers=barrageFlight(g,shots,h,e=>e===h||g.concealed(e,h.team))
  const tracks=shots.map(p=>sweep(g,h,p,blockers.get(p)))
  const axis=shots[0].axis
  const across=Math.atan2(axis.x,-axis.y)
  let best=Infinity,exit
  const times=[]
  for(let i=0;i<16;i++){
    const angle=across+i*Math.PI/8,v={x:Math.cos(angle),y:Math.sin(angle)}
    const speed=g.walkSpeed(h,v)
    if(!(speed>0))continue
    for(const d of [.5,1,1.5,2,2.5,3]){
      const end={x:h.x+v.x*d,y:h.y+v.y*d}
      const cost=d/speed+.01*dist(end,h.spawn)
      if(cost>=best||!clearLine(h,end)||exposed(g,h,end))continue
      times.length=0
      for(const {p,along,side,boxes} of tracks){
        const forward=v.x*p.v.x+v.y*p.v.y,lateral=v.y*p.v.x-v.x*p.v.y
        for(let j=0;j<boxes.length;j++){
          const {from,hi,at}=boxes[j]
          // Manual input starts after the upcoming collision check.
          // Bots have already reached their movement phase this tick.
          const moved=Math.min(d,(j+(manual?0:1))*speed/tickRate)
          const x=along+moved*forward
          if(x<from||x>hi+1e-8||Math.abs(side+moved*lateral)>p.width+1e-8)continue
          times.push(at)
          break
        }
      }
      const hits=barrageHits(h,times.sort((a,b)=>a-b)).count
      if(hits>=count||hits*10+cost>=best)continue
      best=hits*10+cost
      exit={...v,d,hits}
    }
  }
  return exit
}

export function barrageDanger(g,h,dt){
  if(!g.fireballs.length||g.replay||g.winner!=null||!h.hp||h.teleportGuards||
    g.practice?.guard.has(h)||dt==null&&g.settings.shotWarnings===false)return
  const shots=[],hits=[]
  for(const p of g.fireballs){
    if(p.slot||!p.launched||p.u.team===h.team||p.u.retired||!inSight(g,p,h.team,h)||
      dt!=null&&!reacted(g,h,p,dt))continue
    shots.push(p)
  }
  if(!shots.length)return
  for(const [p,hit] of barrageFlight(g,shots,h,e=>g.concealed(e,h.team))){
    if(hit.target===h)hits.push({...hit,p})
  }
  if(!hits.length)return
  hits.sort((a,b)=>a.at-b.at)
  const {first,count}=barrageHits(h,hits.map(hit=>hit.at))
  if(!count||h.recall&&h.recall<first-1e-8)return
  const t=g.time
  const fixed=strikeDash(h)||h.stun>t||h.beam>t||h.teleport||h.hammerDash||h.mechJump
  const exit=fixed?undefined:exitFor(g,h,shots,count,dt==null)
  return {hits,count,first,exit}
}

export function evadeBarrage(g,h,dt){
  const exit=barrageDanger(g,h,dt)?.exit
  if(!exit)return false
  g.walk(h,exit,dt,exit.d)
  return true
}
