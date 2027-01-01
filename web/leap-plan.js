import {skillCost} from './skill-mana.js'
import {shape,pendingSkillTarget} from './aim.js'
import {arthurOrigin} from './arthur-release.js'
import {excaliburLanding,swordProgress,excaliburContact} from './arthur.js'
import {leapArea,leapBack} from './dian-wei.js'
import {dianPoint,leapTime,leapStart,leapHit,leapActive} from './dian-motion.js'
import {skillDelay,queuedSkill} from './skill-buffer.js'
import {open} from './nav.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {projectileStride,strideSamples} from './stride.js'
import {nimbusBefore} from './wukong.js'
import {dist} from './kits.js'
import {orderedStrikePoint,strikeDash,strikeDashPoint} from './strike-motion.js'
import {tempestPathWarning} from './tempest-contacts.js'
import {coversStrike} from './strike-shapes.js'

const ticks=duration=>Math.ceil(duration*tickRate-1e-8)
const point=p=>({x:p.x,y:p.y})

// Release and contact both precede movement. Nimbus follows a fixed
// flight even with walking prediction off, including over terrain.
export function leapSamples(g,v,frames,swordStart=Infinity){
  // The queued cast and Fury scans see every dash step. Arthur moves
  // and applies his seal in hero order, before a later hero's dash step.
  if(strikeDash(v))return frames.map(({at,n})=>!n?v:at>swordStart?
    orderedStrikePoint(g,g.player,v,at):strikeDashPoint(g,v,at))
  if(v.nimbus)return frames.map(({n})=>nimbusBefore(v,g.time,n))
  const track=g.settings.leadAim&&projectileStride(g,g.player,v)
  if(track)return strideSamples(v,track,frames)
}

// Excalibur can be interrupted between steps. Its landing resolves
// before scheduled cuts on a tie. Fury continues through control.
function tempestLaunch(g,hidden,wait,steps){
  const u=g.player
  for(const job of g.queue){
    const cut=job.fn.field
    if(cut?.kind!=='tempest'||!cut.launch||hidden?.has(job.u))continue
    const path=tempestPathWarning(g,job,u,cut)
    if(!path)continue
    for(const f of path.frames){
      if(f.n>wait+steps.length)break
      const p=f.n>wait?steps[f.n-wait-1]:arthurOrigin(g,f.at)
      if(u.untargetableUntil>f.at||!coversStrike(f,f.origin,f.v,p))continue
      // The first contact consumes the cut even through a guard.
      if(u.indomitable>f.at||u.invulnerable>f.at||u.shroud>f.at)break
      return {target:job.u,at:f.at,point:p}
    }
  }
}

// Reuse the exact enemy selected by the input gesture. A reservation
// acquires its target before walking on the tick that starts the cast.
export function leapPlan(g,hidden){
  const {player:u,input:i,time:t}=g
  const sword=u.hero.id===166
  if(!sword&&u.hero.id!==129||g.botPlayer)return
  const spec=shape(u.hero,2)
  const held=i.preview&&i.shape===spec&&!i.cancel&&!i.castError
  const target=held?i.castTarget:queuedSkill(g,2)&&pendingSkillTarget(g,hidden)
  if(!target||
     !u.hp||g.winner!=null||g.replay||!u.ranks[2]||u.cd[2]>t||u.mana<skillCost(u,2)||
     target.invulnerable>t||!g.canFocus(target,hidden)||sword&&!target.hero)return
  const delay=skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=delay?.ticks??0,start=advanceTime(t,wait/tickRate)
  // The charge resolves before the reservation. A stopped Cleave can
  // return to its last safe sample when interrupted over a wall.
  const motion=u.dianMotion,stopped=u.stun>impactTime(t,0)
  let from=sword?arthurOrigin(g,start):motion?.end??u
  if(stopped&&motion?.cleaveTarget)from=open(u.x,u.y)?u:motion.safe??motion.start
  const origin=point(from)
  const first=ticks(sword?excaliburContact:leapHit)
  const endTick=sword?first:ticks(leapHit+leapActive)-1
  const frames=Array.from({length:endTick+1},(_,j)=>({n:wait+j,at:advanceTime(start,j/tickRate)}))
  const path=leapSamples(g,target,frames,sword?start:undefined)
  const release=path?.[0]??target
  if(dist(origin,release)>spec.reach)return {target,out:true,release}
  const steps=[]
  let area
  if(sword){
    // The center follows the victim, while Arthur's feet stop short.
    const center=path?.[first]??target
    for(let j=1;j<first;j++)
      steps.push(excaliburLanding(origin,path?.[j]??target,swordProgress(j/tickRate)))
    const interrupted=tempestLaunch(g,hidden,wait,steps)
    if(interrupted)return {target,out:true,interrupted}
    area={center:point(center),end:excaliburLanding(origin,center)}
  }else{
    // Fury commits to a rectangle on release, even if the target turns.
    area=leapArea(origin,release,u.face)
    const motion={start:origin,end:area.end,back:leapBack(origin,area.dir),from:leapStart,until:leapTime}
    for(let j=1;j<ticks(leapTime);j++)steps.push(dianPoint(motion,j/tickRate))
  }
  return {...area,sword,start,target,steps,frames:frames.slice(first),path:path?.slice(first)}
}
