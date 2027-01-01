import {campPenalty} from './slow-status.js'
export {campPenalty,slowed,clearSlows,windsDuration,windsProtection,protectingWinds} from './slow-status.js'
import {chaseBonus} from './attack-speed.js'
export {chaseBonus,windSpeed,yuSpeed} from './attack-speed.js'
import {controlDuration} from './boots.js'
import {rangedShot,boltDelay} from './ranged.js'
import {dryadPower,dryadSlow,dryadDuration} from './yu-timing.js'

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

// Vanguard basics and their forecasts share a one-second slow. A
// shorter application must never cancel a longer slow from a skill.
export const vanguardPenalty=.45
export function slowFromVanguard(v,t){
  if(v.kind==='tower'||v.kind==='base'||v.indomitable>t)return
  v.vanguardSlow=Math.max(v.vanguardSlow||0,t+controlDuration(v,t))
}

export function slowFromCamp(m,v,t){
  if(!v.hero||!v.hp||v.indomitable>t||m.buff!=='boar'&&m.buff!=='lizard')return
  v.campStacks=campPenalty(v,t)?Math.min(3,v.campStacks+1):1
  v.campSlow=t+2*controlDuration(v,t)
  v.campSource=m.buff
}

export const boltPower=u=>dryadPower(u.level,u.atk)
export const boltSlow=u=>dryadSlow(u.level)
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
  v.dryadSlow=g.time+dryadDuration*controlDuration(v,g.time)
}
