import {beamHits,beamGap,beamReach,beamWidth,pulseDelay} from './beam.js'
import {channeling,beamPulses,beamSources} from './beam-forecast.js'
import {impactTime,tickRate} from './match-clock.js'
import {previewWait,queuedSkill} from './skill-buffer.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {projectileStride,strideSamples} from './stride.js'
import {shape} from './aim.js'
import {pendingFlashSkill} from './flash-windup.js'
import {turnedFlame,cinderPulses} from './angela.js'
import {flashLanding,flashTurn} from './common.js'
import {dist} from './kits.js'
import {barrageAim,barrageHits} from './barrage-contacts.js'
import {cinderAim,cinderFrames,cinderHits} from './cinder-contacts.js'
import {flameHeadings,flameMotion,flameOrigin} from './flame-motion.js'

function drawing(g,u,landing){
  const pending=[],slot=pendingFlashSkill(g,u)
  if(slot==null)return pending
  for(const p of g.fireballs){
    if(p.u!==u||p.slot!==slot||p.launched||p.life!==u.life)continue
    const copy={...p}
    if(landing)Object.assign(copy,turnedFlame(p,landing))
    else if(p.drawing){
      copy.x=u.x
      copy.y=u.y
      copy.from={x:u.x,y:u.y}
    }
    pending.push(copy)
  }
  return pending
}

// Only improve the selected hero's direct hit. Don't move the landing
// across a wall or change Flash distance in pursuit of extra damage.
export function flameFlash(g,u,target,direct){
  const landing=flashLanding(u,direct)
  if(!landing)return direct
  const lanes=drawing(g,u,landing),draw=lanes[0]
  if(!draw)return direct
  const hidden=e=>g.concealed(e,u.team)
  const {slot}=draw,advance=dist(u,landing)
  const motion=flameMotion(g,u,slot,hidden,draw)
  const choices=flameHeadings(motion,u,target,direct,advance)
  if(!choices)return direct
  function score(pending){
    const v=pending[0].axis
    if(slot){
      const zone=cinderAim(g,u,v,hidden,motion,pending[0])
      const hits=cinderHits(cinderFrames(g,zone),target,zone)
      return hits?(hits.stun?cinderPulses:0)+hits.count:0
    }
    const {contacts}=barrageAim(g,u,v,hidden,motion,pending)
    return barrageHits(target,contacts.get(target)??[]).count
  }
  let best=score(lanes),aim=direct
  for(const v of choices){
    const point=flashTurn(u,landing,v)
    if(!point)continue
    const count=score(drawing(g,u,point))
    if(count>best){best=count;aim=point.face}
  }
  return aim
}

// Draw a held cast along its first damaging pulse. The live channel
// already shows its current facing and keeps only unspent pulses.
function beamPreview(g,u,hidden,live,aim){
  const spec=shape(u.hero,2)
  if(!u.ranks[2]||g.botPlayer||!aim||!aim.x&&!aim.y)return
  const origin=live?u:flameOrigin(g,u,2)
  let steps
  if(live){
    if(!channeling(u,u.team,g.time))return
    steps=beamPulses(g,u)
    if(!steps.length)return
  }else{
    const wait=previewWait(g,2),source=beamSources(g,u,origin,aim,wait)
    steps=Array.from({length:beamHits},(_,i)=>{
      const at=impactTime(g.time,wait+pulseDelay(i)),n=Math.round((at-g.time)*tickRate)
      return {source:source(n),at,n}
    })
  }
  const contacts=new Map(),trails=[]
  for(const e of g.heroes){
    if(e.team===u.team||!e.hp||e.retired||hidden(e))continue
    const dash=strikeDash(e),track=!dash&&g.settings.leadAim&&projectileStride(g,u,e)
    if(!dash&&dist(origin,e)>beamReach+beamWidth+(track?.speed||0)*(steps.at(-1).n-1)/tickRate)continue
    const points=dash?steps.map(s=>strikeDashPoint(g,e,s.at)):track&&strideSamples(e,track,steps)
    const times=[]
    for(const [i,{source,at}] of steps.entries()){
      const point=points?.[i]??e
      if(beamGap(source,point)>0)continue
      if(points&&!times.length)trails.push({target:e,point,inside:true})
      times.push(at)
    }
    if(times.length)contacts.set(e,times)
    else if(points&&beamGap(steps[0].source,e)<=0)trails.push({target:e,point:points[0],inside:false})
  }
  return {slot:2,origin,aim:live?aim:steps[0].source.face,spec,draw:live?u.beamShot:null,plan:{contacts,trails,total:steps.length}}
}

// A queued tap can still track a target. Once cast, a held Flash rotates
// copies of the original lanes with their existing delay and convergence.
export function flamePreview(g,blink,hidden){
  const {player:u,input}=g
  if(u.hero.id!==142||!u.hp||g.replay||g.winner!=null)return
  const held=input.preview&&!input.cancel&&!input.castError
  if(u.beam>g.time)return beamPreview(g,u,hidden,true,u.face)
  if(held&&input.shape===shape(u.hero,2))return beamPreview(g,u,hidden,false,input.preview)
  const flash=held&&input.shape===shape(u.hero,3,'flash')
  const q=!input.aiming&&!g.botPlayer&&input.bufferedSkill&&queuedSkill(g,input.bufferedSkill.i)
  let pending,draw,slot,aim
  if(q){
    slot=q.i
    const result=g.resolveCast(u,slot,q.aim,q.portrait,q.selection,q.move)
    if(result.error)return
    aim=result.aim??{...result.v,distance:result.range}
    if(slot===2)return beamPreview(g,u,hidden,false,aim)
  }else if(!held||flash){
    if(!g.fireballs.length)return
    pending=drawing(g,u,blink?.origin)
    draw=pending[0]
    if(!draw)return
    slot=draw.slot
    aim=slot?draw.axis:{...draw.axis,distance:draw.focus}
  }else{
    if(input.shape===shape(u.hero,0))slot=0
    else if(input.shape===shape(u.hero,1))slot=1
    else return
    aim=input.preview
  }
  const origin=draw?.from??flameOrigin(g,u,slot)
  const motion=flameMotion(g,u,slot,hidden,draw,origin)
  if(draw&&!blink&&!g.settings.leadAim&&!motion)return
  const plan=slot?cinderAim(g,u,aim,hidden,motion,draw,origin):barrageAim(g,u,aim,hidden,motion,pending,origin)
  return {slot,aim,origin,draw,motion,plan,spec:shape(u.hero,slot)}
}
