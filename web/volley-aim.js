import {arrowContact} from './volley-impact.js'
import {shape,skillLockChange,burst} from './aim.js'
import {garudaDamage,volleyArrow,advanceArrow,fearDuration,fleeDirection} from './garuda.js'
import {volleyPattern,volleyCount,volleyTime,volleyDue,volleyRelease,volleyDirection,forwardArrow,
  scatterStart,scatterRelease,burstDirection,radialArrow} from './garuda-motion.js'
import {advanceTime,tickRate,impactCountdown} from './match-clock.js'
import {recastMode} from './recast.js'
import {skillDelay,previewWait} from './skill-buffer.js'
import {walkStep} from './ground-steering.js'
import {walkGround,flee} from './ground-motion.js'
import {marchPreview} from './march-preview.js'
import {projectileStride,stridePositions} from './stride.js'
import {travel} from './nav.js'
import {strikeFacing} from './strike-aim.js'

const dt=1/tickRate

// Compare the direct shot with bearings through the start, middle and
// end of the opening spread. Each candidate must get past the same
// visible interceptors as the held preview. Never steer after release.
export function tapVolley(g,u,target,direct,queued,hidden){
  const {time:t,input:{move}}=g
  direct=strikeFacing(u,direct)
  if(hidden?.has(target)||!projectileStride(g,u,target))return direct
  const start=advanceTime(t,previewWait(g,2)),point=stridePositions(g,u)
  const caster=Object.create(u),extra=queued?1:0
  let tick=1-extra
  function walkUntil(until){
    if(!move.x&&!move.y)return
    while(tick<(until-t)*tickRate-1e-8){
      const at=advanceTime(t,tick++*dt)
      walkCaster(g,caster,move,at,start)
    }
  }
  // Ties keep the direct bearing at the time of release. Both heroes
  // can move before the skill comes out of the queue.
  if(start>t){
    walkUntil(start)
    const p=point(target,start),x=p.x-caster.x,y=p.y-caster.y,d=Math.hypot(x,y)
    if(d>1e-8)direct={x:x/d,y:y/d}
  }
  const headings=[direct]
  for(const index of [0,Math.floor(volleyPattern/2),volleyPattern-1]){
    const release=start+volleyRelease(index)
    walkUntil(release)
    let x,y,d=0
    // Refine the arrival time for a runner approaching or leaving the
    // caster. The first contact is at the front of the swept box.
    for(let n=0;n<3;n++){
      const distance=Math.max(forwardArrow.open,d-forwardArrow.forward-forwardArrow.depth)
      const steps=Math.ceil((release-t+distance/forwardArrow.speed)*tickRate-1e-8)
      const p=point(target,advanceTime(t,(steps+extra)*dt))
      x=p.x-caster.x
      y=p.y-caster.y
      d=Math.hypot(x,y)
    }
    if(d>1e-8&&!headings.some(v=>v.x*x+v.y*y>d*(1-1e-7)))headings.push({x:x/d,y:y/d})
  }
  if(headings.length===1)return direct
  hidden??=new Set(g.units.filter(e=>e.team!==u.team&&e.hp&&g.concealed(e,u.team)))
  // A shot that misses the runner in an empty lane cannot reach them
  // through a blocker. Start with the highest possible hit count to
  // avoid projecting the whole wave for every angle. Prefer direct ties.
  const plan={start,first:0,count:volleyPattern,power:garudaDamage(u,2),beforeWalk:!!queued}
  const ranked=headings.map((direction,index)=>{
    const {possibleHits}=predict(g,hidden,{...plan,direction,arrows:[],only:target})
    return {direction,index,possibleHits}
  }).sort((a,b)=>b.possibleHits-a.possibleHits)
  let best=direct,hits=0,priority=0
  for(const {direction,index,possibleHits} of ranked){
    if(possibleHits<hits)break
    if(possibleHits===hits&&index>=priority)continue
    const {units}=predict(g,hidden,{...plan,direction,arrows:[]})
    const landed=units.find(b=>b.target===target)?.mark?.count??0
    if(landed>hits||landed===hits&&index<priority){
      best=direction
      hits=landed
      priority=index
    }
  }
  return best
}

function walkCaster(g,caster,move,at,start){
  if(at>=start&&!caster.volley)caster.volley={end:start+volleyTime}
  walkGround(caster,move,walkStep(g,caster,move,at,dt))
}

// Count one spread in launch order, including arrows already in flight.
// Burst ends this read immediately. Its radial arrows have a different box.
function windowFor(g,u,hidden){
  const {time:t,input:i}=g,spec=shape(u.hero,2),q=i.bufferedSkill
  if(i.preview||q){
    if(u.volley||u.teleport||u.recall||!u.ranks[2]||u.cd[2]>t||u.mana<u.hero.cost[2])return
    if(i.preview?i.shape!==spec:q.i!==2||q.life!==u.life||q.until<t||q.follow)return
    const delay=skillDelay(g,2)
    if(delay&&(!delay.queue||!delay.ticks))return
    const start=advanceTime(t,(delay?.ticks??0)*dt)
    let direction=i.preview,runner
    if(!direction){
      const change=skillLockChange(g,q)
      if(change==='lost'||change==='changed'||start>q.until+1e-8)return
      if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
      direction=q.aim
      if(!direction||q.portrait){
        const target=q.portrait??(q.lock?.target.hero?q.lock.target:g.tapTarget(2,spec,false))
        direction=target?{x:target.x-u.x,y:target.y-u.y}:u.face
        if(!q.portrait&&target?.hero&&g.settings.leadAim)runner=target
      }
      direction=strikeFacing(u,direction)
    }
    const d=Math.hypot(direction.x,direction.y)
    if(!d)return
    direction={x:direction.x/d,y:direction.y/d}
    if(runner)direction=tapVolley(g,u,runner,direction,null,hidden)
    return {spec,slot:2,start,direction,power:garudaDamage(u,2),
      live:false,arrows:[],first:0,count:volleyPattern}
  }
  if(i.aiming)return
  const volley=u.volley
  if(!volley&&!(u.wingFinish+forwardArrow.distance/forwardArrow.speed>t))return
  if(volley&&volley.life!==u.life)return
  const arrows=[]
  for(const p of g.feathers){
    if(p.u!==u||p.seen||p.scatter||p.life!==u.life)continue
    if(volley?p.volleyStart!==volley.start:p.volleyStart+volleyTime!==u.wingFinish)continue
    arrows.push({...p})
    if(arrows.length===volleyPattern)break
  }
  const left=volley?.left??0,count=Math.min(volleyPattern,arrows.length+left)
  if(!count)return
  return {spec,slot:2,start:volley?.start??arrows[0].volleyStart,direction:volley?.direction,
    power:volley?.damage??arrows[0].damage,live:true,arrows,first:volleyCount-left,count}
}

// A buffered recast leaves the forward volley running through its release
// tick. After release only the arrows already in flight can reach Shroud.
function burstWindow(g,u,flash){
  const {time:t,input:i}=g,q=i.bufferedSkill,v=u.volley
  let recast,at,scatter
  if(v){
    if(v.life!==u.life||u.teleport||u.recall||recastMode(u,2,t)!=='burst')return
    if(i.preview?i.shape!==burst:q?.follow!=='burst'||q.i!==2||q.life!==u.life||q.until<t)return
    const delay=skillDelay(g,2)
    if(delay&&(!delay.queue||!delay.ticks||delay.expires))return
    recast=advanceTime(t,(delay?.ticks??0)*dt)
    if(!i.preview){
      const change=skillLockChange(g,q)
      if(change==='lost'||change==='changed'||recast>q.until+1e-8)return
    }
    at=advanceTime(recast,scatterStart)
  }else{
    if((i.preview||q||i.aiming)&&!flash)return
    const zone=g.warnings.find(w=>w.kind==='dread'&&w.follow===u&&w.strike.life===u.life&&w.at>t+1e-8)
    if(!zone?.scatter)return
    scatter=zone.scatter
    recast=zone.start
    at=advanceTime(zone.at,0)
  }
  const arrows=[]
  for(const p of g.feathers){
    if(p.u===u&&!p.seen&&!p.scatter&&p.life===u.life)arrows.push({...p})
  }
  const first=v?volleyCount-v.left:0
  const extra=v?Math.max(0,volleyDue(recast-v.start)-first):0
  return {spec:burst,slot:2,live:!v,at,recast,start:v?.start??recast,direction:v?.direction??scatter.direction,
    power:v?.damage??scatter.power,ammo:v?v.left-extra:scatter.count,arrows,first,count:arrows.length+extra}
}

function predict(g,hidden,plan,flash){
  const {player:u,input:i,time:t}=g
  const {start,direction,first,count,arrows,power,ammo=0}=plan
  const end=first+count-arrows.length
  const last=end>first?start+volleyRelease(end-1):t
  const dread=plan.spec===burst
  const impact=dread&&Math.ceil((plan.at-t-1e-8)*tickRate)
  const horizon=dread?plan.recast+scatterRelease(ammo-1,ammo)+radialArrow.distance/radialArrow.speed:
    last+forwardArrow.distance/forwardArrow.speed
  const ticks=Math.ceil((horizon-t)*tickRate)+1
  const units=[],troops=[],moving=[]
  for(const target of plan.only?[plan.only]:g.units){
    if(!target.hp||target.retired||target.team===u.team||target.returning||target.kind==='tower'||target.kind==='base'||hidden.has(target))continue
    const {x,y,hp,team,kind,life,recall,untargetableUntil}=target
    const body={target,x,y,hp,team,kind,life,recall,untargetableUntil}
    units.push(body)
    if(target.kind==='minion'&&target.lane!=null&&(target.speed||target.squad||target.flight))troops.push(target)
    else if(g.settings.leadAim&&target.hero){
      const track=projectileStride(g,u,target)
      if(track)moving.push({body,dir:{x:track.dx,y:track.dy},step:track.speed*dt})
    }
  }
  // A queued release runs just before the unlocking tick's walk.
  const firstStep=plan.beforeWalk?0:1
  const march=troops.length?marchPreview(g,troops,u.team,ticks):null
  const frame={time:t,units},caster=Object.create(u)
  if(dread&&flash){caster.x=flash.x;caster.y=flash.y}
  let next=first,radial=0,possibleHits=0,effect
  for(let n=firstStep;n<=ticks&&(radial<ammo||arrows.length||next<end);n++){
    const at=frame.time=advanceTime(t,n*dt)
    if(march&&n>firstStep)march.step(n-1)
    for(const b of units){
      if(b.recall>t&&b.recall<at-1e-8)b.hp=0
      const m=b.kind==='minion'&&march?.copies.get(b.target)
      if(m){b.x=m.x;b.y=m.y}
    }
    // Scheduled Dread runs before projectile contact and movement on a tie.
    if(n===impact)effect=dreadGuide(g,plan,units,caster,march)
    // Each release has its own origin. Use the fractional first flight
    // step when a 66 ms interval falls between two simulation ticks.
    while(radial<ammo){
      const release=plan.recast+scatterRelease(radial,ammo)
      if(release>at+1e-8)break
      arrows.push(volleyArrow(u,caster,burstDirection(radial++,ammo),Math.min(at,release),true))
    }
    const due=Math.min(end,volleyDue(at-start))
    while(next<due){
      const release=Math.min(at,start+volleyRelease(next))
      arrows.push(volleyArrow(u,caster,volleyDirection(direction,next++),release))
    }
    const point={x:caster.x,y:caster.y}
    let keep=0
    for(const p of arrows){
      const b=advanceArrow(frame,p,dt)
      if(b){
        if(plan.only){possibleHits++;continue}
        arrowContact(g,u,b,at,point,p.damage??power,p.scatter)
        const m=b.kind==='minion'&&march?.copies.get(b.target)
        if(m)m.hp=b.hp
      }
      else if(p.left>1e-7)arrows[keep++]=p
    }
    arrows.length=keep
    // The caster can move at boosted speed during the opening animation.
    // Launch and contact both precede this tick's movement pass.
    if(dread&&at>=plan.recast)caster.volley=null
    if(i.move.x||i.move.y)walkCaster(g,caster,i.move,at,dread||plan.live?Infinity:start)
    for(const {body,dir,step} of moving)if(body.hp&&!body.fleeing)travel(body,dir,step)
    if(!effect)continue
    effect.scene.time=at
    for(const b of effect.runners){
      if(!b.hp)continue
      const copy=b.fleeing
      copy.hp=b.hp
      flee(effect.scene,copy,dt)
      b.x=copy.x;b.y=copy.y
    }
  }
  return {units,effect,possibleHits}
}

function dreadGuide(g,plan,units,caster,march){
  const {at}=plan,contacts=new Map(),trails=[],runners=[]
  const center=plan.center={x:caster.x,y:caster.y}
  const scene=Object.create(g)
  scene.time=at
  let heroes=0
  for(const body of units){
    const {target:v,x,y,guardEnd}=body
    if(!body.hp||body.untargetableUntil>at)continue
    const inside=Math.hypot(x-center.x,y-center.y)<=burst.dread+1e-8
    const point={x,y}
    if(v.hero&&Math.hypot(x-v.x,y-v.y)>.05&&(inside||Math.hypot(v.x-center.x,v.y-center.y)<=burst.dread))
      trails.push({target:v,p:point,inside})
    if(!inside)continue
    const protection=v.invulnerable>at||guardEnd>at||body.mark?.protection==='Destiny'?'Immune':
      v.indomitable>at?'Indomitable':!guardEnd&&v.shroud>at?'Shroud':null
    const fear=protection?0:fearDuration(v,at)
    const label=protection||'Fear '+Number(fear.toFixed(2))+'s'
    const color=protection?'#b5d9ec':'#ffda72'
    contacts.set(v,{target:v,point,at,remaining:v.hp,label,color,fear,control:label})
    if(v.hero&&(fear||protection==='Shroud')){
      const sequence=body.sequence??=[]
      sequence.push({u:g.player,at,power:0,magic:true,spell:true,stun:true})
    }
    if(!fear)continue
    if(v.hero)heroes++
    body.recall=0
    // Camp and river actors do not use the lane or hero flee pass.
    if(!v.hero&&body.kind!=='minion')continue
    const troop=body.kind==='minion'&&march?.copies.get(v)
    const copy=troop||Object.assign(Object.create(v),point)
    copy.fleeDir=fleeDirection(center,body,plan.direction)
    copy.fearUntil=at+fear
    copy.stun=Math.max(copy.stun||0,copy.fearUntil)
    if(!troop){
      body.fleeing=copy
      runners.push(body)
    }
  }
  const hint='Dread in '+impactCountdown(at,g.time)+' · '+heroes+(heroes===1?' hero':' heroes')
  return {contacts,trails,hint,runners,scene}
}

function burstGuide(plan,{units,effect}){
  const {contacts,trails,hint}=effect,details=[]
  for(const {target,radial} of units){
    const dread=contacts.get(target)
    if(!dread&&!radial)continue
    let description=dread?.control
    if(radial){
      const {loss,count,protection}=radial
      const damage=protection||'−'+Math.round(loss)+' HP'
      const hits=count+(count===1?' hit':' hits')
      const outcome=count?hits+' · '+damage:damage
      const control=dread?.control
      const label=control?control+(count?' · '+damage:''):outcome
      description=control?control+(count?' · '+outcome:''):outcome
      const mark={...radial,...dread,label,remaining:Math.max(0,target.hp-loss),
        color:protection==='KO'?'#ffab98':dread?.color??'#97ffea'}
      contacts.set(target,mark)
    }
    if(target.hero)details.push(target.hero.name+' · '+description)
  }
  return {plan,contacts,trails,hint,description:[hint,...details].join(' · ')}
}

export function volleyGuide(g,hidden,flash){
  const {player:u,input:i}=g
  if(u.hero.id!==110||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const plan=burstWindow(g,u,flash)??windowFor(g,u,hidden)
  if(!plan)return
  const projected=predict(g,hidden,plan,flash)
  if(plan.spec===burst)return burstGuide(plan,projected)
  const {units}=projected,{count}=plan
  const contacts=new Map(),trails=[],details=[]
  let landed=0
  for(const {mark} of units){
    if(!mark)continue
    const {target,point,count:hits,loss,protection}=mark
    const outcome=protection||'−'+Math.round(loss)+' HP'
    mark.label=hits?hits+(hits===1?' hit':' hits')+' · '+outcome:outcome
    mark.color=protection==='KO'?'#ffab98':protection?'#b5d9ec':hits===count?'#ffda72':'#97ffea'
    contacts.set(target,mark)
    landed+=hits
    if(!target.hero)continue
    details.push(target.hero.name+' · '+mark.label)
    if(Math.hypot(point.x-target.x,point.y-target.y)>.05)trails.push({target,p:point,inside:true})
  }
  if(plan.live&&!contacts.size)return
  const window='Next '+count+(count===1?' arrow':' arrows')
  const hint=window+' · '+landed+(landed===1?' hit':' hits')
  const summary=contacts.size===1&&details.length&&landed?window:hint
  return {plan,contacts,trails,hint,description:[summary,...details].join(' · ')}
}
