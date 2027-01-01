import {skillCost} from './skill-mana.js'
import {dashRelease,dashGuide,queuedHeading,tapTempest} from './dash.js'
import {shape} from './aim.js'
import {tempestPlan} from './tempest-contacts.js'
import {tempestSteps} from './kaizer-motion.js'
import {halberdPoint,halberdPosition} from './lu-bu.js'
import {dashStrips} from './dash-danger.js'
import {tempestDamage,isolatedMultiplier,armorBonus} from './kaizer.js'
import {skillDelay} from './skill-buffer.js'
import {advanceTime,tickRate,impactCountdown} from './match-clock.js'
import {projectileStride,strideSamples} from './stride.js'
import {strikeDash,strikeDashPoint} from './strike-motion.js'
import {coversStrike} from './strike-shapes.js'
import {enemyDistance} from './targeting.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// Replay at most two contacts against one copy of the target's defenses.
// The first cut can spend a block, break a shield or remove a nearby
// soldier before the next scan checks Kaizer's isolation bonus.
function forecast(g,b,hit){
  const {target:v,hits}=b
  // Practice guard prevents damage but does not stop the launch.
  if(v.teleportGuards||g.practice?.guard.has(v)){
    hit.power=0
    b.protection='Guarded'
  }
  hits.push(hit)
  const events=v.hero?projectSequence(g,v,hits):farmHits(g,v,hits)
  const event=events.find(e=>e.hit===hit)
  if(!event||event.blocked){
    b.blocked??=event?.blocked??'Immune'
    if(event?.blocked==='Recall')b.gone=true
    return
  }
  b.count++
  b.hpLoss+=event.hpLoss
  b.absorbed=Math.min(shieldTotal(v,g.time),b.absorbed+Math.max(0,event.damage-event.hpLoss))
  b.first??=hit.at
  b.remaining=event.hp
  if(!event.hp){
    if(v.hero&&curtainReady(v,hit.at)){
      b.remaining=1
      b.protection='Destiny'
    }else{
      b.gone=true
      b.protection=v.hero&&sanctuaryReady(v,hit.at)?'Revive':'KO'
    }
  }else if(hit.stun&&!event.controlImmune&&!event.cleansed)b.launch=hit.at
}

function readout(g,contacts,target){
  const heroes=[...contacts.values()].filter(b=>b.target.hero)
  const primary=contacts.get(target)
  const focus=primary??heroes.find(b=>b.count)??contacts.values().next().value
  if(!focus)return {hint:'No slash target',description:'No slash target'}
  const others=heroes.filter(b=>b!==focus&&b.count).length
  const extra=others?' · +'+others+(others===1?' hero':' heroes'):''
  const {launch,first,count}=focus
  const timing=launch?'Launch in '+impactCountdown(launch,g.time):
    count?(count===2?'First in ':'Hit in ')+impactCountdown(first,g.time):focus.blocked
  const hint=(count>1?'2 hits · ':'')+timing+extra
  const details=heroes.map(b=>b.target.hero.name+(b.position?' · Dash path · ':' · ')+b.label).join(' · ')
  return {hint,description:details?hint+' · '+details:hint}
}

export function tempestCast(g,hidden){
  const {player:u,input:i,time:t}=g
  const q=!i.preview&&i.bufferedSkill?.i===1&&i.bufferedSkill
  if(u.hero.id!==193||!q&&(!i.preview||i.shape!==shape(u.hero,1)||!i.dashPath)||i.cancel||i.castError||
    !u.hp||g.replay||g.botPlayer||g.winner!=null||u.teleport||u.moonUntil>t||
    !u.ranks[1]||u.mana<skillCost(u,1)||u.cd[1]>t)return
  const delay=skillDelay(g,1)
  if(delay&&(!delay.queue||!delay.ticks))return
  const start=advanceTime(t,(delay?.ticks??0)/tickRate)
  let path=i.dashPath,dir=i.preview,target=i.castTarget
  if(q){
    if(start>q.until+1e-8)return
    const frame=dashRelease(g)
    const aim=queuedHeading(g,q,frame.origin,frame.point)
    if(!aim)return
    target=aim.target
    dir=target&&!q.portrait?tapTempest(g,frame,target,aim.dir):aim.dir
    path=dashGuide(g,u,1,dir,true)
  }
  return {...tempestPlan(g,start,u,dir,path,hidden),target}
}

export function tempestAim(g,hidden){
  const plan=tempestCast(g,hidden)
  if(!plan)return
  const {player:u}=g
  const bonus=(u.bonus?.attack||0)+(plan.armored?armorBonus(u):0)
  const base=tempestDamage(u.ranks[1]-1,bonus)
  const steps=plan.cuts.flat(),bodies=[],contacts=new Map(),trails=[],dodges=[],misses=[]
  for(const target of g.units){
    if(!target.hp||target.team===u.team||target.retired||target.kind==='tower'||target.kind==='base'||
      target.returning||hidden.has(target))continue
    // Both cut scans run after hero movement and before walking.
    // A committed dash affects isolation even with walk lead off.
    const dash=strikeDash(target)
    const track=!dash&&!target.halberd&&g.settings.leadAim&&projectileStride(g,u,target)
    const points=dash?steps.map(f=>strikeDashPoint(g,target,f.at)):track?strideSamples(target,track,steps):null
    bodies.push({target,points,remaining:target.hp,hits:[],count:0,hpLoss:0,absorbed:0})
  }
  let j=0
  const inside=(f,p)=>coversStrike(f,f.origin,f.v,p)
  for(const [cut,frames] of plan.cuts.entries()){
    for(const f of frames){
      const radius=Math.hypot(f.hi,f.width),foes=[]
      for(const b of bodies){
        if(b.gone)continue
        const e=b.target,p=e.halberd?halberdPoint(e,f.at):b.points?.[j]??e
        if(!p){
          if(b.cut!==cut&&inside(f,halberdPosition(e,f.at)))b.dodge=cut
          continue
        }
        if(b.points&&!b.miss&&inside(f,e))b.miss=p
        if(enemyDistance(u,e,f.origin,radius,f.at,p)>=0&&inside(f,p))foes.push(b)
      }
      const power=base*(foes.length===1?isolatedMultiplier:1)
      for(const b of foes){
        if(b.cut===cut||b.protection==='Destiny')continue
        contacts.set(b.target,b)
        const point=b.target.halberd?halberdPoint(b.target,f.at):b.points?.[j]??b.target
        if(b.target.immune>f.at){
          b.blocked??='Immune'
          b.p??=point
          continue
        }
        if(!b.count)b.p=point
        if(b.target.halberd&&point!==b.target)b.landing=point
        b.cut=cut
        forecast(g,b,{u,at:f.at,slot:1,power,spell:true,stun:cut===1,attackPoint:f.point})
      }
      j++
    }
  }
  for(const b of bodies){
    const {target,p,points,miss,count,hpLoss,protection}=b
    if(points&&(p||miss))trails.push({target,p:p??miss,inside:!!p})
    if(!p){
      if(miss&&strikeDash(target))misses.push({target,p:miss})
      if(b.dodge!=null)dodges.push(target)
      continue
    }
    if(strikeDash(target)&&p!==target)b.position=p
    if(b.landing)trails.push({target,p:b.landing,inside:true})
    const name=count===2?'2 hits':b.launch?'Launch':b.cut===1?'Finisher':'Slash'
    const outcome=protection||(hpLoss?'−'+Math.round(hpLoss)+' HP':'Shielded')
    b.label=count?(b.landing?'Landing · ':'')+name+' · '+outcome:b.blocked
    b.color=protection==='KO'?'#ffab98':!count||protection?'#b5d9ec':b.launch?'#ffda72':'#9ffff7'
  }
  const text=readout(g,contacts,plan.target)
  for(const {target} of misses)text.description+=' · '+target.hero.name+' dashes clear'
  for(const target of dodges){
    const dodge=target.hero.name+' dodges'
    if(!contacts.size)text.hint=text.description=dodge
    else text.description+=' · '+dodge
  }
  const {stop,dash}=plan
  if(stop&&stop.at<dash.end){
    const warning=stop.target.hero.name+' interrupts dash'
    text.hint=contacts.size?'Dash interrupted · '+text.hint:warning
    text.description=contacts.size?warning+' · '+text.description:warning
  }
  return {...plan,contacts,trails,dodges,misses,...text}
}

// Keep the solid slash and dashed launch distinct even when both
// cover the same ground. The arrows trace the actual two landings.
export function drawTempest(ctx,screen,s,aspect,plan,drawAim){
  for(const [i,frames] of plan.cuts.entries()){
    for(const {origin,v,lo,hi,width} of dashStrips(frames)){
      ctx.save()
      ctx.translate(...screen(origin))
      ctx.scale(s,s*aspect)
      ctx.rotate(Math.atan2(v.y,v.x))
      ctx.fillStyle=i?'#ffc8371b':'#36cfff30'
      ctx.fillRect(lo,-width,hi-lo,width*2)
      if(i)ctx.setLineDash([6/s,3/s])
      ctx.strokeStyle=i?'#ffda72':'#87efff'
      ctx.lineWidth=1.7/s
      ctx.strokeRect(lo,-width,hi-lo,width*2)
      ctx.restore()
    }
  }
  const {from,mid,start}=plan.dash
  const to=plan.stop?.point??plan.dash.to
  const path=plan.stop&&plan.stop.at<=start+tempestSteps[1].at?[[from,to]]:[[from,mid],[mid,to]]
  for(const [start,end] of path){
    const x=end.x-start.x,y=end.y-start.y,reach=Math.hypot(x,y)
    if(reach>.1)drawAim(ctx,screen(start),s,aspect,{kind:'dash',reach},{x:x/reach,y:y/reach},start)
  }
  drawAim(ctx,screen(to),s,aspect,{kind:'impact',reach:.55},null,to)
}
