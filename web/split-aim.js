import {skillCost} from './skill-mana.js'
import {skillDelay} from './skill-buffer.js'
import {shape,skillLockChange} from './aim.js'
import {slingPreview} from './sling-aim.js'
import {strikeBefore} from './gao-aim.js'
import {gaoOrigin} from './dash.js'
import {splitFields,splitHero,shadowDamage} from './gao.js'
import {splitStart,splitRadius} from './gao-motion.js'
import {shadowLaunch,shadowArrival} from './double-motion.js'
import {advanceTime,tickRate,impactTime,impactCountdown} from './match-clock.js'
import {sweepTargets} from './sweep-aim.js'
import {slingExpiry,slingMark} from './contact-control.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {dist,shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'
import {shroudGuardEnd} from './wukong.js'
import {targetable} from './targeting.js'

function splitPlan(g){
  const {player:u,input:i,time:t}=g
  const spec=shape(u.hero,0)
  const held=i.preview&&i.shape===spec
  const q=!i.preview&&i.bufferedSkill?.i===0&&i.bufferedSkill
  if(held||q){
    if(!u.ranks[0]||u.cd[0]>t||u.mana<skillCost(u,0)||u.recall||u.teleport)return
    const delay=skillDelay(g,0)
    if(delay&&(!delay.queue||!delay.ticks))return
    const wait=(delay?.ticks??0)/tickRate,cast=advanceTime(t,wait)
    if(q&&(q.life!==u.life||q.until+1e-8<cast||skillLockChange(g,q)))return
    const center=gaoOrigin(g,u,0,wait)
    const power=shadowDamage(u.ranks[0]-1,u.bonus?.attack||0,0)
    const {field,shadow}=splitFields(center,cast,power,i.preview||q?.aim||u.face)
    return {slot:0,spec,center,held,queued:!!q,field,shadow,open:cast+splitStart,choose:shadow.select}
  }
  if(i.preview||i.aiming||i.bufferedSkill)return
  const job=g.queue.findLast(j=>j.u===u&&j.life===u.life&&j.fn.field?.kind==='shadow')
  const cut=g.queue.findLast(j=>j.u===u&&j.life===u.life&&j.fn.field?.kind==='split')
  const shadow=job?.fn.field,field=shadow?.field??cut?.fn.field
  if(field)return {slot:0,spec,center:field.center,field,shadow,open:cut?.fn.field===field?cut.at:Infinity,choose:job?.at}
}

function resolve(g,plan,entry,until){
  const {player:u}=g,{v,cut,follow,prior,dagger}=entry
  const {field}=plan,guard=v.teleportGuards||g.practice?.guard.has(v)
  // Expiring marks, flying daggers and the landing sweep all run
  // before queued cuts on the same tick. A new dagger replaces a
  // previous mark only after a successful contact.
  const lands=dagger&&dagger.at<=until&&!guard&&
    !(v.immune>dagger.at||v.invulnerable>dagger.at||v.shroud>dagger.at)
  const mark=slingExpiry(g,u,v,lands?dagger.at:until)
  const hits=mark?[mark]:[]
  if(dagger&&dagger.at<=until&&!guard)hits.push({...dagger})
  if(prior&&prior.at<=until&&!guard)hits.push({...prior})
  for(const at of [cut,follow]){
    if(!at||at>until)continue
    hits.push({u,at,slot:0,power:guard?0:field.power,source:field,spell:true,requiresContact:true,
      attackPoint:plan.held||plan.queued?plan.center:u})
  }
  hits.sort((a,b)=>a.at-b.at)
  let fresh=false,spent=false,shroud=v.shroud,guardEnd=v.invulnerable
  for(const hit of hits){
    hit.stun=false
    if(hit===mark||v.immune>hit.at||guardEnd>hit.at)continue
    if(shroud>hit.at){
      shroud=0
      guardEnd=shroudGuardEnd(hit.at)
      continue
    }
    // A second dagger replaces the old mark without triggering it.
    if(hit.slot===1){fresh=true;spent=false;continue}
    hit.stun=!spent&&(fresh||!!slingMark(u,v,hit.at))
    if(hit.stun)spent=true
  }
  const events=v.hero?projectSequence(g,v,hits):farmHits(g,v,hits)
  let remaining=v.hp,loss=0,count=0,absorbed=0,blocked,stun=false,result,at
  for(const e of events){
    const hit=e.hit
    if(e.blocked==='Recall')return {remaining:0}
    if(hit.source===field){
      if(e.blocked)blocked??=e.blocked
      else if(!guard){
        count++
        at??=hit.at
        loss+=e.hpLoss
        if(hit.stun&&!e.controlImmune&&!e.cleansed&&e.hp)stun=true
      }
    }
    if(e.hp==null)continue
    remaining=e.hp
    absorbed+=e.damage-e.hpLoss
    if(!remaining){
      if(!count&&hit.source!==field)return {remaining:v.hero&&curtainReady(v,hit.at)?1:0}
      if(v.hero&&curtainReady(v,hit.at)){remaining=1;result='Destiny'}
      else result=v.hero&&sanctuaryReady(v,hit.at)?'Revive':'KO'
      break
    }
  }
  if(!cut&&!follow)return {remaining}
  if(!count)result=guard?'Guarded':blocked||'Immune'
  else if(!result&&!loss)result='Shielded'
  const shadow=!!follow&&(!cut||at===follow)
  const label=(count===2?'×2 · ':shadow?'Shadow · ':'')+(result||'−'+Math.round(loss)+' HP')
  const color=result==='KO'?'#ffab98':follow||stun?'#ffda72':result?'#b5d9ec':'#9ffff7'
  return {target:v,remaining,loss,count,at:at??cut??follow,shadow,stun,label,color,absorbed:Math.min(absorbed,shieldTotal(v,g.time))}
}

export function splitGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==153||!u.hp||u.retired||g.botPlayer||g.replay||g.winner!=null||i.cancel||i.castError)return
  const plan=splitPlan(g)
  if(!plan)return
  const {field,shadow,open,center,choose}=plan
  const tick=n=>advanceTime(t,n/tickRate)
  const last=Math.max(1,Math.ceil((Math.max(field.until,shadow?.until??0)-t)*tickRate))
  const units=new Map()
  // Include the chase after selection in the existing lead samples.
  for(const entry of sweepTargets(g,hidden,center,splitRadius,last+Math.ceil(.35*tickRate)))units.set(entry.v,entry)
  const prior=strikeBefore(g,(v,at)=>units.get(v)?.points?.[Math.round((at-t)*tickRate)]??v)
  if(prior)for(const entry of units.values())
    entry.prior=prior(entry.v,Infinity)
  if(g.daggers.length){
    const sling=slingPreview(g,null,v=>hidden.has(v),{committed:true})
    for(const {target,at,power,attackPoint} of sling?.contacts??[]){
      const entry=units.get(target)
      if(entry)entry.dagger={u,at,power,attackPoint,slot:1,spell:true,requiresContact:true}
    }
  }
  // Once selected the shadow follows that life outside the original
  // circle. Never use a hidden lock to reveal another target.
  let focus=shadow?.target,chosen=!!focus,random=false
  if(focus&&!hidden.has(focus)&&focus.life===shadow.life&&focus.hp){
    const entry=units.get(focus)??{v:focus}
    const at=shadowArrival(t,shadow.flight,focus,entry.points)
    if(Number.isFinite(at)&&targetable(focus,at,shadow.life)){
      entry.follow=at
      units.set(focus,entry)
    }
  }
  for(let n=1;n<=last;n++){
    const at=tick(n)
    const canChoose=!chosen&&shadow&&at+1e-8>=choose&&at+1e-8<shadow.until
    const list=[]
    for(const entry of units.values()){
      const {v,points}=entry,p=points?.[n]??v
      if(!targetable(v,at)||dist(center,p)>splitRadius+1e-8)continue
      if(!entry.cut&&!field.seen.has(v)&&at+1e-8>=open&&at+1e-8<field.until){
        entry.cut=at
        entry.point=p
      }
      if(canChoose){
        entry.hp=resolve(g,plan,entry,at).remaining
        if(entry.hp>0)list.push(v)
      }
    }
    // Retry on the next tick if nobody has entered yet. Combat alone
    // gets to sample a random minion when several are still alive.
    if(!list.length)continue
    chosen=true
    focus=splitHero(list,v=>units.get(v).hp)??(list.length===1?list[0]:null)
    if(!focus){random=true;continue}
    const start=shadow.select!=null&&at===impactTime(t,choose-t)?shadow.select:at
    const entry=units.get(focus)
    const hit=shadowArrival(t,shadowLaunch(center,shadow.face,start),focus,entry.points,n)
    if(Number.isFinite(hit))entry.follow=hit
  }
  const contacts=new Map(),trails=[]
  for(const entry of units.values()){
    const {v,cut,follow,track,point}=entry
    if(!cut&&!follow)continue
    const contact=resolve(g,plan,entry,follow??cut)
    if(!contact.target)continue
    contacts.set(v,contact)
    if(track&&point)trails.push({target:v,p:point,inside:true})
  }
  if(!contacts.size&&!plan.held&&!plan.queued)return
  const first=contacts.get(focus)??contacts.values().next().value
  const hint=random?'Random shadow':!first?'No visible contact':
    !first.count?first.label:(first.stun?'Stun in ':first.shadow?'Shadow in ':'Hit in ')+impactCountdown(first.at,t)
  const detail=first?.target.hero?' · '+first.target.hero.name+(hint===first.label?'':' · '+first.label):''
  return {plan,contacts,trails,hint,description:hint+detail}
}
