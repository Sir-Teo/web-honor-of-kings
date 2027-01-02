import {fork} from './unit.js'
import {drawInterrupted} from './control.js'
import {motionPlan,motionHits,interceptAim} from './piercing-motion.js'
import {shape} from './aim.js'
import {flashLanding,flashTurn} from './common.js'
import {dist} from './kits.js'
import {drawing} from './flash-windup.js'
import {turn,facing,windows,contains,margin} from './aim-windows.js'
import {coversStrike,piercingTargets,strikeRange} from './strike-shapes.js'
import {impactTime,advanceTime} from './match-clock.js'
import {queuedThrow,previewWait} from './skill-buffer.js'
import {strikeDash} from './strike-motion.js'
import {steerBefore,steeringInput} from './ground-steering.js'
import {soulLane,soulFront,soulSpeed,soulActive,dajiRelease} from './daji-timing.js'
import {oakLane,oakRelease,oakPath,oakScale,applyVaultHaste} from './yu-timing.js'
import {oakRate,oakDamage} from './consort-yu.js'
import {arenaRadius,halberdInterrupt,takeoffTick} from './lu-bu.js'
import {soulTouchdown} from './daji-contacts.js'
import {dajiDamage} from './daji.js'

export const piercingSkill=(u,i)=>i===0&&(u.hero.id===109||u.hero.id===174)

// A queued shot may start after a silence or the return from Vault.
// Lock the hands before walking on the first playable tick.
export function piercingOrigin(g){
  const u=g.player,wait=previewWait(g,0)
  if(!wait)return u
  const origin=u.vault?.origin??u
  if(!steeringInput(g)||u.fearUntil>g.time)return origin
  return steerBefore(g,u,advanceTime(g.time,wait),u.vault?u.busy:g.time,origin)
}

function timing(g,u,draw,bot=false){
  // A held cast starts on the first playable tick. A shot already in
  // windup keeps its original release unless the draw is interrupted.
  const start=!bot&&!draw&&u===g.player?advanceTime(g.time,previewWait(g,0)):g.time
  // Returning from Vault grants attack speed before the next cast.
  const caster=!draw&&u.vault&&start+1e-8>=u.busy?applyVaultHaste(fork(u),u.vault):u
  if(u.hero.id===174)return {area:oakLane,oak:true,duration:oakPath.distance/oakPath.speed,front:oakPath.spawn+oakPath.front,speed:oakPath.speed,
    release:(draw?.release??start+oakRelease/oakRate(caster,start))+oakPath.delay}
  return {area:soulLane,duration:soulActive,front:soulFront,speed:soulSpeed,release:draw?.release??start+dajiRelease(0)}
}

const along=(origin,v,e)=>(e.x-origin.x)*v.x+(e.y-origin.y)*v.y
const arrival=(t,shot,d)=>impactTime(t,shot.release-t+Math.max(0,d-shot.front)/shot.speed)
const recalled=(e,t,at)=>e.recall>t&&e.recall<at-1e-8

// The child bolt and the wave can touch a unit immediately at spawn.
// A blocked Oak Bolt contact still reduces the next hit. An enemy that
// has already recalled will no longer be there to weaken the bolt.
export function piercingTrace(g,u,origin,v,hidden,draw,trails,guide){
  const shot=timing(g,u,draw),oak=shot.area===oakLane
  // The charge can be interrupted through its release tick. The delay
  // before the child bolt appears is already outside that window.
  if(oak){
    const release=impactTime(g.time,shot.release-oakPath.delay-g.time)
    for(const e of g.heroes){
      if(!e.halberd||!e.hp||e.team===u.team||hidden(e))continue
      const launch=halberdInterrupt(g,u,e,release)
      if(launch&&dist(origin,launch.center)<=arenaRadius+1e-8){
        if(guide)guide.interrupted=e
        return []
      }
    }
  }
  const damage=draw?.damage??draw?.power??(oak?oakDamage(u.ranks[0]-1,u.bonus?.attack||0):dajiDamage(u,0))
  const result=[]
  let count=0
  const lead=g.settings.leadAim&&u===g.player
  const committed=g.heroes.some(e=>e.team!==u.team&&(strikeDash(e)||oak&&e.halberd))
  const plan=(lead||committed)&&motionPlan(g,u,origin,shot,e=>!oak&&e.halberd||hidden(e),null,lead)
  const hits=plan?motionHits(plan,v,trails):piercingTargets(g,u,origin,v,shot.area,null,oak)
  for(const hit of hits){
    const e=plan?hit.target:hit
    if(!oak&&e.halberd||!plan&&hidden(e))continue
    const at=plan?hit.at:arrival(g.time,shot,along(origin,v,e))
    const scale=oak?oakScale(count):1
    const recalling=recalled(e,g.time,at)
    const contact={target:e,at,scale,recalling,power:damage*scale,magic:!oak}
    if((strikeDash(e)||e.halberd)&&hit.p)contact.p=hit.p
    result.push(contact)
    if(!recalling)count++
  }
  if(!oak){
    // The windup holds still and the landing can be inside a different
    // part of the wave, including a jump into the line from outside it.
    for(const e of g.heroes){
      if(!e.halberd||!e.hp||e.team===u.team||hidden(e))continue
      let at=coversStrike(soulLane,origin,v,e)?arrival(g.time,shot,along(origin,v,e)):undefined
      const flight=e.untargetableUntil>g.time
      if(flight||at==null||at>=takeoffTick(e,g.time)){
        const land=soulTouchdown(g.time,shot.release,origin,v,e)
        if(land==null){
          if(!flight&&at!=null)result.push({target:e,at,magic:true,dodged:true})
          continue
        }
        at=land
      }
      result.push({target:e,at,scale:1,recalling:false,power:damage,magic:true})
    }
    result.sort((a,b)=>a.at-b.at)
  }
  return result
}

function pendingShot(g,u){
  return u.hero.id===174?u.oak:g.dajiShots.find(p=>drawing(p,u))
}

// Flash and the shot share an axis. Offset both ends of every sweep
// by the blink distance, so comparing angles from the original position
// also moves the muzzle. Keep the actual release and child bolt delay.
export function piercingFlash(g,u,target,direct,locked){
  const draw=pendingShot(g,u)
  if(!draw)return direct
  const landing=flashLanding(u,direct)
  if(!landing)return direct
  const d=dist(u,landing),shot=timing(g,u,draw)
  const {lo,hi,width}=shot.area
  shot.area={lo:lo+d,hi:hi+d,width}
  shot.front+=d
  const group=g.settings.groupAim&&!locked
  const plan=motionPlan(g,u,u,shot,e=>!shot.oak&&!e.hero||g.concealed(e,u.team))
  if(!plan)return direct
  return interceptAim(plan,target,direct,group,v=>flashTurn(u,landing,v))
}

export function piercingPreview(g,blink,hidden){
  const u=g.player,i=g.input
  if(!piercingSkill(u,0)||!u.hp||g.replay||g.winner!=null)return
  const oak=u.hero.id===174
  const draw=pendingShot(g,u)
  if(draw&&drawInterrupted(u,impactTime(g.time,0)))return
  const queued=!draw&&!blink&&!i.preview&&queuedThrow(g,0)
  const origin=blink?.origin||(draw?u:piercingOrigin(g))
  const v=blink?.v||queued||(draw?(oak?draw.v:{x:draw.dx,y:draw.dy}):
    !i.cancel&&!i.castError&&i.shape===shape(u.hero,0)&&i.preview)
  if(!v)return
  const guide={origin,v,draw:draw||!!queued,trails:[]}
  guide.contacts=piercingTrace(g,u,origin,v,hidden,draw,guide.trails,guide)
  return guide
}

// The projected order can change without either unit leaving the strip.
// Split at a tie only if both are in the box. A soldier passing another
// soldier has no effect on the power delivered to a hero.
function orderCuts(cuts,origin,a,b){
  const x=b.x-a.x,y=b.y-a.y
  if(!x&&!y)return
  const angle=Math.atan2(x,-y)
  for(const theta of [angle,angle+Math.PI]){
    const v=facing(theta)
    if(!coversStrike(oakLane,origin,v,a)||!coversStrike(oakLane,origin,v,b))continue
    cuts.push((theta+turn-margin)%turn,(theta+turn+margin)%turn)
  }
}

// Do not rely on a rounding error in a projected tie to preserve
// power. Count any later unit that could move ahead within the margin.
// Exactly coincident units always retain their simulation order.
const tieBand=Math.sin(margin)
function blockers(line,n){
  const {c,d}=line[n]
  let count=n
  for(let j=n+1;j<line.length&&count<4;j++){
    const later=line[j],p=later.c.p
    const gap=Math.hypot(p.x-c.p.x,p.y-c.p.y)
    if(gap&&later.d-d<=gap*tieBand+1e-8)count++
  }
  return count
}

function better(a,b){
  return a.heroes-b.heroes||a.focus-b.focus||a.total-b.total
}

// Bots choose an immediate cast without borrowing the player's queue.
export function botPiercing(g,u,target,direct){
  const shot=timing(g,u,null,true)
  const plan=motionPlan(g,u,u,shot,e=>!shot.oak&&(!e.hero||e.halberd)||g.concealed(e,u.team))
  if(!plan)return null
  const v=interceptAim(plan,target,direct,true)
  return motionHits(plan,v).some(h=>h.target===target&&!recalled(target,g.time,h.at))?v:null
}

export function tapPiercing(g,u,target,original,locked,origin=u,release){
  const group=g.settings.groupAim&&!locked
  if(g.settings.leadAim){
    const plan=motionPlan(g,u,origin,timing(g,u),e=>g.concealed(e,u.team),group?null:target)
    if(plan)return interceptAim(plan,target,original,group,undefined,release)
  }
  return group?piercingAim(g,u,target,original,null,origin):undefined
}

export function piercingAim(g,u,target,original,predict,origin=u){
  const shot=timing(g,u),area=shot.area,oak=area===oakLane,t=g.time
  const radius=strikeRange(area)+1e-8
  const contacts=[],cuts=[]
  let primary
  for(const e of g.enemies(u,radius+(predict?9:0),origin)){
    if(e.kind==='tower'||e.kind==='base'||!oak&&!e.hero||g.concealed(e,u.team))continue
    const p=predict&&e.hero?predict(e):e
    if(Math.hypot(p.x-origin.x,p.y-origin.y)>radius)continue
    const c={e,p}
    if(e===target)primary=c
    contacts.push(c)
  }
  if(!primary||contacts.length<2||!coversStrike(area,origin,original,primary.p))return

  // Compare centered shots against generous blocker bounds and inset
  // hero bounds. Avoid a turn that relies on grazing a minion's edge.
  for(const [i,c] of contacts.entries()){
    if(c.e.hero)c.hit=windows(cuts,area,origin,c.p)
    if(!oak)continue
    c.block=windows(cuts,area,origin,c.p,-margin)
    for(let j=0;j<i;j++){
      const other=contacts[j]
      if(c.e.hero||other.e.hero)orderCuts(cuts,origin,c.p,other.p)
    }
  }
  const stopped=predict&&coversStrike(area,origin,original,target)&&windows(cuts,area,origin,target)
  function score(v,angle){
    const line=[]
    for(const c of contacts){
      if(angle==null?!coversStrike(area,origin,v,c.p):!contains(oak?c.block:c.hit,angle))continue
      const d=along(origin,v,c.p),at=arrival(t,shot,d)
      if(!recalled(c.e,t,at))line.push({c,d,at})
    }
    if(oak)line.sort((a,b)=>a.d-b.d)
    let focus=0,heroes=0,total=0
    for(const [n,{c,at}] of line.entries()){
      const e=c.e
      if(!e.hero||angle!=null&&!contains(c.hit,angle)||e.shroud>at||e.invulnerable>at||oak&&e.immune>at)continue
      const value=oak?Math.round(100*oakScale(angle==null?n:blockers(line,n))):100
      if(c===primary)focus=value
      heroes++
      total+=value
    }
    return {focus,heroes,total}
  }
  let best=score(original),result,room=0,alignment=-Infinity
  // Keep the original power on the selected hero as a floor. Among
  // legal shots, never trade away a second hero for a clearer first hit.
  const minimum=best.focus
  if(!minimum)return
  cuts.sort((a,b)=>a-b)
  for(let i=0;i<cuts.length;i++){
    const width=(cuts[i+1]??cuts[0]+turn)-cuts[i]
    if(width<1e-8)continue
    const angle=(cuts[i]+width/2)%turn
    if(!contains(primary.hit,angle)||stopped&&!contains(stopped,angle))continue
    const v=facing(angle),rank=score(v,angle),gain=better(rank,best)
    if(rank.focus<minimum)continue
    const dot=v.x*original.x+v.y*original.y
    if(gain>0||result&&!gain&&(width>room+1e-8||Math.abs(width-room)<1e-8&&dot>alignment)){
      best=rank
      result=v
      room=width
      alignment=dot
    }
  }
  return result
}
