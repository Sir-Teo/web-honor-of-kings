import {chaseBonus} from './attack-speed.js'
export {chaseBonus,windSpeed,yuSpeed} from './attack-speed.js'
import {controlDuration} from './boots.js'
import {rangedShot,boltDelay} from './ranged.js'
import {dist} from './kits.js'

export function pursuit(g,u,v){
  const heroes=g.heroes
  for(let i=0;i<heroes.length;i++){
    const e=heroes[i]
    if(e.team===u.team||!e.hp)continue
    const dx=e.x-u.x,dy=e.y-u.y
    const d2=dx*dx+dy*dy
    if(d2>144||g.concealed(e,u.team))continue
    if(dx*v.x+dy*v.y>Math.sqrt(d2)*.5)return 1+chaseBonus(u)
  }
  return 1
}

const slows=['smiteSlow','scarSlow','impactSlow','maimSlow','freezeSlow','cinderSlow','dianSlow','brandSlow','daggerSlow','mechSlow','hammerSlow','lapseSlow','timeSlow',
  'coldUntil','shockUntil','bombSlow','grenadeSlow','mirrorUntil','vaultSlow','dryadSlow','slamSlow','slow','frostEnd',
  'halberdSlow','chill','featherSlow','siegeSlow','sunSlow']
// The large boar and lizard refresh one slow. A cleanse removes every
// stack together and gives Dian Wei one control break for this effect.
export const campPenalty=(u,t)=>u.campSlow>t+1e-8?.05*u.campStacks:0
export function slowFromCamp(m,v,t){
  if(!v.hero||!v.hp||v.indomitable>t||m.buff!=='boar'&&m.buff!=='lizard')return
  v.campStacks=campPenalty(v,t)?Math.min(3,v.campStacks+1):1
  v.campSlow=t+2*controlDuration(v,t)
  v.campSource=m.buff
}

// Sprint, cleanses and passives must all recognize the same active slows.
export const slowed=(u,t)=>u.campSlow>t+1e-8||u.smiteSlow>t||u.scarSlow>t||u.impactSlow>t||u.maimSlow>t||
  u.freezeSlow>t||u.cinderSlow>t||u.dianSlow>t||u.brandSlow>t||u.daggerSlow>t||u.mechSlow>t||u.hammerSlow>t||
  u.lapseSlow>t||u.timeSlow>t||u.coldUntil>t||u.shockUntil>t||u.bombSlow>t||u.grenadeSlow>t||u.mirrorUntil>t||
  u.vaultSlow>t||u.dryadSlow>t||u.slamSlow>t||u.slow>t||u.frostEnd>t||u.halberdSlow>t||u.chill>t||
  u.featherSlow>t||u.siegeSlow>t||u.sunSlow>t
export function clearSlows(u,t=Infinity){
  let active=Number(campPenalty(u,t)>0)
  if(u.campSlow)u.campSlow=u.campStacks=0
  for(const key of slows){
    if(u[key]>t)active++
    u[key]=0
  }
  return active
}

export const windsDuration=2
export function windsProtection(u,t){
  return {immune:t+windsDuration,indomitable:Math.max(u.indomitable||0,t+.25)}
}
export function protectingWinds(g,u){
  clearSlows(u)
  Object.assign(u,windsProtection(u,g.time))
  u.winds=u.immune
  u.nextBolt=g.time+5
}
export const boltPower=u=>90+Math.round(90*(u.level-1)/14)+.12*u.atk
export const boltSlow=u=>.1+.1*(u.level-1)/14
export function dryadAttack(g,u,v){
  const t=g.time
  if(v.kind==='tower'||v.kind==='base')return
  if(!(u.nextBolt>t)&&!g.sample([true,false,false,false]))return
  u.nextBolt=0
  u.action='Atk4'
  u.busy=Math.max(u.busy,t+boltDelay)
  const damage=boltPower(u)
  const life=v.life
  g.shots.push(rangedShot({u,v,life,x:u.x,y:u.y,damage,secondary:true,dryad:true}))
}
export function dryadHit(g,u,v){
  if(!v.hp||v.indomitable>g.time||v.boss)return
  v.dryadStacks=v.dryadSlow>g.time?2:1
  v.dryadRate=v.dryadStacks*boltSlow(u)
  v.dryadSlow=g.time+2*controlDuration(v,g.time)
}
