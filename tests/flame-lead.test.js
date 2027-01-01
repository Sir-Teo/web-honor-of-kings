import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {shape} from '../web/aim.js'
import {flamePreview} from '../web/flame-preview.js'
import {requestSkill,cancelCastRequest} from '../web/skill-buffer.js'
import {flameMotion,markFlamePaths} from '../web/flame-motion.js'
import {barrageAim} from '../web/barrage-contacts.js'
import {cinderAim,cinderFrames,cinderHits} from '../web/cinder-contacts.js'
import {barrageForecast,cinderForecast,brillianceForecast} from '../web/shot-forecast.js'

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

test('Barrage follows a walking blocker until defeat and respects Destiny on a lethal hit',()=>{
  for(const save of [false,true]){
    const {g,u,a,step,trace,fire}=scene(0)
    const front=g.makeHero(hero(166),1,1)
    Object.assign(front,{x:u.x+2,y:u.y,hp:1,max:5000,revealed:20})
    if(save)front.weapons=new Set([1127])
    g.units.push(front)
    g.heroes.push(front)
    Object.assign(a,{x:u.x+9,hp:5000,max:5000})
    g.bot=(e,dt)=>{if(e===front)g.walk(e,east,dt)}
    step(4)
    const v={...east,distance:9}
    const {contacts,positions}=trace(v).plan
    assert.ok(positions.get(front).x>front.x)
    assert.equal(contacts.get(front).length,save?5:1)
    assert.equal(contacts.get(a)?.length??0,save?0:4)
    if(save){
      // Destiny still stops all five projectiles, but only the hit
      // that triggered it reaches the damage handler.
      const hit=barrageForecast(g,u,front,contacts.get(front))
      assert.equal(hit.count,1)
      assert.equal(hit.protection,'Destiny')
      assert.ok(g.cast(u,0,v))
      step(28)
      assert.equal(a.hp,a.max)
      assert.ok(front.curtainUntil>g.time)
    }else fire(v)
    assert.equal(front.hp,save?1:0)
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
    const queued=view()
    assert.equal(queued.slot,slot)
    assert.equal(queued.origin.y,origin.y)
    assert.ok(distance(queued.aim,v)<1e-8)
    assert.deepEqual(slot?queued.plan.start:queued.plan.contacts,slot?plan.start:plan.contacts)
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

test('queued Angela guides keep tap distance and clear on cancel or expiry',()=>{
  for(const slot of [0,1,2]){
    const {g,u,a}=scene(slot)
    Object.assign(g.settings,{leadAim:false,groupAim:false})
    Object.assign(u,{silence:g.time+.3,ranks:[1,1,1]})
    const view=()=>flamePreview(g,null,()=>false)
    assert.ok(requestSkill(g,slot))
    const q=g.input.bufferedSkill
    assert.equal(view().slot,slot)
    if(!slot)assert.equal(view().aim.distance,distance(u,a))
    if(slot===2)assert.equal(view().plan.contacts.get(a).length,12)
    q.until=g.time+.1
    assert.equal(view(),undefined)
    assert.ok(cancelCastRequest(g,q))
    assert.equal(view(),undefined)
  }
})

function crossing(slot,x,y,lead,wait=0,direction={x:0,y:1},id=193){
  const g=new Match(hero(142),{leadAim:lead,groupAim:false},null,heroes,null,'Standard',null,hero(id))
  const [u,v]=g.heroes
  g.time=20
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:46,y:44,face:east,ranks:[1,1,1],silence:g.time+wait/30})
  Object.assign(v,{x:46+x,y:44+y,revealed:50,hp:10000,max:10000,ranks:[1,1,1]})
  assert.ok(g.cast(v,id===537?0:1,direction))
  g.input.shape=shape(u.hero,slot)
  const view=(aim=east,hidden=()=>false)=>{
    g.input.preview=aim
    const {plan}=flamePreview(g,null,hidden)
    const hits=slot===1&&cinderHits(cinderFrames(g,plan),v,plan)
    const times=(slot===1?hits?.times:plan.contacts.get(v))??[]
    const result=!times.length?{}:slot===1?cinderForecast(g,u,v,hits):
      (slot===2?brillianceForecast:barrageForecast)(g,u,v,times)
    return {times:times.map(tick),stun:!!hits?.stun,loss:result.hpLoss??0,plan}
  }
  function fire(auto=false){
    const aim=auto?g.resolveCast(u,slot).v:east
    const {times,stun,loss,plan}=view(aim)
    g.input.preview=null
    const actual=[],hurt=g.hurt.bind(g)
    let damage=0
    g.hurt=(a,b,...args)=>{
      const hp=b.hp,ok=hurt(a,b,...args)
      if(a===u&&b===v){
        actual.push(tick(g.time))
        damage+=hp-b.hp
      }
      return ok
    }
    assert.ok(requestSkill(g,slot,auto?null:east))
    for(let n=0;n<(slot?110:30)+wait;n++)g.tick(1/30)
    assert.deepEqual(actual,times)
    assert.ok(Math.abs(loss-damage)<1e-6)
    return {aim,count:times.length,stun,plan}
  }
  return {g,u,v,view,fire}
}

test('Angela sweeps and beam pulses follow visible Tempest steps, with either walk lead setting',()=>{
  for(const slot of [0,1,2])for(const lead of [false,true])for(const inside of [false,true]){
    const {u,v,view,fire}=crossing(slot,6,inside?-3.5:0,lead,lead?9:0)
    const before=[u.x,u.y,v.x,v.y,v.hp,v.stun,v.tempestDash]
    assert.deepEqual(view(east,()=>true).times,[])
    assert.deepEqual(view().times,view().times)
    assert.deepEqual([u.x,u.y,v.x,v.y,v.hp,v.stun,v.tempestDash],before)
    const {count,stun}=fire()
    assert.equal(count,inside?[5,6,12][slot]:0)
    assert.equal(stun,slot===1&&inside)
  }
  assert.equal(crossing(2,3,-1.5,false).fire().count,1)
  // One more stride beyond the edge misses the first pulse. The
  // second dash step brings Kaizer into the remaining eleven.
  const shifted=crossing(2,6,-3.5,false)
  shifted.u.y+=.36
  assert.equal(shifted.fire().count,11)
})

test('Barrage and Cinders count a Thunderblaze crossing with walk lead off',()=>{
  for(const slot of [0,1])for(const inside of [false,true]){
    const {view,fire}=crossing(slot,6,inside?-3.5:0,false,0,undefined,537)
    assert.deepEqual(view(east,()=>true).times,[])
    const {count,stun}=fire()
    assert.equal(count,inside?[5,6][slot]:0)
    assert.equal(stun,slot===1&&inside)
  }
})

test('Angela smart taps keep the primary through the second step or acquire a dash crossing into reach',()=>{
  for(const slot of [0,1,2]){
    const {g,u,v,fire}=crossing(slot,6,0,true)
    assert.equal(g.resolveCast(u,slot,east).v.y,0)
    assert.equal(g.resolveCast(u,slot,null,v).v.y,0)
    assert.ok(g.lockHero(v))
    const {count,aim}=fire(true)
    assert.ok(aim.y>0)
    assert.equal(count,[5,6,12][slot])
    for(const id of [193,537]){
      const incoming=crossing(slot,13,1,true,0,{x:-1,y:0},id)
      assert.ok(incoming.g.resolveCast(incoming.u,slot).target===incoming.v)
      assert.ok(incoming.fire(true).count>0)
    }
  }
})

test('only a direct Cinder stun stops the second dash step inside the moving vortex',()=>{
  for(const mode of ['stun','immune','blocked']){
    const {g,v,fire}=crossing(1,3,-1.8,false)
    if(mode==='immune')v.indomitable=25
    const block=mode==='blocked'&&g.add(1,'minion',{x:48.5,y:44},4000,1,1)
    if(block)block.revealed=50
    const {plan,count,stun}=fire()
    assert.ok(plan.first===(block||v))
    assert.equal(stun,mode==='stun')
    if(stun)assert.equal(count,6)
    else assert.ok(count>0&&count<6)
  }
})

test('released Angela guides keep visible dashes while drawing and drop interrupted movement',()=>{
  for(const slot of [0,1,2]){
    const {g,u,v,view}=crossing(slot,6,0,false)
    assert.equal(view().times.length,0)
    assert.ok(g.cast(u,slot,east))
    g.input.preview=null
    g.tick(1/30)
    const live=()=>flamePreview(g,null,()=>false)
    const misses=live()
    assert.ok(misses?.draw)
    if(slot!==2){
      // A distant dash cannot enable the post-cast guide by itself.
      const x=v.x
      v.x=91
      assert.equal(live(),undefined)
      v.x=x
    }
    if(slot===1)assert.ok(!misses.plan.first)
    else assert.ok(!misses.plan.contacts.has(v))
    v.stun=g.time+.2
    const {plan}=live()
    if(slot===1)assert.ok(plan.first===v)
    else assert.equal(plan.contacts.get(v)?.length,slot?12:5)
    for(let n=0;n<110;n++)g.tick(1/30)
    assert.equal(g.practice.combo?.hits,[5,6,12][slot])
  }
})

test('Chaos Cinders holds movement through tick six and then lets a reserved Barrage use its own heading',()=>{
  for(const shift of [0,1.25]){
    const {g,u,step}=scene(1)
    g.bot=()=>{}
    g.time=53
    const start=u.y
    g.input.move={x:0,y:1}
    assert.ok(requestSkill(g,1,east))
    const orb=g.fireballs[0]
    assert.equal(orb.release,53.2)
    assert.equal(u.shotReady,orb.release)
    assert.equal(g.canRecall(u),false)
    step(2)
    u.y+=shift
    const plan=flamePreview(g,null,()=>false)
    assert.equal(plan.origin.y,u.y)
    assert.equal(plan.draw.y,u.y)
    assert.equal(orb.y,start)
    const mana=u.mana
    assert.ok(requestSkill(g,0,{x:0,y:-1,distance:4}))
    assert.ok(g.input.bufferedSkill)
    step(3)
    assert.ok(u.mana>=mana) // Passive regeneration continues during the draw.
    assert.equal(u.cd[0],0)
    assert.ok(orb.drawing)
    step(1)
    assert.equal(u.y,start+shift)
    assert.equal(orb.y,u.y)
    assert.equal(orb.v.x,1)
    assert.equal(orb.launched,true)
    assert.equal(u.shotReady,0)
    assert.equal(g.input.bufferedSkill,null)
    assert.equal(g.fireballs.length,6)
    assert.ok(g.fireballs.slice(1).every(p=>p.axis.y===-1&&p.release===53.4))
    step(1)
    assert.ok(u.y>orb.y)
  }
})

test('control cancels the orb only through the draw, without recalling a Barrage',()=>{
  for(const key of ['silence','stun','moonUntil'])for(const tick of [0,5,6]){
    const {g,u,step}=scene(1)
    g.bot=()=>{}
    assert.ok(g.cast(u,0,east))
    assert.ok(g.cast(u,1,east))
    const orb=g.fireballs.at(-1)
    step(tick)
    u[key]=g.time+1
    step(1)
    assert.equal(g.fireballs.includes(orb),tick===6)
    assert.equal(g.fireballs.filter(p=>p.slot===0).length,5)
    assert.equal(u.shotReady,0)
    if(tick<6){
      assert.equal(u.busy,0)
      assert.equal(u.castMotion,null)
    }
    step(23)
    assert.equal(g.cinders.length,tick===6?1:0)
  }
})

test('a Cinders preview stops at the lethal pulse and respects temporary Destiny protection',()=>{
  for(const save of [false,true]){
    const {g,u,a,step}=scene(1)
    g.bot=()=>{}
    a.hp=64
    if(save)a.weapons=new Set([1127])
    const zone=cinderAim(g,u,east,()=>false)
    const hits=cinderHits(cinderFrames(g,zone),a,zone)
    const forecast=cinderForecast(g,u,a,hits)
    assert.equal(forecast.count,save?2:1)
    assert.ok(forecast.lethal)
    assert.ok(!a.curtainUntil)
    assert.ok(g.cast(u,1,east))
    step(tick(zone.start))
    if(save){
      assert.equal(a.hp,1)
      step(29)
      assert.ok(a.hp>0)
      step(1)
    }
    assert.equal(a.hp,0)
  }
})
