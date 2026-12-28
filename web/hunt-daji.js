import {advanceDaji,charmDuration,repeatHeart} from './daji.js'
import {controlDuration} from './boots.js'
import {advanceTime,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {enemyDistance,targetable} from './targeting.js'
import {inSight} from './vision.js'
import {leashRemaining} from './jungle.js'
import {shroudGuardEnd} from './wukong.js'

const dt=1/tickRate

// Follow only released waves and hearts with a committed target. The
// first contact can pull a pack toward Daji, shortening the next flight.
export function dajiCampHits(g,u,v,horizon,hits){
  if(!g.dajiShots.length||v===g.falcon)return
  const pack=v.wild?.pack??[v]
  const shots=g.dajiShots.filter(p=>!p.drawing&&p.u.team===u.team&&!p.u.retired&&
    (p.target?pack.includes(p.target):!p.struck.has(v))&&inSight(g,p,u.team,u))
  if(!shots.length)return
  const bodies=new Map()
  for(const m of pack){
    if(!m.hp||m.returning||g.concealed(m,u.team))continue
    const a=m.aggro
    if(a&&g.concealed(a,u.team))continue
    bodies.set(m,Object.assign(Object.create(m),{route:m.route?.slice()}))
  }
  const target=bodies.get(v)
  if(!target)return
  const sim=Object.create(g)
  sim.effect=()=>({})
  sim.enemies=(a,r,origin)=>[...bodies.values()].filter(m=>enemyDistance(a,m,origin,r,sim.time)>=0)
  sim.dajiShots=[]
  for(const p of shots){
    if(p.target&&!bodies.has(p.target))continue
    const struck=new Set(Array.from(p.struck,m=>bodies.get(m)))
    sim.dajiShots.push({...p,target:bodies.get(p.target),struck,impact(m){
      if(!p.i)struck.add(m)
      const at=sim.time
      if(m.invulnerable>at)return
      if(m===target&&!(p.u.fury>at)){
        const repeat=p.i===2&&(p.struck.has(v)||hits.some(h=>h.daji?.struck===p.struck))
        hits.push({u:p.u,at,daji:p,power:p.power,minimum:repeat?p.power*repeatHeart:p.power,
          magic:true,name:p.u.hero.skills[p.i][0]})
      }
      if(m.shroud>at){
        m.shroud=0
        m.invulnerable=shroudGuardEnd(at)
        return
      }
      if(p.i===1&&!(m.indomitable>at))
        m.stun=Math.max(m.stun,advanceTime(at,charmDuration*controlDuration(m,at)))
      for(const member of bodies.values())member.aggro=p.u
    }})
  }
  for(let n=1;sim.dajiShots.length;n++){
    sim.time=advanceTime(g.time,n*dt)
    if(sim.time>horizon+1e-8)break
    advanceDaji(sim,dt)
    for(const m of bodies.values()){
      const a=m.aggro
      if(!a||m.boss||m.sideObjective)continue
      if(leashRemaining(m)<0)return
      if(m.monsterStrike&&m.monsterStrike.at>=sim.time&&!(m.stun>sim.time))continue
      if(!(m.stun>sim.time)&&targetable(a,sim.time)&&dist(m,a)>m.range)sim.walkTo(m,a,dt)
    }
  }
}
