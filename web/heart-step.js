import {skillCost} from './skill-mana.js'
import {heartTargets} from './daji.js'
import {charmReach,heartReach,heartRadius,heartCount,dajiRelease} from './daji-timing.js'
import {walkLocked,unsafeWalk,walkBudget} from './ground-danger.js'
import {clearLine} from './nav.js'
import {dist} from './kits.js'
import {opponentLevel} from './difficulty.js'
import {advanceTime,tickRate} from './match-clock.js'

const margin=.18
const headings=Array.from({length:40},(_,i)=>({x:Math.cos(i*Math.PI/20),y:Math.sin(i*Math.PI/20)}))

// Find a short walk with one hero left in the search circle. Include
// visible units just outside that could become eligible during the step.
export function heartStep(g,u,targets,focus,bot=false){
  const t=g.time,limit=bot?2:4
  if(targets.length<2||!u.hp||u.recall||u.stun>t||u.fearUntil>t||walkLocked(g,u)||
    g.replay||g.winner!=null)return
  const choices=targets.filter(e=>e.hero&&!e.halberd&&(!focus||focus===e)&&!e.teleportGuards&&!g.practice?.guard.has(e))
  if(!choices.length)return
  const nearby=heartTargets(g,u,2,heartRadius+limit+margin)
  const inside=nearby.filter(e=>dist(u,e)<heartRadius+margin-limit)
  if(inside.length>1||inside.length&&!choices.includes(inside[0]))return
  // Replan in smaller increments than a bot's single walking tick.
  const stride=bot?.05:.25
  for(let n=1;n*stride<=limit;n++){
    const d=n*stride
    let best,gap=-Infinity
    for(const v of headings){
      const end={x:u.x+d*v.x,y:u.y+d*v.y}
      let target
      for(const e of nearby){
        const distance=dist(e,end)
        if(distance>heartRadius+margin)continue
        if(target||distance>heartReach-margin||!choices.includes(e)){target=null;break}
        target=e
      }
      if(!target)continue
      const separation=dist(target,end)
      if(separation<=gap||separation<Math.min(dist(u,target),target.range+1)-.35||
        !clearLine(u,end)||unsafeWalk(g,u,null,v,end,false))continue
      best={v,d,end,target}
      gap=separation
    }
    if(best)return best
  }
}

const burst=dajiRelease(2,heartCount-1)
export function isolateHearts(g,u,v,dt){
  const t=g.time
  if(opponentLevel(g,u)==='Easy'||u.hp<u.max*.4||u.mana<skillCost(u,2)||u.silence>t||
    u.swingMotion?.contact>t||u.shotReady>t)return
  const targets=heartTargets(g,u,2)
  if(targets.length<2)return
  const charm=g.dajiShots.find(p=>p.u===u&&p.i===1&&!p.drawing&&p.target===v&&p.life===v.life)
  const approach=!charm&&!(v.charmEnd>t&&v.stun>t)
  // Outside Charm range, consider closing on a lone hero screened by
  // soldiers or monsters. Never restart the clock for a moving blocker.
  if(approach&&(dist(u,v)<=charmReach||targets.some(e=>e.hero&&e!==v)))return
  const until=approach?(u.heartApproachUntil>t-1?u.heartApproachUntil:advanceTime(t,.4)):
    charm?charm.start+.5:Math.min(v.stun-burst,v.charmAt+.4)
  if(!(until>t))return
  const plan=heartStep(g,u,targets,v,true)
  if(!plan||approach&&dist(plan.end,v)>=dist(u,v))return
  const deadline=t+Math.floor((until-t)*tickRate+1e-8)/tickRate
  if(walkBudget(g,u,plan.v,deadline,dt)<plan.d-.05)return
  if(approach)u.heartApproachUntil=until
  g.walk(u,plan.v,dt,plan.d)
  return true
}
