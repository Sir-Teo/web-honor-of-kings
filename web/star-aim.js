import {skillCost} from './skill-mana.js'
import {starRoute,starScans,starLaunch,starburn} from './starburn.js'
import {starShape} from './ying-timing.js'
import {activeCloud,cloudHit,slowPath,followStride} from './cloud-aim.js'
import {starDamage,cloudFrames} from './ying.js'
import {spearMotion,markSpear,spearCaption,starRecovery} from './ying-contacts.js'
import {skillDamage} from './skill-damage.js'
import {skillDelay} from './skill-buffer.js'
import {queuedHeading,yingOrigin} from './dash.js'
import {advanceTime,impactCountdown,tickRate} from './match-clock.js'
import {dashLanding} from './nav.js'
import {coversStrike} from './strike-shapes.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {sweepTargets} from './sweep-aim.js'
import {controlDuration} from './boots.js'

function starPlan(g){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==538||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError||u.teleport)return
  const held=i.preview&&i.shape===starShape&&i.dashPath
  const q=!i.preview&&i.bufferedSkill?.i===2&&i.bufferedSkill
  if(!u.star&&(held||q)){
    if(!u.ranks[2]||u.cd[2]>t||u.mana<skillCost(u,2))return
    const delay=skillDelay(g,2)
    if(delay&&(!delay.queue||!delay.ticks))return
    const wait=(delay?.ticks??0)/tickRate,start=advanceTime(t,wait)
    if(q&&q.until<start-1e-8)return
    const origin=held?.origin??yingOrigin(g,u,2,wait)
    const aim=q?queuedHeading(g,q,origin):{dir:i.preview,target:i.castTarget}
    if(!aim)return
    const dir=aim.dir.x||aim.dir.y?aim.dir:u.face
    const to=held?held.end:dashLanding(origin,dir,starburn.reach)
    const power=starDamage(u.ranks[2]-1,u.bonus?.attack||0)
    return {star:starRoute(start,origin,to,dir,power),target:aim.target,held,queued:!!q}
  }
  if(!i.preview&&!i.aiming&&!i.bufferedSkill&&u.star?.hit&&u.star.life===u.life)return {star:u.star}
}

// Launch suspends walking. A returning pass starts a new launch, so
// discount only walks that would have happened before the next scan.
function predict(g,motion,v,points,track,segments,star,dash,cloud){
  const hits=[],guard=v.teleportGuards||g.practice?.guard.has(v)
  let events,health,pace,paused=0,until=-Infinity,last=1
  if(track&&v.featherSlow>g.time){
    pace={speed:track.speed/(1-v.featherRate),rate:v.featherRate,end:v.featherSlow}
    followStride(points,track,1,advanceTime(g.time,1/tickRate),pace)
  }
  // Cloudchaser's slash closes before Starburn can connect. Spend
  // defenses and apply its slow before checking the two passes.
  if(cloud&&!dash.seen.has(v))for(const area of cloud){
    const frame={n:area.n,at:area.at,p:area.point,area}
    const p=motion?motion.sample(area.at):points?.[area.n]??v
    const hit=p&&cloudHit(g.player,v,frame,p,dash)
    if(!hit)continue
    if(guard)hit.power=0
    hits.push(hit)
    const [event]=v.hero?projectSequence(g,v,hits):farmHits(g,v,hits)
    if(!event||event.hp===0||event.blocked==='Recall')return
    if(track&&!event.blocked&&!event.controlImmune&&!event.cleansed&&!(v.indomitable>area.at))
      pace=slowPath(v,points,track,frame,dash)
    break
  }
  for(const {frames,stun,seen,name} of segments){
    if(seen?.has(v))continue
    for(const f of frames){
      if(!motion&&v.untargetableUntil>f.at)continue
      while(!track&&points&&last<f.n){
        if(advanceTime(g.time,last/tickRate)<until)paused++
        last++
      }
      const point=motion?motion.sample(f.at,f,f.origin,f.v,true):points?.[f.n-paused]??v
      if(!point||v.untargetableUntil>f.at||!coversStrike(f,f.origin,f.v,point))continue
      const power=guard?0:stun?star.main:star.main/2
      const hit={at:f.at,u:g.player,power,slot:2,spell:true,stun,attackPoint:f.point,point,name}
      hits.push(hit)
      const recovery=starRecovery(g,v,star,hits)
      health=recovery?.health
      events=recovery?.events??(v.hero?projectSequence(g,v,hits):farmHits(g,v,hits))
      const event=events.at(-1)
      if(!event||event.blocked==='Recall')break
      if(stun&&!event.blocked&&!event.controlImmune&&!event.cleansed&&!(v.indomitable>f.at)&&event.hp>0){
        hit.launch=true
        if(motion?.dash)motion.stopped=point
        until=advanceTime(f.at,starLaunch*controlDuration(v,f.at))
        if(track)followStride(points,track,f.n,f.at,pace,until)
      }
      break
    }
    if(events?.at(-1)?.hp===0||events?.at(-1)?.blocked==='Recall')break
  }
  const result=skillDamage(g,v,events,2,guard)
  if(!result)return
  if(health!=null&&result.remaining)result.remaining=health
  const {name,launch}=result.events[0].hit
  const label=(result.count>1?'×'+result.count+' · ':'')+result.outcome
  return {...result,target:v,name,label,launch,color:!result.remaining?'#ffab98':launch?'#ffda72':'#9ffff7'}
}

export function starGuide(g,hidden){
  const plan=starPlan(g)
  if(!plan)return
  const {star}=plan,segments=[]
  starScans(g.time,star,(frames,name,stun,seen)=>segments.push({frames,name,stun,seen}))
  if(!segments.length)return
  const ticks=segments.at(-1).frames.at(-1).n,view={contacts:new Map(),trails:[],dodges:[],misses:[]}
  const {contacts,trails}=view
  const dash=activeCloud(g.player),cloud=dash&&cloudFrames(g.time,dash,g.player.stun)
  const reach=Math.hypot(starburn.pass.hi,starburn.pass.width)
  for(const {v,track,points} of sweepTargets(g,hidden,star.origin,reach,ticks)){
    const motion=spearMotion(g,v)
    const b=predict(g,motion,v,points,track,segments,star,dash,cloud)
    if(b)contacts.set(v,b)
    if(motion)markSpear(view,v,b,motion)
    else if(track&&b)trails.push({target:v,p:b.point,inside:true})
  }
  if(!contacts.size&&!view.dodges.length&&!view.misses.length&&!plan.held&&!plan.queued)return
  const all=[...contacts.values()].sort((a,b)=>a.at-b.at)
  const heroes=all.filter(b=>b.target.hero)
  const focus=contacts.get(plan.target)??heroes[0]??all[0]
  let hint='No visible contact'
  if(focus){
    const stage=focus.name==='Starburn'?focus.launch?'Launch':'Hit':focus.name
    hint=focus.blocked||stage+' in '+impactCountdown(focus.at,g.time)
    if(focus.blocked&&focus.count){
      const next=focus.events.find(e=>!e.blocked)
      hint+=' · Hit in '+impactCountdown(next.hit.at,g.time)
    }
  }
  const details=(heroes.length?heroes:all.slice(0,1)).map(b=>(b.target.hero?.name??(b.target.kind==='minion'?'Minion':'Monster'))+' · '+b.label)
  return spearCaption({...view,plan,hint,description:[hint,...details].join(' · ')})
}
