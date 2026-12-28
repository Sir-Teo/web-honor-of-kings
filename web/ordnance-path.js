import {impactTime} from './match-clock.js'
import {stridePositions} from './stride.js'
import {enemyDistance} from './targeting.js'
import {bombRadius,slowOrdnance} from './luban.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {curtainReady} from './weapons.js'

// Only registered drops can change a runner's pace. On ties the scout
// searches before damage, then shells land in registration order.
function dropsBefore(g,at){
  const drops=[]
  for(const b of g.bombs??[]){
    if(b.u!==g.player)continue
    const time=impactTime(g.time,b.at-g.time)
    if(time<at)drops.push({b,time})
  }
  return drops.sort((a,b)=>a.time-b.time)
}

// Project each impact before extending the path to the following one.
// Never give the live unit a slow or consume its shields while aiming.
function candidate(g,e,at,drops,position,runners){
  let recall=e.recall>g.time&&e.recall<at-1e-8
  if(!drops.length)return recall?undefined:position(e,at)
  const guarded=e.teleportGuards||g.practice?.guard.has(e)
  const hits=[]
  for(const {b,time} of drops){
    const p=position(e,time)
    if(enemyDistance(b.u,e,b.center,bombRadius(b.kind),time,p)<0)continue
    hits.push({at:time,u:b.u,power:guarded?0:b.damage,spell:true,slowAfterDamage:true})
    const events=e.hero?projectSequence(g,e,hits,e,g.player.team):farmHits(g,e,hits)
    const last=events.at(-1)
    if(last?.hp===0&&(!e.hero||!curtainReady(e,last.hit.at)))return
    if(last?.hit!==hits.at(-1)||last.blocked)continue
    if(!guarded)recall=false
    if(runners&&last.hp){
      const runner=runners.get(e)??Object.create(e)
      // Entering combat reduces Sprint even through an absorb shield.
      if(last.damage>0)runner.lastFight=time
      if(!last.controlImmune)slowOrdnance({time},runner,b.kind,b.rank)
      runners.set(e,runner)
    }
  }
  if(!recall)return position(e,at)
}

// A scan and a ground spell both sample the position before that
// tick's walk. Build a fresh path per forecast, using only visible steps.
export function ordnancePath(g,at){
  const {player:u,time:t}=g,lead=g.settings.leadAim,drops=dropsBefore(g,at)
  const runners=lead&&new Map()
  const position=runners?stridePositions(g,u,(e,time,dir,speed)=>{
    const copy=runners.get(e)
    if(copy)return g.walkSpeed(copy,dir,time)
    // Keep measured speed until the visible penalty expires.
    if(e.bombSlow>t&&e.bombSlow<=time||e.grenadeSlow>t&&e.grenadeSlow<=time)
      return g.walkSpeed(e,dir,time)
    return speed
  }):e=>e
  return e=>candidate(g,e,at,drops,position,runners)
}
