import {shape} from './aim.js'
import {castOrigin,skillDelay} from './skill-buffer.js'
import {magmaRadius,magmaContact} from './lian-po-timing.js'
import {magmaScale,magmaSlow,ramPower} from './lian-po.js'
import {advanceTime,impactTime,impactCountdown,tickRate} from './match-clock.js'
import {dist} from './kits.js'
import {steerBefore} from './ground-danger.js'
import {sweepPoint,sweepStrip} from './dash-sweep.js'
import {coversStrike} from './strike-shapes.js'
import {projectileStride} from './stride.js'
import {travel} from './nav.js'
import {marchPreview} from './march-preview.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {controlDuration} from './boots.js'
import {enemyDistance} from './targeting.js'

// The three rings share one world point, from the held preview through
// the final recovery tick. A queued cast no longer has a live aim vector.
export function magmaPreview(g){
  const {player:u,time:t,input:i}=g
  if(u.hero.id!==105||!u.hp||g.winner!=null||g.botPlayer||g.replay||i.cancel||i.castError||u.magma)return
  const q=i.bufferedSkill
  if(i.preview?i.shape!==shape(u.hero,1):q?.i!==1||q.life!==u.life||q.until<t)return
  if(!u.ranks?.[1]||u.cd[1]>t||u.mana<u.hero.cost[1]||u.teleport||u.recall)return
  const delay=skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  const ticks=delay?.ticks??0,start=advanceTime(t,ticks/tickRate)
  if(!i.preview&&start>q.until+1e-8)return
  // Silence can allow steering before release. The actual skill request
  // fires before the movement sample on its first playable tick.
  const landing=castOrigin(u,1,t)
  const origin=landing&&u.sweepDash.end<start-1/tickRate?
    steerBefore(g,{...u,...landing},start,u.sweepDash.end):landing??(ticks?steerBefore(g,u,start):{x:u.x,y:u.y})
  return {origin,ticks,start,at:advanceTime(start,magmaContact),rank:u.ranks[1]-1}
}

// A ram can remove a reset candidate before the shield comes up. Keep
// the real swept strip and its one-hit history, without spending either.
function ramFrames(g,plan){
  const dash=g.player.sweepDash
  if(!dash||castOrigin(g.player,1,g.time)!==dash.to)return
  const frames=[]
  let from=dash.wave.end
  for(let n=1;n<=plan.ticks;n++){
    const at=advanceTime(g.time,n/tickRate),p=sweepPoint(dash,at)
    frames[n]={at,p,area:sweepStrip(dash,from,p)}
    if(at+1e-8>=dash.end)break
    from=p
  }
  return frames
}

function forecast(g,v,plan,frames,wave){
  const {player:u,time:t}=g,{origin,ticks,at,rank}=plan
  const track=v.hero&&g.settings.leadAim&&projectileStride(g,u,v)
  const dir=track&&{x:track.dx,y:track.dy}
  const point={x:v.x,y:v.y}
  let struck=u.sweepDash?.seen.has(v),stop=0,blocked=v.shroud>at
  for(let n=1;n<=ticks;n++){
    const f=frames?.[n]
    if(f?.area&&!struck&&!(v.untargetableUntil>f.at)&&coversStrike(f.area,f.area.origin,f.area.v,point)){
      struck=true
      const hit={at:f.at,u,source:u.sweepDash,slot:0,spell:true,stun:true,
        attackPoint:f.p,power:ramPower(u.sweepDash.base,u,v)}
      const [event]=v.hero?projectSequence(g,v,[hit]):farmHits(g,v,[hit])
      if(event?.blocked==='Shroud')blocked=false
      if(event&&!event.blocked){
        if(!event.hp&&!v.teleportGuards&&!g.practice?.guard.has(v))return
        if(!event.controlImmune&&!(v.indomitable>f.at))stop=f.at+.5*controlDuration(v,f.at)
      }
    }
    if(n===ticks)break
    if(wave&&t+n/tickRate>=stop)Object.assign(point,wave[n])
    else if(track&&t+n/tickRate>=stop)travel(point,dir,track.speed/tickRate)
  }
  const reset=enemyDistance(u,v,origin,magmaRadius,plan.start,point)>=0
  if(!v.hero)return {reset}
  // The reset checks the cast tick. Damage checks a different position
  // one second later. Project only the enemy's last visible stride.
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
  const label=safe||(scale===2?'Center · 2×':scale===1.5?'Middle · 1.5×':'Edge · 1×')
  return {reset,inside,point:track&&point,label,color:safe?'#b5d9ec':scale===2?'#ffda72':'#9ffff7'}
}

export function magmaGuide(g,hidden,preview){
  const {player:u,time:t,input:i}=g
  if(u.hero.id!==105||g.replay||g.botPlayer||g.winner!=null||!u.hp||i.cancel)return
  const m=u.magma
  if(!preview&&(!m||i.preview||i.aiming))return
  const plan=preview??{origin:m,ticks:0,start:t,at:impactTime(t,m.end-t),rank:m.rank}
  const frames=ramFrames(g,plan),contacts=[],trails=[]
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
    if(hit.point&&(hit.inside||hit.reset))trails.push({target,p:hit.point,inside:hit.inside})
    if(hit.inside)contacts.push({target,label:hit.label,color:hit.color})
  }
  const timer='Slam · '+impactCountdown(plan.at,t)
  const refresh=preview&&u.ranks[0]&&u.cd[0]>plan.start
  const hint=refresh?(reset?'Ram resets':'No visible reset'):timer
  const details=contacts.map(h=>h.target.hero.name+' · '+h.label)
  return {contacts,trails,hint,description:[hint,refresh&&timer,...details].filter(Boolean).join(' · ')}
}
