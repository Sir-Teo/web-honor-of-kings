import {fork} from './unit.js'
import {shape} from './aim.js'
import {arenaRadius,halberdPoint,halberdLandingPoint,halberdPosition} from './lu-bu.js'
import {dist} from './kits.js'
import {steerBefore,steeringInput} from './ground-steering.js'
import {advanceTime,impactCountdown,impactTime,tickRate} from './match-clock.js'
import {stridePositions} from './stride.js'
import {strikeDash} from './strike-motion.js'
import {strikeCaption,strikePoint,strikeLaunch} from './strike-aim.js'
import {advanceNimbus,copyNimbus,endRecall,recallTick} from './wukong.js'
import {projectSequence} from './team-aid.js'
import {skillDamage} from './skill-damage.js'
import {targetable} from './targeting.js'

// The arena stays at the jump destination. Only the delayed sweep
// follows Lu Bu after landing, including steps after a wall-shortened Flash.
export function arenaPlan(g,blink){
  const {player:u,input:i,time:t}=g,live=u.halberdSlash
  if(!live?.sweep||!u.hp||g.replay||g.botPlayer||g.winner!=null||i.cancel||i.castError)return
  if(!blink&&(i.preview||i.aiming||i.bufferedSkill))return
  const at=impactTime(t,live.at-t),start=blink||u
  const point=steeringInput(g)?steerBefore(g,u,at,t,start):start
  const center=u.arena?.center
  // The stationary arena already shows the exact reach until we move.
  const showZone=!!blink||!!center&&dist(point,center)>1e-8
  return {sweep:true,slot:blink?3:2,spec:shape(u.hero,2),point,at,showZone,power:live.power}
}

// A rim hit interrupts Nimbus before the walk on that tick. Replay
// the intervening steps on a copy to retain the last safe landing.
function grounded(e,t,at){
  const body={x:e.x,y:e.y}
  copyNimbus(body,e)
  for(let n=1;n<Math.round((at-t)*tickRate);n++)advanceNimbus(body,advanceTime(t,n/tickRate))
  endRecall(body)
  return body
}

export function arenaGuide(g,hidden,blink){
  const plan=arenaPlan(g,blink)
  if(!plan)return
  const {player:u,time:t}=g,{arena}=u,{at,power}=plan
  const launch=strikeLaunch(g,hidden,at,time=>steerBefore(g,u,time,t,blink||u))
  if(launch){
    plan.point=launch.point
    plan.showZone=!!blink||!!arena&&dist(plan.point,arena.center)>1e-8
  }
  const {point}=plan
  let dodge
  const contacts=new Map(),trails=[]
  const slowed=new Map()
  // Sample each walk only up to its first crossing. An earlier rim
  // contact can slow the remaining steps before the sweep.
  const walk=g.settings.leadAim&&stridePositions(g,u,(v,time,dir,speed)=>{
    const runner=slowed.get(v)
    return runner?g.walkSpeed(runner,dir,time):speed
  })
  const inside=p=>dist(point,p)<=arenaRadius+1e-8
  for(const e of g.heroes){
    if(e.team===u.team||e.retired||!e.hp||hidden.has(e))continue
    if(e.halberd&&!halberdPoint(e,at)){
      if(inside(halberdPosition(e,at)))dodge=e
      continue
    }
    const landing=halberdLandingPoint(e,at)
    if(!targetable(e,landing?at:t)||e.invulnerable>at)continue
    const position=time=>e.nimbus||strikeDash(e)||e.halberd?strikePoint(g,e,time):walk?walk(e,time):e
    const guard=e.teleportGuards||g.practice?.guard.has(e)
    const rimAt=arena?.rimAt?.(e,position,at)
    const rim=rimAt!=null&&{u,slot:2,spell:true,at:rimAt,power:guard?0:arena.rimDamage,pure:u.enchant>rimAt}
    const hits=[]
    let p
    if(rim&&rimAt<at){
      hits.push(rim)
      const [event]=projectSequence(g,e,hits)
      if(event.blocked==='Recall'||event.hp===0)continue
      if(!event.blocked){
        if(e.nimbus&&event.damage)p=grounded(e,t,rimAt)
        if(walk&&!e.nimbus&&!(e.indomitable>rimAt)){
          const runner=fork(e)
          runner.halberdSlow=at
          runner.halberdRate=arena.rimSlow
          if(event.damage)runner.lastFight=rimAt
          slowed.set(e,runner)
        }
      }
    }
    p??=position(at)
    const covered=inside(p)
    if(!hits.length&&e.recall>t&&recallTick(e,t)<at-1e-8)continue
    if(!covered){
      if(p!==e&&inside(e))trails.push({target:e,p,inside:false})
      continue
    }
    // On a shared tick the hero contact enchants the weapon before
    // the sweep and the rim check. Both hits use the same shield pool.
    const sweep={u,at,slot:2,spell:true,pure:true,power:guard?0:power,attackPoint:point,point:p}
    hits.push(sweep)
    if(rim&&rimAt===at)hits.push({...rim,pure:true})
    const events=projectSequence(g,e,hits)
    if(!events.some(event=>event.hit===sweep&&!event.blocked))continue
    if(p!==e)trails.push({target:e,p,inside:true})
    const result=skillDamage(g,e,events,2,guard)
    const label=(landing?'Landing · ':'')+(result.count>1?'2 hits · ':'')+result.outcome
    contacts.set(e,{...result,target:e,landing,label,color:result.remaining?'#9ffff7':'#ffab98'})
  }
  const count=contacts.size
  const hint=dodge&&!count?dodge.hero.name+' dodges':'Sweep in '+impactCountdown(at,t)+(count>1?' · '+count+' heroes':count?'':' · No visible hit')
  const details=[...contacts.values()].map(b=>b.target.hero.name+' · '+b.label)
  return strikeCaption({plan,contacts,trails,hint,description:[hint,...details].join(' · ')})
}
