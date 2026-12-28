import {judgmentRadius,judgmentReach,judgmentStep} from './judgment.js'
import {judgmentPush,judgmentStun} from './devara.js'
import {tickRate} from './match-clock.js'

export const releasedJudgment=(p,team)=>!p.drawing&&!p.u.retired&&p.u.team===team&&p.u.life===p.sourceLife

// Until first contact a body can redirect the blast onto the early
// clock. After contact, only the area around the locked point matters.
export function judgmentZones(g,team,include){
  if(g.replay)return []
  const shots=[]
  for(const p of g.judgments){
    if(!releasedJudgment(p,team))continue
    if(include(p.center??p.origin,judgmentRadius+(p.center?0:judgmentReach),p.u,p))shots.push({...p})
  }
  return shots
}

export function forecastJudgment(frame,shots,hit){
  for(let i=0;i<shots.length;){
    const p=shots[i]
    judgmentStep(frame,p,1/tickRate)
    if(!p.detonate||p.detonate>frame.time+1e-8){i++;continue}
    shots.splice(i,1)
    for(const b of frame.enemies(p.u,judgmentRadius,p.center)){
      // The hit can consume a shield, kill a carrier or trigger a bomb.
      // Only survivors move. Save the point before any later walk.
      const landing={}
      if(!hit(p.u,b,p.power,'judgment',{stun:judgmentStun,landing})||!b.hp)continue
      if(!(b.indomitable>frame.time))judgmentPush(p.u,b,p.v)
      Object.assign(landing,{x:b.x,y:b.y,stun:b.stun})
    }
  }
}
