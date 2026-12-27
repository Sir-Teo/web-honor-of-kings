import {ramFrames,ramHit,ramPreview} from './lian-po-release.js'
import {tremorPower} from './lian-po.js'
import {tickRate,impactTime,impactCountdown} from './match-clock.js'
import {ramDistance,ramWidth,ramDepth} from './lian-po-timing.js'
import {maxStrideSpeed,projectileStride,strideSamples} from './stride.js'
import {marchPreview} from './march-preview.js'
import {dashStrips} from './dash-danger.js'
import {coversStrike} from './strike-shapes.js'
import {projectSequence} from './team-aid.js'
import {farmHits} from './counter-contacts.js'
import {dist,shieldTotal} from './kits.js'
import {curtainReady} from './weapons.js'
import {sanctuaryReady} from './sanctuary.js'

// A fist or a planted Slam can burn a block before the dash gets there.
// The sweep resolves first on a tie. Price only the Ram's own HP loss.
function preceding(g,v,frames,points,hit){
  const u=g.player,hits=[]
  if(!u.tremor&&!u.magma)return hits
  for(const w of g.warnings){
    if(w.strike?.u!==u||!(w.magma&&w.magma===u.magma||w.tremor&&w.tremor===u.tremor))continue
    const at=impactTime(g.time,w.at-g.time)
    if(at>=hit.at||v.untargetableUntil>at)continue
    const n=Math.round((at-g.time)*tickRate)
    const center=w.tremor?frames[n]?.p??w:w
    const point=points?.[n]??v,gap=dist(point,center)
    if(gap>w.radius)continue
    const power=w.magma?w.strike.power(point):tremorPower(u,v,w.tremor.rank,w.index,gap)
    hits.push({u,at,slot:w.strike.slot,spell:true,power,attackPoint:center,stun:w.strike.stun})
  }
  return hits
}

function contact(g,v,frames,points,hit,point){
  const hits=preceding(g,v,frames,points,hit)
  const guard=v.teleportGuards||g.practice?.guard.has(v)
  hits.push(hit)
  if(guard)for(const h of hits)h.power=0
  const events=v.hero?projectSequence(g,v,hits):farmHits(g,v,hits)
  const event=events.find(e=>e.hit===hit)
  if(event?.blocked==='Recall'||!event&&events.at(-1)?.hp===0)return
  const at=hit.at
  let result=event?.blocked,remaining=event?.hp??v.hp,absorbed=0
  const launch=remaining>0&&!result&&!(v.indomitable>at||v.invulnerable>at||event?.controlImmune||event?.cleansed)
  if(!result){
    if(guard)result='Guarded'
    else if(!event||v.immune>at)result='Immune'
    else{
      absorbed=Math.min(shieldTotal(v,g.time),Math.max(0,event.damage-event.hpLoss))
      if(!remaining){
        if(v.hero&&curtainReady(v,at)){remaining=1;result='Destiny'}
        else result=v.hero&&sanctuaryReady(v,at)?'Revive':'KO'
      }else if(!event.hpLoss)result='Shielded'
    }
  }
  const outcome=result||'−'+Math.round(event.hpLoss)+' HP'
  const label=launch?'Launch · '+outcome:outcome
  const color=result==='KO'?'#ffab98':launch?'#ffda72':result?'#b5d9ec':'#9ffff7'
  return {target:v,point,at,launch,label,color,remaining,absorbed,blocked:event?.blocked}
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
  const timing=focus.blocked||(focus.launch?'Launch in ':'Hit in ')+impactCountdown(focus.at,g.time)
  const hint=timing+(extra?' · +'+extra+(extra===1?' hero':' heroes'):'')
  const details=(focus.target.hero?heroes:[focus,...heroes]).map(b=>{
    const v=b.target
    return (v.hero?.name??(v.kind==='minion'?'Minion':v.boss?'Boss':'Monster'))+' · '+b.label
  })
  return {hint,description:[hint,...details].join(' · ')}
}

// For every visible target, test the position just before each sweep.
// A unit can step into the rear of the box on its last stationary tick.
export function ramGuide(g,hidden){
  const {player:u,input:i,time:t}=g
  if(u.hero.id!==105||g.botPlayer||g.replay||!u.hp||g.winner!=null||i.cancel||i.castError)return
  const plan=ramPreview(g)
  if(!plan&&(!u.sweepDash||u.magma||u.tremor||i.preview||i.aiming||i.bufferedSkill))return
  const dash=plan?.dash??u.sweepDash
  const ticks=Math.ceil((dash.end-t)*tickRate-1e-8)
  const frames=ramFrames(g,ticks,plan)
  if(!frames?.length)return
  const radius=ramDistance+Math.hypot(ramWidth,ramDepth)+maxStrideSpeed*ticks/tickRate
  const targets=g.units.filter(v=>v.hp&&v.team!==u.team&&!v.retired&&!v.returning&&!dash.seen?.has(v)&&
    v.kind!=='base'&&v.kind!=='tower'&&!hidden.has(v)&&dist(v,dash.wave.p)<=radius)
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
  const contacts=new Map(),trails=[]
  for(const v of targets){
    const track=!paths.has(v)&&g.settings.leadAim&&projectileStride(g,u,v)
    const points=paths.get(v)??(track?[null,...strideSamples(v,track,steps)]:null)
    let miss
    for(const frame of frames){
      if(!frame)continue
      const {area,n}=frame,point=points?.[n]??v
      const hit=ramHit(u,v,frame,point,dash)
      if(!hit){
        if(track&&!miss&&coversStrike(area,area.origin,area.v,v))miss=point
        continue
      }
      const b=contact(g,v,frames,points,hit,point)
      if(b)contacts.set(v,b)
      break
    }
    const p=contacts.get(v)?.point
    if(track&&(p||miss))trails.push({target:v,p:p??miss,inside:!!p})
  }
  if(!plan&&!contacts.size)return
  return {plan,frames,contacts,trails,...readout(g,contacts,plan?.target??i.castTarget)}
}

// During a wall slide the sweep may turn several times. Draw each
// contiguous strip once, retaining the short rear and front overhangs.
export function drawRam(ctx,screen,s,aspect,{plan,frames},drawAim){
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
  const {origin,dash:{to}}=plan
  const reach=dist(origin,to)
  if(reach>.1)drawAim(ctx,screen(origin),s,aspect,{kind:'dash',reach},{x:(to.x-origin.x)/reach,y:(to.y-origin.y)/reach},origin)
  drawAim(ctx,screen(to),s,aspect,{kind:'impact',reach:1.2},null,to)
}
