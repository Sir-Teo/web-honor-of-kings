import {fork} from './unit.js'
import {spearStride} from './ying-stats.js'
import {spearChills} from './counter-contacts.js'
import {chill} from './zhaojun.js'
import {pendingFlurry,spearForms} from './ying.js'
import {wildfireSweep} from './ying-timing.js'
import {attackRate} from './attack-speed.js'
import {advanceTime,impactTime,tickRate} from './match-clock.js'
import {structure} from './melee-area.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {steeringPath} from './ground-steering.js'
import {maxStrideSpeed} from './stride.js'
import {nimbusLanding} from './wukong.js'
import {basicBlocked} from './strikes.js'

// A released wave survives interruption. A flurry and an unlaunched
// wave both require the original attack to still be in progress.
export function pendingSpear(g,u){
  const plan=u.lastStrike?.sweep
  if(plan?.kind!=='spear')return
  if(plan.n!==3)return pendingFlurry(u,g.time)
  const fire=g.queue.find(job=>job.u===u&&job.life===u.life&&job.fn?.wildfire)?.fn.wildfire
  if(fire&&(fire.origin||fire.uninterrupted()))return fire
}

// Use the live window boundaries once committed. A separate visit set
// per pass lets later entrants join without spending a live hit or crit.
export function spearSweep(g,u,v,plan,{point,hidden,clock=g,live,motion,manual=g.player===u}={}){
  const {n,dir,start}=plan,form=spearForms[n],hits=[]
  const rate=live?null:attackRate(u,start),t=live?g.time:start
  const walk=manual&&!g.botPlayer&&!g.replay&&(g.input.move.x||g.input.move.y)
  // Only the prediction moves and receives slows. The march and the
  // swing read this same runner after each pass, before the next walk.
  const runner=walk&&(motion?.runner??fork(u))
  if(runner&&!live)spearStride(runner,n,start)
  const path=walk&&(motion?.path??steeringPath(t===g.time?g:Object.assign(Object.create(g),{time:t}),runner))
  const originAt=at=>path?path(at):u
  const fire=n===3&&(live??{form,launch:start+form.hits[0]/rate,previous:0})
  const windows=!fire&&(live?.windows??form.hits.map((time,j)=>({
    at:start+time/rate,end:start+(time+form.active[j])/rate})))
  const end=fire?fire.launch+(form.reach-form.hi)/form.speed+1/tickRate:windows.at(-1).end
  const radius=strikeRange(plan)+1e-8
  const travel=path&&!fire?.origin?maxStrideSpeed*(end-t):0
  const anchor=fire?.origin??u
  const reach=radius+travel+(point?maxStrideSpeed*(end-clock.time):0)
  const bodies=g.enemies(u,point?Infinity:reach,anchor).filter(e=>
    (e===v||!structure(e))&&(e.nimbus||Math.abs(e.x-anchor.x)<=reach&&Math.abs(e.y-anchor.y)<=reach)&&
    !(hidden?hidden.has(e):g.concealed(e,u.team)))
  let landed,origin,first
  function scan(at,area,from,pass,seen){
    origin??=from
    first??=at
    for(const target of bodies){
      if(seen.has(target))continue
      const p=landed?.get(target)??(point?point(target,at):target)
      if(!coversStrike(area,from,dir,p))continue
      seen.add(target)
      const hit={target,at:[at],pass,n,position:p,source:target===v?undefined:'Spear'}
      if(path&&!fire)hit.attackPoint=from
      hits.push(hit)
      if(path&&!fire&&target.hero?.id===152&&spearChills(g,u,v,plan,hits,target,at))
        chill(target,runner,at)
      if(!fire&&target.nimbus&&!landed?.has(target)&&!g.practice?.guard.has(target)&&!basicBlocked(u,target,at))
        (landed??=new Map()).set(target,nimbusLanding(clock,target,at))
    }
  }
  if(fire){
    let at=impactTime(t,fire.launch-t),tail=fire.previous
    const from=fire.origin??originAt(at),seen=new Set(fire.seen)
    for(;;at=advanceTime(at,1/tickRate)){
      const area=wildfireSweep(fire,at,tail)
      scan(at,area,from,0,seen)
      if(area.hi>=form.reach-1e-8)break
      tail=area.travel
    }
  }else{
    for(const [pass,w] of windows.entries()){
      const seen=new Set(w.seen)
      for(let at=impactTime(t,w.at-t);at+1e-8<w.end;at=advanceTime(at,1/tickRate)){
        scan(at,form,originAt(at),pass,seen)
        if(!point&&!path)break
      }
    }
  }
  return {hits,origin,first}
}
