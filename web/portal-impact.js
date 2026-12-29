import {advanceTime,tickRate} from './match-clock.js'
import {shotDamage} from './lane-projectiles.js'
import {adjustedDamage} from './strikes.js'
import {followShot} from './march-preview.js'
import {coverBolt,coverHit,protectedAtImpact,decayPlate,earnPlate,siegeDamage} from './structures.js'
import {inSight} from './vision.js'

const dt=1/tickRate
const position=({x,y})=>({x,y})

// During the draw the weapon must still be visible. Once a missile
// leaves the weapon it can cross into sight without its shooter.
export function visibleAttack(g,v,s,viewer=v.team){
  if(s.v!==v||s.done||s.life!==v.life||s.u.team===v.team||s.u.retired)return false
  if(s.u.hero)return !s.launch&&s.handX!=null&&inSight(g,s,viewer,v)
  if(s.u.kind!=='minion'&&!coverBolt(s))return false
  return s.u.windup===s?!g.concealed(s.u,viewer):inSight(g,s,viewer)
}

// A shared portal needs its tower standing through the last shot pass.
// Freeze visible cover and diver positions, and advance only attacks
// already in progress. Never spend a live plate or release a real draw.
export function portalTower(g,v,ticks,start=g.time){
  const result={target:position(v),hp:v.hp}
  if(!v.hp||!g.shots.length||g.practice?.guard.has(v)||g.locked(v))return result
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
    const at=advanceTime(start,n*dt)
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
      shotDamage(g,s,Math.round((at-g.time)*tickRate),(_,power,{magic,tempest})=>{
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

// Bot decisions use team sight regardless of the player's HUD setting.
// At the first ping check, missiles have not moved yet on this tick.
export function portalTowerLoss(g,v,end,beforeShots=false){
  if(v.kind!=='tower'||!g.shots.some(s=>s.v===v))return
  const start=beforeShots?g.tickStart??g.time:g.time
  const ticks=Math.ceil((end-start)*tickRate-1e-8)
  if(ticks>0)return portalTower(g,v,ticks,start).lostAt
}
