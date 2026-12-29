import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {shape} from './aim.js'
import {thunderOrigin,thunderInterrupt} from './dash.js'
import {skillDelay} from './skill-buffer.js'
import {echoRadius,echoRise} from './devara-motion.js'
import {boltCount,boltDelay,boltRange,echoLanding,echoPoint,inLanding,nextBolt} from './millennium-echo.js'
import {advanceTime,impactTime,tenthsLeft,tickRate} from './match-clock.js'
import {maxStrideSpeed,stridePositions} from './stride.js'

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
  const origin=flying?u:thunderOrigin(g,u,start-t)
  const center=flying?echoLanding(u):origin
  const fired=cast?.fired??0,bolts=boltCount-fired
  const nextAt=bolts&&impactTime(t,start-t+boltDelay(fired)+(fired?0:1/tickRate))
  const lead=g.settings.leadAim&&stridePositions(g,u)
  const range=Math.max(echoRadius,bolts?boltRange+Math.hypot(center.x-origin.x,center.y-origin.y):0)
  const reach=range+(lead?maxStrideSpeed*(at-t):0)
  const position=(e,time)=>strikeDash(e)?strikeDashPoint(g,e,time):
    lead&&Math.hypot(e.x-center.x,e.y-center.y)<=reach?lead(e,time):e
  const targets=[],trails=[],rings=[]
  let leap
  for(const e of g.units){
    if(!e.hp||e.team===u.team||e.kind==='tower'||e.kind==='base'||hidden.has(e))continue
    if(delay&&e.halberd){
      const interrupted=thunderInterrupt(g,u,e,origin,start)
      if(interrupted){
        const hint=e.hero.name+' interrupts Echo'
        return {interrupted,hint,description:hint,targets:[],trails:[]}
      }
    }
    const p=echoPoint(e,at,position)
    const inside=inLanding(u,e,center,at,p)
    if(inside){
      targets.push(e)
      rings.push(p)
    }
    if(p===e)continue
    const from=e.halberd?.from
    const near=inside||(from?Math.hypot(from.x-center.x,from.y-center.y)<=echoRadius:inLanding(u,e,center,t,e))
    if(!near)continue
    if(p)trails.push({e,p,inside})
    if(e.halberd)leap=e.hero.name+(inside?' lands in range':p?' lands outside':' dodges')
  }
  const next=bolts?nextBolt(g,u,cast?.struck,origin,hidden,nextAt,position):undefined
  const boltPoint=next&&echoPoint(next,nextAt,position)
  const wait=tenthsLeft(at,t)+'s'
  const hint=(center!==origin?'Return in ':'Land in ')+wait+' · '+targets.length+' in range'
  let description=leap?hint+' · '+leap:hint
  if(next?.hero)description+=' · Next bolt on '+next.hero.name
  return {origin,center,at,bolts,next,boltPoint,targets,rings,trails,hint,description,remaining:Math.min(1,(at-t)/echoRise)}
}

// Draw on the same ground plane in Canvas and WebGL. The broken outer
// ring disappears on the last attempt, even if no unit was struck.
export function drawEchoGuide(ctx,screen,ring,s,aspect,plan){
  if(plan.interrupted)return
  const {origin,center,next,boltPoint,bolts,targets,rings,remaining}=plan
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
  for(const [i,e] of targets.entries())ring(...screen(rings[i]),s*(e.hero?1.25:.8),'#ffe091',1.5)
  if(next){
    ctx.setLineDash([5,3])
    ring(...screen(boltPoint),s*(next.hero?1.55:1.1),'#81edff',2.5)
  }
  ctx.restore()
}
