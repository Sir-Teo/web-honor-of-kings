import {tempestBonus} from './item-effects.js'
import {bladeSpeed,curtainSpeed} from './weapons.js'
import {rangedShot} from './ranged.js'
import {dist} from './kits.js'

export const windSpeed=(rank)=>.1+.025*rank

export const chaseBonus=u=>.15+.15*(u.level-1)/14
export function pursuit(g,u,v){
  const ahead=g.heroes.some(e=>{
    if(e.team===u.team||!e.hp||dist(u,e)>12||g.concealed(e,u.team))return false
    return (e.x-u.x)*v.x+(e.y-u.y)*v.y>dist(u,e)*.5
  })
  return ahead?1+chaseBonus(u):1
}

const slows=['smiteSlow','scarSlow','impactSlow','maimSlow','freezeSlow','cinderSlow','dianSlow','brandSlow','daggerSlow','mechSlow','hammerSlow','lapseSlow','timeSlow',
  'coldUntil','shockUntil','bombSlow','grenadeSlow','mirrorUntil','vaultSlow','dryadSlow','slamSlow','slow','frostEnd',
  'halberdSlow','chill','featherSlow','siegeSlow','sunSlow']
// Sprint, cleanses and passives must all recognize the same active slows.
export const slowed=(u,t)=>slows.some(key=>u[key]>t)
export function clearSlows(u,t=Infinity){
  let active=0
  for(const key of slows){
    if(u[key]>t)active++
    u[key]=0
  }
  return active
}

export function protectingWinds(g,u){
  clearSlows(u)
  u.immune=u.winds=g.time+2
  u.indomitable=Math.max(u.indomitable||0,g.time+.25)
  u.nextBolt=g.time+5
}
export function yuSpeed(u,t){
  const rank=u.ranks[1]
  const winds=rank?(windSpeed(rank))*(u.winds>t?2:1):0
  return ((u.baseSpeed||0)+(u.bonus?.speed||0)+(u.auraSpeed||0))/100+tempestBonus(u,t)+bladeSpeed(u,t)+curtainSpeed(u,t)+(u.stormStrike>t?.2:0)+winds+(u.vaultSpeed>t?.2:0)
}
export const boltPower=u=>90+Math.round(90*(u.level-1)/14)+.12*u.atk
export function dryadAttack(g,u,v){
  const t=g.time
  u.next=t+.76/(1+yuSpeed(u,t))
  u.busy=Math.min(u.next,u.busy)
  if(v.kind==='tower'||v.kind==='base')return
  if(!(u.nextBolt>t)&&!g.sample([true,false,false,false]))return
  u.nextBolt=0
  u.action='Atk4'
  const damage=boltPower(u)
  const life=v.life
  g.shots.push(rangedShot({u,v,life,x:u.x,y:u.y,speed:30,damage,secondary:true,dryad:true},.05))
}
export function dryadHit(g,u,v){
  if(!v.hp||v.indomitable>g.time||v.boss)return
  v.dryadStacks=v.dryadSlow>g.time?2:1
  v.dryadRate=v.dryadStacks*(.1+.1*(u.level-1)/14)
  v.dryadSlow=g.time+2
}
