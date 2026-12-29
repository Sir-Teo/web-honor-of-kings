import {strikeDash} from './strike-motion.js'
import {sweepTargetPoint} from './sweep-assist.js'
import {tickRate,impactCountdown} from './match-clock.js'
import {maxStrideSpeed,projectileStride,strideSamples} from './stride.js'
import {marchPreview} from './march-preview.js'
import {dashStrips} from './dash-danger.js'
import {coversStrike} from './strike-shapes.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {dist,shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

function contact(g,v,frames,points,hit,point,preceding){
  const hits=preceding?preceding(g,v,frames,points,hit):[]
  const guard=v.teleportGuards||g.practice?.guard.has(v)
  hits.push(hit)
  if(guard)for(const h of hits)h.power=0
  const events=v.hero?projectSequence(g,v,hits):farmHits(g,v,hits)
  const event=events.find(e=>e.hit===hit)
  if(event?.blocked==='Recall'||!event&&events.at(-1)?.hp===0)return
  const at=hit.at
  const prior=event===events.at(-1)?events.at(-2):events.at(-1)
  let result=event?.blocked,remaining=event?.hp??prior?.hp??v.hp,absorbed=0
  if(!result){
    if(guard)result='Guarded'
    else if(!event||!hit.magic&&v.immune>at)result='Immune'
    else{
      absorbed=Math.min(shieldTotal(v,g.time),Math.max(0,event.damage-event.hpLoss))
      if(!remaining){
        if(v.hero&&curtainReady(v,at)){remaining=1;result='Destiny'}
        else result=v.hero&&sanctuaryReady(v,at)?'Revive':'KO'
      }else if(!event.hpLoss)result='Shielded'
    }
  }
  const controlled=!!hit.stun&&remaining>0&&(!hit.requiresContact||!!event&&!guard)&&
    !(v.indomitable>at||v.invulnerable>at||event?.blocked||event?.controlImmune||event?.cleansed)
  const stun=controlled&&!!hit.sling,launch=controlled&&!stun
  const slow=hit.slow&&remaining>0&&event&&!event.blocked&&!event.controlImmune&&!(v.indomitable>at)
    ?Math.round(hit.slow*100):0
  const outcome=result||'−'+Math.round(event.hpLoss)+' HP'
  const label=launch?'Launch · '+outcome:stun?'Stun · '+outcome:outcome
  const color=result==='KO'?'#ffab98':controlled?'#ffda72':result?'#b5d9ec':'#9ffff7'
  const blocked=event?.blocked??(hit.requiresContact&&!event?'Immune':undefined)
  return {target:v,point,at,launch,stun,slow,label,color,remaining,absorbed,blocked}
}

function readout(g,contacts,priority){
  const all=[...contacts.values()].sort((a,b)=>a.at-b.at)
  const heroes=all.filter(b=>b.target.hero)
  const focus=contacts.get(priority)??heroes.find(b=>!b.blocked)??heroes[0]??all[0]
  if(!focus)return {hint:'Dash only',description:'Dash only · No visible contact'}
  if(priority===focus.target)for(const b of heroes){
    if(b!==focus&&b.launch)b.color='#9ffff7'
  }
  const extra=heroes.filter(b=>b!==focus&&!b.blocked).length
  const timing=focus.blocked||(focus.launch?'Launch in ':focus.stun?'Stun in ':'Hit in ')+impactCountdown(focus.at,g.time)
  const hint=timing+(extra?' · +'+extra+(extra===1?' hero':' heroes'):'')
  const details=(focus.target.hero?heroes:[focus,...heroes]).map(b=>{
    const v=b.target
    return (v.hero?.name??(v.kind==='minion'?'Minion':v.boss?'Boss':'Monster'))+' · '+b.label+(b.slow?' · Slow '+b.slow+'%':'')
  })
  return {hint,description:[hint,...details].join(' · ')}
}

// For every visible target, test the position just before each sweep.
// A unit can step into the rear of the box on its last stationary tick.
export function* sweepTargets(g,hidden,origin,reach,ticks,seen){
  const u=g.player
  const radius=reach+maxStrideSpeed*ticks/tickRate
  const targets=g.units.filter(v=>v.hp&&v.team!==u.team&&!v.retired&&!v.returning&&!seen?.has(v)&&
    v.kind!=='base'&&v.kind!=='tower'&&!hidden.has(v)&&(dist(v,origin)<=radius||strikeDash(v)))
  const steps=Array.from({length:ticks},(_,j)=>({n:j+1}))
  const troops=targets.filter(v=>v.kind==='minion'&&v.lane!=null&&v.speed)
  const paths=new Map()
  if(troops.length){
    const scene=marchPreview(g,troops,u.team,ticks-1)
    for(const v of troops)paths.set(v,[])
    for(let n=1;n<=ticks;n++){
      if(n>1)scene.step(n-1)
      for(const [v,path] of paths){
        const p=scene.copies.get(v)??v
        path[n]={x:p.x,y:p.y}
      }
    }
  }
  for(const v of targets){
    const track=!paths.has(v)&&g.settings.leadAim&&projectileStride(g,u,v)
    const points=paths.get(v)??(track?[null,...strideSamples(v,track,steps)]:null)
    yield {v,points,track}
  }
}

export function sweepGuide(g,hidden,{plan,frames,dash,origin,reach,hitAt,preceding}){
  const {player:u,input:i}=g,ticks=frames.at(-1).n
  const contacts=new Map(),trails=[],dodges=[],misses=[]
  for(const {v,points,track} of sweepTargets(g,hidden,origin,reach,ticks,dash.seen)){
    const moving=strikeDash(v)
    let miss,dodge=false
    for(const frame of frames){
      if(!frame)continue
      const {area,n,at}=frame
      const point=moving||v.halberd?sweepTargetPoint(g,u,v,at,area):points?.[n]??v
      if(!point){
        if(area&&coversStrike(area,area.origin,area.v,v.halberd.from??v))dodge=true
        continue
      }
      const hit=hitAt(u,v,frame,point,dash)
      if(!hit){
        if((track||moving)&&!miss&&coversStrike(area,area.origin,area.v,v))miss=point
        continue
      }
      const b=contact(g,v,frames,points,hit,point,preceding)
      if(b)contacts.set(v,b)
      break
    }
    const p=contacts.get(v)?.point
    if(moving){
      if(p&&dist(p,v)>1e-8){
        contacts.get(v).position=p
        trails.push({target:v,p,inside:true})
      }else if(!p&&miss&&dist(miss,v)>1e-8){
        const path={target:v,p:miss,inside:false}
        trails.push(path)
        misses.push(path)
      }
    }else if(v.halberd){
      if(!p&&dodge)dodges.push(v)
      if(p&&p!==v)trails.push({target:v,p,inside:true})
    }else if(track&&(p||miss))trails.push({target:v,p:p??miss,inside:!!p})
  }
  if(!plan&&!contacts.size&&!dodges.length&&!misses.length)return
  const text=readout(g,contacts,plan?.target??i.castTarget)
  if(dodges.length){
    const label=dodges[0].hero.name+' dodges'
    text.hint=contacts.size?text.hint+' · '+label:label
    text.description=label+' · '+text.description
  }else if([...contacts.values()].some(b=>b.target.halberd&&b.point!==b.target)){
    text.hint+=' · Landing'
    text.description+=' · Landing'
  }
  if(misses.length){
    const label=misses[0].target.hero.name+' dashes clear'
    if(!contacts.size)text.hint=label
    text.description+=' · '+label
  }
  if([...contacts.values()].some(b=>b.position))text.description+=' · Dash path'
  return {plan,frames,contacts,trails,dodges,misses,...text}
}

// During a wall slide the sweep may turn several times. Draw each
// contiguous strip once, retaining the short rear and front overhangs.
export function drawSweep(ctx,screen,s,aspect,{plan,frames},drawAim){
  if(!plan)return
  for(const {origin,v,lo,hi,width} of dashStrips(frames.filter(Boolean).map(f=>f.area))){
    ctx.save()
    ctx.translate(...screen(origin))
    ctx.scale(s,s*aspect)
    ctx.rotate(Math.atan2(v.y,v.x))
    ctx.fillStyle='#36cfff24'
    ctx.fillRect(lo,-width,hi-lo,width*2)
    ctx.strokeStyle='#87efff'
    ctx.lineWidth=1.5/s
    ctx.strokeRect(lo,-width,hi-lo,width*2)
    ctx.restore()
  }
  const {origin,to=plan.dash.to}=plan
  if(plan.path?.sweep){
    const {sweep,v}=plan.path
    drawAim(ctx,screen(origin),s,aspect,{...plan.spec,sweep,landing:to},v,origin)
    return
  }
  const reach=dist(origin,to)
  if(reach>.1)drawAim(ctx,screen(origin),s,aspect,{kind:'dash',reach},{x:(to.x-origin.x)/reach,y:(to.y-origin.y)/reach},origin)
  drawAim(ctx,screen(to),s,aspect,{kind:'impact',reach:1.2},null,to)
}
