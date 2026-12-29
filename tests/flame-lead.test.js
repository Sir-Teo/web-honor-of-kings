import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {shape} from '../web/aim.js'
import {flamePreview} from '../web/flame-preview.js'
import {requestSkill} from '../web/skill-buffer.js'
import {flameMotion,markFlamePaths} from '../web/flame-motion.js'
import {barrageAim} from '../web/barrage-contacts.js'
import {cinderAim,cinderFrames,cinderHits} from '../web/cinder-contacts.js'
import {barrageForecast,cinderForecast} from '../web/shot-forecast.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0,distance:6}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const tick=t=>Math.round(t*30)

function scene(slot,formation){
  const g=new Match(hero(142),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(166))
  const [u,a]=g.heroes
  if(formation)assert.ok(placeTargets(g,formation,'strafe'))
  else{
    Object.assign(u,{x:49.5,y:50,face:east})
    Object.assign(a,{x:55.5,y:50,revealed:5})
    g.practice.ai=true
  }
  const step=n=>{while(n-->0)g.tick(1/30)}
  const hidden=e=>g.concealed(e,u.team)
  const aim=()=>g.resolveCast(u,slot).v
  function trace(v=aim()){
    const motion=flameMotion(g,u,slot,hidden)
    const plan=(slot?cinderAim:barrageAim)(g,u,v,hidden,motion)
    const predicted=[],positions=new Map(),marks=[]
    for(const e of g.heroes.slice(1)){
      if(hidden(e))continue
      const hits=slot&&cinderHits(cinderFrames(g,plan),e,plan)
      const times=slot?hits?.times:plan.contacts.get(e)
      if(!times)continue
      const hit=slot?cinderForecast(g,u,e,hits):barrageForecast(g,u,e,times)
      if(hits?.position)positions.set(e,hits.position)
      predicted.push([g.heroes.indexOf(e),times.map(tick),Math.round(hit.hpLoss||0)])
    }
    markFlamePaths(motion,u,v,plan.positions??positions,(e,p,inside)=>marks.push({e,p,inside}))
    return {plan,predicted,marks}
  }
  function fire(v,queuedTicks=0){
    const {plan,predicted}=trace(v)
    const actual=[],hurt=g.hurt.bind(g),seen=new Map()
    g.hurt=(src,e,...args)=>{
      const hp=e.hp,result=hurt(src,e,...args)
      if(src===u&&e.hero){
        if(!seen.has(e))seen.set(e,[g.heroes.indexOf(e),[],0])
        const row=seen.get(e)
        row[1].push(tick(g.time))
        row[2]+=hp-e.hp
      }
      return result
    }
    assert.ok(queuedTicks?requestSkill(g,slot,v):g.cast(u,slot,v))
    if(queuedTicks)assert.ok(g.input.bufferedSkill)
    step(28+queuedTicks)
    if(slot){
      const [zone]=g.cinders
      assert.equal(zone.first===plan.first,true)
      assert.equal(zone.start,plan.start)
      assert.ok(distance(zone.origin,plan.origin)<1e-7)
      step(80)
    }
    for(const [id,times,loss] of seen.values())actual.push([id,times,Math.round(loss)])
    assert.deepEqual(actual.sort((a,b)=>a[0]-b[0]),predicted)
    return actual
  }
  return {g,u,a,aim,trace,step,fire}
}

for(const slot of [0,1]){
  const name=hero(142).skills[slot][0]
  test(name+' uses the queue delay for both the first impact and subsequent hits',()=>{
    for(const moving of [false,true]){
      const {g,u,a,aim,step,fire,trace}=scene(slot)
      // Keep a steady visible heading for the entire vortex. A patrol
      // would reverse at the end of its route during the last two pulses.
      g.bot=(e,dt)=>{if(moving&&e===a)g.walk(a,{x:0,y:-1},dt)}
      g.settings.leadAim=moving
      step(6)
      u.silence=g.time+.4
      const v=moving?aim():east
      if(moving)assert.ok(trace(v).marks.some(m=>m.inside))
      assert.ok(fire(v,12).length)
    }
  })

  test(name+' leads a strafe, respects drag, portrait and lock, and distinguishes misses',()=>{
    const {g,u,a,aim,trace,step,fire}=scene(slot,'solo')
    step(6)
    g.settings.groupAim=false
    g.settings.leadAim=false
    const straight={...aim(),distance:distance(u,a)}
    assert.equal(trace(straight).marks.length,0)
    g.settings.leadAim=true
    const v=aim()
    assert.ok(distance(v,straight)>.1)
    assert.equal(trace(straight).marks[0].inside,false)
    assert.deepEqual(trace(straight).predicted,[])
    assert.equal(trace(v).marks[0].inside,true)
    assert.ok(g.lockHero(a))
    assert.deepEqual(aim(),v)
    assert.deepEqual(g.resolveCast(u,slot,straight).v,straight)
    assert.ok(distance(g.resolveCast(u,slot,null,a).v,straight)<1e-8)
    assert.equal(fire()[0][1].length,slot?4:5)
  })

  test(name+' matches live contact times and HP loss on straight walks across the lane',()=>{
    let landed=0
    for(const d of [1,4,7,9])for(let j=0;j<16;j++){
      const {g,u,a,step,fire}=scene(slot)
      Object.assign(a,{x:51.5,y:51})
      Object.assign(u,{x:a.x-d,y:a.y})
      const angle=j*Math.PI/8,v={x:Math.cos(angle),y:Math.sin(angle)}
      g.bot=(e,dt)=>{if(e===a)g.walk(e,v,dt)}
      step(4)
      assert.ok(Math.abs(a.observed.speed-3.85)<1e-7)
      if(fire().length)landed++
    }
    assert.ok(landed>45,'unexpected misses '+landed)
  })

  test(name+' keeps a shallow diagonal covered if the runner stops at release',()=>{
    for(const stop of [true,false]){
      const {g,u,a,step,aim,trace,fire}=scene(slot)
      Object.assign(a,{x:51.5,y:51})
      Object.assign(u,{x:47.5,y:51})
      const v={x:Math.cos(Math.PI/8),y:Math.sin(Math.PI/8)}
      g.bot=(e,dt)=>{if(e===a)g.walk(e,v,dt)}
      step(4)
      const ray=aim()
      const {plan}=trace(ray)
      if(slot)assert.ok(plan.first===a)
      else assert.equal(plan.contacts.get(a).length,5)
      if(stop){
        g.bot=()=>{}
        assert.ok(g.cast(u,slot))
        step(28)
        if(slot)assert.ok(g.cinders[0].first===a)
        else assert.equal(a.burning,5)
      }else fire()
    }
  })

  test(name+' discards stale movement and never follows concealed patrols',()=>{
    const {g,u,a,trace,step}=scene(slot,'solo')
    step(6)
    const snapshot=()=>[g.time,g.seed,g.fx.length,g.queue.length,u.mana,a.x,a.y,a.hp,a.stun,a.burning]
    const before=snapshot(),initial=trace()
    assert.equal(initial.marks.length,1)
    g.practice.patrol.routes.clear()
    assert.deepEqual(trace().predicted,initial.predicted)
    assert.deepEqual(snapshot(),before)
    a.stun=g.time+1
    assert.equal(trace().marks.length,0)
    a.stun=0
    a.hiddenUntil=3
    assert.equal(trace().marks.length,0)
    assert.deepEqual(trace().predicted,[])
    step(1)
    a.hiddenUntil=0
    assert.equal(trace().marks.length,0)
  })
}

test('all five lanes use the first moving hero and preserve repeat damage per opponent',()=>{
  for(const form of ['pair','line','triangle','arc']){
    const {step,fire}=scene(0,form)
    step(6)
    assert.ok(fire().length)
  }
})

test('a crossing soldier takes the orb but cannot stop the barrage',()=>{
  for(const slot of [0,1]){
    const {g,a,step,trace,fire}=scene(slot)
    const m=g.add(1,'minion',{x:54.8,y:47.2},5000,0,0)
    m.speed=4
    g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
    step(3)
    const {plan}=trace(east)
    if(slot){
      assert.ok(plan.first===m)
      assert.ok(trace().plan.first===a)
      const concealed=g.concealed.bind(g)
      g.concealed=(e,...args)=>e===m||concealed(e,...args)
      assert.ok(trace(east).plan.first===a)
      g.concealed=concealed
    }else assert.equal(plan.contacts.get(a).length,5)
    fire(east)
  }
})

test('Group aim finds a clear stun past crossing soldiers on either side of the ray',()=>{
  for(const y of [47,48]){
    const {g,a,step,trace,fire}=scene(1)
    const m=g.add(1,'minion',{x:54.8,y},5000,0,0)
    m.speed=4
    g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
    step(3)
    g.settings.groupAim=false
    assert.ok(trace().plan.first===m)
    g.settings.groupAim=true
    const {plan}=trace()
    assert.ok(plan.first===a)
    assert.equal(Math.sign(plan.v.y),y===47?1:-1)
    fire()
  }
})

test('a shorter stun, a barrier or control immunity changes the moving vortex forecast',()=>{
  for(const status of [{boots:1422},{iceArmor:true},{indomitable:5}]){
    const {g,a,trace,step,fire}=scene(1)
    Object.assign(a,status)
    g.bot=(e,dt)=>{if(e===a)g.walk(e,{x:0,y:1},dt)}
    step(4)
    const {plan}=trace()
    const hits=cinderHits(cinderFrames(g,plan),a,plan)
    assert.equal(hits.stun,!status.indomitable)
    fire()
  }
})

test('queued flame drags and smart taps share the last pre-cast walk, then keep their lanes fixed',()=>{
  for(const slot of [0,1])for(const lead of [false,true])for(const auto of [false,true]){
    const {g,u,a,step}=scene(slot)
    g.settings.leadAim=lead
    g.bot=g.defend=()=>{}
    g.time=20
    g.wave=Infinity
    Object.assign(u,{x:46,y:44,ranks:[1,1,1],silence:20.4})
    Object.assign(a,{x:52,y:44,revealed:50,hp:10000,max:10000})
    g.input.move.y=1
    const {v,aim,range}=g.resolveCast(u,slot,auto?null:east)
    Object.assign(g.input,{shape:shape(u.hero,slot),preview:aim??{...v,distance:range}})
    const view=()=>flamePreview(g,null,()=>false)
    const {origin,plan}=view()
    assert.ok(origin.y>u.y+1)
    assert.equal(u.y,44)
    assert.equal(v.y<0,auto)
    const times=slot?cinderHits(cinderFrames(g,plan),a,plan)?.times:plan.contacts.get(a)
    assert.equal(times?.length??0,auto?slot?6:5:0)
    assert.equal(view().origin.y,origin.y)
    assert.equal(g.fireballs.length,0)
    g.input.preview=null
    assert.ok(requestSkill(g,slot,auto?null:east))
    step(12)
    const draw=g.fireballs[0]
    assert.ok(distance(draw.from,origin)<1e-8)
    assert.ok(distance(draw.axis,v)<1e-8)
    step(3)
    if(lead)assert.ok(distance(view().origin,origin)<1e-8)
    step(111)
    assert.equal(g.practice.combo?.hits??0,times?.length??0)
  }
})
