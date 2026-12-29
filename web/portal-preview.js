import {dist} from './kits.js'
import {advanceTime,tickRate} from './match-clock.js'
import {channelDuration,teleportDuration,teleportLanding} from './portal.js'
import {shotDamage} from './lane-projectiles.js'
import {adjustedDamage} from './strikes.js'
import {marchPreview,followShot} from './march-preview.js'
import {coverBolt,coverHit,marchUnderFire,protectedAtImpact,decayPlate,earnPlate,siegeDamage} from './structures.js'
import {inSight} from './vision.js'
import {open} from './nav.js'
import {enemyRanges} from './tower-route.js'

const dt=1/tickRate
const position=({x,y})=>({x,y})

// During the draw the weapon must still be visible. Once a missile
// leaves the weapon it can cross into sight without its shooter.
function visibleAttack(g,v,s,viewer=v.team){
  if(s.v!==v||s.done||s.life!==v.life||s.u.team===v.team||s.u.retired)return false
  if(s.u.hero)return !s.launch&&s.handX!=null&&inSight(g,s,viewer,v)
  if(s.u.kind!=='minion'&&!coverBolt(s))return false
  return s.u.windup===s?!g.concealed(s.u,viewer):inSight(g,s,viewer)
}

function march(g,v,ticks,path,spell){
  // Teleport protects its destination through the last impact tick.
  // The shared portal grants no guard. Count only visible attacks.
  const scene=!spell&&g.settings.shotWarnings!==false&&g.shots.length&&!g.practice?.guard.has(v)?
    marchUnderFire(g,[v],v.team,ticks,s=>visibleAttack(g,v,s)):
    marchPreview(g,[v],v.team,ticks)
  const unit=scene.copies.get(v)
  if(!unit)return {target:position(v),hp:0,lostAt:g.time}
  for(let i=1;i<=ticks;i++){
    const at=advanceTime(g.time,i*dt)
    scene.step(i,at)
    if(!unit.hp)return {target:position(unit),hp:0,lostAt:at}
    if(i%5===0&&dist(path.at(-1),unit)>.1)path.push(position(unit))
  }
  return {target:position(unit),hp:unit.hp}
}

// A shared portal needs its tower standing through the last shot pass.
// Freeze visible cover and diver positions, and advance only attacks
// already in progress. Never spend a live plate or release a real draw.
function tower(g,v,ticks){
  const result={target:position(v),hp:v.hp}
  if(!v.hp||!g.shots.length||g.settings.shotWarnings===false||g.practice?.guard.has(v)||g.locked(v))return result
  const shots=new Set(g.shots.filter(s=>visibleAttack(g,v,s)))
  if(!shots.size)return result
  const body=Object.create(v),cover=new Map(),pending=new Map(),hits=[],spent=new Set()
  for(const m of g.units)if(m.kind==='minion'&&m.team!==v.team&&m.hp&&!g.concealed(m,v.team))
    cover.set(m,Object.create(m))
  for(const s of g.shots){
    if(shots.has(s))pending.set(s,followShot(s,body,cover.get(s.u)))
    else if(cover.has(s.v)&&s.u.team===v.team&&visibleAttack(g,s.v,s,v.team))
      pending.set(s,followShot(s,cover.get(s.v)))
  }
  const scene={paths:g.paths,units:[...cover.values()],heroes:g.heroes.filter(h=>h.hp&&!g.concealed(h,v.team))}
  for(let n=1;n<=ticks&&shots.size;n++){
    const at=advanceTime(g.time,n*dt)
    scene.time=at
    // All weapons release before any damage. A slain archer can still
    // land a missile, but the tower can regain protection in flight.
    hits.length=0
    for(const [s,follow] of pending){
      const action=follow(at)
      if(!action)continue
      pending.delete(s)
      shots.delete(s)
      if(action==='hit')hits.push(s)
    }
    for(const s of hits){
      if(s.v!==v){
        const m=cover.get(s.v)
        if(m.hp)m.hp=Math.max(0,m.hp-coverHit(g,s,m,at,spent,v.team))
        continue
      }
      if(protectedAtImpact(g,v,at))continue
      // Jungle protection, Shadow Path and the tower penalty must
      // never reveal the position of an archer outside team vision.
      const u=g.concealed(s.u,v.team)?Object.assign(Object.create(s.u),position(s)):s.u
      shotDamage(g,s,n,(_,power,{magic,tempest})=>{
        if(!body.hp||!magic&&v.immune>at)return
        const damage=siegeDamage(scene,u,body,adjustedDamage(scene,u,body,power,body.hp,tempest))
        const blocked=Math.min(body.shield,damage)
        body.shield-=blocked
        body.hp=Math.max(0,body.hp-(damage-blocked))
        earnPlate(body,at)
      })
      if(!body.hp)return {target:result.target,hp:0,lostAt:at,lostKind:'Tower'}
    }
    decayPlate(body,at)
  }
  return {target:result.target,hp:body.hp}
}

export function portalForecast(g,v,spell,remaining=spell?teleportDuration:channelDuration,caster=g.player){
  const ticks=Math.max(0,Math.ceil(remaining*tickRate-1e-8))
  const path=[position(v)]
  const {target,lostAt,hp,lostKind}=v.kind==='minion'?march(g,v,ticks,path,spell):
    !spell&&v.kind==='tower'?tower(g,v,ticks):{target:path[0],hp:v.hp}
  const point=lostAt?null:spell?teleportLanding(caster,target):open(target.x,target.y)?target:null
  const closes=!spell&&(lostAt??advanceTime(g.time,ticks*dt))>=Math.min(g.sprite.deadUntil,600)
  const defense=point&&enemyRanges(g,caster).find(d=>dist(d,point)<=d.range)
  const nearby=point?g.heroes.filter(h=>h.team!==caster.team&&h.hp&&dist(h,point)<=11&&
    !g.concealed(h,caster.team)).length:0
  const fog=!!point&&!inSight(g,point,caster.team)
  if(point)path.push(point)
  return {path,point,target,defense,nearby,closes,fog,lostAt,hp,lostKind}
}

// The field and minimap share one projection per channel tick.
const channels=new WeakMap()
export function channelForecast(g){
  if(g.replay||g.botPlayer||g.winner!=null)return
  const u=g.player,c=u.teleport||(g.portal.channel?.u===u&&g.portal.channel)
  if(!c)return
  let cached=channels.get(c)
  const warnings=g.settings.shotWarnings
  if(cached?.time!==g.time||cached.warnings!==warnings){
    cached={time:g.time,warnings,plan:portalForecast(g,c.v,c===u.teleport,c.end-g.time)}
    channels.set(c,cached)
  }
  return cached.plan
}

export function arrivalRisk({point,nearby,defense,closes,lostAt,lostKind}){
  if(closes)return 'Portal closes before arrival'
  if(lostAt)return (lostKind||'Minion')+' may fall before arrival'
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
