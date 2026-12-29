import {inLeapArea,dianCastPreview} from './dian-wei.js'
import {sealRate,sealBurn} from './arthur.js'
import {seal} from './arthur-timing.js'
import {sealHits} from './excalibur-danger.js'
import {leapSamples} from './leap-plan.js'
import {projectSequence} from './team-aid.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {dist} from './kits.js'

// Show the landing only. Future burns depend on time spent in the seal.
function landingHit(g,v,plan,at,power){
  const u=g.player,rank=u.ranks[2]-1,hits=[]
  if(plan.sword){
    const primary=v===plan.target?sealRate(rank)*v.max:0
    sealHits(u,v,plan,at,true,primary,sealBurn(rank),hit=>hits.push(hit),plan.end)
  }else hits.push({u,at,power,pure:true,spell:true,slot:2})
  const hit={at,remaining:v.hp}
  if(v.teleportGuards||g.practice?.guard.has(v))return {...hit,protection:'Immune'}
  let blocked
  for(const event of projectSequence(g,v,hits)){
    if(event.blocked){blocked??=event.blocked;continue}
    hit.remaining=event.hp
    if(!event.hp){
      if(curtainReady(v,at)){hit.remaining=1;hit.protection='Destiny'}
      else if(sanctuaryReady(v,at))hit.protection='Revive'
      else hit.lethal=true
      break
    }
  }
  if(hit.remaining===v.hp)hit.protection=blocked||'Shielded'
  return hit
}

export function leapForecast(g,plan,hidden){
  if(!plan)return
  if(plan.interrupted)return {hint:plan.interrupted.target.hero.name+' interrupts Excalibur'}
  if(plan.out)return {hint:'Out of range at release'}
  const {sword,target,frames}=plan,u=g.player
  const power=sword?0:dianCastPreview(u,2,plan.start).power
  const splash=new Map(),trails=[]
  for(const v of g.heroes){
    if(!v.hp||v.retired||v.team===u.team||hidden.has(v))continue
    const path=v===target?plan.path:leapSamples(g,v,frames,sword?plan.start:undefined)
    // Late entrants can be hit once while the axe is still active.
    const index=frames.findIndex(({at},j)=>{
      const p=path?.[j]??v
      return !(v.untargetableUntil>at)&&(sword?dist(p,plan.center)<=seal.radius:inLeapArea(plan,p))
    })
    if(path&&(v===target||index>=0))trails.push({target:v,p:path[Math.max(0,index)],inside:index>=0})
    if(index>=0)splash.set(v,landingHit(g,v,plan,frames[index].at,power))
  }
  const hit=splash.get(target)
  const time=((hit?.at??frames[0].at)-g.time).toFixed(1)+'s'
  const extra=splash.size-(hit?1:0)
  const others=extra?' · +'+extra+(extra===1?' hero':' heroes'):''
  let hint
  if(hit){
    const outcome=hit.protection||(hit.lethal?'KO':Math.ceil(hit.remaining)+' HP')
    hint='Hit in '+time+' · '+outcome+others
  }else if(target.hero)hint='Likely miss · '+time+others
  else hint='Landing in '+time+others
  return {splash,trails,hint}
}
