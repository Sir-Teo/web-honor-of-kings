import {shape,skillLockChange,burst} from './aim.js'
import {garudaDamage,volleyArrow,advanceArrow,fearDuration} from './garuda.js'
import {volleyPattern,volleyCount,volleyTime,volleyDue,volleyRelease,volleyDirection,forwardArrow,scatterStart} from './garuda-motion.js'
import {advanceTime,tickRate,impactCountdown} from './match-clock.js'
import {recastMode} from './recast.js'
import {shroudGuardEnd} from './wukong.js'
import {skillDelay} from './skill-buffer.js'
import {walkStep} from './ground-steering.js'
import {walkGround} from './ground-motion.js'
import {marchPreview} from './march-preview.js'
import {projectileStride} from './stride.js'
import {travel} from './nav.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

const dt=1/tickRate

// Count one spread in launch order, including arrows already in flight.
// Burst ends this read immediately. Its radial arrows have a different box.
function windowFor(g,u){
  const {time:t,input:i}=g,spec=shape(u.hero,2),q=i.bufferedSkill
  if(i.preview||q){
    if(u.volley||u.teleport||u.recall||!u.ranks[2]||u.cd[2]>t||u.mana<u.hero.cost[2])return
    if(i.preview?i.shape!==spec:q.i!==2||q.life!==u.life||q.until<t||q.follow)return
    const delay=skillDelay(g,2)
    if(delay&&(!delay.queue||!delay.ticks))return
    const start=advanceTime(t,(delay?.ticks??0)*dt)
    let direction=i.preview
    if(!direction){
      const change=skillLockChange(g,q)
      if(change==='lost'||change==='changed'||start>q.until+1e-8)return
      if(q.portrait&&(q.portrait.life!==q.portraitLife||!g.portraitVisible(q.portrait)))return
      direction=q.aim
      if(!direction||q.portrait){
        const target=q.portrait??(q.lock?.target.hero?q.lock.target:g.tapTarget(2,spec,false))
        direction=target?{x:target.x-u.x,y:target.y-u.y}:u.face
      }
    }
    const d=Math.hypot(direction.x,direction.y)
    if(!d)return
    return {spec,slot:2,start,direction:{x:direction.x/d,y:direction.y/d},power:garudaDamage(u,2),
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
  let recast,at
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
    if(!zone)return
    recast=zone.start
    at=advanceTime(zone.at,0)
  }
  const arrows=[]
  for(const p of g.feathers){
    if(p.u===u&&!p.seen&&!p.scatter&&p.life===u.life)arrows.push({...p})
  }
  const first=v?volleyCount-v.left:0
  const extra=v?Math.max(0,volleyDue(recast-v.start)-first):0
  return {spec:burst,slot:2,live:!v,at,recast,start:v?.start??recast,direction:v?.direction,
    power:v?.damage,arrows,first,count:arrows.length+extra}
}

// Resolve on private bodies, in impact order. A defeated blocker no
// longer intercepts the arrows behind it, even on the same tick.
function contact(g,u,body,at,point,power){
  const v=body.target
  const mark=body.mark??={target:v,at,point:{x:body.x,y:body.y},hits:[],count:0,remaining:v.hp,absorbed:0,loss:0}
  if(mark.protection==='Destiny')return
  if(!body.guardEnd&&v.shroud>at&&!(v.invulnerable>at))body.guardEnd=shroudGuardEnd(at)
  if(v.teleportGuards||g.practice?.guard.has(v)){mark.protection='Guarded';return}
  mark.hits.push({u,at,power,magic:true,spell:true,attackPoint:point})
  const events=v.hero?projectSequence(g,v,mark.hits):farmHits(g,v,mark.hits)
  const event=events.at(-1)
  if(!event||event.hit!==mark.hits.at(-1)||event.blocked){
    if(!mark.count)mark.protection??=event?.blocked||'Immune'
    return
  }
  mark.count++
  mark.loss+=event.hpLoss
  mark.absorbed=Math.min(shieldTotal(v,g.time),mark.absorbed+Math.max(0,event.damage-event.hpLoss))
  body.hp=mark.remaining=event.hp
  body.recall=0
  mark.protection=mark.loss?null:'Shielded'
  if(!body.hp){
    if(v.hero&&curtainReady(v,at)){
      // The saved hero still screens the rest of the spread.
      body.hp=mark.remaining=1
      mark.loss--
      mark.protection='Destiny'
    }else if(v.hero&&sanctuaryReady(v,at))mark.protection='Revive'
    else mark.protection='KO'
  }
}

function predict(g,hidden,plan,flash){
  const {player:u,input:i,time:t}=g
  const {start,direction,first,count,arrows,power}=plan
  const end=first+count-arrows.length
  const last=end>first?start+volleyRelease(end-1):t
  const dread=plan.spec===burst
  const ticks=dread?Math.ceil((plan.at-t-1e-8)*tickRate):Math.ceil((last-t+forwardArrow.distance/forwardArrow.speed)*tickRate)+1
  const units=[],troops=[],moving=[]
  for(const target of g.units){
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
  const march=troops.length?marchPreview(g,troops,u.team,ticks):null
  const frame={time:t,units},caster=Object.create(u)
  if(dread&&flash){caster.x=flash.x;caster.y=flash.y}
  let next=first
  for(let n=1;n<=ticks&&(dread||arrows.length||next<end);n++){
    const at=frame.time=advanceTime(t,n*dt)
    if(march&&n>1)march.step(n-1)
    for(const b of units){
      if(b.recall>t&&b.recall<at-1e-8)b.hp=0
      const m=b.kind==='minion'&&march?.copies.get(b.target)
      if(m){b.x=m.x;b.y=m.y}
    }
    // Scheduled Dread runs before projectile contact and movement on a tie.
    if(dread&&n===ticks)break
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
        contact(g,u,b,at,point,p.damage??power)
        const m=b.kind==='minion'&&march?.copies.get(b.target)
        if(m)m.hp=b.hp
      }
      else if(p.left>1e-7)arrows[keep++]=p
    }
    arrows.length=keep
    // The caster can move at boosted speed during the opening animation.
    // Launch and contact both precede this tick's movement pass.
    if(dread){
      if(at>=plan.recast)caster.volley=null
    }else if(!plan.live&&at>=start&&!caster.volley)caster.volley={end:start+volleyTime}
    if(i.move.x||i.move.y)walkGround(caster,i.move,walkStep(g,caster,i.move,at,dt))
    for(const {body,dir,step} of moving)if(body.hp)travel(body,dir,step)
  }
  return {units,center:{x:caster.x,y:caster.y}}
}

function dreadGuide(g,plan,{units,center}){
  const {at}=plan,contacts=new Map(),trails=[],details=[]
  plan.center=center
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
    contacts.set(v,{target:v,point,at,remaining:v.hp,label,color,fear,protection})
    if(!v.hero)continue
    if(fear)heroes++
    details.push(v.hero.name+' · '+label)
  }
  const hint='Dread in '+impactCountdown(at,g.time)+' · '+heroes+(heroes===1?' hero':' heroes')
  return {plan,contacts,trails,hint,description:[hint,...details].join(' · ')}
}

export function volleyGuide(g,hidden,flash){
  const {player:u,input:i}=g
  if(u.hero.id!==110||!u.hp||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const plan=burstWindow(g,u,flash)??windowFor(g,u)
  if(!plan)return
  const projected=predict(g,hidden,plan,flash)
  if(plan.spec===burst)return dreadGuide(g,plan,projected)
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
