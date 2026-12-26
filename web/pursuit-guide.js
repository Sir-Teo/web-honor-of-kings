import {shape} from './aim.js'
import {swingWalkStart} from './attack-motion.js'
import {pursuitPath} from './ground-route.js'
import {walkLocked} from './ground-danger.js'
import {dist} from './kits.js'
import {tenthsLeft} from './match-clock.js'
import {lockRange} from './targeting.js'
import {rangeHint} from './tower-danger.js'
import {travelClock} from './travel-time.js'

// Follow only an explicit chase or the selected skill marker. In
// particular, a nearby enemy must never take over a lost order's path.
export function pursuitGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  const preview=i.skillIndicator?.approach
  const order=preview==null?i.order:null
  const target=order?.target??(preview!=null?i.castTarget:null)
  if(!target||g.replay||g.botPlayer||g.winner!=null||!u.hp||u.recall||walkLocked(g,u)||
     i.cancel||i.castError||i.movePreview||i.precision||!g.canFocus(target,hidden))return
  if(order&&(order.life!==target.life||i.preview||i.aiming))return
  if(!order&&!i.preview)return
  const slot=preview??order.skill
  if(slot!=null&&(!u.ranks[slot]||u.cd[slot]>t||u.mana<u.hero.cost[slot]||
     target.invulnerable>t||dist(u,target)>lockRange))return
  const reach=slot==null?g.attackReach():shape(u.hero,slot).reach
  if(dist(u,target)<=reach)return

  // Stop at the first point in range. A spell can cross a wall even
  // when the caster needs to walk around a bend to reach that point.
  const plan=pursuitPath(u,target,reach,slot==null?Infinity:lockRange,order?.walk??i.skillIndicator?.walk)
  if(!plan)return
  const [end,...via]=plan.path
  via.reverse()
  let seconds=Math.max(t,u.stun||0,u.moonUntil||0,u.walkFrom||0,u.shotReady||0,swingWalkStart(u)??0)-t
  const advance=travelClock(g,u,seconds)
  for(const point of via)advance(point)
  seconds=advance(end)
  if(!Number.isFinite(seconds))return
  const hint=g.settings.shotWarnings===false?null:rangeHint(g,{via,end})
  const color=hint&&!hint.clear?'#ffae83':'#93fff1'
  const text=(hint?.label||'Walk')+' · ~'+tenthsLeft(seconds,0)+'s'
  return {target,slot,via,end,seconds,text,color}
}

// Mark the stopping point separately from the enemy's targeting ring.
export function drawPursuit(ctx,screen,s,aspect,u,plan){
  const {via,end,color}=plan
  const [x,y]=screen(end)
  const r=Math.max(7,Math.min(14,s*.55))
  ctx.save()
  ctx.lineJoin=ctx.lineCap='round'
  ctx.beginPath()
  ctx.moveTo(...screen(u))
  for(const point of via)ctx.lineTo(...screen(point))
  ctx.lineTo(x,y)
  ctx.setLineDash([5,5])
  ctx.lineWidth=4;ctx.strokeStyle='#092036bb';ctx.stroke()
  ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()
  ctx.setLineDash([])
  ctx.beginPath()
  ctx.ellipse(x,y,r,r*aspect,0,0,Math.PI*2)
  ctx.fillStyle='#062037dd';ctx.fill();ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(x,y,r*.38,r*.38*aspect,0,0,Math.PI*2)
  ctx.fillStyle=color;ctx.fill()
  ctx.restore()
}
