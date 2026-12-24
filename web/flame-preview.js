import {shape} from './aim.js'
import {turnedFlame,cinderPulses} from './angela.js'
import {flashLanding,flashTurn} from './common.js'
import {dist} from './kits.js'
import {barrageAim,barrageHits} from './barrage-contacts.js'
import {cinderAim,cinderFrames,cinderHits} from './cinder-contacts.js'
import {flameHeadings,flameMotion} from './flame-motion.js'

function drawing(g,u,landing){
  const pending=[]
  for(const p of g.fireballs){
    if(p.u!==u||p.launched||p.life!==u.life)continue
    pending.push(landing?{...p,...turnedFlame(p,landing)}:{...p})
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

// Once the cast commits, neither walking nor retargeting can move its
// origin. A held Flash rotates copies of the original lanes in place of
// building a new volley with a fresh delay and default convergence.
export function flamePreview(g,blink,hidden){
  const {player:u,input}=g
  if(u.hero.id!==142||!u.hp||g.replay||g.winner!=null)return
  const held=input.preview&&!input.cancel&&!input.castError
  const flash=held&&input.shape===shape(u.hero,3,'flash')
  let pending,draw,slot,aim
  if(!held||flash){
    if(!blink&&!g.settings.leadAim)return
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
  const origin=draw?.from??u
  const motion=flameMotion(g,u,slot,hidden,draw)
  const plan=slot?cinderAim(g,u,aim,hidden,motion,draw):barrageAim(g,u,aim,hidden,motion,pending)
  return {slot,aim,origin,draw,motion,plan,spec:shape(u.hero,slot)}
}
