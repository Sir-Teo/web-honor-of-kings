import {fork} from './unit.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {followShot} from './march-preview.js'
import {coverBolt,remainingCover} from './structures.js'
import {inSight} from './vision.js'

// During the draw the weapon must still be visible. Once a missile
// leaves the weapon it can cross into sight without its shooter.
export function visibleAttack(g,v,s,viewer=v.team){
  if(s.v!==v||s.done||s.life!==v.life||s.u.team===v.team||s.u.retired)return false
  if(s.u.hero)return !s.launch&&s.handX!=null&&inSight(g,s,viewer,v)
  if(s.u.kind!=='minion'&&!coverBolt(s))return false
  return s.u.windup===s?!g.concealed(s.u,viewer):inSight(g,s,viewer)
}

// Both the shooter and any soldier drawing on it stand still until
// release. Check only earlier ticks. On a tie the live shot pass commits
// every swing before applying damage, even when the first hit is lethal.
export function survivesDraw(g,shot,viewer){
  const m=shot.u
  if(m.windup!==shot||!shot.laneType)return true
  const release=impactTime(g.time,shot.release-g.time)
  let body,hits
  for(const s of g.shots){
    if(s.v!==m||!visibleAttack(g,m,s,viewer))continue
    if(s.u.windup===s&&s.release>=release-1e-8)continue
    body??=fork(m)
    const follow=followShot(s,body)
    for(let i=1;;i++){
      const at=advanceTime(g.time,i/tickRate)
      if(at>=release-1e-8)break
      const result=follow(at)
      if(!result)continue
      // A counterattack can itself be interrupted. Each dependency
      // releases strictly earlier, so opposing draws cannot form a cycle.
      if(result==='hit'&&survivesDraw(g,s,viewer))(hits??=[]).push({s,at})
      break
    }
  }
  return remainingCover(g,m,hits,release,viewer,true)>0
}
