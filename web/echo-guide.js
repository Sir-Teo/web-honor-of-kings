import {shape} from './aim.js'
import {castOrigin,skillDelay} from './skill-buffer.js'
import {echoRadius,echoRise} from './devara-motion.js'
import {boltCount,boltDelay,boltRange,echoLanding,inLanding,nextBolt} from './millennium-echo.js'
import {advanceTime,tenthsLeft,tickRate} from './match-clock.js'
import {stridePaths} from './stride.js'
import {drawStride} from './stride-guide.js'

const step=seconds=>({n:Math.max(1,Math.ceil(seconds*tickRate-1e-8))})

// Assume the player stops steering now. Lightning follows the airborne
// caster, but the shock wave has to start on traversable ground.
export function echoGuide(g,hidden){
  const {player:u,time:t,input}=g
  if(u.hero.id!==537||!u.hp||!u.ranks[2]||g.replay||g.botPlayer||g.winner!=null)return
  const flying=u.rising>t,holding=input.preview&&input.shape===shape(u.hero,2)
  if(input.cancel||input.castError||input.preview&&!holding)return
  if(!flying&&(!holding&&input.bufferedSkill?.i!==2||u.cd[2]>t))return
  const delay=!flying&&skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const cast=flying?u.thunderCast:null
  const start=cast?.at??advanceTime(t,(delay?.ticks??0)/tickRate)
  const at=flying?u.rising:advanceTime(start,echoRise)
  const origin=flying?u:castOrigin(u,2,t)??u
  const center=flying?echoLanding(u):origin
  const fired=cast?.fired??0,bolts=boltCount-fired
  const steps=[step(at-t)]
  // A new scheduled callback cannot run until the next combat tick.
  if(bolts)steps.unshift(step(start-t+boltDelay(fired)+(fired?0:1/tickRate)))
  const distance=Math.hypot(center.x-origin.x,center.y-origin.y)
  const range=bolts?boltRange+distance:echoRadius
  const paths=g.settings.leadAim&&stridePaths(g,u,center,steps,range,e=>hidden.has(e))
  const positions=paths&&bolts?new Map():null
  const targets=[],trails=[]
  function check(e,points){
    if(hidden.has(e))return
    const p=points?.at(-1)??e
    const inside=inLanding(u,e,center,t,p)
    if(inside)targets.push(e)
    if(points){
      positions?.set(e,points[0])
      if(inside||inLanding(u,e,center,t))trails.push({e,p,inside})
    }
  }
  if(paths)for(const {e,points} of paths)check(e,points)
  else for(const e of g.enemies(u,echoRadius,center))check(e)
  const next=bolts?nextBolt(g,u,cast?.struck,origin,hidden,positions):undefined
  const wait=tenthsLeft(at,t)+'s'
  const hint=(center!==origin?'Return in ':'Land in ')+wait+' · '+targets.length+' in range'
  return {origin,center,at,bolts,next,targets,trails,hint,remaining:Math.min(1,(at-t)/echoRise)}
}

// Draw on the same ground plane in Canvas and WebGL. The broken outer
// ring disappears on the last attempt, even if no unit was struck.
export function drawEchoGuide(ctx,screen,ring,s,aspect,plan){
  const {origin,center,next,bolts,targets,trails,remaining}=plan
  const [x,y]=screen(center),[a,b]=screen(origin)
  ctx.save()
  if(bolts){
    ctx.setLineDash([7,5])
    ring(a,b,boltRange*s,'#78daffdb',1.6)
    ctx.setLineDash([])
  }
  if(center!==origin){
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y)
    ctx.strokeStyle='#ffd58a';ctx.lineWidth=2;ctx.stroke()
    ring(x,y,s*.65,'#fff1b2',2)
  }
  const r=echoRadius*s
  ring(x,y,r,'#fff1b27a',1.5)
  ctx.beginPath()
  ctx.ellipse(x,y,r,r*aspect,0,-Math.PI/2,(2*remaining-.5)*Math.PI)
  ctx.strokeStyle='#ffda76';ctx.lineWidth=2.5;ctx.stroke()
  for(const e of targets)ring(...screen(e),s*(e.hero?1.25:.8),'#ffe091',1.5)
  if(next){
    ctx.setLineDash([5,3])
    ring(...screen(next),s*(next.hero?1.55:1.1),'#81edff',2.5)
  }
  ctx.restore()
  for(const {e,p,inside} of trails)drawStride(ctx,screen,s,e,p,inside)
}
