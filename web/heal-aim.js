import {shape} from './aim.js'
import {healAmount,healTargets} from './common.js'
import {restorePreview} from './kits.js'
import {songAim} from './cai-yan.js'
import {fluxCovers,fluxDuration} from './sun-bin.js'
import {previewWait,queuedSkill} from './skill-buffer.js'
import {advanceTime,tickRate,impactCountdown} from './match-clock.js'
import {steering,steerBefore} from './ground-steering.js'
import {supportPath} from './song-flow.js'
import {fluxProjection} from './team-aid.js'

// Only self-centered support skills retain coverage between release
// and activation. A held skill or equipment aim takes priority.
export function queuedHealAim(g){
  const {input,player:u}=g,i=input.bufferedSkill?.i
  if(i==null||g.botPlayer||g.replay||g.winner!=null)return
  if(!(u.hero.id===184&&(i===0||i===2)||u.hero.id===118&&i===1)||!queuedSkill(g,i))return
  return healAim(g,shape(u.hero,i))
}

// The field and teammate portraits share one set of recipients per paint.
// Keep zeroes in range. Tune can still protect a full-health teammate
// and Flux still grants movement speed before any projectiles arrive.
export function healAim(g,spec){
  const p=g.player
  if(!p.hp||g.input.cancel||g.input.castError||!spec)return
  if(p.common==='heal'&&spec===shape(p.hero,3,'heal')){
    const targets=healTargets(g,p).map(target=>({target,amount:restorePreview(target,healAmount(target),g.time)}))
    return {name:'Heal',targets}
  }
  if(p.hero.id===184){
    if(spec===shape(p.hero,0))return {name:'Hymn',...songAim(g,p,0)}
    if(spec===shape(p.hero,2))return {name:'Tune',...songAim(g,p,2)}
  }
  if(p.hero.id===118&&spec===shape(p.hero,1)){
    const delay=previewWait(g,1),start=advanceTime(g.time,delay)
    const origin=delay&&steering(g,p)?{team:p.team,...steerBefore(g,p,start)}:p
    const steps=delay&&[{n:Math.round(delay*tickRate),at:start}]
    const when=delay?impactCountdown(advanceTime(start,fluxDuration),g.time):fluxDuration+'s'
    const targets=[]
    for(const target of g.heroes){
      if(!target.hp||target.team!==p.team)continue
      if(target!==p&&!target.nimbus&&target.recall>g.time&&target.recall<start)continue
      const point=target===p?origin:steps?supportPath(g,target,steps)?.[0]:undefined
      if(!fluxCovers(origin,target,point))continue
      const forecast=fluxProjection(g,p,target,start)
      if(forecast?.fallen){
        if(target===p)return
        continue
      }
      const amount=forecast?.recovery??0
      targets.push({target,point,amount,detail:amount?'+'+amount+' HP in '+when:''})
    }
    return {name:'Time Flux',targets,when,origin}
  }
}
