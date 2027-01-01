import {basicReady} from './attack-speed.js'
import {campName,knownCampSeconds} from './jungle.js'
import {inCombat,tenthsLeft} from './match-clock.js'

const countdown=20

// A field hint must never acquire a target or start a pull. Only suggest
// a basic attack if pressing it right now would select the opening buff.
function openingAttack(g,c,desktop,hidden){
  const {player:p,time:t,input:i}=g
  if(t<30||t>=36||p.hero.lane!=='Jungle'||p.team!==c.side||c.buff!=='azure'||
     hidden.has(c)||c.life!==1||c.aggro||c.search||c.returning||c.hp!==c.max||
     i.lock||i.order||i.bufferedAttack||i.autoTarget||i.move.x||i.move.y||p.moving||
     p.stun>t||!basicReady(p,t)||g.attackTarget()!==c)return
  const precise=g.settings.preciseAttack&&g.settings.preciseAttack!=='off'
  return {point:c,text:desktop?'Hold Space':precise?'Tap Attack':'Hold Attack',color:'#ffe087'}
}

export function nearbyCampHint(g,sight,hidden,desktop){
  const {time:t,player:p,input:i}=g
  if(g.replay||g.botPlayer||g.practice||g.winner!=null||!p.hp||g.settings.lastHitHints===false||
     p.recall||p.teleport||p.moonUntil>t||inCombat(p,t)||i.aiming||i.preview||i.precision||
     i.bufferedSkill||i.attack||i.movePreview||i.camera)return
  let nearest=6*6,hint
  for(const c of g.camps){
    if(c.wild?.small)continue
    const point=c.spawn,dx=point.x-p.x,dy=point.y-p.y,d=dx*dx+dy*dy
    if(d>nearest||!sight.sees(point))continue
    const left=knownCampSeconds(g,c)
    if(!left){
      const attack=openingAttack(g,c,desktop,hidden)
      if(attack)return attack
      continue
    }
    if(left>countdown)continue
    nearest=d
    const seconds=left<=3?tenthsLeft(c.deadUntil,t):left
    hint={point,text:campName(c)+' · '+seconds+'s',color:left<=3?'#ffe087':'#9effed',fraction:(c.deadUntil-t)/countdown}
  }
  return hint
}

export function drawCampClock(ctx,x,y,s,aspect,{fraction,color}){
  const r=1.45*s,top=-Math.PI/2
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(1,aspect)
  ctx.beginPath()
  ctx.arc(0,0,r,0,2*Math.PI)
  ctx.strokeStyle='#082138c9'
  ctx.lineWidth=5
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0,0,r,top,top+fraction*2*Math.PI)
  ctx.lineCap='round'
  ctx.strokeStyle=color
  ctx.lineWidth=2.5
  ctx.stroke()
  ctx.beginPath()
  for(let i=0;i<4;i++){
    ctx.moveTo(0,r-3)
    ctx.lineTo(0,r+3)
    ctx.rotate(Math.PI/2)
  }
  ctx.lineWidth=1.8
  ctx.stroke()
  ctx.restore()
}
