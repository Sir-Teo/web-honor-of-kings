import {airSupport,scansLeft,supportPosition} from './projectiles.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {skillLockChange} from './aim.js'
import {skillDelay} from './skill-buffer.js'
import {steerBefore,steering} from './ground-steering.js'
import {maxStrideSpeed,stridePositions} from './stride.js'
import {enemyDistance} from './targeting.js'
import {bombRadius,slowOrdnance} from './luban.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {curtainReady} from './weapons.js'

// The ordnance pass precedes queued casts and walking. A new ship
// therefore gets its first search one tick after release, even on tap.
function opening(g,hidden,position){
  const {player:u,input:i,time:t}=g,q=i.bufferedSkill
  if(u.teleport||u.cd[2]>t||u.mana<u.hero.cost[2])return
  const delay=skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const startTime=advanceTime(t,(delay?.ticks??0)/tickRate)
  const start=delay&&steering(g,u)?steerBefore(g,u,startTime):u
  let v=i.preview,target=i.castTarget
  if(v){
    if(i.shape!==airSupport)return
  }else{
    if(q.i!==2||q.life!==u.life||startTime>q.until+1e-8)return
    const change=skillLockChange(g,q,hidden)
    if(change==='lost'||change==='changed')return
    if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
    v=q.portrait?null:q.aim
    if(!v)target=q.portrait??(q.lock?.target.hero?q.lock.target:g.tapTarget(2,airSupport,false))
  }
  if(target&&(!v||delay&&i.preview&&i.autoAim)){
    if(hidden.has(target))return
    const p=position(target,startTime)
    v={x:p.x-start.x,y:p.y-start.y}
  }
  v??=u.face
  const length=Math.hypot(v.x,v.y)
  return {start,dx:length?v.x/length:1,dy:length?v.y/length:0,
    until:advanceTime(startTime,airSupport.duration),next:startTime}
}

// Only registered drops can change a runner's pace. On ties the scout
// searches before damage, then shells land in registration order.
function dropsBefore(g,at){
  const drops=[]
  for(const b of g.bombs){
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

// A scout can reveal new enemies at the next scan. Only show candidates
// visible now, never sample a target or turn the count into hit odds.
export function supportAim(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==112||!u.hp||!u.ranks[2]||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const held=!!i.preview,queued=!held&&i.bufferedSkill?.i===2
  if(!held&&!queued&&(i.aiming||i.bufferedSkill||u.recall||u.teleport))return
  const live=!held&&!queued
  const ship=live&&g.airships.findLast(a=>a.u===u&&a.team===u.team&&a.until>t)
  if(live&&(!ship||ship.next>=ship.until))return
  const lead=g.settings.leadAim
  const plan=ship||opening(g,hidden,lead?stridePositions(g,u):e=>e)
  if(!plan)return
  const at=live?impactTime(t,plan.next-t):advanceTime(plan.next,1/tickRate)
  if(at>=plan.until)return
  const runners=lead&&new Map()
  const position=runners?stridePositions(g,u,(e,time,dir,speed)=>{
    const copy=runners.get(e)
    if(copy)return g.walkSpeed(copy,dir,time)
    // Keep measured speed until the visible penalty expires.
    if(e.bombSlow>t&&e.bombSlow<=time||e.grenadeSlow>t&&e.grenadeSlow<=time)
      return g.walkSpeed(e,dir,time)
    return speed
  }):e=>e
  const center=supportPosition(plan,at),radius=airSupport.width
  const reach=radius+(lead?maxStrideSpeed*(at-t):0)
  const pool=[],trails=[],names=[],drops=dropsBefore(g,at)
  for(const e of g.units){
    if(hidden.has(e)||e.retired||e.kind==='tower'||e.kind==='base'||enemyDistance(u,e,center,reach,at)<0)continue
    const p=candidate(g,e,at,drops,position,runners)
    if(!p)continue
    const inside=reach===radius||enemyDistance(u,e,center,radius,at,p)>=0
    if(inside){
      pool.push(e)
      if(e.hero)names.push(e.hero.name)
    }
    if(e.hero&&p!==e&&(inside||enemyDistance(u,e,center,radius,t)>=0))trails.push({target:e,p,inside})
  }
  const index=airSupport.scans-scansLeft(plan)+1
  const hint='Scan '+index+'/'+airSupport.scans+' · '+pool.length+' in range'
  return {at,center,radius,pool,trails,held,hint,description:[hint,...names].join(' · ')}
}
