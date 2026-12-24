import {dist} from './kits.js'
import {advanceTime,tickRate} from './match-clock.js'
import {channelDuration,teleportDuration,teleportLanding} from './portal.js'
import {marchPreview} from './march-preview.js'
import {inSight} from './vision.js'
import {open} from './nav.js'
import {enemyRanges} from './tower-route.js'

const dt=1/tickRate
const position=({x,y})=>({x,y})

function march(g,v,ticks,path){
  const scene=marchPreview(g,[v],v.team,ticks)
  const unit=scene.copies.get(v)
  for(let i=1;i<=ticks;i++){
    scene.step(i)
    if(i%5===0&&dist(path.at(-1),unit)>.1)path.push(position(unit))
  }
  return position(unit)
}

export function portalForecast(g,v,spell,remaining=spell?teleportDuration:channelDuration,caster=g.player){
  const ticks=Math.max(0,Math.ceil(remaining*tickRate-1e-8))
  const path=[position(v)]
  const target=v.kind==='minion'?march(g,v,ticks,path):path[0]
  const point=spell?teleportLanding(caster,target):open(target.x,target.y)?target:null
  const closes=!spell&&advanceTime(g.time,ticks*dt)>=Math.min(g.sprite.deadUntil,600)
  const defense=point&&enemyRanges(g,caster).find(d=>dist(d,point)<=d.range)
  const nearby=point?g.heroes.filter(h=>h.team!==caster.team&&h.hp&&dist(h,point)<=11&&
    !g.concealed(h,caster.team)).length:0
  const fog=!!point&&!inSight(g,point,caster.team)
  if(point)path.push(point)
  return {path,point,target,defense,nearby,closes,fog}
}

// The field and minimap share one projection per channel tick.
const channels=new WeakMap()
export function channelForecast(g){
  if(g.replay||g.botPlayer||g.winner!=null)return
  const u=g.player,c=u.teleport||(g.portal.channel?.u===u&&g.portal.channel)
  if(!c)return
  let cached=channels.get(c)
  if(cached?.time!==g.time){
    cached={time:g.time,plan:portalForecast(g,c.v,c===u.teleport,c.end-g.time)}
    channels.set(c,cached)
  }
  return cached.plan
}

export function arrivalRisk({point,nearby,defense,closes}){
  if(closes)return 'Portal closes before arrival'
  if(!point)return 'No open landing'
  const range=defense?.kind==='base'?'Crystal range':defense?.kind==='fountain'?'Enemy fountain':defense?'Tower range':''
  const risk=nearby?nearby+' visible '+(nearby===1?'enemy':'enemies'):''
  return [range,risk].filter(Boolean).join(' · ')
}

// Keep the selection on the actual target. Use a second, smaller
// flower at the arrival estimate, joined by the projected march.
export function drawArrival(ctx,plan,scale,icon,compact=false){
  const {point,path,defense,closes}=plan
  if(!point||closes)return
  const x=point.x*scale,y=point.y*scale
  const gap=dist(point,path[0])*scale
  const r=compact?(gap<18?4:6):12,color=defense?'#ff9377':plan.fog?'#ffcf7e':'#94fff2'
  ctx.save()
  if(defense&&!compact){
    ctx.beginPath()
    ctx.arc(defense.x*scale,defense.y*scale,defense.range*scale,0,2*Math.PI)
    ctx.fillStyle='#f55b4933'
    ctx.fill()
    ctx.strokeStyle='#ff805cbf'
    ctx.lineWidth=2
    ctx.stroke()
  }
  if(gap>(compact?10:20)){
    // Leave the actual target and the progress dial legible.
    ctx.beginPath()
    for(const p of path)if(dist(p,path[0])*scale>10)ctx.lineTo(p.x*scale,p.y*scale)
    ctx.lineWidth=compact?4:7
    ctx.strokeStyle='#041323ec'
    ctx.stroke()
    ctx.lineWidth=compact?2:3
    ctx.setLineDash(compact?[4,3]:[6,4])
    ctx.strokeStyle=color
    ctx.stroke()
    ctx.setLineDash([])
    ctx.beginPath()
    ctx.arc(x,y,r,0,2*Math.PI)
    ctx.fillStyle='#06162f'
    ctx.fill()
    ctx.lineWidth=compact?2:3
    ctx.stroke()
    if(icon.naturalWidth)ctx.drawImage(icon,x-r,y-r,2*r,2*r)
  }
  ctx.restore()
}
