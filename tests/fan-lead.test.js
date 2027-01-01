import assert from 'node:assert/strict'
import test from 'node:test'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {placeTargets} from '../web/practice.js'
import {requestSkill,queuedThrow} from '../web/skill-buffer.js'
import {fanPreview} from '../web/fan-aim.js'
import {fanStep} from '../web/fan-steering.js'
import {fanForecast} from '../web/shot-forecast.js'
import {flashLanding} from '../web/common.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
const tick=t=>Math.round(t*30)

function scene(formation,opponent=166){
  const g=new Match(hero(106),{leadAim:true,portraits:true,flashAim:'smart'},null,heroes,null,'Standard',null,hero(opponent))
  const [u,a]=g.heroes
  u.common='flash'
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  if(formation){
    assert.ok(placeTargets(g,formation,'strafe'))
    step(6)
  }else{
    Object.assign(u,{x:50,y:50,face:east})
    Object.assign(a,{x:56,y:50,revealed:5})
  }
  const aim=()=>g.resolveCast(u,0).v
  const hidden=e=>g.concealed(e,u.team)
  const view=(v=u.fan?null:aim(),catcher=u)=>fanPreview(g,u,v,hidden,catcher)
  const actual=[],hurt=g.hurt.bind(g)
  g.hurt=(src,e,...args)=>{
    const hp=e.hp,result=hurt(src,e,...args)
    if(src===u)actual.push({e,at:tick(g.time),loss:hp-e.hp})
    return result
  }
  function verify(preview,ticks=75){
    const start=actual.length
    step(ticks)
    assert.ok(!u.fan)
    for(const e of g.units){
      const hits=actual.slice(start).filter(h=>h.e===e)
      const entry=preview.contacts.get(e)
      assert.deepEqual(hits.map(h=>h.at),entry?.hits.filter(h=>!h.blocked).map(h=>tick(h.at))??[])
      if(!hits.length)continue
      if(e.hero)assert.equal(Math.round(hits.reduce((n,h)=>n+h.loss,0)),Math.round(entry.loss??0))
      else assert.deepEqual(hits.map(h=>Math.round(h.loss)),entry.hits.map(h=>Math.round(h.power)))
    }
  }
  function predict(...args){
    const preview=view(...args)
    for(const [e,entry] of preview.contacts)if(e.hero)entry.loss=fanForecast(g,e,entry).hpLoss
    return preview
  }
  function fire(v){
    const preview=predict(v)
    assert.ok(g.cast(u,0,v))
    verify(preview)
  }
  return {g,u,a,step,aim,view,hidden,predict,actual,fire,verify}
}

test('a queued fan keeps its predicted outward and return ticks through release',()=>{
  for(const moving of [false,true]){
    const {g,u,a,aim,predict,verify}=scene(moving?'solo':undefined)
    if(!moving)g.bot=g.defend=()=>{}
    g.settings.leadAim=moving
    u.silence=g.time+.4
    const v=moving?aim():east
    const preview=predict(v)
    assert.ok(preview.contacts.has(a))
    if(!moving)assert.equal(preview.contacts.get(a).hits.length,2)
    assert.ok(requestSkill(g,0,v))
    assert.ok(g.input.bufferedSkill)
    verify(preview)
  }
})

test('a fan tap leads a visible strafe, keeping portrait and drag aim exact',()=>{
  const {g,u,a,aim,view,fire}=scene('solo')
  g.settings.leadAim=false
  const direct=aim()
  assert.equal(view().contacts.get(a).hits.length,2)
  assert.deepEqual(view().trails,[])
  g.settings.leadAim=true
  const v=aim()
  assert.ok(dist(v,direct)>.1)
  assert.equal(view(direct).contacts.size,0)
  assert.equal(view(direct).trails[0].inside,false)
  assert.equal(view(v).trails[0].inside,true)
  assert.ok(g.lockHero(a))
  assert.deepEqual(aim(),v)
  assert.deepEqual(g.resolveCast(u,0,direct).v,direct)
  assert.ok(dist(g.resolveCast(u,0,null,a).v,direct)<1e-8)
  fire()
})

test('the live guide removes each hit once and never changes the fan or match',()=>{
  const {g,u,a,step,view,actual}=scene('solo')
  const start=tick(g.time)
  assert.ok(g.cast(u,0))
  const state=()=>[g.seed,g.time,g.fx.length,u.mana,a.hp,a.x,a.y,u.fan.x,u.fan.y,
    u.fan.left,u.fan.hits,u.fan.seen.size,a.observed?.at]
  for(let n=0;n<58;n++){
    const before=state()
    const guide=view(),entry=guide.contacts.get(a)
    assert.deepEqual(state(),before)
    assert.deepEqual(entry?.hits.map(h=>tick(h.at)-start)??[],[20,35].filter(t=>t>n))
    assert.equal(guide.trails.length,n<35?1:0)
    step()
  }
  assert.ok(!u.fan)
  assert.deepEqual(actual.map(h=>[h.at-start,Math.round(h.loss)]),[[20,635],[35,508]])
})

test('group aim keeps both passes on the selected runner and shares falloff across heroes',()=>{
  const {g,u,view,fire}=scene('pair')
  const target=g.resolveCast(u,0).target
  assert.equal(view().contacts.size,1)
  g.settings.groupAim=true
  const group=view()
  assert.equal(group.contacts.size,2)
  assert.deepEqual(group.contacts.get(target).hits.map(h=>h.power),[508,381])
  assert.equal(group.trails.length,2)
  assert.ok(g.lockHero(target))
  assert.equal(view().contacts.size,1)
  g.lockHero(null)
  assert.equal(view().contacts.size,2)
  fire()
})

test('a sudden reversal invalidates the old return and hiding a runner clears the path',()=>{
  const {g,u,a,view,step}=scene('line')
  assert.ok(g.cast(u,0))
  step(15)
  assert.equal(view().contacts.get(a).hits[0].back,true)
  step(18)
  assert.ok(!view().contacts.has(a))
  a.hiddenUntil=g.time+1
  assert.ok(!view().trails.some(t=>t.target===a))
  step()
  a.hiddenUntil=0
  assert.ok(!view().motion?.paths.get(a)?.points)
})

test('fan sweeps match real contacts and damage across ranges and headings',()=>{
  const passes=new Set()
  for(const y of [50,44])for(const d of [1,4,6,8,10])for(let i=0;i<12;i++){
    const {g,a,view,fire,step}=scene()
    const angle=i*Math.PI/6,v={x:Math.cos(angle),y:Math.sin(angle)}
    Object.assign(a,{x:50+d,y})
    const drag=y===44?east:undefined
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===a)g.walk(e,v,dt)}
    step(4)
    const entry=view(drag).contacts.get(a)
    passes.add(entry?.hits.map(h=>h.back?'r':'o').join('')??'')
    fire(drag)
  }
  assert.deepEqual(passes,new Set(['','o','r','or']))
})

test('a crossing soldier can spend power on either sweep, both or neither',()=>{
  for(const [y,times,powers] of [[44,[42],[635,508]],[46,[18,42],[508,381]],
    [47,[16],[508,381]],[50,[],[635,508]]]){
    const {g,a,step,view,fire}=scene()
    const m=g.add(1,'minion',{x:54.8,y:y-.4},5000,0,0)
    m.speed=4
    g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
    step(3)
    const {contacts}=view(east)
    assert.deepEqual(contacts.get(m)?.hits.map(h=>tick(h.at-g.time))??[],times)
    assert.deepEqual(contacts.get(a).hits.map(h=>h.power),powers)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,...args)=>e===m||concealed(e,...args)
    assert.deepEqual(view(east).contacts.get(a).hits.map(h=>h.power),[635,508])
    g.concealed=concealed
    fire(east)
  }
})

test('Smart Flash leads during windup and preserves the launch tick',()=>{
  const {g,u,a,step,view,predict,verify}=scene('solo')
  assert.ok(g.cast(u,0,east))
  step(2)
  const before=u.fan.release
  const v=g.flashAim(u)
  assert.deepEqual(g.flashAim(u,east),east)
  assert.equal(view(null,flashLanding(u,east)).contacts.size,0)
  const plan=predict(null,flashLanding(u,v))
  assert.equal(plan.contacts.get(a).hits.length,2)
  assert.equal(u.fan.dx,1)
  assert.ok(g.useCommon(u))
  assert.equal(u.fan.release,before)
  assert.ok(Math.abs(u.fan.dx-v.x)<1e-8)
  verify(plan)
})

for(const sign of [-1,1]){
  const v={x:sign*Math.sin(.28),y:-Math.cos(.28)}
  test('a sideways step adds a moving return hit after four reaction ticks, side '+sign,()=>{
    const {g,u,a,view,step,hidden,actual}=scene('solo')
    assert.ok(g.cast(u,0,v))
    step(10)
    const preview=view()
    assert.ok(!preview.contacts.get(a)?.hits.some(h=>h.back))
    const plan=fanStep(g,u,hidden,null,null,preview.motion)
    assert.ok(plan?.added.includes(a))
    const from={x:u.x,y:u.y}
    step(4)
    for(let i=0;i<65&&u.fan;i++){
      step()
      const left=plan.d-dist(u,from)
      if(left>0)g.walk(u,plan.v,1/30,left)
    }
    assert.equal(actual.length,sign===1?2:1)
  })

  test('Flash after release changes only the catch path, side '+sign,()=>{
    for(const n of [10,33]){
      const {g,u,a,step,view,predict,verify}=scene('solo')
      assert.ok(g.cast(u,0,v))
      step(n)
      const dir={x:-sign,y:0}
      const old=view(),plan=predict(null,flashLanding(u,dir))
      assert.ok(!old.contacts.get(a)?.hits.some(h=>h.back))
      assert.ok(plan.contacts.get(a)?.hits.some(h=>h.back))
      if(n===10)assert.deepEqual(plan.legs[0],old.legs[0])
      assert.ok(g.useCommon(u,dir))
      verify(plan)
    }
  })
}

test('a runner at the tip can take both hits on the turn tick, but a step farther misses',()=>{
  for(const d of [11.75,11.751]){
    const {g,u,a,view,step,fire}=scene()
    u.x=41.25
    Object.assign(a,{x:u.x+d,y:45})
    g.practice.ai=true
    g.bot=(e,dt)=>{if(e===a)g.walk(e,{x:0,y:1},dt)}
    step(4)
    const {motion,contacts}=view(east)
    assert.ok(motion.paths.get(a).points)
    assert.deepEqual(contacts.get(a)?.hits.map(h=>tick(h.at-g.time))??[],d===11.75?[33,33]:[])
    fire(east)
  }
})

test('only a successful outward hit spends power before a moving return',()=>{
  for(const state of [{shroud:1.15},{invulnerable:1.15},{shield:900,shieldUntil:1.2}]){
    const {a,view,aim,fire}=scene('solo')
    const v=aim()
    Object.assign(a,state)
    const {contacts,trails,motion}=view(v)
    const ret=contacts.get(a).hits.at(-1)
    assert.ok(ret.back)
    assert.equal(ret.power,state.shield?508:635)
    assert.deepEqual(trails[0].p,motion.paths.get(a).points[state.shield?19:34])
    fire(v)
  }
})

test('a close runner crossing the caster can be caught twice without turning backward',()=>{
  const {g,u,a,view,aim,step,fire}=scene()
  Object.assign(a,{x:u.x-Math.SQRT2,y:u.y+Math.SQRT2})
  g.practice.ai=true
  g.bot=(e,dt)=>{if(e===a)g.walk(e,east,dt)}
  step(4)
  const v=aim()
  assert.ok(v.x*(a.x-u.x)+v.y*(a.y-u.y)>0)
  assert.equal(view().contacts.get(a).hits.length,2)
  fire()
})

function dashScene(x=51,y=50){
  const s=scene(null,193),{g,u,a}=s
  g.settings.autoAttack=false
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(u,{x:44,y:50,ranks:[1,1,1],nextShop:100})
  Object.assign(a,{x,y,hp:6000,max:6000,revealed:10,ranks:[1,1,1],nextShop:100})
  assert.ok(g.cast(a,1,{x:0,y:y===50?1:-1}))
  return s
}

test('manual throws stay straight and show only visible Tempest paths on both Lead settings',()=>{
  for(const lead of [true,false])for(const y of [50,54]){
    const {g,u,a,view,fire}=dashScene(51,y)
    g.settings.leadAim=lead
    const before=structuredClone(a.tempestDash)
    const trace=view(east),inside=y===54
    assert.deepEqual(trace.trails.map(t=>[t.target===a,t.inside]),[[true,inside]])
    assert.equal(trace.contacts.get(a)?.hits.length??0,inside?2:0)
    const hidden=fanPreview(g,u,east,()=>true)
    assert.equal(hidden.contacts.size,0)
    assert.deepEqual(hidden.trails,[])
    assert.deepEqual(a.tempestDash,before)
    assert.deepEqual(g.resolveCast(u,0,east).v,east)
    fire(east)
  }
})

test('a tap catches Tempest from the first dash tick through the turn, including a portrait lock',()=>{
  for(const age of [0,6,12,17]){
    const {g,a,aim,view,fire,step}=dashScene()
    step(age)
    assert.ok(g.lockHero(a))
    assert.ok(aim().y>.2)
    assert.equal(view().contacts.get(a).hits.length,2)
    fire()
  }
  const {g,u,a,view,fire}=dashScene(55.5,54)
  assert.equal(g.resolveCast(u,0).target,a)
  assert.deepEqual(view(east).contacts.get(a).hits.map(h=>tick(h.at)),[33,33])
  fire(east)
})

test('a grazing drag can catch only the outward pass, and a queued fan waits for release',()=>{
  const v={x:Math.cos(2*Math.PI/9),y:Math.sin(2*Math.PI/9)}
  const {g,a,view,fire}=dashScene(47.5,54)
  assert.equal(fanForecast(g,a,view(v).contacts.get(a)).pass,'Out')
  fire(v)
  const q=dashScene(47.5,54)
  q.u.silence=q.g.time+.4
  const preview=q.predict(v)
  assert.ok(requestSkill(q.g,0,v))
  assert.ok(q.g.input.bufferedSkill)
  q.verify(preview)
})

test('a lethal tip hit stops a second power loss unless protection keeps the crossing hero alive',()=>{
  for(const state of ['dead','alive','curtain']){
    const {g,u,a,view,fire,step,actual}=dashScene(55.5,54)
    if(state!=='alive')a.hp=30
    if(state==='curtain')a.weapons=new Set([1127])
    const b=g.makeHero(hero(167),1,2)
    Object.assign(b,{x:52,y:50,hp:6000,max:6000,nextShop:100,revealed:10})
    g.heroes.push(b)
    g.units.push(b)
    const {contacts}=view(east)
    assert.equal(contacts.get(a).hits.length,state==='alive'?2:1)
    const [out,back]=contacts.get(b).hits
    assert.equal(back.power,out.power*(state==='alive'?.5:.6))
    if(state==='curtain'){
      assert.equal(fanForecast(g,a,contacts.get(a)).protection,'Destiny')
      assert.equal(a.hp,30)
      assert.ok(!a.curtainReady)
      const loss=fanForecast(g,b,contacts.get(b)).hpLoss
      assert.ok(g.cast(u,0,east))
      step(65)
      assert.ok(a.curtainReady)
      assert.equal(actual.filter(h=>h.e===a).length,1)
      assert.equal(Math.round(actual.filter(h=>h.e===b).reduce((n,h)=>n+h.loss,0)),
        Math.round(loss))
    }else fire(east)
  }
})

test('a close return can finish a hero after Dark Curtain expires',()=>{
  const {g,u,a,view,step,actual}=dashScene(47.5,54)
  Object.assign(a,{hp:30,weapons:new Set([1127])})
  const entry=view(east).contacts.get(a)
  const forecast=fanForecast(g,a,entry)
  assert.equal(forecast.pass,'Both')
  assert.ok(!a.curtainReady)
  assert.ok(g.cast(u,0,east))
  step(65)
  assert.ok(a.curtainReady)
  assert.equal(a.hp,0)
  assert.equal(actual.filter(h=>h.e===a).length,2)
  assert.equal(forecast.lethal,true)
})

function crossing(id,y=50,x=50){
  const s=scene(null,id),{g,u,a}=s
  g.bot=g.defend=()=>{}
  g.settings.autoAttack=false
  g.wave=Infinity
  Object.assign(u,{x:44,y:50,ranks:[1,1,1],nextShop:100})
  Object.assign(a,{x,y,hp:6000,max:6000,revealed:10,ranks:[1,1,1],nextShop:100})
  function start(v={x:0,y:1}){
    if(id===537)assert.ok(g.cast(a,0,v))
    else{
      const d=id===167?4.6:5.5
      const target=g.add(0,'minion',{x:a.x+d*v.x,y:a.y+d*v.y},5000,1,1)
      a[id===166?'charge':'empowered']=g.time+4
      g.attack(a,target)
      assert.ok(a.staffDash||a.chargeDash)
    }
  }
  return {...s,start}
}

test('both passes follow a visible charge, staff lunge or Thunderblaze with either Lead setting',()=>{
  for(const id of [166,167,537])for(const lead of [true,false])for(const y of [46,50]){
    const {g,u,a,view,fire,start}=crossing(id,y)
    g.settings.leadAim=lead
    start()
    const state=()=>[g.seed,a.x,a.y,a.hp,a.shield,u.mana,g.time]
    const before=state(),preview=view(east)
    assert.deepEqual(preview.trails.map(h=>[h.target===a,h.inside]),[[true,y===46]])
    assert.equal(preview.contacts.get(a)?.hits.length??0,y===46?2:0)
    const hidden=fanPreview(g,u,east,e=>e===a)
    assert.ok(!hidden.contacts.size&&!hidden.trails.length)
    assert.deepEqual(state(),before)
    assert.equal(g.resolveCast(u,0,east).v,east)
    fire(east)
  }
})

test('a held or queued fan keeps a drag fixed while smart taps and locks lead both passes',()=>{
  for(const id of [166,167,537])for(const drag of [false,true]){
    const {g,u,a,aim,predict,verify,start}=crossing(id)
    start()
    u.silence=3/30
    if(!drag)assert.ok(g.lockHero(a))
    const v=drag?east:aim(),held=predict(v)
    assert.equal(held.contacts.has(a),!drag)
    if(!drag)assert.ok(v.y>.25)
    assert.ok(requestSkill(g,0,drag?east:null))
    const q=g.input.bufferedSkill
    const pending=predict(queuedThrow(g,0))
    assert.equal(pending.contacts.get(a)?.hits.length??0,drag?0:2)
    assert.ok(q&&q===g.input.bufferedSkill)
    verify(pending)
  }
})

test('a smart fan picks up a late entrant and drops cancelled paths',()=>{
  for(const id of [166,167,537]){
    const {g,u,a,start,fire}=crossing(id,50,57)
    u.face={x:0,y:-1}
    start({x:-1,y:0})
    assert.ok(g.resolveCast(u,0).target===a)
    fire()
    const s=crossing(id)
    s.start()
    s.a.stun=.2
    assert.equal(s.view(east).contacts.get(s.a).hits.length,2)
    s.fire(east)
  }
})

test('a staff lunge started on the outbound leg changes a late return and does not replay the first hit',()=>{
  for(const y of [46,50]){
    const {g,u,a,step,actual,start,predict,verify}=crossing(167,y)
    assert.ok(g.cast(u,0,east))
    step(34)
    assert.equal(actual.length,y===50?1:0)
    start()
    const plan=predict()
    assert.deepEqual(plan.contacts.get(a)?.hits.map(h=>h.back)??[],y===46?[true]:[])
    verify(plan)
  }
})

test('a walking fan follows the caster through the draw and home after the first Breeze hit',()=>{
  for(const wait of [0,8])for(const id of [166,167,537])for(const lead of [false,true]){
    const {g,u,a,start,step,predict,verify,aim}=crossing(id,46)
    u.x=46
    a.x=52
    g.time=17/30
    u.silence=g.time+wait/30
    g.settings.leadAim=lead
    g.input.move={x:0,y:1}
    start()
    const before=[u.x,u.y,a.x,a.y,g.time,g.seed,u.breeze]
    const v=aim(),plan=predict(v)
    assert.deepEqual([u.x,u.y,a.x,a.y,g.time,g.seed,u.breeze],before)
    assert.ok(plan.legs[0].y>u.y+.7)
    assert.ok(plan.legs[1].curve.length)
    if(lead)assert.equal(plan.contacts.get(a)?.hits.length,2)
    assert.ok(requestSkill(g,0))
    if(wait)step(wait)
    assert.ok(Math.abs(u.fan.dy-v.y)<1e-7)
    step(8)
    assert.ok(Math.abs(u.fan.y-plan.legs[0].y)<.02)
    verify(plan)
  }
})

test('manually steering a fan can turn a double hit into an outward pass alone',()=>{
  const {g,u,a,start,predict,verify}=crossing(167,46)
  u.x=46
  a.x=52
  start()
  assert.equal(predict(east).contacts.get(a).hits.length,2)
  g.input.move={x:0,y:1}
  const plan=predict(east)
  assert.deepEqual(plan.contacts.get(a).hits.map(h=>h.back),[false])
  assert.ok(g.cast(u,0,east))
  verify(plan)
})

test('turning after launch changes only the remaining return and never writes into the live fan',()=>{
  for(const direction of [{x:0,y:1},{x:-1,y:0},{x:1,y:0}]){
    const {g,u,a,start,step,predict,verify}=crossing(167,46)
    u.x=46
    a.x=52
    start()
    assert.ok(g.cast(u,0,east))
    step(25)
    assert.ok(u.breeze>g.time)
    g.input.move=direction
    const state=()=>[u.x,u.y,u.fan.x,u.fan.y,u.fan.left,u.fan.hits,u.fan.seen.size,a.hp]
    const before=state()
    const plan=predict()
    assert.deepEqual(state(),before)
    assert.ok(plan.legs.at(-1).curve)
    verify(plan)
  }
})

test('a queued close-range fan keeps the first walk when scoring the return against Shroud',()=>{
  for(const shield of [false,true]){
    const {g,u,a,start,predict,verify,aim,step}=crossing(167,46,49)
    u.x=46
    g.time=17/30
    u.silence=g.time+8/30
    g.input.move={x:0,y:1}
    g.settings.groupAim=false
    start()
    if(shield)a.shroud=g.time+1.7
    else assert.ok(g.lockHero(a))
    const v=aim(),plan=predict(v)
    assert.deepEqual(plan.contacts.get(a).hits.map(h=>!!h.blocked),[shield,false])
    assert.ok(requestSkill(g,0))
    step(8)
    assert.ok(Math.abs(u.fan.dy-v.y)<1e-7)
    verify(plan,100)
  }
})
