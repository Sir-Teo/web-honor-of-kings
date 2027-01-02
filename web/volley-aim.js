import {fork} from './unit.js'
import {dreadContact} from './volley-impact.js'
import {skillCost} from './skill-mana.js'
import {advanceNimbus,copyNimbus,endRecall,nimbusBefore,recallTick} from './wukong.js'
import {windBonus} from './boots.js'
import {arrowContact} from './volley-impact.js'
import {shape,skillLockChange,burst} from './aim.js'
import {garudaDamage,volleyArrow,advanceArrow,fearDuration,fleeDirection} from './garuda.js'
import {volleyPattern,volleyCount,volleyTime,volleyDue,volleyRelease,volleyDirection,volleyAngle,volleyReach,forwardArrow,
  scatterStart,scatterRelease,burstDirection,radialArrow} from './garuda-motion.js'
import {advanceTime,tickRate,impactCountdown} from './match-clock.js'
import {recastMode} from './recast.js'
import {skillDelay,previewWait} from './skill-buffer.js'
import {singleStep,steeringInput,walkStep} from './ground-steering.js'
import {walkGround,flee} from './ground-motion.js'
import {marchPreview} from './march-preview.js'
import {projectileStride,stridePositions} from './stride.js'
import {travel} from './nav.js'
import {strikeFacing} from './strike-aim.js'

const dt=1/tickRate

// Compare the direct shot with bearings through the start, middle and
// end of the opening spread. Each candidate must get past the same
// visible interceptors as the held preview. Never steer after release.
export function tapVolley(g,u,target,direct,{queued,locked,hidden}={}){
  const t=g.time,move=steeringInput(g)
  direct=strikeFacing(u,direct)
  if(hidden?.has(target)||g.concealed(target,u.team))return direct
  const lead=g.settings.leadAim&&(target.nimbus||projectileStride(g,u,target))
  const others=!locked&&g.settings.groupAim?g.heroes.filter(e=>e!==target&&e.team!==u.team&&e.hp&&!e.retired&&
    !e.teleportGuards&&!g.practice?.guard.has(e)&&!hidden?.has(e)&&!g.concealed(e,u.team)):[]
  if(!lead&&!others.length)return direct
  const start=advanceTime(t,previewWait(g,2)),walk=g.settings.leadAim?stridePositions(g,u):e=>e
  const caster=fork(u),extra=queued?1:0
  const point=(e,at)=>g.settings.leadAim&&e.nimbus?nimbusBefore(e,t,Math.round((at-t)*tickRate)):walk(e,at)
  let tick=1-extra
  const stop=singleStep(g)?tick+1:Infinity
  function walkUntil(until){
    if(!move)return
    while(tick<stop&&tick<(until-t)*tickRate-1e-8){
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
  const headings=[direct],shots=[]
  // Refine the arrival time for a runner approaching or leaving the
  // caster. The first contact is at the front of the swept box.
  function bearing(e,release){
    let x,y,d=0,at
    // A cloud can outrun an arrow or cross its lane during windup.
    // Check each sweep for the first reachable center. Iterating a
    // travel-time estimate can bounce between opposite bearings.
    if(e.nimbus&&g.settings.leadAim){
      const {open,close,speed,forward,depth}=forwardArrow
      const until=recallTick(e,t)
      const first=Math.ceil((release-t+open/speed)*tickRate-1e-8)
      const last=Math.ceil((release-t+close/speed)*tickRate-1e-8)
      for(let n=first;n<=last;n++){
        at=advanceTime(t,n*dt)
        if(at>until)break
        const p=point(e,at),distance=(at-release)*speed
        x=p.x-caster.x
        y=p.y-caster.y
        d=Math.hypot(x,y)
        if(d>=forward+Math.max(open,distance-dt*speed)-depth-1e-8&&
          d<=forward+Math.min(close,distance)+depth+1e-8)return {x,y,d,e,at}
      }
      return {x:0,y:0,d:0,e,at,miss:true}
    }
    for(let n=0;n<3;n++){
      const distance=Math.max(forwardArrow.open,d-forwardArrow.forward-forwardArrow.depth)
      const steps=Math.ceil((release-t+distance/forwardArrow.speed)*tickRate-1e-8)
      at=advanceTime(t,steps*dt)
      const p=point(e,at)
      x=p.x-caster.x
      y=p.y-caster.y
      d=Math.hypot(x,y)
      if(n&&p===e)break
    }
    return {x,y,d,e,at}
  }
  for(let index=0;index<volleyPattern;index++){
    const sample=index===0||index===Math.floor(volleyPattern/2)||index===volleyPattern-1
    if(!others.length&&!sample)continue
    const release=start+volleyRelease(index)
    walkUntil(release)
    const primary=bearing(target,release),{x,y,d}=primary
    if(lead&&sample&&d>1e-8&&!headings.some(v=>v.x*x+v.y*y>d*(1-1e-7)))headings.push({x:x/d,y:y/d})
    if(others.length)shots.push([primary,...others.map(e=>bearing(e,release))])
  }
  if(headings.length===1&&!others.length)return direct
  hidden??=new Set(g.units.filter(e=>e.team!==u.team&&e.hp&&g.concealed(e,u.team)))
  // A shot that misses the runner in an empty lane cannot reach them
  // through a blocker. Start with the highest possible hit count to
  // avoid projecting the whole wave for every angle. Prefer direct ties.
  const plan={start,first:0,count:volleyPattern,power:garudaDamage(u,2),beforeWalk:!!queued}
  const trace=direction=>predict(g,hidden,{...plan,direction,arrows:[]}).units
  let best=direct,units
  if(headings.length>1){
    const ranked=headings.map((direction,index)=>{
      // An earlier hit on a blocker can slow the caster and shift every
      // later launch. An empty lane is then no longer an upper bound.
      // An intercepted flight can also leave the rider in the lane.
      if(target.nimbus||move&&!singleStep(g)&&(u.sprintUntil>start||windBonus(u)))
        return {direction,index,possibleHits:volleyPattern}
      const {possibleHits}=predict(g,hidden,{...plan,direction,arrows:[],only:target})
      return {direction,index,possibleHits}
    }).sort((a,b)=>b.possibleHits-a.possibleHits)
    let hits=0,priority=0
    for(const {direction,index,possibleHits} of ranked){
      if(possibleHits<hits)break
      if(possibleHits===hits&&index>=priority)continue
      const bodies=trace(direction)
      const landed=bodies.find(b=>b.target===target)?.mark?.count??0
      if(landed>hits||landed===hits&&index<priority){
        best=direction
        units=bodies
        hits=landed
        priority=index
      }
    }
  }
  if(!others.length)return best
  return groupVolley(target,shots,best,units,trace)
}

// A single arrow can only hit one body. Rank small turns by their
// first hero on each ray, then check the best turn on each side against
// the full forecast, including soldiers, shields and defeated blockers.
function groupVolley(target,shots,base,units,trace){
  function score(bodies){
    let hits=0,loss=0,extra=0
    for(const b of bodies){
      if(!b.mark||!b.target.hero)continue
      if(b.target===target){hits=b.mark.count;loss=b.mark.loss}
      else extra+=b.mark.count
    }
    return {hits,loss,extra}
  }
  let initial=units&&score(units)
  if(initial&&initial.hits+initial.extra===volleyPattern)return base
  const spread=Math.abs(volleyAngle(0)),turns=[]
  for(const sign of [-1,1]){
    let best
    for(let step=1;step<volleyPattern;step++){
      const angle=sign*step*spread/(volleyPattern-1),c=Math.cos(angle),s=Math.sin(angle)
      const direction={x:base.x*c-base.y*s,y:base.x*s+base.y*c}
      let hits=0,extra=0
      for(let i=0;i<shots.length;i++){
        const v=volleyDirection(direction,i)
        let first,nearest=volleyReach
        for(const p of shots[i]){
          const along=p.x*v.x+p.y*v.y
          if(p.miss||along<0||along>nearest||p.e.untargetableUntil>p.at||Math.abs(p.x*v.y-p.y*v.x)>forwardArrow.width)continue
          first=p
          nearest=along
        }
        if(!first||first.e.invulnerable>first.at)continue
        if(first.e===target)hits++
        else extra++
      }
      // Don't simulate the entire lane just because another hero is
      // visible. At least one heading must reach both heroes first.
      if(!hits||!extra)continue
      initial??=score(trace(base))
      if(hits<initial.hits||extra<=initial.extra)continue
      if(!best||hits>best.hits||hits===best.hits&&extra>best.extra)best={direction,hits,extra,step}
    }
    if(best)turns.push(best)
  }
  if(!turns.length)return base
  let result=base,current=initial
  for(const {direction} of turns.sort((a,b)=>a.step-b.step)){
    const next=score(trace(direction))
    if(!next.hits||next.hits<initial.hits||next.loss<initial.loss||next.extra<=initial.extra)continue
    if(next.hits>current.hits||next.hits===current.hits&&next.extra>current.extra){
      current=next
      result=direction
    }
  }
  return result
}

function walkCaster(g,caster,move,at,start){
  if(at>=start&&!caster.volley)caster.volley={end:start+volleyTime}
  walkGround(caster,move,walkStep(g,caster,move,at,dt))
}

// Count one spread in launch order, including arrows already in flight.
// Burst ends this read immediately. Its radial arrows have a different box.
function windowFor(g,u,hidden,flash){
  const {time:t,input:i}=g,spec=shape(u.hero,2),q=i.bufferedSkill
  if(flash){
    if(!u.volley?.left||q?.follow==='burst')return
  }else if(i.preview||q){
    if(u.volley||u.teleport||u.recall||!u.ranks[2]||u.cd[2]>t||u.mana<skillCost(u,2))return
    if(i.preview?i.shape!==spec:q.i!==2||q.life!==u.life||q.until<t||q.follow)return
    const delay=skillDelay(g,2)
    if(delay&&(!delay.queue||!delay.ticks))return
    const start=advanceTime(t,(delay?.ticks??0)*dt)
    let direction=i.preview,assist
    if(!direction){
      const change=skillLockChange(g,q)
      if(change==='lost'||change==='changed'||start>q.until+1e-8)return
      if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
      direction=q.aim
      if(!direction||q.portrait){
        const target=q.portrait??(q.lock?.target.hero?q.lock.target:g.tapTarget(2,spec,false))
        direction=target?{x:target.x-u.x,y:target.y-u.y}:u.face
        if(!q.portrait&&target?.hero&&(g.settings.leadAim||g.settings.groupAim&&!q.lock?.target.hero))assist=target
      }
      direction=strikeFacing(u,direction)
    }
    const d=Math.hypot(direction.x,direction.y)
    if(!d)return
    direction={x:direction.x/d,y:direction.y/d}
    if(assist)direction=tapVolley(g,u,assist,direction,{locked:q.lock?.target.hero,hidden})
    return {spec,slot:2,start,direction,target:i.preview?i.castTarget:assist,power:garudaDamage(u,2),
      live:false,arrows:[],first:0,count:volleyPattern}
  }
  if(i.aiming&&!flash)return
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
    dread:v?.dread??scatter?.dread,power:v?.damage??scatter.power,ammo:v?v.left-extra:scatter.count,arrows,first,count:arrows.length+extra}
}

function predict(g,hidden,plan,flash){
  const {player:u,time:t}=g
  const {start,direction,first,count,arrows,power,ammo=0}=plan
  const end=first+count-arrows.length
  const last=end>first?start+volleyRelease(end-1):t
  const dread=plan.spec===burst
  const impact=dread&&Math.ceil((plan.at-t-1e-8)*tickRate)
  const horizon=dread?plan.recast+scatterRelease(ammo-1,ammo)+radialArrow.distance/radialArrow.speed:
    last+forwardArrow.distance/forwardArrow.speed
  const ticks=Math.ceil((horizon-t)*tickRate)+1
  const units=[],troops=[],moving=[],riders=[]
  for(const target of plan.only?[plan.only]:g.units){
    if(!target.hp||target.retired||target.team===u.team||target.returning||target.kind==='tower'||target.kind==='base'||hidden.has(target))continue
    const {x,y,hp,team,kind,life,recall,untargetableUntil}=target
    const body={target,x,y,hp,team,kind,life,recall,untargetableUntil}
    units.push(body)
    if(target.nimbus){
      copyNimbus(body,target)
      body.recall=recallTick(target,t)
      riders.push(body)
    }else if(target.kind==='minion'&&target.lane!=null&&(target.speed||target.squad||target.flight))troops.push(target)
    else if(g.settings.leadAim&&target.hero){
      const track=projectileStride(g,u,target)
      if(track)moving.push({body,dir:{x:track.dx,y:track.dy},step:track.speed*dt})
    }
  }
  // A queued release runs just before the unlocking tick's walk.
  const firstStep=plan.beforeWalk?0:1,move=steeringInput(g),once=singleStep(g)
  const march=troops.length?marchPreview(g,troops,u.team,ticks):null
  const frame={time:t,units},caster=fork(u)
  if(flash){caster.x=flash.x;caster.y=flash.y}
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
    // The first launch after Flash may fall just outside this spread
    // when all 15 arrows are airborne. Keep the lane visible on that tick.
    const released=volleyDue(at-start)
    if(flash&&!dread&&!plan.launch&&released>first)plan.launch={x:caster.x,y:caster.y}
    const due=Math.min(end,released)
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
        if(arrowContact(g,u,b,at,point,p.damage??power,p.scatter)){
          caster.lastFight=at
          // A damaging hit grounds the rider before the next arrow,
          // including a second ray on this tick.
          if(b.nimbus)endRecall(b)
        }
        const m=b.kind==='minion'&&march?.copies.get(b.target)
        if(m)m.hp=b.hp
      }
      else if(p.left>1e-7)arrows[keep++]=p
    }
    arrows.length=keep
    // The caster can move at boosted speed during the opening animation.
    // Launch and contact both precede this tick's movement pass.
    if(dread&&at>=plan.recast)caster.volley=null
    if(move&&(!once||n===firstStep))walkCaster(g,caster,move,at,dread||plan.live?Infinity:start)
    for(const {body,dir,step} of moving)if(body.hp&&!body.fleeing)travel(body,dir,step)
    // Dread interrupts in the movement pass, after this tick's arrows.
    for(const b of riders){
      if(!b.hp||!b.nimbus)continue
      if(b.recall)advanceNimbus(b,at)
      else endRecall(b)
    }
    if(!effect)continue
    effect.scene.time=at
    for(const b of effect.runners){
      if(!b.hp)continue
      const copy=b.fleeing
      copy.x=b.x;copy.y=b.y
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
    if(dreadContact(g,g.player,body,at,center,plan.dread))caster.lastFight=at
    const pulse=body.dreadHit,loss=pulse?.loss||0
    const troop=body.kind==='minion'&&march?.copies.get(v)
    if(troop)troop.hp=body.hp
    const protection=!pulse||v.invulnerable>at||guardEnd>at?'Immune':
      !body.hp||body.saved||pulse.protection==='Shroud'?pulse.protection:
      v.indomitable>at?'Indomitable':pulse.cleansed?'Cleanse':null
    const fear=protection?0:fearDuration(v,at)
    const label=protection||'Fear '+Number(fear.toFixed(2))+'s'
    const color=protection?'#b5d9ec':'#ffda72'
    contacts.set(v,{target:v,point,at,remaining:body.hp,label,color,fear,control:label,pulse:loss})
    if(!fear)continue
    if(v.hero)heroes++
    body.recall=0
    // Camp and river actors do not use the lane or hero flee pass.
    if(!v.hero&&body.kind!=='minion')continue
    const copy=troop||Object.assign(fork(v),point)
    copy.fleeDir=fleeDirection(center,body,plan.direction)
    copy.fearUntil=advanceTime(at,fear)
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
  for(const {target,radial,dreadHit} of units){
    const dread=contacts.get(target)
    if(!dread&&!radial)continue
    let description=dread?.control
    if(radial||dread?.pulse){
      const count=radial?.count??0,loss=(radial?.loss??0)+(dread?.pulse??0)
      const protection=radial?.protection
      const damage=loss&&(!protection||protection==='Shielded'||!count)?'−'+Math.round(loss)+' HP':protection
      const hits=count+(count===1?' hit':' hits')
      const outcome=count?hits+' · '+damage:damage
      const control=dread?.control
      const label=control?control+(count||dread.pulse?' · '+damage:''):outcome
      description=control?control+(count||dread.pulse?' · '+outcome:''):outcome
      const absorbed=(radial?.absorbed||0)+(dreadHit?.absorbed||0)
      const mark={...radial,...dread,label,loss,absorbed,remaining:Math.max(0,target.hp-loss),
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
  if(flash&&(!i.preview||u.common!=='flash'||i.shape!==shape(u.hero,3,'flash')))return
  const plan=burstWindow(g,u,flash)??windowFor(g,u,hidden,flash)
  if(!plan)return
  if(flash)plan.slot=3
  const inFlight=plan.arrows.length
  const projected=predict(g,hidden,plan,flash)
  if(plan.spec===burst)return burstGuide(plan,projected)
  const {units}=projected,{count}=plan
  const contacts=new Map(),trails=[],details=[]
  let landed=0,heroes=0
  for(const {mark} of units){
    if(!mark)continue
    const {target,point,count:hits,loss,protection}=mark
    const outcome=protection||'−'+Math.round(loss)+' HP'
    mark.label=hits?hits+(hits===1?' hit':' hits')+' · '+outcome:outcome
    mark.color=protection==='KO'?'#ffab98':protection?'#b5d9ec':hits===count?'#ffda72':'#97ffea'
    contacts.set(target,mark)
    landed+=hits
    if(!target.hero)continue
    if(hits)heroes++
    details.push(target.hero.name+' · '+mark.label)
    if(Math.hypot(point.x-target.x,point.y-target.y)>.05)trails.push({target,p:point,inside:true})
  }
  if(plan.live&&!contacts.size&&!flash)return
  if(heroes>1&&g.settings.groupAim){
    const main=contacts.get(plan.target)
    if(main&&!main.protection)main.color='#ffda72'
  }
  const airborne=flash&&inFlight===count
  const window=airborne?count+' in flight':'Next '+count+(count===1?' arrow':' arrows')
  const hint=window+' · '+landed+(landed===1?' hit':' hits')+(heroes>1?' · '+heroes+' heroes':'')
  const summary=contacts.size===1&&details.length&&landed?window:hint
  if(flash&&inFlight&&!airborne)details.unshift(inFlight+' in flight · '+(count-inFlight)+' after Flash')
  return {plan,contacts,trails,hint,description:[summary,...details].join(' · ')}
}
