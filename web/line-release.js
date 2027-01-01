import {skillCost} from './skill-mana.js'
import {strikeDash,strikeDashPoint,committedRoute} from './strike-motion.js'
import {skillLockChange} from './aim.js'
import {skillDelay} from './skill-buffer.js'
import {steerBefore,steering,steeringInput} from './ground-steering.js'
import {advanceTime,tickRate} from './match-clock.js'
import {stridePositions} from './stride.js'

// Lock the bearing before the cast tick's walk. A skill queued
// during a dash can supply its projected launch point.
export function lineRelease(g,hidden,slot,spec,launch){
  const {player:u,input:i,time:t}=g,q=i.bufferedSkill
  const held=!!i.preview
  if(held?i.shape!==spec:q?.i!==slot||q.life!==u.life||q.until<t)return
  const delay=skillDelay(g,slot)
  if(delay&&(!delay.queue||!delay.ticks))return
  const at=advanceTime(t,(delay?.ticks??0)/tickRate)
  const origin=launch??(delay&&steering(g,u)?steerBefore(g,u,at):u)
  let v=i.preview,target,portrait
  if(held){
    // Only rerank a tap when the release has to wait. An immediate
    // preview already includes any leading and grouping assistance.
    if(delay&&(i.autoAim||i.castTarget)){
      portrait=!i.autoAim
      if(portrait||i.lock?.target===i.castTarget)target=i.castTarget
      v=null
    }
  }else{
    if(at>q.until+1e-8||!u.ranks[slot]||u.cd[slot]>t||u.mana<skillCost(u,slot)||u.recall||u.teleport)return
    const change=skillLockChange(g,q,hidden)
    if(change==='lost'||change==='changed')return
    portrait=!!q.portrait
    if(portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
    v=portrait?null:q.aim
    if(!v)target=q.portrait??(q.lock?.target.hero?q.lock.target:null)
  }
  const locked=!!target
  if(!v){
    const position=delay&&g.settings.leadAim&&stridePositions(g,u)
    function project(e){
      if(e.team===u.team||!e.hp||hidden.has(e))return
      if(delay&&(e.halberd||u.hero.id===537&&strikeDash(e)))return strikeDashPoint(g,e,at)
      if(delay&&(u.hero.id===112||u.hero.id===169)){
        const route=committedRoute(g,u,e)
        if(route)return route(at)
      }
      return position?position(e,at):e
    }
    target??=g.tapTarget(slot,spec,false,origin,project)
    if(target){
      const p=project(target)
      if(!p)return
      v={x:p.x-origin.x,y:p.y-origin.y}
    }else v=(origin.x!==u.x||origin.y!==u.y)&&steeringInput(g)||u.face
  }
  const length=Math.hypot(v.x,v.y)
  const dir=length?{x:v.x/length,y:v.y/length}:{x:u.hero.id===169&&u.team?-1:1,y:0}
  return {origin,dir,at,target,locked,portrait}
}
