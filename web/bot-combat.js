import {rocketSpeed,oakSpeed,daggerSpeed,fireSpeed,cinderSpeed} from './projectiles.js'
import {vaultPath} from './wukong.js'
import {escapeHeading} from './river-team.js'
import {inSight} from './vision.js'
import {covered} from './structures.js'
import {barrageReady} from './luban.js'
import {afterglow,shape} from './aim.js'
import {travel} from './nav.js'
import {fanRelease,fanSpeed} from './xiao-qiao.js'
import {sunSpeed} from './hou-yi.js'
import {yuTier} from './consort-yu.js'

// The same skill can refresh an unspent basic attack. Take the attack first
// when it is ready, especially between Wukong's three staff strikes.
export function primedAttack(u,t){
  return u.charge>t||u.empowered>t||u.hammer>t||u.nextBolt>t||
    u.hero.id===112&&barrageReady(u)
}

const rotations={
  142:[1,0,2],153:[1,2,0],114:[0,1,2],184:[1],109:[1,2,0],106:[1,0,2],
  152:[0,1,2],166:[0,1,2],129:[2,1,0]
}
const standard=[2,0,1]
const secondFirst=[1,0,2],withoutVault=[2,0]
function unsupported(g,u,x,y){
  return g.defenses.some(t=>t.hp&&t.team!==u.team&&!(t.stun>g.time)&&
    Math.hypot(x-t.x,y-t.y)<=t.range&&!covered(g,t))
}

export function rotation(g,u,v,d){
  const id=u.hero.id
  if(id===112&&d<=4)return secondFirst
  if(id===167&&d>0){
    // Furious Advance stops short of contact then vaults five units farther.
    // Prefer a Shroud into staff strike if the vault would draw tower fire.
    const {contact,end}=vaultPath(g,u,{x:(v.x-u.x)/d,y:(v.y-u.y)/d})
    if(unsupported(g,u,contact.x,contact.y)||unsupported(g,u,end.x,end.y))return withoutVault
    if(d>5)return secondFirst
  }
  return rotations[id]||standard
}

export function inPosition(u,v,d,i){
  const id=u.hero.id
  // Keep long cooldowns for fights, major objectives and mech sieges.
  if(i===2&&!v.hero&&!v.boss&&!(id===114&&(v.kind==='tower'||v.kind==='base')))return false
  if(id===153&&(!i&&d>4.5||i===2&&(!v.hero||d<4)))return false
  if(id===114&&i&&d>5)return false
  if(id===117&&(i===2&&(!v.hero||d>5)||!i&&d<4))return false
  if(id===106&&i===2&&(!v.hero||d>11))return false
  if(i===2&&([110,142,169].includes(id)&&!v.hero||u.volley&&d>3))return false
  if(id===167&&i===2||id===129&&i===1||id===105&&i===1||
     id===166&&i===1||id===123&&i!==2||id===169&&!i){
    return d<=shape(u.hero,i).reach
  }
  return true
}

// Break off from travel or a healthy camp for a nearby visible invader.
// Keep the camp assignment so losing sight resumes the original route.
export function jungleThreat(g,u){
  if(u.camp&&(u.camp.boss||u.camp.hp<=u.camp.max*.25))return
  let nearest,range=6.9
  for(const e of g.heroes){
    if(!e.hp||e.team===u.team||e.invulnerable>g.time)continue
    const d=Math.hypot(e.x-u.x,e.y-u.y)
    if(d>range||g.concealed(e,u.team)||unsupported(g,u,e.x,e.y))continue
    range=d
    nearest=e
  }
  return nearest
}

// One track per hero, shared by the opposing team. Sample after everyone
// moves so initiative order doesn't change the measured speed. Discard
// turns, blinks and broken sight before extrapolating a fresh stride.
export function observeMovement(g,dt){
  for(const u of g.heroes){
    const old=u.observed
    if(!u.hp||g.concealed(u,1-u.team)||dt<=0||dt>.15){
      u.observed=null
      continue
    }
    const sample={x:u.x,y:u.y,life:u.life,at:g.time}
    u.observed=sample
    if(!old||old.life!==u.life||!u.moving)continue
    const dx=u.x-old.x,dy=u.y-old.y,d=Math.hypot(dx,dy)
    if(d<.001||d>dt*16)continue
    sample.dx=dx/d
    sample.dy=dy/d
    if(old.dx!=null&&old.dx*sample.dx+old.dy*sample.dy>.94)sample.speed=d/dt
  }
}

// Release delay in seconds, then ground speed for travelling shots.
// Homing spells, lunges and instant casts use the current target position.
const timing={
  106:[[fanRelease,fanSpeed],[.3]],
  109:[[0,30]],
  112:[[.3],[0,rocketSpeed]],
  118:[[0,28],null,[0,28]],
  142:[[.12,fireSpeed],[.12,cinderSpeed]],
  152:[null,[.85]],
  153:[null,[0,daggerSpeed]],
  169:[null,[afterglow.delay],[0,sunSpeed]],
  174:[[1,oakSpeed]],
  184:[null,[0,28]],
  193:[[.16,32]],
  537:[null,[.12,25]]
}
export function leadAim(g,u,v,i,d){
  const track=v.observed,id=u.hero.id,shot=timing[id]?.[i]
  if(!shot||!track?.speed||track.life!==v.life||g.time-track.at>.15||
    v.stun>g.time||g.concealed(v,u.team)||!d)return
  // A dash or a sharp turn may already have occurred this frame.
  const dx=v.x-track.x,dy=v.y-track.y,moved=Math.hypot(dx,dy)
  if(moved>16*(g.time-track.at)+.001||dx*track.dx+dy*track.dy<moved*.94)return
  if(id===112&&i===1&&d<=4)return // point-blank knockback
  const delay=id===174?1/(1+.2*yuTier(u,g.time)):shot[0]
  const speed=shot[1]
  // Refine the travel time once for enemies running across or away.
  let distance=d,point
  for(let step=0;step<(speed?2:1);step++){
    const seconds=delay+(speed?distance/speed:0)
    point={x:v.x,y:v.y}
    travel(point,{x:track.dx,y:track.dy},Math.min(9,track.speed*seconds))
    distance=Math.hypot(point.x-u.x,point.y-u.y)
  }
  if(distance<.01)return
  return {x:(point.x-u.x)/distance,y:(point.y-u.y)/distance,distance}
}

// Only react to an opposing warning visible on the ground. Measure the
// reaction delay from first sight, including for late arrivals at the fight.
export function evadeSpell(g,u,dt){
  if(!g.warnings.length){u.evading=null;return false}
  let danger
  for(const w of g.warnings){
    if(w.team===u.team||u.invulnerable>w.at||u.recall&&u.recall<w.at)continue
    const distance=Math.hypot(w.x-u.x,w.y-u.y)
    if(distance>w.radius+3||!inSight(g,w,u.team)){w.seen.delete(u);continue}
    if(!w.seen.has(u))w.seen.set(u,g.time)
    if(g.time-w.seen.get(u)<.15||distance>w.radius+.5)continue
    if(distance+(w.at-g.time)*u.speed<w.radius)continue
    if(!danger||w.at<danger.at)danger=w
  }
  if(!danger){u.evading=null;return false}
  if(Math.hypot(danger.x-u.x,danger.y-u.y)>danger.radius+.12)return true
  if(u.evading?.zone!==danger||u.evading.check<=g.time){
    const unsafe=p=>unsupported(g,u,p.x,p.y)||g.warnings.some(w=>
      w!==danger&&w.team!==u.team&&w.seen.has(u)&&Math.hypot(p.x-w.x,p.y-w.y)<=w.radius)
    const heading=escapeHeading(u,null,danger,unsafe)
    u.evading={zone:danger,heading,check:g.time+.2}
  }
  if(!u.evading.heading)return false
  g.walk(u,u.evading.heading,dt)
  return true
}
