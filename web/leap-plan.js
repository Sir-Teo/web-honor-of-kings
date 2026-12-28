import {shape} from './aim.js'
import {excaliburLanding,swordProgress,excaliburContact} from './arthur.js'
import {leapArea,leapBack} from './dian-wei.js'
import {dianPoint,leapTime,leapStart,leapHit,leapActive} from './dian-motion.js'
import {skillDelay} from './skill-buffer.js'
import {open} from './nav.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {projectileStride,strideSamples} from './stride.js'
import {nimbusBefore} from './wukong.js'
import {dist} from './kits.js'

const ticks=duration=>Math.ceil(duration*tickRate-1e-8)
const point=p=>({x:p.x,y:p.y})

// Release and contact both precede movement. Nimbus follows a fixed
// flight even with walking prediction off, including over terrain.
export function leapSamples(g,v,frames){
  if(v.nimbus)return frames.map(({n})=>nimbusBefore(v,g.time,n))
  const track=g.settings.leadAim&&projectileStride(g,g.player,v)
  if(track)return strideSamples(v,track,frames)
}

// Reuse the exact enemy selected by the input gesture. A reservation
// acquires its target before walking on the tick that starts the cast.
export function leapPlan(g,hidden){
  const {player:u,input:i,time:t}=g
  const target=i.castTarget,sword=u.hero.id===166
  if(!target||!sword&&u.hero.id!==129||!i.preview||i.shape!==shape(u.hero,2)||i.cancel||i.castError||
     !u.hp||g.winner!=null||g.replay||!u.ranks[2]||u.cd[2]>t||u.mana<u.hero.cost[2]||
     target.invulnerable>t||!g.canFocus(target,hidden)||sword&&!target.hero)return
  const delay=skillDelay(g,2)
  if(delay&&(!delay.queue||!delay.ticks))return
  const wait=delay?.ticks??0,start=advanceTime(t,wait/tickRate)
  // The charge resolves before the reservation. A stopped Cleave can
  // return to its last safe sample when interrupted over a wall.
  const motion=u.dianMotion,stopped=u.stun>impactTime(t,0)
  let from=u.chargeDash?.to??motion?.end??u
  if(stopped&&u.chargeDash)from=u
  if(stopped&&motion?.cleaveTarget)from=open(u.x,u.y)?u:motion.safe??motion.start
  const origin=point(from)
  const first=ticks(sword?excaliburContact:leapHit)
  const endTick=sword?first:ticks(leapHit+leapActive)-1
  const frames=Array.from({length:endTick+1},(_,j)=>({n:wait+j,at:advanceTime(start,j/tickRate)}))
  const path=leapSamples(g,target,frames)
  const release=path?.[0]??target
  if(dist(origin,release)>i.shape.reach)return {target,out:true}
  const steps=[]
  let area
  if(sword){
    // The center follows the victim, while Arthur's feet stop short.
    const center=path?.[first]??target
    for(let j=1;j<first;j++)
      steps.push(excaliburLanding(origin,path?.[j]??target,swordProgress(j/tickRate)))
    area={center:point(center),end:excaliburLanding(origin,center)}
  }else{
    // Fury commits to a rectangle on release, even if the target turns.
    area=leapArea(origin,release,u.face)
    const motion={start:origin,end:area.end,back:leapBack(origin,area.dir),from:leapStart,until:leapTime}
    for(let j=1;j<ticks(leapTime);j++)steps.push(dianPoint(motion,j/tickRate))
  }
  return {...area,sword,start,target,steps,frames:frames.slice(first),path:path?.slice(first)}
}
