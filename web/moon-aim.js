import {skillCost} from './skill-mana.js'
import {shape} from './aim.js'
import {spearMotion,markSpear,spearCaption} from './ying-contacts.js'
import {skillDamage} from './skill-damage.js'
import {skillDelay} from './skill-buffer.js'
import {queuedHeading,yingOrigin} from './dash.js'
import {moonslash} from './ying-timing.js'
import {tapMoon} from './moon-assist.js'
import {activeCloud,cloudHit,slowPath} from './cloud-aim.js'
import {spearDamage,cloudFrames} from './ying.js'
import {coversStrike,strikeRange} from './strike-shapes.js'
import {advanceTime,tickRate,impactCountdown} from './match-clock.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {sweepTargets} from './sweep-aim.js'
import {controlDuration} from './boots.js'

// Every cut has its own opening, closing time and victims. Reading
// the live jobs preserves a late entry after the first cut has landed.
function moonPlan(g){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==538||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError||u.teleport)return
  const held=i.preview&&i.shape===shape(u.hero,0)
  const q=!i.preview&&i.bufferedSkill?.i===0&&i.bufferedSkill
  if(held||q){
    if(!u.ranks[0]||u.cd[0]>t||u.mana<skillCost(u,0))return
    const delay=skillDelay(g,0)
    if(delay&&(!delay.queue||!delay.ticks))return
    const wait=(delay?.ticks??0)/tickRate,start=advanceTime(t,wait)
    if(q&&q.until<start-1e-8)return
    const origin=yingOrigin(g,u,0,wait)
    const aim=q?queuedHeading(g,q,origin):{dir:i.preview,target:i.castTarget}
    if(!aim)return
    if(q&&aim.target?.hero&&!q.portrait){
      aim.dir=tapMoon(g,aim.target,aim.dir,q.lock?.target===aim.target,origin,wait)??aim.dir
    }
    const power=spearDamage(u.ranks[0]-1,u.bonus?.attack||0)
    const cuts=moonslash.hits.map((dt,j)=>({at:start+dt,until:start+dt+moonslash.active[j],first:!j}))
    return {origin,v:aim.dir,power,cuts,target:aim.target,held,queued:!!q}
  }
  if(i.preview||i.aiming||i.bufferedSkill)return
  let field
  const cuts=[]
  for(const job of g.queue){
    if(job.u!==u||job.life!==u.life||!job.fn.cut||job.fn.field?.kind!=='moonslash'||job.fn.cut.until<=t+1/tickRate+1e-8)continue
    field=job.fn.field
    cuts.push({at:job.at,...job.fn.cut})
  }
  if(field)return {...field,cuts:cuts.sort((a,b)=>a.at-b.at)}
}

// Keep the dash and the two independent cuts in simulation order.
function scans(g,plan){
  const frames=[]
  for(const cut of plan.cuts){
    for(let n=Math.max(1,Math.ceil((cut.at-g.time)*tickRate-1e-8));;n++){
      const at=advanceTime(g.time,n/tickRate)
      if(at>=cut.until-1e-8)break
      frames.push({n,at,cut})
    }
  }
  const dash=activeCloud(g.player)
  if(dash){
    const last=frames.at(-1).n
    for(const area of cloudFrames(g.time,dash,g.player.stun)){
      if(area.n<=last)frames.push({area,n:area.n,p:area.point,at:area.at,dash})
    }
    frames.sort((a,b)=>a.n-b.n||Number(!!a.cut)-Number(!!b.cut))
  }
  return frames
}

function predict(g,motion,plan,frames,v,points,track){
  const {origin,v:dir,power}=plan,u=g.player
  const hits=[],guard=v.teleportGuards||g.practice?.guard.has(v)
  let events,airborne,usedCut,usedCloud=false,launch=false
  for(const frame of frames){
    const {n,at,cut,dash}=frame
    if(cut&&(cut===usedCut||cut.seen?.has(v)))continue
    const point=motion?motion.sample(at,cut&&moonslash,origin,dir):
      airborne&&airborne.until>=at?airborne.point:points?.[n]??v
    if(!point||v.untargetableUntil>at)continue
    let hit
    if(dash){
      if(usedCloud||dash.seen.has(v))continue
      hit=cloudHit(u,v,frame,point,dash)
      if(!hit)continue
      usedCloud=true
    }else{
      if(!coversStrike(moonslash,origin,dir,point))continue
      usedCut=cut
      hit={at,u,power,slot:0,spell:true,stun:cut.first,attackPoint:origin,point}
    }
    if(guard)hit.power=0
    hits.push(hit)
    events=v.hero?projectSequence(g,v,hits):farmHits(g,v,hits)
    const event=events.at(-1)
    if(!event||event.blocked==='Recall')break
    if(event.hp===0)break
    if(event.blocked||event.controlImmune||event.cleansed||v.indomitable>at||v.invulnerable>at)continue
    if(dash&&track&&!motion)slowPath(v,points,track,frame,dash)
    if(cut?.first){
      launch=true
      if(motion?.dash)motion.stopped=point
      airborne={point,until:at+moonslash.launch*controlDuration(v,at)}
    }
  }
  const result=skillDamage(g,v,events,0,guard)
  if(!result)return
  const label=(launch?'Launch · ':'')+result.outcome
  return {...result,target:v,label,launch,color:!result.remaining?'#ffab98':launch?'#ffda72':'#9ffff7'}
}

export function moonGuide(g,hidden){
  const plan=moonPlan(g)
  if(!plan)return
  const {origin,v:dir}=plan,frames=scans(g,plan)
  const ticks=frames.at(-1).n
  const view={contacts:new Map(),trails:[],dodges:[],misses:[]}
  const {contacts,trails}=view
  for(const {v,track,points} of sweepTargets(g,hidden,origin,strikeRange(moonslash),ticks)){
    const motion=spearMotion(g,v)
    const b=predict(g,motion,plan,frames,v,points,track)
    if(b)contacts.set(v,b)
    if(motion)markSpear(view,v,b,motion)
    else if(track&&(b||coversStrike(moonslash,origin,dir,v)))
      trails.push({target:v,p:b?.point??points[ticks],inside:!!b})
  }
  if(!contacts.size&&!view.dodges.length&&!view.misses.length&&!plan.held&&!plan.queued)return
  const all=[...contacts.values()].sort((a,b)=>a.at-b.at)
  const heroes=all.filter(b=>b.target.hero)
  const focus=contacts.get(plan.target)??heroes[0]??all[0]
  let hint='No visible contact'
  if(focus){
    hint=focus.blocked||(focus.launch?'Launch in ':'Hit in ')+impactCountdown(focus.at,g.time)
    if(focus.blocked&&focus.count){
      const next=focus.events.find(e=>!e.blocked)
      hint+=' · Hit in '+impactCountdown(next.hit.at,g.time)
    }else if(focus.count>1)hint+=' · 2 hits'
  }
  const details=(heroes.length?heroes:all.slice(0,1)).map(b=>{
    const name=b.target.hero?.name??(b.target.kind==='minion'?'Minion':'Monster')
    const label=b===focus?b.outcome:b.label
    return name+' · '+label
  })
  return spearCaption({...view,plan,hint,description:[hint,...details].join(' · ')})
}
