import {halberdPosition} from './lu-bu.js'
import {strikeDash} from './strike-motion.js'
import {lianRelease,ramFrames,ramHit,ramMotion,lianContacts} from './lian-po-release.js'
import {magmaRadius,magmaContact} from './lian-po-timing.js'
import {magmaLabel,magmaScale,magmaSlow} from './lian-po.js'
import {advanceTime,impactTime,impactCountdown,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {projectileStride} from './stride.js'
import {travel} from './nav.js'
import {marchPreview} from './march-preview.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {controlDuration} from './boots.js'
import {enemyDistance} from './targeting.js'

export function magmaPreview(g){
  if(g.player.magma)return
  const plan=lianRelease(g,1)
  if(plan)return {...plan,at:advanceTime(plan.start,magmaContact)}
}

function forecast(g,v,plan,frames,wave){
  const {player:u,time:t}=g,{origin,ticks,at,rank}=plan
  const motion=ramMotion(g,v,frames)
  const track=!motion&&v.hero&&g.settings.leadAim&&projectileStride(g,u,v)
  const dir=track&&{x:track.dx,y:track.dy}
  let point={x:v.x,y:v.y}
  let struck=u.sweepDash?.seen.has(v),stop=0,blocked=v.shroud>at
  for(let n=1;!motion&&n<=ticks;n++){
    const hit=!struck&&ramHit(u,v,frames?.[n],point)
    if(hit){
      struck=true
      const [event]=v.hero?projectSequence(g,v,[hit]):farmHits(g,v,[hit])
      if(event?.blocked==='Shroud')blocked=false
      if(event&&!event.blocked){
        if(!event.hp&&!v.teleportGuards&&!g.practice?.guard.has(v))return
        if(!event.controlImmune&&!(v.indomitable>hit.at))stop=hit.at+.5*controlDuration(v,hit.at)
      }
    }
    if(n===ticks)break
    if(wave&&t+n/tickRate>=stop)Object.assign(point,wave[n])
    else if(track&&t+n/tickRate>=stop)travel(point,dir,track.speed/tickRate)
  }
  if(motion?.event?.blocked==='Shroud')blocked=false
  if(motion?.event?.hp===0&&motion.hit.at<=plan.start)return
  const start=motion?motion.point(plan.start):point
  const reset=!!start&&enemyDistance(u,v,origin,magmaRadius,plan.start,start)>=0
  if(!v.hero)return {reset}
  // The reset checks the cast tick. Damage checks a different position
  // one second later. A committed dash takes priority over a stride.
  if(motion){
    if(motion.event?.hp===0)return {reset}
    point=motion.point(at)
    if(!point)return {reset,dodge:dist(v,origin)<=magmaRadius||dist(halberdPosition(v,at),origin)<=magmaRadius}
  }
  if(track){
    // The observed pace can already contain this field's slow.
    const current=v.slamSlow>t?v.slamRate:0
    const multiplier=Math.min(1,(1-magmaSlow(rank))/(1-current))
    let pace=track.speed
    const end=Math.round((at-t)*tickRate)
    for(let n=Math.max(1,ticks);n<end;n++){
      const time=advanceTime(t,n/tickRate)
      if(n>ticks&&dist(point,origin)<=magmaRadius&&!(v.indomitable>time||v.invulnerable>time))pace=track.speed*multiplier
      if(time>=stop)travel(point,dir,pace/tickRate)
    }
  }
  const inside=enemyDistance(u,v,origin,magmaRadius,at,point)>=0
  const scale=magmaScale(dist(point,origin))
  const safe=g.practice?.guard.has(v)?'Guarded':v.invulnerable>at||v.immune>at?'Immune':blocked?'Shroud':null
  const label=safe||((scale===2?'Center':scale===1.5?'Middle':'Edge')+' · '+magmaLabel(scale))
  return {reset,inside,point:track||motion&&point!==v?point:undefined,label,color:safe?'#b5d9ec':scale===2?'#ffda72':'#9ffff7'}
}

export function magmaGuide(g,hidden,preview){
  const {player:u,time:t,input:i}=g
  if(u.hero.id!==105||g.replay||g.botPlayer||g.winner!=null||!u.hp||i.cancel)return
  const m=u.magma
  if(!preview&&(!m||i.preview||i.aiming))return
  const plan=preview??{origin:m,ticks:0,start:t,at:impactTime(t,m.end-t),rank:m.rank}
  const frames=ramFrames(g,Math.round((plan.at-t)*tickRate)),contacts=[],trails=[],dodges=[]
  const foes=g.units.filter(v=>v.hp&&v.team!==u.team&&v.kind!=='tower'&&v.kind!=='base'&&!v.retired&&
    !v.returning&&!hidden.has(v)&&(v.hero||preview&&dist(plan.origin,v)<=magmaRadius+10))
  const troops=plan.ticks>1&&foes.filter(v=>v.kind==='minion'&&v.lane!=null&&v.speed)
  let paths
  if(troops?.length){
    const scene=marchPreview(g,troops,u.team,plan.ticks-1)
    paths=new Map(troops.map(v=>[v,[]]))
    for(let n=1;n<plan.ticks;n++){
      scene.step(n)
      for(const [v,path] of paths){
        const b=scene.copies.get(v)??v
        path[n]={x:b.x,y:b.y}
      }
    }
  }
  let reset=false
  for(const target of foes){
    const hit=forecast(g,target,plan,frames,paths?.get(target))
    if(!hit)continue
    if(hit.reset)reset=true
    if(hit.dodge)dodges.push(target)
    if(hit.point&&(hit.inside||hit.reset||strikeDash(target)&&dist(target,plan.origin)<=magmaRadius))trails.push({target,p:hit.point,inside:hit.inside})
    if(hit.inside)contacts.push({target,label:hit.label,color:hit.color})
  }
  const timer='Slam · '+impactCountdown(plan.at,t)
  const refresh=preview&&u.ranks[0]&&u.cd[0]>plan.start
  const hint=refresh?(reset?'Ram resets':'No visible reset'):timer
  const details=contacts.map(h=>h.target.hero.name+' · '+h.label)
  return lianContacts({contacts,trails,dodges,hint,description:[hint,refresh&&timer,...details].filter(Boolean).join(' · ')},plan.origin,magmaRadius)
}
