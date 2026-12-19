import {covered} from './structures.js'
import {barrageReady} from './luban.js'
import {shape} from './aim.js'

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
    const length=d<=6?d-.7+5:6
    if(unsupported(g,u,u.x+(v.x-u.x)*length/d,u.y+(v.y-u.y)*length/d))return withoutVault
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
