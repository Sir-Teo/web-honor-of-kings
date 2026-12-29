import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {fanPath} from './fan-contacts.js'
import {fanCrossing,homeFan} from './xiao-qiao.js'
import {fanSpeed,fanFront} from './qiao-timing.js'
import {walkStep,walkLocked,unsafeWalk} from './ground-danger.js'
import {clearLine,travel} from './nav.js'
import {dist} from './kits.js'
import {advanceTime,tickRate} from './match-clock.js'
import {opponentLevel} from './difficulty.js'

const step=1/tickRate,maxWalk=4,reactionTicks=4
// Bots account for whether the target has already walked in this tick.
// The player's guide instead reuses the visible paths from the preview.
function stride(g,e,bot){
  const o=e.observed
  if(!bot||!o?.speed||o.life!==e.life||g.time-o.at>.15||e.stun>g.time)return
  const x=e.x-o.x,y=e.y-o.y,d=Math.hypot(x,y)
  if(d>16*(g.time-o.at)+.001||x*o.dx+y*o.dy<.94*d)return
  // If this hero acts later in the tick, its visible position still
  // belongs to the previous sample. Include that stride just once.
  return {x:o.dx,y:o.dy,speed:o.speed,lead:d<.001?Math.min(step,g.time-o.at):0}
}

// Damage runs before movement. The bot can step now. Leave the player
// four ticks to react. Spend only the unused part of the outward tick
// on the first return sweep, even when the tip hits on both passes.
function frames(g,u,leg,targets,dt,motion){
  const steps=[],tracks=targets.map(e=>stride(g,e,dt))
  const paths=motion&&targets.map(e=>motion.paths.get(e))
  const limit=leg.wait+(leg.length+maxWalk)/fanSpeed
  let walked=0
  for(let n=1;n<=Math.ceil(limit*tickRate);n++){
    if(walked<maxWalk&&(dt||n>reactionTicks+1)){
      const t=advanceTime(g.time,(n-1)*step)
      walked=Math.min(maxWalk,walked+walkStep(g,u,u.face,t,n===1?dt:step))
    }
    const elapsed=n*step-leg.wait
    if(elapsed< -1e-8)continue
    const points=targets.map((e,i)=>{
      if(e.halberd||strikeDash(e))return strikeDashPoint(g,e,advanceTime(g.time,n*step))
      const path=paths?.[i]
      if(path?.points){
        if(path.points[n-1])return path.points[n-1]
        // A step away can delay the catch past the original last frame.
        const {dx,dy,speed}=path.track,p={...path.points.at(-1)}
        for(let j=path.points.length;j<n;j++)travel(p,{x:dx,y:dy},speed*step)
        return p
      }
      const v=tracks[i]
      if(!v)return e
      const p={x:e.x,y:e.y}
      travel(p,v,v.speed*((n-1)*step+v.lead))
      return p
    })
    steps.push({points,walked,budget:Math.max(0,Math.min(step,elapsed))*fanSpeed})
  }
  return steps
}

// Recompute the heading at each catch position. Drawing a straight line
// to the final destination overestimates how far a late step can bend it.
function sweep(u,leg,steps,v,d,keep){
  const f={x:leg.x,y:leg.y},catcher={}
  let hits=0
  for(const {points,walked,budget} of steps){
    const offset=Math.min(d,walked)
    catcher.x=u.x+v.x*offset
    catcher.y=u.y+v.y*offset
    const gap=homeFan(f,catcher)
    if(!gap)break
    const length=Math.min(gap,budget)
    for(let i=0;i<points.length;i++){
      const bit=1<<i
      if(hits&bit||!points[i])continue
      // Leave some steering room for a new hit. Preserve existing hits
      // all the way to the inclusive edge of the box.
      f.width=d&&!(keep&bit)?leg.width-.18:leg.width
      if(fanCrossing(f,points[i],length)!=null)hits|=bit
    }
    if(gap<=budget+1e-8)break
    f.x+=length*f.dx
    f.y+=length*f.dy
  }
  return hits
}

export function fanStep(g,u,hidden,dt,focus,motion){
  const f=u.fan,t=g.time
  if(f?.x==null||!u.hp||u.recall||u.stun>t||u.fearUntil>t||walkLocked(g,u)||
    g.replay||g.winner!=null)return
  const leg=fanPath(t,u,f).at(-1)
  if(!leg?.back||leg.length<.5)return
  const targets=g.heroes.filter(e=>e.team!==u.team&&e.hp&&!e.retired&&!leg.seen?.has(e)&&
    !hidden(e)&&!(e.invulnerable>t||e.shroud>t||e.untargetableUntil>t||e.teleportGuards||g.practice?.guard.has(e))&&
    dist(e,u)<=leg.length+maxWalk+fanFront)
  if(!targets.length||focus&&!targets.includes(focus))return
  if(!dt&&!motion&&targets.every(e=>!e.halberd&&!strikeDash(e)&&fanCrossing(leg,e,leg.length)!=null))return
  const steps=frames(g,u,leg,targets,dt,motion)
  const keep=sweep(u,leg,steps,u,0,0)
  const all=(1<<targets.length)-1
  if(keep===all||focus&&(keep&(1<<targets.indexOf(focus))))return
  let best,score=0
  const base=Math.atan2(leg.dy,leg.dx)
  // Prefer a short lateral correction to walking toward the target.
  for(const turn of [3,-3,2,-2,4,-4,1,-1,5,-5,0,6]){
    const angle=base+turn*Math.PI/6
    const v={x:Math.cos(angle),y:Math.sin(angle)}
    for(let d=.5;d<=steps.at(-1).walked+.01;d+=.5){
      const hits=sweep(u,leg,steps,v,d,keep)
      if((hits&keep)!==keep||hits===keep)continue
      const added=targets.filter((_,i)=>(hits^keep)&(1<<i))
      if(focus&&!added.includes(focus))continue
      const end={x:u.x+v.x*d,y:u.y+v.y*d}
      const gain=added.length*10-d-.15*Math.abs(3-Math.abs(turn))
      if(gain<=score||!clearLine(u,end)||unsafeWalk(g,u,null,v,end,false))continue
      if(targets.some(e=>dist(e,end)<Math.min(dist(e,u),e.range+1)-.35))continue
      best={v,d,end,added}
      score=gain
      if(hits===all)break
    }
  }
  return best
}

export function steerFan(g,u,v,dt){
  if(opponentLevel(g,u)==='Easy'||u.swingMotion?.contact>g.time||u.hp<u.max*.4)return
  const plan=fanStep(g,u,e=>g.concealed(e,u.team),dt,v)
  if(!plan)return
  g.walk(u,plan.v,dt,plan.d)
  return true
}
