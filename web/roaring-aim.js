import {sweepTargets} from './sweep-aim.js'
import {skillDelay} from './skill-buffer.js'
import {queuedHeading,roaringOrigin} from './dash.js'
import {spin,sweep,starMode,ultimateShape} from './ying-timing.js'
import {returnContact,spearMotion,markSpear,spearCaption} from './ying-contacts.js'
import {coversStrike} from './strike-shapes.js'
import {tapSweep} from './strike-aim.js'
import {starDamage} from './ying.js'
import {burnDamage} from './starburn.js'
import {advanceTime,impactTime,tickRate,impactCountdown} from './match-clock.js'
import {skillDamage} from './skill-damage.js'
import {projectSpellSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'

// Follow only the opening contact window. The three-second fire can
// outlast the caster's next attack and is not a guaranteed combo.
function opening(g){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==538||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError||u.teleport)return
  if(i.preview||i.bufferedSkill){
    const mode=starMode(u.star,t),spec=ultimateShape(u,t)
    if(!mode)return
    const q=!i.preview&&i.bufferedSkill
    if(q?q.follow!==mode:i.shape!==spec)return
    const delay=skillDelay(g,2)
    if(delay&&(!delay.queue||!delay.ticks||delay.expires))return
    const start=advanceTime(t,(delay?.ticks??0)/tickRate)
    if(q&&q.until<start-1e-8)return
    const circle=mode==='circle',cast=circle?spin:sweep
    const origin=roaringOrigin(g,start),aim=q?queuedHeading(g,q,origin):{dir:i.preview,target:i.castTarget}
    if(!aim)return
    if(q&&!circle&&aim.target?.hero&&!q.portrait)
      aim.dir=tapSweep(g,origin,aim.target,aim.dir,q.lock?.target===aim.target)
    const rank=u.ranks[2]-1,bonus=u.bonus?.attack||0
    const power=starDamage(rank,bonus)*(circle?2/3:1)
    return {origin,v:aim.dir,target:aim.target,spec,circle,radius:cast.radius,cos:circle?-1:Math.cos(cast.angle*Math.PI/360),
      at:start+cast.hit,until:start+cast.hit+cast.active,power,burn:burnDamage(rank,bonus),
      burns:cast.burns.map(dt=>start+dt),held:!q,queued:!!q}
  }
  if(i.aiming)return
  let field,at
  const burns=[]
  for(const job of g.queue){
    const f=job.fn.field
    if(job.u!==u||job.life!==u.life||f?.kind!=='spearFire'||f.until<=t+1/tickRate+1e-8)continue
    if(job.fn.spearBurn)burns.push(job.at)
    else{field=f;at=job.at}
  }
  if(field)return {...field,at,burns}
}

function predict(g,plan,frames,v,points,motion){
  const {origin,v:dir}=plan
  const guard=v.teleportGuards||g.practice?.guard.has(v),hits=[]
  const prior=plan.queued||plan.held&&!plan.circle?returnContact(g,v):undefined
  if(prior?.defeated)return
  if(prior){
    hits.push(prior.hit)
    if(v.tempestDash&&prior.stopped)motion.stopped=prior.stopped
  }
  let struck=plan.seen?.has(v)
  for(const {at,n,burn} of frames){
    if(struck&&!burn)continue
    const point=motion?motion.sample(at,plan,origin,dir):points?.[n]??v
    if(!point||v.untargetableUntil>at||!coversStrike(plan,origin,dir,point))continue
    if(!burn)struck=true
    hits.push({at,point,u:g.player,slot:2,spell:!burn,magic:burn,attackPoint:origin,power:guard?0:burn?plan.burn:plan.power})
  }
  if(!hits.length)return
  const events=v.hero?projectSpellSequence(g,v,hits).events:farmHits(g,v,hits)
  const result=skillDamage(g,v,events,2,guard)
  if(!result)return
  const fire=result.events.filter(e=>e.hit.magic&&!e.blocked).length
  return {...result,target:v,fire,label:result.outcome,color:!result.remaining?'#ffab98':fire?'#ffda72':'#9ffff7'}
}

export function roaringGuide(g,hidden){
  const plan=opening(g)
  if(!plan)return
  const frames=[]
  const frame=(at,burn)=>({at,n:Math.round((at-g.time)*tickRate),burn})
  for(let at=impactTime(g.time,plan.at-g.time);at<plan.until-1e-8;at=advanceTime(at,1/tickRate))
    frames.push(frame(at,false))
  for(const time of plan.burns){
    const at=impactTime(g.time,time-g.time)
    if(at<plan.until-1e-8)frames.push(frame(at,true))
  }
  if(!frames.length)return
  frames.sort((a,b)=>a.at-b.at)
  const view={plan,contacts:new Map(),trails:[],dodges:[],misses:[]}
  const {contacts,trails}=view
  for(const {v,track,points} of sweepTargets(g,hidden,plan.origin,plan.radius,frames.at(-1).n)){
    const motion=spearMotion(g,v)
    const hit=predict(g,plan,frames,v,points,motion)
    if(hit)contacts.set(v,hit)
    if(motion)markSpear(view,v,hit,motion)
    else if(track&&hit)trails.push({target:v,p:hit.point,inside:true})
  }
  if(!plan.held&&!plan.queued&&!contacts.size&&!view.misses.length&&!view.dodges.length)return
  const all=[...contacts.values()].sort((a,b)=>a.at-b.at)
  const focus=contacts.get(plan.target)??all.find(hit=>hit.target.hero)??all[0]
  const name=plan.circle?'Spin':'Sweep'
  const first=focus?.events.find(e=>!e.blocked)
  let hint=focus?.blocked??'No visible contact'
  if(first){
    hint=(first.hit.magic?'Burn':name)+' in '+impactCountdown(first.hit.at,g.time)
    if(focus.fire&&!first.hit.magic)hint+=' · +'+focus.fire+' burn'+(focus.fire===1?'':'s')
  }
  const labels=all.filter(hit=>hit===focus||hit.target.hero).map(hit=>
    (hit.target.hero?.name??(hit.target.kind==='minion'?'Minion':'Monster'))+' · '+hit.label)
  return spearCaption({...view,hint,description:[hint,name+' opening',...labels].join(' · ')})
}
