import {swingWalkStart} from './attack-motion.js'
import {actionBlocked,attackBuffer,basicDeadline,nextBasicAt,swingBlocked} from './attack-speed.js'
import {tickRate} from './match-clock.js'

const descriptions={
  windup:'Attack windup',
  move:'Move between attacks',
  tap:'Tap to queue the next attack',
  queued:'Attack queued'
}

// One timer for all basic attack buttons. Its position tracks the existing
// cooldown ring. A tap reaches the combat loop on the next simulation step.
export function attackTiming(g){
  const {player:u,input:i,time:t}=g
  if(g.settings.attackTiming===false||g.replay||g.botPlayer||g.winner!=null||
     !u.hp||u.attackAt==null||u.attackAt>t||u.recall||u.stun>t||u.moonUntil>t||
     u.fearUntil>t||u.hiddenUntil>t||u.chargingAt!=null||u.windup||u.leap||
     i.aiming||i.preview||i.bufferedSkill||i.order?.skill!=null||
     actionBlocked(g,u,t)||swingBlocked(u,t))return
  const due=nextBasicAt(u),duration=due-u.attackAt
  if(!(due>t+1e-8)||!Number.isFinite(duration)||basicDeadline(u)>due+1e-8)return
  const m=u.swingMotion
  // Walking early can cancel the rest of a volley, even on a hero who
  // can normally start moving before the attack animation ends.
  const release=m?.strafe!=null&&m.pulse<2?m.contact:swingWalkStart(u)
  const wait=Math.max(release??0,u.walkFrom||0)
  const opens=due-attackBuffer-1/tickRate
  const phase=i.bufferedAttack?'queued':t+1e-8<wait?'windup':t+1e-8>=opens?'tap':'move'
  return {phase,description:descriptions[phase],fraction:(t-u.attackAt)/duration,
    notch:Math.max(0,(opens-u.attackAt)/duration)}
}

// Fit the track in the existing strip under the resource bar. A white
// outline marks the input window, and a solid gold cap confirms a tap.
export function drawAttackTiming(ctx,timing,k){
  const {phase,fraction,notch}=timing
  const w=Math.round(186*k),y=Math.round(32*k),h=Math.max(4,Math.round(10*k))
  const key=Math.max(2,Math.min(w-5,Math.round(w*notch)))
  const queued=phase==='queued',open=phase==='tap'
  ctx.fillStyle='#061426'
  ctx.fillRect(-1,y,w+2,h+1)
  ctx.fillStyle=phase==='windup'?'#86441b':'#29465e'
  ctx.fillRect(0,y+1,w,h-1)
  ctx.fillStyle=queued?'#ffcf58':phase==='windup'?'#ff9f58':'#66ecff'
  ctx.fillRect(0,y+1,Math.max(2,Math.round(w*fraction)),h-1)
  if(queued||open){
    ctx.fillStyle=queued?'#ffdd77':'#f1ffff'
    ctx.fillRect(key,y,w-key,1)
    ctx.fillRect(key,y+h,w-key,1)
    ctx.fillRect(w-1,y,1,h)
    if(queued)ctx.fillRect(key,y+1,w-key,h-1)
  }
  ctx.fillStyle='#071226'
  ctx.fillRect(key-1,y,1,h+1)
  ctx.fillStyle='#fff'
  ctx.fillRect(key,y,1,h+1)
}
