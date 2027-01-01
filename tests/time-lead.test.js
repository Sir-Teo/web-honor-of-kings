import test from 'node:test'
import assert from 'node:assert/strict'
import {requestSkill} from '../web/skill-buffer.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {shape} from '../web/aim.js'
import {placeTargets} from '../web/practice.js'
import {timeGuide,timeCaption} from '../web/time-guide.js'
import {timePreview} from '../web/sun-bin.js'
import {flashLanding} from '../web/common.js'
import {dist} from '../web/kits.js'

const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0},north={x:0,y:-1}
const tick=t=>Math.round(t*30)
function scene(slot,formation,opponent=166){
  const g=new Match(hero(118),{leadAim:true,groupAim:true,portraits:true},null,heroes,null,'Standard',null,hero(opponent))
  const [u,a]=g.heroes
  const step=(n=1)=>{while(n-->0)g.tick(1/30)}
  if(formation){
    assert.ok(placeTargets(g,formation,'strafe'))
    step(6)
  }else{
    Object.assign(u,{x:45,y:50,face:east})
    Object.assign(a,{x:53,y:50,revealed:10})
    g.practice.ai=true
    g.bot=g.defend=()=>{}
  }
  const aim=(i=slot)=>g.resolveCast(u,i).v
  const hidden=e=>g.concealed(e,u.team)
  const view=(v,i=slot,landing)=>{
    Object.assign(g.input,{shape:shape(u.hero,i),preview:v})
    return timeGuide(g,landing,hidden)
  }
  const hurt=g.hurt.bind(g),actual=[]
  g.hurt=(src,e,...args)=>{
    const hp=e.hp,done=hurt(src,e,...args)
    if(src===u)actual.push({e,at:tick(g.time),loss:hp-e.hp,spell:args.at(-1)})
    return done
  }
  const cast=(v,i=slot)=>{
    g.input.preview=null
    assert.ok(g.cast(u,i,v))
  }
  return {g,u,a,slot,step,aim,hidden,view,actual,cast}
}

function verify(s,v){
  const {g,u,slot,step,aim,view,actual,cast}=s
  const before=view(v||aim()),at=tick(before.at)
  cast(v)
  for(let n=0;g.timeShots.length&&n<36;n++){
    const shot=g.timeShots[0]
    const snapshot=()=>[g.time,g.seed,u.mana,g.fx.length,shot.left,shot.x,shot.y,shot.dx,shot.dy,
      ...g.heroes.flatMap(e=>[e.hp,e.x,e.y,e.shield,e.observed?.at])]
    const state=snapshot()
    const next=view()
    assert.deepEqual(snapshot(),state)
    assert.equal(tick(next.at),at)
    assert.equal(next.target,before.target)
    if(before.center)assert.ok(dist(before.center,next.center)<1e-7)
    else assert.equal(next.center,null)
    assert.deepEqual(next.victims.map(h=>h.hit),before.victims.map(h=>h.hit))
    step()
  }
  assert.equal(tick(g.time),at)
  assert.equal(view(),undefined)
  if(slot)assert.ok(dist(g.timeFields[0],before.center)<1e-7)
  else step(91)
  for(const {target,hit} of before.victims){
    const landed=actual.filter(h=>h.e===target)
    assert.equal(landed[0].at,at)
    if(hit.burst)assert.equal(landed[1].at,at+90)
    assert.ok(Math.abs(landed.reduce((v,h)=>v+h.loss,0)-hit.loss)<1e-6)
    assert.equal(target.silence>g.time,hit.silence)
  }
  if(!before.victims.length)assert.equal(actual.filter(h=>h.e.hero).length,0)
  return before
}

for(const slot of [0,2]){
  const name=slot?'Time Lapse':'Time Bomb'
  test(name+' leads a tap and a lock while preserving exact portrait and manual aim',()=>{
    const s=scene(slot,'solo'),{g,u,a,aim,view}=s
    g.settings.leadAim=g.settings.groupAim=false
    const direct=aim(),spec=shape(u.hero,slot)
    assert.equal(timePreview(g,u,direct,spec).target,a)
    assert.deepEqual(view(direct).trails,[])
    g.settings.leadAim=true
    const v=aim()
    assert.notEqual(view(direct).target,a)
    assert.equal(view(direct).trails[0].inside,false)
    assert.equal(view(v).trails[0].inside,true)
    assert.ok(g.lockHero(a))
    assert.deepEqual(aim(),v)
    assert.deepEqual(g.resolveCast(u,slot,direct).v,direct)
    assert.ok(dist(g.resolveCast(u,slot,null,a).v,direct)<1e-8)
    const plan=verify(s)
    assert.equal(plan.target,a)
    assert.match(timeCaption(plan.victims[0].hit),slot?/^Silence · −500 HP$/:/^Hit \+ blast · −930 HP$/)
  })

  test(name+' keeps each forecast through launch and contact on all five strafing formations',()=>{
    for(const f of ['solo','pair','line','triangle','arc']){
      const s=scene(slot,f),primary=s.g.resolveCast(s.u,slot).target
      const plan=verify(s)
      assert.ok(plan.victims.some(h=>h.target===primary))
      if(slot&&f==='triangle')assert.equal(plan.victims.length,3)
    }
  })

  test(name+' tracks changing headings along a bank without dropping the guide for a frame',()=>{
    for(const [distance,angle] of [[8,0],[10,-Math.PI/8]]){
      const s=scene(slot),{g,u,a,step}=s
      a.x=u.x+distance
      const v={x:Math.cos(angle),y:Math.sin(angle)}
      g.bot=(e,dt)=>{if(e===a)g.walk(e,v,dt)}
      step(4)
      verify(s,east)
    }
  })

  test(name+' ignores hidden movement and clears stale guides on cancel or interruption',()=>{
    const {g,u,a,step,aim,cast,view}=scene(slot,'solo')
    const v=aim()
    g.input.cancel=true
    assert.equal(view(v),undefined)
    g.input.cancel=false
    a.hiddenUntil=4
    step()
    assert.equal(a.observed,null)
    assert.equal(view(v).trails.length,0)
    assert.equal(view(v).victims.length,0)
    a.hiddenUntil=0
    assert.equal(view(v).trails.length,0)
    cast(v)
    u.stun=g.time+1
    assert.equal(view(),undefined)
    step()
    assert.equal(view(),undefined)
  })

  test(name+' moves the origin during draw without turning and ignores Flash after release',()=>{
    for(const n of [3,9]){
      const {g,u,a,step,cast,view,actual}=scene(slot)
      u.common='flash'
      Object.assign(a,{x:51,y:46})
      cast(east)
      step(n)
      const shot=g.timeShots[0],deadline=shot.release
      const plan=view(null,slot,flashLanding(u,north))
      assert.equal(plan.target===a,n===3)
      assert.ok(g.useCommon(u,north))
      assert.equal(shot.release,deadline)
      assert.deepEqual([shot.dx,shot.dy],[1,0])
      assert.deepEqual(view().center,plan.center)
      step(36)
      assert.equal(actual.length,n===3?1:0)
      if(actual.length)assert.equal(actual[0].at,tick(plan.at))
    }
  })

  test(name+' distinguishes a blocked hit, shield, immunity to silence and lethal contact',()=>{
    for(const state of [{shroud:1.4},{shield:300,shieldUntil:2},{indomitable:1.5},{hp:200}]){
      const {u,a,step,aim,cast,view,actual}=scene(slot,'solo')
      const v=aim()
      Object.assign(a,state)
      const {hit}=view(v).victims[0]
      if(state.shroud)assert.equal(a.shroud,state.shroud)
      cast(v)
      u.magic=600
      assert.deepEqual(view().victims[0].hit,hit)
      step(slot?30:120)
      if(state.shroud){
        assert.equal(timeCaption(hit),'Shroud')
        assert.equal(actual.length,0)
      }else{
        assert.equal(hit.loss,actual.reduce((n,h)=>n+h.loss,0))
        assert.equal(hit.lethal,!!state.hp)
        if(state.indomitable)assert.ok(!hit.silence)
        if(state.hp)assert.equal(timeCaption(hit),'Hit · KO')
      }
    }
  })

  test(name+' spends shields across a queued pair and only labels its own damage',()=>{
    const {a,view,cast,step,actual}=scene(slot)
    Object.assign(a,{shield:500,shieldUntil:2})
    cast(east,2-slot)
    step(9)
    const {hit}=view(east).victims[0]
    cast(east)
    step(119)
    const own=actual.filter(h=>h.spell===name)
    assert.equal(hit.loss,own.reduce((n,h)=>n+h.loss,0))
  })
}

test('a lethal soldier hit shows immediate Time Bomb splash with no delayed second hit',()=>{
  for(const [hp,gap,inside] of [[100,3,true],[100,3.001,false],[5000,2,false]]){
    const {g,u,a,view,cast,step,actual}=scene(0)
    const m=g.add(1,'minion',{x:51,y:50},hp,0,0)
    Object.assign(a,{x:51,y:50+gap,shield:80,shieldUntil:2})
    const plan=view(east)
    assert.equal(plan.target===m,true)
    assert.equal(plan.instant,hp===100)
    assert.equal(plan.victims.length,+inside)
    const hit=plan.victims[0]?.hit
    if(inside){
      assert.match(plan.description,/Blast in .*Minion.*Blast · −/)
      assert.ok(hit.splash&&!hit.burst&&!hit.silence)
    }
    cast(east)
    u.magic=500
    while(g.timeShots.length){
      assert.deepEqual(view().victims[0]?.hit,hit)
      step()
    }
    const hits=actual.filter(h=>h.e===a)
    assert.equal(hits.length,+inside)
    if(inside){
      assert.equal(hits[0].loss,hit.loss)
      assert.equal(hits[0].at,tick(plan.at))
      assert.equal(a.timeSlow,g.time+2)
      assert.ok(!a.bomb)
      step(91)
      assert.equal(actual.filter(h=>h.e===a).length,1)
    }
  }
})

test('a shield, a Shroud or a hidden carrier cannot give away instant Time Bomb splash',()=>{
  const {g,u,a,view}=scene(0)
  const other=g.makeHero(hero(167),a.team,1)
  Object.assign(other,{x:51,y:50,hp:1,max:4000,revealed:10})
  g.units.push(other)
  g.heroes.push(other)
  Object.assign(a,{x:51,y:52})
  for(const mode of ['shield','shroud','hidden','open']){
    other.shield=mode==='shield'?500:0
    other.shieldUntil=4
    other.shroud=mode==='shroud'?4:0
    const before=[g.seed,a.hp,other.hp,other.shield,other.shroud,u.mana]
    const plan=mode==='hidden'?timeGuide(g,null,e=>e===other):view(east)
    assert.equal(plan.instant,mode==='open')
    assert.equal(plan.victims.some(v=>v.target===a),mode==='open')
    assert.deepEqual([g.seed,a.hp,other.hp,other.shield,other.shroud,u.mana],before)
  }
})

test('Group aim can hit two heroes by killing a soldier without overriding a direct lock or drag',()=>{
  const {g,u,a,view,aim,cast,step,actual}=scene(0)
  const other=g.makeHero(hero(169),a.team,1)
  Object.assign(other,{x:52,y:53.55,hp:3500,max:3500,revealed:10})
  g.units.push(other)
  g.heroes.push(other)
  const soldier=g.add(1,'minion',{x:52,y:51.8},100,0,0)
  const v=aim(),plan=view(v)
  assert.equal(plan.target===soldier,true)
  assert.deepEqual(plan.victims.map(h=>h.target.hero.id),[a.hero.id,other.hero.id])
  assert.equal(view(east).target===a,true)
  assert.equal(g.resolveCast(u,0,east).v.y,0)
  assert.ok(g.lockHero(a))
  assert.equal(view(aim()).target===a,true)
  cast(v)
  step(tick(plan.at))
  for(const {target,hit} of plan.victims){
    assert.equal(actual.find(h=>h.e===target).loss,hit.loss)
    assert.equal(target.timeSlow,(tick(plan.at)+60)/30)
  }
})

test('Time Lapse checks silence after its hit breaks a beam shield',()=>{
  for(const guard of [10,1800]){
    const {a,view,cast,step}=scene(2,null,142)
    Object.assign(a,{shield:guard,shieldUntil:2,indomitable:2,beam:2,beamStart:0})
    const plan=view(east)
    const {hit}=plan.victims[0]
    assert.equal(hit.silence,guard===10)
    cast(east)
    step(tick(plan.at))
    assert.equal(a.silence>plan.at,hit.silence)
    assert.equal(a.beam>plan.at,!hit.silence)
  }
})

test('Time Bomb can clear a crossing soldier and falls back to visible samples after losing it',()=>{
  for(const manual of [false,true]){
    const {g,u,a,view,aim,cast,step}=scene(0)
    const m=g.add(1,'minion',{x:49.5,y:48.5},5000,0,0)
    m.speed=4
    g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
    step(4)
    assert.equal(view(east).target,m)
    assert.equal(view(aim()).target,a)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,...args)=>e===m||concealed(e,...args)
    assert.equal(view(east).target,a)
    assert.equal(view(east).trails.length,0)
    g.concealed=concealed
    const v=manual?east:aim(),plan=view(v)
    cast(v)
    step(tick(plan.at-g.time))
    assert.equal((manual?m:a).bomb.owner,u)
    assert.ok(!(manual?a:m).bomb)
  }
})

test('Time Lapse can open on a moving soldier and silence a nearby hero outside the projectile box',()=>{
  const {g,u,a,view,step,cast}=scene(2)
  a.y=52
  const m=g.add(1,'minion',{x:49.5,y:48.5},5000,0,0)
  m.speed=4
  g.bot=(e,dt)=>{if(e===m)g.walk(m,{x:0,y:1},dt)}
  step(4)
  const plan=view(east)
  assert.equal(plan.target,m)
  assert.equal(plan.victims[0].target,a)
  assert.ok(dist(plan.center,m)>1)
  cast(east)
  step(tick(plan.at-g.time))
  assert.ok(a.silence>g.time)
  assert.ok(dist(g.timeFields[0],plan.center)<1e-7)
  assert.ok(g.timeFields[0].shot.u===u)
})

test('Time Lapse reaches a hero with the outer rim even beyond the end of the flight',()=>{
  const s=scene(2),{g,u,a,aim,view}=s
  a.x=u.x+16
  u.face=north
  g.settings.leadAim=g.settings.groupAim=false
  assert.deepEqual(aim(),north)
  g.settings.leadAim=true
  assert.equal(g.resolveCast(u,2).target,a)
  assert.equal(view(aim()).target,undefined)
  const plan=verify(s)
  assert.equal(plan.victims[0].target,a)
  assert.deepEqual(plan.center,{x:56,y:50})
})

test('the preview clips at the map boundary while a hidden blocker still intercepts live flight',()=>{
  const {g,u,a,aim,step,view,cast}=scene(2)
  Object.assign(u,{x:96,y:45})
  Object.assign(a,{x:98,y:45})
  assert.equal(view(aim()).target,a)
  a.revealed=0
  a.hiddenUntil=4
  g.defenses=[]
  step()
  const plan=view(east)
  assert.equal(plan.target,undefined)
  assert.deepEqual(plan.center,{x:100,y:45})
  assert.equal(plan.victims.length,0)
  cast(east)
  step(8)
  assert.ok(dist(g.timeFields[0],a)<1e-8)
  assert.ok(a.silence>g.time)
})

test('Time Lapse includes the diagonal outer rim on both pulses, without extending beyond it',()=>{
  const k=Math.SQRT1_2
  for(const d of [16,16.0001]){
    const {g,u,a,view,step,cast,actual}=scene(2)
    Object.assign(a,{x:u.x+d*k,y:u.y+d*k,hp:6000,max:6000})
    const v={x:k,y:k}
    assert.equal(view(v).victims.length,d===16?1:0)
    cast(v)
    step(33)
    assert.equal(!!a.silence,d===16)
    step(150)
    assert.equal(g.timeFields.length,0)
    assert.equal(actual.filter(h=>h.e===a).length,d===16?2:0)
  }
})

for(const slot of [0,2])test((slot?'Time Lapse':'Time Bomb')+' includes queue time without postponing a shot in flight',()=>{
  for(const wait of [3,12,15]){
    const {g,u,a,step,view,actual}=scene(slot)
    const direct=view(east)
    u.silence=wait/30
    const held=view(east)
    assert.equal(tick(held.at-direct.at),wait)
    g.input.preview=null
    assert.ok(requestSkill(g,slot,east))
    step(wait)
    assert.equal(tick(view().at),tick(held.at))
    step(9)
    u.stun=g.time+.4
    assert.equal(tick(view().at),tick(held.at))
    step(tick(held.at-g.time))
    assert.equal(actual.find(hit=>hit.e===a).at,tick(held.at))
  }
})

for(const slot of [0,2])test((slot?'Time Lapse':'Time Bomb')+' leads a runner through the queue, including the release walk',()=>{
  for(const smart of [true,false]){
    const {g,u,a,step,view,aim,actual}=scene(slot,'solo')
    u.stun=g.time+.4
    const v=aim(),held=view(v)
    assert.equal(held.target,a)
    g.input.preview=null
    assert.ok(requestSkill(g,slot,smart?null:v))
    step(12)
    const shot=view()
    assert.equal(shot.target,a)
    if(!smart){
      assert.equal(tick(shot.at),tick(held.at))
      assert.ok(dist(shot.center,held.center)<1e-6)
    }
    step(tick(shot.at-g.time))
    assert.equal(actual.find(hit=>hit.e===a).at,tick(shot.at))
  }
})

function tempestScene(slot,y,elapsed=0,x=51){
  const s=scene(slot,null,193),{g,u,a,step}=s
  g.settings.autoAttack=false
  g.wave=Infinity
  Object.assign(u,{x:44,nextShop:100})
  Object.assign(a,{x,y,ranks:[1,1,1],hp:6000,max:6000,nextShop:100})
  assert.ok(g.cast(a,1,{x:0,y:y===50?1:-1}))
  step(elapsed)
  return s
}

test('Time Bomb can acquire a visible dash ending at the edge of its range',()=>{
  for(const elapsed of [0,6,12]){
    const s=tempestScene(0,54,elapsed,55),{u,g,a}=s
    u.face=north
    g.settings.noTarget='cancel'
    const visible=g.concealed
    g.concealed=()=>true
    assert.equal(g.resolveCast(u,0).target,null)
    g.concealed=visible
    assert.equal(g.resolveCast(u,0).target,a)
    assert.equal(verify(s).target,a)
  }
})

for(const slot of [0,2]){
  const name=slot?'Time Lapse':'Time Bomb'
  test(name+' holds the dragged bearing while Blade Tempest crosses in either direction',()=>{
    for(const lead of [false,true])for(const y of [50,54]){
      const {g,u,a,view,cast,step,actual}=tempestScene(slot,y)
      g.settings.leadAim=lead
      const state=()=>[a.x,a.y,a.stun,a.hp,a.tempestDash.end,g.seed,u.mana,g.timeShots.length]
      const before=state()
      assert.equal(g.resolveCast(u,slot,east).v,east)
      const plan=view(east)
      assert.deepEqual(state(),before)
      assert.equal(plan.target===a,y===54)
      assert.equal(plan.victims.length,y===54?1:0)
      const hidden=timeGuide(g,null,e=>e===a)
      assert.equal(hidden.victims.length,0)
      assert.equal(hidden.trails.length,0)
      assert.doesNotMatch(hidden.description,/Kaizer/)
      cast(east)
      step(tick(plan.at))
      assert.equal(actual.length,plan.victims.length)
      if(slot)assert.ok(dist(g.timeFields[0],plan.center)<1e-7)
      if(y===54){
        assert.ok(dist(a,plan.center)<1e-7)
        if(!slot)step(90)
        assert.ok(Math.abs(actual.reduce((sum,h)=>sum+h.loss,0)-plan.victims[0].hit.loss)<1e-6)
      }
    }
  })

  test(name+' smart taps account for both steps of Blade Tempest through release and impact',()=>{
    for(const y of [50,54])for(const elapsed of [0,1,3,6,9,12]){
      const s=tempestScene(slot,y,elapsed)
      const plan=verify(s)
      assert.equal(plan.victims.length,1,JSON.stringify({y,elapsed}))
      assert.equal(plan.victims[0].target,s.a)
    }
  })

  test(name+' projects a queued throw after a committed dash without delaying the dash itself',()=>{
    for(const smart of [false,true]){
      const {g,u,a,step,view,aim,actual}=tempestScene(slot,54)
      u.silence=9/30
      const v=smart?aim():east,plan=view(v)
      assert.equal(plan.target,a)
      assert.ok(dist(plan.center,a.tempestDash.to)<1e-7)
      g.input.preview=null
      assert.ok(requestSkill(g,slot,smart?null:v))
      step(9)
      const released=view()
      assert.equal(released.target,a)
      assert.equal(released.at,plan.at)
      step(tick(plan.at-g.time))
      assert.equal(actual[0].at,tick(plan.at))
      assert.ok(dist(plan.center,a)<1e-7)
    }
  })

  test(name+' rechecks the dash from Flash during draw and keeps the old origin after launch',()=>{
    const south={x:0,y:1}
    for(const n of [3,9]){
      const {g,u,a,view,cast,step,actual}=tempestScene(slot,50)
      u.common='flash'
      cast(east)
      step(n)
      const plan=view(null,slot,flashLanding(u,south))
      assert.equal(plan.target===a,n===3)
      assert.ok(g.useCommon(u,south))
      assert.deepEqual(view().center,plan.center)
      step(36)
      assert.equal(actual.length,n===3?1:0)
      if(actual.length)assert.equal(actual[0].at,tick(plan.at))
    }
  })
}

test('an intercepted Time Lapse checks the dash at field opening, before the second step',()=>{
  for(const y of [50,54]){
    const s=tempestScene(2,y)
    const m=s.g.add(1,'minion',{x:46.5,y:50},5000,0,0)
    const plan=verify(s,east)
    assert.equal(plan.target,m)
    assert.equal(plan.victims.length,y===54?1:0)
    if(y===54)assert.ok(s.a.silence>s.g.time)
  }
})
