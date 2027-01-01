import {lateFlight} from './flight-fixture.js'
import {waveFlight} from '../web/lane-projectiles.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {interruptBarrage,strafePath} from '../web/luban.js'
import {featherSpeed} from '../web/garuda.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {laneForecast,lastHitHint,laneContacts} from '../web/lane-impact.js'
import {lanePlan} from '../web/bot-lane.js'
import {laneSpellContacts} from '../web/lane-spells.js'
import {lastHitGuide} from '../web/attack-hints.js'
import {lastHitDamage,minionSpellDamage} from '../web/strikes.js'
import {tickRate,advanceTime} from '../web/match-clock.js'
const hero=id=>heroes.find(h=>h.id===id)
function scene(id=110,player=169,d=6,forward=6){
  const g=new Match(hero(player),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.sample=values=>values.at(-1)
  Object.assign(u,{x:50,y:50})
  const a=g.makeHero(hero(id),u.team,1)
  g.heroes.push(a)
  g.units.push(a)
  Object.assign(a,{x:50+d-forward,y:50,barrage:id===112})
  const minion=(x,y,hp)=>Object.assign(g.add(1,'minion',{x,y},5000,1,1),{
    hp,lane:u.lane,speed:0,baseDefense:{armor:180,resist:60},reward:{gold:42,xp:65}
  })
  const m=minion(50+d,50,36),other=minion(50,52,60)
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  const released=()=>g.strafes[0]||g.feathers.find(f=>f.seen&&!f.hand)||g.daggers.find(p=>!p.drawing)
  function fire(target=m){
    if(id===153){
      a.ranks[1]=1
      assert.ok(g.cast(a,1,{x:1,y:0}))
    }else g.attack(a,target)
  }
  function launch(target=m){
    fire(target)
    for(let n=0;n<20&&!released();n++)step()
    return released()
  }
  return {g,u,a,m,other,d,step,launch,fire,released,minion,forecast:(start=0)=>laneForecast(g,u,m,d,start)}
}

for(const [id,name,delay] of [[110,'Keen Feathers',5],[112,'Strafe',2],[153,'Sling',8]]){
  test(name+' switches the bar, helmet and bot only at release and preserves manual hover',()=>{
    const {g,u,m,other,step,forecast,fire,released:flying}=scene(id)
    fire()
    for(let n=0;n<10&&!flying();n++){
      assert.equal(forecast().hp,m.hp)
      assert.equal(lastHitGuide(g)?.unit,m)
      step()
    }
    assert.ok(flying())
    assert.equal(g.shots.length,0)
    const seed=g.seed
    g.input.attackMode='minion'
    const previews=new Map()
    assert.ok(!lastHitHint(g,m,previews))
    assert.equal(lastHitGuide(g,g.attackReach(),previews).unit,other)
    assert.equal(g.attackTarget(),other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.seed,seed)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    assert.ok(!lastHitGuide(g))
    g.input.hover=null
    g.attack(u,g.attackTarget())
    step(delay-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(16)
    assert.equal(other.hp,0)
    assert.equal(g.fx.filter(f=>f.lastHit).length,1)
  })

  test(name+' counts a pierced second target once and can set up a last hit through armor',()=>{
    const {g,u,a,m,step,launch,forecast,minion}=scene(id)
    const front=minion(a.x+3,a.y,2000)
    m.hp=m.max
    const p=launch(front)
    if(id===112)interruptBarrage(g,a)
    const incoming=m.hp-forecast().hp
    assert.ok(incoming>0)
    m.hp=incoming+lastHitDamage(g,m)-1
    assert.ok(lastHitHint(g,m))
    assert.ok(!p.seen.has(m))
    const predicted=forecast().hp
    step(delay)
    assert.ok(p.seen.has(front)&&p.seen.has(m))
    assert.ok(Math.abs(predicted-m.hp)<1e-7)
    assert.equal(forecast().hp,m.hp)
    assert.ok(m.hp<=lastHitDamage(g,m))
  })

  test(name+' ignores spent, retired and enemy shots, and a strip that just misses',()=>{
    const {g,u,a,m,launch,forecast}=scene(id)
    const p=launch()
    p.seen.add(m)
    assert.equal(forecast().hp,m.hp)
    p.seen.delete(m)
    a.retired=true
    assert.equal(forecast().hp,m.hp)
    a.retired=false
    a.team=1-u.team
    assert.equal(forecast().hp,m.hp)
    a.team=u.team
    m.y=a.y-(p.side??0)+(p.width??1)
    assert.ok(forecast().hp<=0)
    m.y+=.001
    assert.equal(forecast().hp,m.hp)
    m.y=a.y
    m.invulnerable=g.time+(delay+1)/tickRate
    assert.equal(forecast().hp,m.hp)
    m.invulnerable=advanceTime(g.time,delay/tickRate)
    assert.ok(forecast().hp<=0)
  })

  test(name+' removes a misleading recovery countdown when the target is already doomed',()=>{
    const {g,u,m,other,launch}=scene(id)
    other.hp=other.max
    u.next=.7
    assert.ok(lastHitGuide(g).wait)
    launch()
    assert.ok(!lastHitGuide(g))
    u.next=g.time+.15
    assert.ok(!lastHitHint(g,m))
    assert.ok(!lastHitGuide(g))
  })
}

test('a tie resolves in the same order as queued strikes, feathers, Strafe and ordinary shots',()=>{
  for(const id of [110,112])for(const player of [538,537,110,112,169]){
    const {g,u,m,d,a,launch,step,forecast}=scene(id,player,2)
    const shot=launch()
    if(id===112)interruptBarrage(g,a)
    Object.assign(u,{barrage:player===112,stacks:1,willUntil:3})
    u.bonus.speed=200
    const n=laneContacts(g,u,m,d).at[0]
    // Put the front of each released box a quarter step past the
    // minion on the player's first contact tick.
    if(id===110)shot.x=m.x-(n-.25)*featherSpeed/tickRate
    else{
      shot.release=g.time
      shot.distance=0
      shot.start.x=m.x-strafePath.front-(n-.25)*strafePath.velocity/tickRate
    }
    const win=player===538||player===537||player===110&&id===112
    const hit=forecast()
    assert.equal(hit.hp>0&&hit.hp<=hit.damage,win,id+' vs '+player)
    g.attack(u,m)
    step(n)
    assert.equal(m.hp,0)
    assert.equal(g.fx.some(f=>f.lastHit),win,id+' vs '+player)
  }
})

test('a piercing hit between icicles can help or steal the finish',()=>{
  for(const lethal of [false,true]){
    const {g,u,m,launch,step,forecast}=scene(110,152,2)
    const p=launch()
    u.hits=2
    p.x=m.x-1.5*featherSpeed/tickRate
    m.hp=lethal?lastHitDamage(g,m)*.8:lastHitDamage(g,m)+250
    const hit=forecast()
    assert.equal(hit.hp>0&&hit.hp<=hit.damage,!lethal)
    g.attack(u,m)
    step(8)
    assert.equal(m.hp,0)
    assert.equal(g.fx.some(f=>f.lastHit),!lethal)
  }
})

test('Last Hit changes targets at Volley release and leaves a manual target alone',()=>{
  const {g,u,a,m,other,step,forecast}=scene()
  a.ranks[2]=1
  assert.ok(g.cast(a,2,{x:1,y:0}))
  step(25)
  g.input.attackMode='minion'
  assert.equal(forecast().hp,m.hp)
  assert.equal(g.attackTarget(),m)
  step()
  const [p]=g.feathers,before={...p}
  assert.deepEqual(laneSpellContacts(g,u.team,20).get(m).map(h=>[h.kind,h.magic,h.tick]),[['volley',true,6]])
  assert.ok(forecast().hp<=0)
  assert.ok(!lastHitHint(g,m))
  assert.equal(lastHitGuide(g).unit,other)
  assert.equal(g.attackTarget(),other)
  assert.equal(lanePlan(g,u,m).target,other)
  g.input.hover=m
  assert.equal(g.attackTarget(),m)
  assert.deepEqual(p,before)
  step(5)
  assert.equal(m.hp,36)
  step()
  assert.equal(m.hp,0)
})

test('Volley stops on a protected body, skips an untargetable one and ignores unseen blockers',()=>{
  for(const guard of ['shroud','invulnerable','untargetableUntil','hidden']){
    const {g,u,a,m,step,minion,forecast}=scene()
    const front=guard==='shroud'?
      Object.assign(g.heroes[5],g.makeHero(hero(167),1,0),{x:53,y:50,ranks:[1,1,1]}):minion(53,50,500)
    a.ranks[2]=1
    assert.ok(g.cast(a,2,{x:1,y:0}))
    step(26)
    if(guard==='hidden'){
      const concealed=g.concealed.bind(g)
      g.concealed=(e,...args)=>e===front||concealed(e,...args)
    }else front[guard]=5
    const through=guard==='untargetableUntil'||guard==='hidden'
    assert.equal(forecast().hp<=0,through,guard)
    assert.equal(!!lastHitHint(g,m),!through)
    assert.ok(!laneSpellContacts(g,u.team,20).has(front))
    if(guard==='shroud')assert.equal(front.shroud,5)
    step(6)
    assert.equal(m.hp,guard==='untargetableUntil'?0:36)
    if(guard==='shroud')assert.ok(!front.shroud&&front.shield>0)
  }
})

test('Volley removes a weak blocker before tracing the next released arrow',()=>{
  const {g,u,a,m,step,minion}=scene()
  const front=minion(53,50,20)
  a.ranks[2]=1
  assert.ok(g.cast(a,2,{x:1,y:0}))
  step(28)
  const hits=laneSpellContacts(g,u.team,20)
  assert.deepEqual(hits.get(front).map(h=>h.tick),[1])
  assert.deepEqual(hits.get(m).map(h=>h.tick),[5])
  assert.equal(front.hp,20)
  step()
  assert.equal(front.hp,0)
  step(3)
  assert.equal(m.hp,36)
  step()
  assert.equal(m.hp,0)
})

test('Dread warns of a lane kill before any arrows launch and uses the recast power',()=>{
  const {g,u,a,m,step,forecast}=scene()
  Object.assign(a,{x:m.x-4,y:m.y,magic:100})
  a.ranks[2]=2
  assert.ok(g.cast(a,2,{x:0,y:-1}))
  step(30)
  assert.ok(g.cast(a,2))
  step(14)
  a.magic=900
  const hit=laneSpellContacts(g,u.team,1).get(m)
  assert.equal(hit.length,1)
  assert.equal(hit[0].power,255)
  assert.equal(hit[0].tick,1)
  assert.equal(m.hp,36)
  assert.ok(forecast().hp<=0)
  assert.notEqual(lastHitGuide(g)?.unit,m)
  step()
  assert.equal(m.hp,0)
})

test('Burst counts only released waves and retires arrows with their caster life',()=>{
  const {g,u,a,m,step,forecast}=scene()
  a.ranks[2]=1
  m.hp=m.max
  assert.ok(g.cast(a,2,{x:0,y:-1}))
  step(30)
  assert.ok(g.cast(a,2))
  step(14)
  assert.equal(forecast().hp,m.hp)
  step()
  const impacts=()=>laneSpellContacts(g,u.team,20).get(m)
  assert.deepEqual(impacts().map(h=>[h.kind,h.tick]),Array(3).fill(['burst',5]))
  const after=forecast().hp
  a.life++
  assert.equal(impacts(),undefined)
  a.life--
  step(4)
  assert.equal(m.hp,m.max)
  step()
  assert.ok(Math.abs(m.hp-after)<1e-7)
})

function releaseBolt({g,a,step},target,enhanced,legacy){
  if(enhanced)a.thunderHit=3
  if(legacy)a.legacyUntil=3
  g.attack(a,target)
  for(let i=0;i<15&&a.thunderWindup;i++)step()
  const shot=g.shots.find(s=>s.thunder)
  if(legacy&&!enhanced){
    assert.ok(!shot&&g.fx.some(f=>f.legacyLink&&f.target===target))
    return
  }
  assert.ok(shot)
  return shot
}

test('a released Wish wave changes aim before its leading edge appears, even if the bolt loses its lock',()=>{
  const state=scene(537,169,5)
  const {g,u,m,other,minion,step,forecast}=state
  const primary=minion(55,50,5000)
  assert.equal(lastHitGuide(g).unit,m)
  releaseBolt(state,primary,true,false)
  const p=g.thunderWaves[0]
  assert.equal(p.age,0)
  primary.life++
  assert.ok(forecast().hp<=0)
  assert.ok(!lastHitHint(g,m))
  assert.equal(lastHitGuide(g).unit,other)
  assert.equal(lanePlan(g,u,m).target,other)
  g.input.hover=m
  assert.equal(g.auxiliaryTarget('minion'),m)
  assert.deepEqual([...p.seen],[primary])
  step(4)
  assert.equal(m.hp,36)
  step()
  assert.ok(p.seen.has(m))
  assert.equal(m.hp,0)
})

test('the Legacy wave widens on schedule and cannot sweep a target twice or hit the primary',()=>{
  for(const [x,y,hit] of [[5,1.75,true],[3,2,false],[5,2.125,true],[5,2.126,false],[7,2.5,true],[7,2.501,false]]){
    const state=scene(537,169,5)
    const {a,g,m,minion,forecast,step}=state
    Object.assign(m,{hp:m.max,x:a.x+x,y:a.y+y})
    const primary=minion(55,50,5000)
    releaseBolt(state,primary,true,true)
    const p=g.thunderWaves[0]
    // Remove the bolt's chain to isolate its independent magic wave.
    primary.life++
    const hp=forecast().hp
    assert.equal(hp<m.hp,hit,x+' / '+y)
    step(9)
    assert.equal(primary.hp,primary.max)
    assert.equal(p.seen.has(m),hit)
    assert.ok(Math.abs(m.hp-hp)<1e-7)
    assert.equal(forecast().hp,m.hp)
  }
})

test('the stopped Wish wave still changes last-hit priority until its last contact tick',()=>{
  for(const legacy of [false,true])for(const late of [false,true]){
    const state=scene(537,169,5)
    const {g,a,m,other,minion,forecast,step}=state
    const primary=minion(55,50,5000)
    Object.assign(m,{x:a.x+7.75,y:a.y+3})
    releaseBolt(state,primary,true,legacy)
    primary.life++
    step(late?16:11)
    const wave=g.thunderWaves[0]
    assert.ok(wave.age>266&&wave.age<566)
    m.y=a.y+(legacy?2.5:1.4)
    const hp=forecast().hp
    assert.equal(hp<=0,!late)
    assert.equal(wave.seen.size,1)
    if(!late)assert.equal(lastHitGuide(g).unit,other)
    step()
    assert.equal(m.hp===0,!late)
    assert.equal(wave.seen.has(m),!late)
  }
})

test('Legacy windup predicts the release and immediate arc before any projectile exists',()=>{
  for(const interrupt of [false,true]){
    const state=scene(537,169,5)
    const {g,u,a,m,other,minion,step,forecast}=state
    other.hp=0
    a.legacyUntil=5
    const v=minion(55.5,50,5000)
    g.attack(a,v)
    const ticks=Math.ceil(a.thunderWindup.at*tickRate)
    assert.equal(g.shots.length,0)
    const read=()=>laneSpellContacts(g,u.team,12)
    assert.equal(read().get(v)[0].tick,ticks)
    assert.equal(read().get(m)[0].tick,ticks)
    assert.equal(m.hp,36)
    assert.equal(g.queue.length,0)
    if(interrupt)a.stun=1
    assert.equal(forecast().hp<=0,!interrupt)
    step(ticks-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,interrupt?36:0)
    assert.ok(!g.shots.some(s=>s.thunder))
  }
})

test('Legacy keeps its next link after the bolt disappears and releases it on cancellation',()=>{
  const state=scene(537,169,5)
  const {g,m,other,a,minion,step,forecast}=state
  // Leave a safe last hit beyond the final jump.
  other.x=46
  const primary=minion(55.6,50,5000),first=minion(55.5,50,5000)
  releaseBolt(state,primary,false,true)
  assert.equal(lastHitGuide(g).unit,other)
  const job=g.queue.find(j=>j.fn.echo)
  assert.equal(job.fn.echo.from,first)
  assert.equal(lastHitGuide(g).unit,other)
  a.life++
  assert.equal(lastHitGuide(g).unit,m)
  a.life--
  const concealed=g.concealed.bind(g)
  g.concealed=(e,team)=>e===first&&team===a.team||concealed(e,team)
  assert.equal(forecast().hp,m.hp)
  g.concealed=concealed
  assert.equal(job.fn.echo.seen.size,2)
  step()
  assert.equal(m.hp,36)
  step()
  assert.equal(m.hp,0)
})

test('Wish magic, the physical bolt and the Legacy arc use the remaining health in impact order',()=>{
  for(const primary of [false,true]){
    const state=scene(537,169,5)
    const {a,m,minion,step,forecast}=state
    a.weapons=new Set([1138])
    m.hp=m.max/2+1
    releaseBolt(state,primary?m:minion(55,50,5000),true,true)
    const hp=forecast().hp
    assert.ok(hp<m.hp)
    step(10)
    assert.ok(Math.abs(m.hp-hp)<1e-7,[primary,m.hp,hp].join(' '))
    assert.equal(forecast().hp,m.hp)
  }
})

test('Volley checks Siege Breaker between shafts and only its primary gains Tempest',()=>{
  // A copy can arrive before, alongside or after the main target.
  for(const distance of [0,4,5,6.5]){
    const primary=!distance
    const {g,a,m,minion,step,forecast}=scene(169,169,5,5)
    Object.assign(a,{multi:3,chastise:3,chastiseUntil:3,weapons:new Set([1138,1159])})
    m.hp=m.max/2+5
    g.attack(a,primary?m:minion(a.x+distance,50,5000))
    step(5)
    const shot=g.shots.find(s=>s.v===m)
    assert.equal(shot.arrows.length,3)
    assert.equal(shot.secondary,!primary)
    const charge=a.critCharge,count=a.tempestCount
    const hp=forecast().hp
    assert.equal(a.critCharge,charge)
    assert.equal(a.tempestCount,count)
    assert.ok(hp<m.hp)
    step(10)
    assert.ok(Math.abs(m.hp-hp)<1e-7,[primary,m.hp,hp].join(' '))
  }
})

function castLane({g,a,m},slot=0){
  a.ranks=[1,1,1]
  g.sample=values=>values.includes(m)?m:values.at(-1)
  assert.ok(g.cast(a,slot,{x:1,y:0,distance:6}))
}

for(const [name,id,slot,release,impact] of [
  ['Oak Bolt',174,0,20,25],['Soul Impact',109,0,11,18],['charm',109,1,8,20]
]){
  test(name+' switches the helmet and bot on release, keeping manual aim and the actual gold award',()=>{
    const state=scene(id)
    const {a,g,u,m,other,step,forecast}=state
    other.y=53
    castLane(state,slot)
    step(release-1)
    assert.equal(lastHitGuide(g).unit,m)
    assert.equal(forecast().hp,m.hp)
    step()
    assert.ok(forecast().hp<=0)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(lastHitGuide(g).unit,other)
    assert.equal(lastHitHint(g,m),false)
    g.input.hover=m
    assert.equal(g.auxiliaryTarget('minion'),m)
    g.input.hover=null
    a.stun=g.time+1
    const {unit,gold}=lastHitGuide(g)
    g.attack(u,unit)
    step(impact-release-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.equal(other.hp,0)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  })

  test(name+' excludes interrupted draws, retired casters and enemy projectiles',()=>{
    const state=scene(id)
    const {g,a,m,step,forecast}=state
    castLane(state,slot)
    step(release-1)
    a.silence=g.time+1
    step(2)
    assert.equal(g.oakBolts.length+g.dajiShots.length,0)
    assert.equal(forecast().hp,m.hp)
    const next=scene(id)
    castLane(next,slot)
    next.step(release)
    next.a.retired=true
    assert.equal(next.forecast().hp,next.m.hp)
    next.a.retired=false
    next.a.team=next.m.team
    assert.equal(next.forecast().hp,next.m.hp)
  })
}

test('Oak Bolt counts visible units ahead in travel order, remembers contacts and caps the damage loss',()=>{
  const hits=[]
  for(const count of [0,1,2,4,5]){
    const state=scene(174)
    const {g,m,a,step,minion,forecast}=state
    m.hp=m.max
    const line=Array.from({length:count},(_,i)=>minion(a.x+5-i,50,5000))
    minion(m.x+.25,50,5000)
    castLane(state)
    step(20)
    const p=g.oakBolts[0]
    assert.ok(p.flyAt>g.time)
    const hp=forecast().hp
    hits.push(m.hp-hp)
    assert.equal(p.seen.size,0)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>line.includes(e)&&team===a.team||concealed(e,team)
    assert.ok(Math.abs(m.hp-forecast().hp-hits[0])<1e-7)
    g.concealed=concealed
    step(4)
    assert.equal(forecast().hp,hp)
    step()
    assert.ok(p.seen.has(m))
    assert.ok(Math.abs(m.hp-hp)<1e-7)
    assert.equal(forecast().hp,m.hp)
  }
  assert.deepEqual(hits.map(d=>Math.round(100*d/hits[0])),[100,85,70,40,40])
})

test('the edges of both released waves agree with the match after the caster moves',()=>{
  for(const [id,width] of [[174,1],[109,2.25]])for(const miss of [false,true]){
    const state=scene(id)
    const {a,m,forecast,step}=state
    m.hp=m.max
    m.y+=width+(miss?.001:0)
    castLane(state)
    step(id===174?20:11)
    a.y+=5
    const hp=forecast().hp
    assert.equal(hp===m.hp,miss)
    step(10)
    assert.ok(Math.abs(hp-m.hp)<1e-7)
  }
})

test('only launched hearts count, with one repeat penalty per cast and Captivate after each hit',()=>{
  const state=scene(109)
  const {g,m,step,forecast}=state
  m.hp=m.max
  m.baseDefense.resist=270
  castLane(state,2)
  step(2)
  assert.equal(forecast(15).hp,m.hp)
  step()
  const first=forecast(15).hp
  assert.ok(first<m.hp)
  step(12)
  assert.equal(g.dajiShots.length,5)
  const seed=g.seed
  const all=forecast(15).hp
  assert.ok(all<first)
  assert.equal(g.seed,seed)
  assert.equal(g.dajiShots[0].struck.size,0)
  assert.ok(!m.captivated)
  step()
  assert.ok(Math.abs(first-m.hp)<1e-7)
  assert.ok(Math.abs(all-forecast(15).hp)<1e-7)
  assert.equal(m.stacksMagic,1)
  step(12)
  assert.equal(m.stacksMagic,3)
  assert.ok(Math.abs(all-m.hp)<1e-7)
})

test('a heart loses its lock when a minion respawns, while a released wave can strike a new life',()=>{
  for(const slot of [0,1,2]){
    const state=scene(109)
    const {m,step,forecast}=state
    castLane(state,slot)
    step([11,8,3][slot])
    m.life++
    assert.equal(forecast(2).hp===m.hp,slot!==0)
  }
})

test('Captivate can lower resistance between icicles without altering the target during preview',()=>{
  const state=scene(109,152)
  const {u,g,m,step,forecast}=state
  m.hp=m.max
  m.baseDefense.resist=200
  u.hits=2
  castLane(state,1)
  step(8)
  const expected=forecast()
  assert.ok(expected.damage>lastHitDamage(g,m))
  assert.ok(!m.captivated)
  g.attack(u,m)
  step(15)
  assert.ok(Math.abs(expected.hp-expected.damage-m.hp)<1e-7)
})

test('Consort Yu’s second basic bolt only contributes after leaving her right hand',()=>{
  const {g,a,m,forecast,step}=scene(174)
  m.hp=m.max
  a.nextBolt=3
  g.attack(a,m)
  const left=forecast().hp
  step(3)
  assert.equal(forecast().hp,left)
  step()
  const both=forecast().hp
  assert.ok(both<left)
  step()
  assert.ok(Math.abs(left-m.hp)<1e-7)
  step(4)
  assert.ok(Math.abs(both-m.hp)<1e-7)
})

test('Captivate expires on the contact tick, including between queued icicles',()=>{
  for(const player of [110,152,537])for(const start of [0,4]){
    const {g,u,d,m,step,forecast}=scene(109,player)
    Object.assign(u,{hits:2,thunderHit:5})
    Object.assign(m,{hp:m.max,stacksMagic:3,resistPerStack:72,captivated:(start+11)/tickRate})
    m.baseDefense.resist=270
    const {at}=laneContacts(g,u,m,d)
    const expected=forecast(start)
    assert.equal(m.stacksMagic,3)
    step(start)
    g.attack(u,m)
    step(at.at(-1))
    assert.ok(Math.abs(expected.damage-(m.max-m.hp))<1e-7)
  }
})

test('Meteor Storm reserves only a selected soldier and releases it when the hit can no longer land',()=>{
  const {g,a,m,other,u,step,forecast}=scene(106)
  a.ranks=[1,1,1]
  g.sample=pool=>pool[0]
  assert.ok(g.cast(a,2))
  step()
  assert.equal(forecast().hp,m.hp)
  assert.ok(lastHitHint(g,m))
  step(10)
  const fall=g.fx.find(f=>f.kind==='meteor')
  assert.equal(fall.target,m)
  assert.ok(forecast().hp<=0)
  assert.ok(!lastHitHint(g,m))
  assert.ok(lastHitHint(g,other))
  assert.equal(lanePlan(g,u,m).target,other)
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(),other)
  m.untargetableUntil=.5
  assert.equal(forecast().hp,m.hp)
  m.untargetableUntil=0
  g.hurt(m,a,1e6,true,true)
  assert.equal(forecast().hp,m.hp)
  assert.ok(lastHitHint(g,m))
  step(3)
  assert.equal(m.hp,36)
})

const forwardCast={x:1,y:0,distance:6}
for(const [slot,name,at] of [[0,'Blossoming Fan',19],[1,'Honeysweet Breeze',17]]){
  test(name+' switches the bar, helmet and bot on release, leaving manual selection intact',()=>{
    const {g,u,a,m,other,step,forecast}=scene(106)
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,slot,forwardCast))
    step(7)
    assert.equal(forecast().hp,m.hp)
    assert.equal(lastHitGuide(g)?.unit,m)
    step()
    const seed=g.seed,previews=new Map()
    assert.equal(lastHitHint(g,m,previews),false)
    assert.equal(lastHitGuide(g,g.attackReach(),previews)?.unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.attackMode='minion'
    assert.equal(g.attackTarget(),other)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    assert.ok(!lastHitGuide(g))
    g.input.hover=null
    assert.equal(g.seed,seed)
    assert.equal(m.hp,36)
    assert.equal(slot?a.windCast.zone.struck.size:a.fan.seen.size,0)
    g.attack(u,g.attackTarget())
    step(at-9)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(10)
    assert.equal(other.hp,0)
    assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
  })

  test(name+' ignores hidden targets, retired owners and protected soldiers',()=>{
    const {g,u,m,a,step,forecast}=scene(106)
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,slot,forwardCast))
    step(8)
    assert.ok(forecast().hp<=0)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===m&&team===u.team||concealed(e,team)
    assert.equal(forecast().hp,m.hp)
    g.concealed=concealed
    for(const [unit,key,value] of [[a,'retired',true],[m,'teleportGuards',1],[m,'invulnerable',2],[m,'untargetableUntil',2]]){
      const old=unit[key]
      unit[key]=value
      assert.equal(forecast().hp,m.hp,key)
      unit[key]=old
    }
    assert.ok(forecast().hp<=0)
    g.hurt(m,a,1e6,true,true)
    assert.equal(forecast().hp<=0,slot===1)
    step(at-8)
    assert.equal(m.hp===0,slot===1)
  })
}

test('wind checks all six scans, spends one contact on immunity and keeps working after a missed opener',()=>{
  for(const [until,lands] of [[17/30,17],[22/30,22],[22/30+.001,0]]){
    const {g,a,m,step,forecast}=scene(106)
    a.ranks=[1,1,1]
    m.hp=3000
    m.untargetableUntil=until
    assert.ok(g.cast(a,1,forwardCast))
    step(12)
    const wind=g.warnings.find(w=>w.kind==='breeze')
    const expected=forecast().hp
    assert.equal(expected<m.hp,!!lands)
    assert.equal(m.stun,0)
    step((lands||22)-13)
    assert.equal(m.hp,3000)
    step()
    assert.equal(m.hp,expected)
    assert.equal(!!wind.struck?.has(m),!!lands)
    assert.equal(forecast().hp,m.hp)
    step(6)
    assert.equal(m.hp,expected)
  }
  const {g,a,m,step,forecast}=scene(106)
  a.ranks=[1,1,1]
  m.invulnerable=18/30
  assert.ok(g.cast(a,1,forwardCast))
  step(10)
  assert.equal(forecast().hp,m.hp)
  step(12)
  assert.equal(m.hp,36)
})

test('the turn can strike twice on one tick, but only one hit spends a defeated soldier',()=>{
  for(const hp of [36,3000]){
    const {g,a,u,m,step,forecast}=scene(106,169,6,11.75)
    m.hp=hp
    assert.ok(g.cast(a,0,forwardCast))
    step(26)
    const seen=a.fan.seen
    const hits=laneSpellContacts(g,u.team,12).get(m)
    assert.deepEqual(hits.map(h=>h.tick),hp===36?[7]:[7,7])
    const expected=forecast().hp
    assert.equal(seen.size,0)
    assert.equal(a.fan.hits,0)
    step(6)
    assert.equal(m.hp,hp)
    step()
    assert.equal(m.hp,Math.max(0,expected))
    assert.equal(a.fan.hits,hits.length)
    assert.equal(forecast().hp,m.hp)
  }
})

test('a live return follows the catcher after displacement without repeating the outward hit',()=>{
  for(const shift of [0,7]){
    const {g,a,m,u,step,forecast}=scene(106)
    m.hp=m.max
    assert.ok(g.cast(a,0,forwardCast))
    step(24)
    const hp=m.hp
    assert.ok(hp<m.max&&a.fan.seen.has(m))
    const previews=new Map()
    const trace=laneSpellContacts(g,u.team,18,previews)
    assert.equal(laneSpellContacts(g,u.team,12,previews),trace)
    assert.deepEqual(trace.get(m).map(h=>h.tick),[15])
    assert.equal(forecast().hp,hp)
    step(3)
    const expected=forecast().hp
    assert.ok(expected<hp)
    a.y+=shift
    const result=shift?hp:expected
    assert.equal(forecast().hp,result)
    step(11)
    assert.equal(m.hp,hp)
    step()
    assert.equal(m.hp,result)
    step(8)
    assert.equal(m.hp,result)
  }
})

test('a marching soldier can enter the last wind scan or walk clear without consuming the live path',()=>{
  for(const toward of [true,false]){
    const {g,u,a,m,step,forecast}=scene(106)
    a.ranks=[1,1,1]
    m.hp=3000
    assert.ok(g.cast(a,1,forwardCast))
    step(10)
    const start=m.y=toward?53.65:52.1
    m.speed=3.5
    const bait=g.add(0,'minion',{x:m.x,y:m.y+(toward?-4:4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const expected=forecast().hp
    assert.equal(expected<m.hp,toward)
    assert.equal(m.y,start)
    assert.equal(m.stun,0)
    step(11)
    assert.equal(m.hp,3000)
    step()
    assert.equal(m.hp,expected)
  }
})

for(const [slot,name,at] of [[0,'Scorching Barrage',20],[1,'Chaos Cinders',17]]){
  test(name+' switches at the last possible arrow, including the HUD input tick',()=>{
    const {g,u,a,m,other,step,forecast}=scene(142)
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,slot,forwardCast))
    step(5)
    assert.equal(laneSpellContacts(g,u.team,20).size,0)
    assert.equal(lastHitGuide(g)?.unit,m)
    step(slot?1:2)
    if(!slot){
      // The outer lane can also take the nearby alternative.
      assert.equal(lastHitHint(g,other),false)
      assert.ok(!lastHitGuide(g))
      other.y=53
    }
    assert.ok(g.fireballs.every(p=>p.launched))
    const seed=g.seed
    const previews=new Map()
    assert.equal(lastHitHint(g,m,previews),false)
    assert.equal(lastHitGuide(g,g.attackReach(),previews)?.unit,other)
    if(!slot){
      assert.equal(forecast().hp,m.hp)
      assert.equal(lanePlan(g,u,m).target,m)
      step()
    }
    assert.ok(forecast().hp<=0)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.attackMode='minion'
    assert.equal(g.attackTarget(),other)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    assert.equal(g.seed,seed)
    g.input.hover=null
    g.attack(u,g.attackTarget())
    step(slot?10:11)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(3)
    assert.equal(other.hp,0)
    assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
  })

  test(name+' persists after defeat, ignores retired casters and preserves hidden or protected troops',()=>{
    const {g,u,a,m,step,forecast}=scene(142)
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,slot,forwardCast))
    step(9)
    assert.ok(forecast().hp<=0)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===m&&team===u.team||concealed(e,team)
    assert.equal(forecast().hp,m.hp)
    g.concealed=concealed
    for(const [unit,key,value] of [[a,'retired',true],[m,'teleportGuards',1],[m,'invulnerable',2],[m,'untargetableUntil',2],[m,'shroud',1]]){
      const old=unit[key]
      unit[key]=value
      assert.equal(forecast().hp,m.hp,key)
      assert.equal(unit[key],value)
      unit[key]=old
    }
    g.hurt(m,a,1e6,true,true)
    assert.ok(forecast().hp<=0)
    step(at-9)
    assert.equal(m.hp,0)
  })
}

test('split fireball impacts share repeat damage, preserve earlier hits and cap Burning at ten',()=>{
  const d=Math.sqrt(32)
  const {g,u,a,m,step,forecast}=scene(142,169,d,d)
  Object.assign(m,{hp:4500,burning:8,burningUntil:1})
  assert.ok(g.cast(a,0,{x:1,y:0,distance:d}))
  step(8)
  const {power,burn}=g.fireballs[0]
  a.magic+=200
  const hits=laneSpellContacts(g,u.team,12).get(m)
  assert.deepEqual(hits.map(h=>h.tick),[11,11,11,12,12])
  assert.deepEqual(hits.map(h=>h.power),[8,9,10,10,10].map((n,i)=>power*(i?.3:1)+burn*n))
  const expected=forecast().hp
  assert.equal(m.burning,8)
  assert.equal(a.blaze||0,0)
  assert.ok(g.fireballs.every(p=>!p.seen.size&&!p.struck.size))
  step(11)
  assert.equal(m.burning,10)
  assert.ok(g.fireballs[0].struck.has(m))
  assert.equal(g.fireballs.filter(p=>p.seen.has(m)).length,3)
  const remaining=laneSpellContacts(g,u.team,4).get(m)
  assert.deepEqual(remaining.map(h=>h.power),hits.slice(3).map(h=>h.power))
  assert.ok(Math.abs(forecast().hp-expected)<1e-7)
  step()
  assert.ok(Math.abs(m.hp-expected)<1e-7)
  assert.equal(forecast().hp,m.hp)
})

test('a soldier lets the volley through, a visible hero stops it, and either can detonate the orb',()=>{
  for(const slot of [0,1])for(const heroBlock of [false,true]){
    const {g,u,a,m,minion,step,forecast}=scene(142)
    a.ranks=[1,1,1]
    const block=heroBlock?g.makeHero(hero(166),1,1):minion(53,50,4000)
    if(heroBlock){g.heroes.push(block);g.units.push(block)}
    Object.assign(block,{x:53,y:50,hp:4000,max:4000,revealed:3})
    assert.ok(g.cast(a,slot,forwardCast))
    step(8)
    const visible=forecast().hp
    assert.equal(visible<=0,!heroBlock&&!slot)
    const concealed=g.concealed.bind(g)
    g.concealed=(e,team)=>e===block&&team===u.team||concealed(e,team)
    assert.ok(forecast().hp<=0)
    g.concealed=concealed
    step(12)
    assert.equal(m.hp,Math.max(0,visible))
    assert.ok(block.hp<4000)
  }
})

test('all six vortex pulses drift through new arrivals and never replay a spent scan',()=>{
  const {g,u,a,m,minion,step,forecast}=scene(142)
  a.ranks=[1,1,1]
  m.hp=4000
  const late=minion(59.9,50,4000)
  assert.ok(g.cast(a,1,forwardCast))
  step(6)
  const trace=laneSpellContacts(g,u.team,90)
  assert.deepEqual(trace.get(m).map(h=>h.tick),[11,26,41,56,71,86])
  assert.deepEqual(trace.get(late).map(h=>h.tick),[86])
  assert.equal(m.stun,0)
  assert.equal(g.cinders.length,0)
  assert.equal(g.fireballs[0].x,a.x)
  for(let i=0;i<6;i++){
    if(i)step(3)
    const before=m.hp
    const expected=forecast().hp
    assert.ok(expected<before)
    assert.equal(m.burning||0,i)
    if(i)assert.equal(g.cinders[0].ticks,i)
    step(i?11:10)
    assert.equal(m.hp,before)
    assert.equal(late.hp,4000)
    step()
    assert.ok(Math.abs(expected-m.hp)<1e-7)
    assert.equal(forecast().hp,m.hp)
  }
  assert.ok(late.hp<4000)
  assert.equal(late.stun,0)
  assert.equal(laneSpellContacts(g,u.team,15).size,0)
})

test('the direct stun and splash slow change which marching soldiers stay for the next pulse',()=>{
  const {g,u,a,m,minion,step}=scene(142)
  a.ranks=[1,1,1]
  m.hp=4000
  assert.ok(g.cast(a,1,forwardCast))
  step(16)
  const splash=minion(55.25,50.84,4000)
  const bait=g.add(0,'minion',{x:55.25,y:55},4000,0,1)
  Object.assign(bait,{lane:u.lane,speed:0})
  m.speed=splash.speed=3.5
  g.bot=(e,dt)=>{if(e===m||e===splash)Match.prototype.bot.call(g,e,dt)}
  const trace=laneSpellContacts(g,u.team,16)
  for(const e of [m,splash]){
    assert.deepEqual(trace.get(e).map(h=>h.tick),[1,16])
    assert.equal(e.stun,0)
    assert.ok(!e.cinderSlow)
    assert.equal(e.hp,4000)
  }
  step()
  assert.ok(m.stun>g.time)
  assert.equal(splash.stun,0)
  assert.ok(splash.cinderSlow>g.time)
  step(15)
  assert.equal(m.y,50)
  assert.ok(splash.y>52)
  for(const e of [m,splash])assert.equal(e.burning,2)
})

test('a fan can clear the first interceptor before the incoming orb chooses its center',()=>{
  const {g,u,a,m,minion,step,forecast}=scene(142)
  a.ranks=[1,1,1]
  m.hp=4000
  const blocker=minion(53,50,36)
  const fan=Object.assign(g.makeHero(hero(106),0,1),{x:51,y:50})
  g.heroes.push(fan)
  g.units.push(fan)
  assert.ok(g.cast(a,1,forwardCast))
  assert.ok(g.cast(fan,0,forwardCast))
  step(8)
  const trace=laneSpellContacts(g,u.team,12)
  assert.deepEqual(trace.get(blocker).map(h=>h.kind),['fan'])
  assert.deepEqual(trace.get(m).map(h=>[h.tick,h.kind]),[[9,'fan'],[9,'fire']])
  const expected=forecast().hp
  assert.equal(blocker.hp,36)
  assert.equal(fan.fan.seen.size,0)
  assert.equal(g.cinders.length,0)
  step(9)
  assert.equal(blocker.hp,0)
  assert.equal(g.cinders[0].first,m)
  assert.ok(Math.abs(expected-m.hp)<1e-7)
})

for(const [slot,name,first,last] of [[0,'Time Bomb',15,105],[2,'Time Lapse',17,167]]){
  test(name+' forecasts the released shot and both deadlines without advancing the real cast',()=>{
    const {g,a,m,u,step,forecast}=scene(118)
    a.ranks=[1,1,1]
    m.hp=4000
    assert.ok(g.cast(a,slot,forwardCast))
    step(7)
    assert.equal(forecast().hp,m.hp)
    step()
    const shot=g.timeShots[0],left=shot.left,seed=g.seed,jobs=g.queue.length
    const hits=laneSpellContacts(g,u.team,last).get(m)
    assert.deepEqual(hits.map(h=>[h.tick,h.power]),slot?[[9,500],[159,1500]]:[[7,200],[97,575]])
    const expected=forecast().hp
    assert.ok(expected<m.hp)
    assert.equal(g.seed,seed)
    assert.equal(shot.left,left)
    assert.equal(g.timeFields.length,0)
    assert.equal(g.queue.length,jobs)
    assert.ok(!m.bomb)
    assert.equal(m.silence,0)
    step(first-9)
    assert.equal(m.hp,4000)
    step()
    assert.equal(m.hp,expected)
    assert.equal(forecast().hp,m.hp)
    assert.equal(slot?g.timeFields[0].until:m.bomb.until,last/30)
    a.magic+=500
    g.hurt(m,a,1e6,true,true)
    step(last-first-12)
    const closing=forecast().hp
    assert.ok(closing<expected)
    step(11)
    assert.equal(m.hp,expected)
    step()
    assert.equal(m.hp,closing)
    assert.equal(laneSpellContacts(g,u.team,20).size,0)
  })

  test(name+' keeps the faster last hit and switches the HUD one tick before a bot must switch',()=>{
    const {g,a,m,u,other,step,forecast}=scene(118)
    a.ranks=[1,1,1]
    m.hp=4000
    assert.ok(g.cast(a,slot,forwardCast))
    step(last-14)
    m.hp=36
    assert.equal(lastHitGuide(g)?.unit,m)
    step()
    const previews=new Map()
    assert.equal(forecast().hp,m.hp)
    assert.equal(lastHitHint(g,m,previews),false)
    assert.equal(lastHitGuide(g,g.attackReach(),previews)?.unit,other)
    assert.equal(lanePlan(g,u,m).target,m)
    step()
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.attackMode='minion'
    assert.equal(g.attackTarget(),other)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    g.input.hover=null
    g.attack(u,g.attackTarget())
    step(11)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    assert.equal(other.hp,0)
    assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
  })

  test(name+' ignores unseen targets, retired owners and protected soldiers at both impacts',()=>{
    const {g,u,a,m,step,forecast}=scene(118)
    a.ranks=[1,1,1]
    m.hp=4000
    assert.ok(g.cast(a,slot,forwardCast))
    step(8)
    for(const at of [first,last]){
      assert.ok(forecast().hp<m.hp)
      const concealed=g.concealed.bind(g)
      g.concealed=(e,team)=>e===m&&team===u.team||concealed(e,team)
      assert.equal(forecast().hp,m.hp)
      g.concealed=concealed
      for(const [unit,key,value] of [[a,'retired',true],[m,'teleportGuards',1],[m,'shroud',9],[m,'invulnerable',9],[m,'untargetableUntil',9]]){
        const old=unit[key]
        unit[key]=value
        assert.equal(forecast().hp,m.hp,key)
        assert.equal(unit[key],value)
        unit[key]=old
      }
      if(at===first)step(last-8-10)
    }
  })
}

test('a lethal Time Bomb impact immediately blasts bystanders and never schedules another explosion',()=>{
  const {g,a,m,u,minion,step}=scene(118)
  const rim=minion(56,53,3000),outside=minion(56,53.001,3000)
  assert.ok(g.cast(a,0,forwardCast))
  step(8)
  const trace=laneSpellContacts(g,u.team,105)
  assert.deepEqual(trace.get(m).map(h=>h.power),[200])
  assert.deepEqual(trace.get(rim).map(h=>[h.tick,h.power]),[[7,575]])
  assert.ok(!trace.has(outside))
  const expected=laneForecast(g,u,rim,Math.hypot(6,3)).hp
  assert.ok(!rim.timeSlow)
  step(7)
  assert.equal(m.hp,0)
  assert.equal(rim.hp,expected)
  assert.equal(outside.hp,3000)
  assert.ok(rim.timeSlow>g.time)
  step(90)
  assert.equal(rim.hp,expected)
})

test('a released arrow that kills the carrier brings the blast forward without double-counting its damage',()=>{
  const {g,a,u,m,other,step,forecast}=scene(118)
  m.hp=3000
  other.x=55
  assert.ok(g.cast(a,0,forwardCast))
  step(16)
  const bomb=m.bomb
  assert.ok(bomb)
  g.attack(u,m)
  for(let i=0;i<12&&!g.shots.some(s=>s.u===u&&!s.launch);i++)step()
  const shot=g.shots.find(s=>s.u===u&&!s.launch)
  assert.ok(shot)
  assert.equal(laneSpellContacts(g,u.team,15).size,0)
  const before=m.hp,expected=forecast().hp
  assert.ok(expected<before)
  m.hp=1
  const trace=laneSpellContacts(g,u.team,15)
  assert.equal(trace.has(m),false)
  const [splash]=trace.get(other)
  assert.equal(splash.kind,'homing')
  assert.equal(splash.power,575)
  assert.equal(m.bomb,bomb)
  assert.equal(other.hp,60)
  step(splash.tick-1)
  assert.equal(other.hp,60)
  step()
  assert.equal(other.hp,0)
  assert.equal(m.hp,0)
})

test('a moving carrier brings the blast into range or walks it away while Time Lapse stays at the landing point',()=>{
  for(const slot of [0,2])for(const toward of [true,false]){
    const {g,u,a,m,minion,step}=scene(118)
    a.ranks=[1,1,1]
    m.hp=4000
    assert.ok(g.cast(a,slot,forwardCast))
    step((slot?167:105)-11)
    const start=m.y=53.65
    const target=minion(56,toward?50.05:51.25,3000)
    const bait=g.add(0,'minion',{x:m.x,y:start+(toward?-4:4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    m.speed=3.5
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const expected=laneForecast(g,u,target,Math.hypot(6,target.y-50)).hp
    assert.equal(expected<target.hp,!!slot||toward)
    assert.equal(m.y,start)
    step(10)
    assert.equal(target.hp,3000)
    assert.ok(Math.abs(m.y-start)>1)
    step()
    assert.equal(target.hp,expected)
  }
})

test('a hidden carrier never gives away a blast to the helmet, even when the bystander is visible',()=>{
  const {g,u,m,a,other,step}=scene(118)
  m.hp=4000
  other.x=55
  assert.ok(g.cast(a,0,forwardCast))
  step(97)
  const bomb=m.bomb
  assert.ok(bomb)
  assert.equal(lastHitHint(g,other),false)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,team)=>e===m&&team===u.team||concealed(e,team)
  assert.equal(lastHitHint(g,other),true)
  assert.equal(laneSpellContacts(g,u.team,12).size,0)
  assert.equal(m.bomb,bomb)
  g.concealed=concealed
  assert.equal(lastHitHint(g,other),false)
  step(8)
  assert.equal(other.hp,0)
})

test('an unobstructed Time Lapse covers its endpoint and a missed Time Bomb has no splash',()=>{
  for(const slot of [0,2]){
    const {g,u,a,m,other,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    m.y=53
    other.y=56
    m.hp=4000
    assert.ok(g.cast(a,slot,forwardCast))
    step(8)
    const trace=laneSpellContacts(g,u.team,25)
    assert.equal(trace.has(m),!!slot)
    if(slot)assert.deepEqual(trace.get(m).map(h=>h.tick),[25])
    assert.equal(trace.has(other),false)
    step(25)
    assert.equal(m.hp<4000,!!slot)
    assert.equal(other.hp,60)
    assert.equal(g.timeFields.length,slot?1:0)
  }
})

for(const via of [false,true]){
  test('Earworm switches the helmet and bot on a '+(via?'locked bounce':'released throw')+' without overriding manual aim',()=>{
    const {g,a,u,m,other,minion,step,forecast}=scene(184)
    const relay=via&&minion(54,50,3000)
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,1,forwardCast))
    step(5)
    assert.equal(lastHitGuide(g)?.unit,m)
    assert.equal(laneSpellContacts(g,u.team,24).size,0)
    step()
    if(via){
      assert.equal(lastHitGuide(g)?.unit,m)
      step(2)
      // The HUD includes input on the next tick. A bot can still
      // release one tick earlier and beat this bounce.
      assert.equal(lastHitGuide(g)?.unit,other)
      assert.equal(forecast().hp,m.hp)
      assert.equal(lanePlan(g,u,m).target,m)
      step(3)
      assert.equal(g.notes[0].target,m)
      assert.ok(relay.hp<3000)
    }
    const n=g.notes[0],visits=[...n.visits],seed=g.seed,trail=n.trail.slice()
    const previews=new Map()
    assert.equal(lastHitHint(g,m,previews),false)
    assert.equal(lastHitGuide(g,g.attackReach(),previews)?.unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.attackMode='minion'
    assert.equal(g.attackTarget(),other)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    g.input.hover=null
    assert.equal(g.seed,seed)
    assert.deepEqual([...n.visits],visits)
    assert.deepEqual(n.trail,trail)
    assert.equal(m.hp,36)
    g.attack(u,g.attackTarget())
    step(via?9:8)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(5)
    assert.equal(other.hp,0)
    assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
  })
}

test('Earworm forecasts only remaining visits with reduced damage and stun on the second impact',()=>{
  const {g,u,a,m,minion,step,forecast}=scene(184)
  a.ranks=[1,1,1]
  m.hp=3000
  const second=minion(56,51,4000)
  assert.ok(g.cast(a,1,forwardCast))
  step(6)
  const n=g.notes[0],power=n.damage
  const trace=laneSpellContacts(g,u.team,30)
  assert.deepEqual(trace.get(m).map(h=>[h.tick,h.power]),[[9,power],[19,power/4]])
  assert.deepEqual(trace.get(second).map(h=>h.tick),[14,24])
  assert.equal(m.stun,0)
  assert.equal(n.contacts,0)
  a.magic+=500
  step(9)
  const hp=m.hp,expected=forecast().hp,stun=m.stun
  assert.ok(expected<hp)
  assert.deepEqual(laneSpellContacts(g,u.team,30).get(m).map(h=>h.power),[power/4])
  assert.equal(n.visits.get(m),1)
  step(9)
  assert.equal(m.hp,hp)
  step()
  assert.equal(m.hp,expected)
  assert.equal(m.stun,stun)
  assert.equal(forecast().hp,expected)
  step(6)
  assert.equal(g.notes.length,0)
})

test('an already locked Earworm cannot switch to a different target after losing sight, life or chain time',()=>{
  const {g,u,a,m,minion,step,forecast}=scene(184)
  a.ranks=[1,1,1]
  const relay=minion(54,50,4000)
  assert.ok(g.cast(a,1,forwardCast))
  step(11)
  const n=g.notes[0]
  assert.equal(n.target,m)
  const visible=g.concealed.bind(g)
  g.concealed=(e,team)=>e===m&&team===u.team||visible(e,team)
  assert.equal(laneSpellContacts(g,u.team,30).size,0)
  g.concealed=visible
  for(const [e,key,value] of [[a,'retired',true],[n,'life',m.life+1],[n,'chainEnd',g.time+.05],
    [m,'shroud',1],[m,'untargetableUntil',1],[m,'invulnerable',1]]){
    const old=e[key]
    e[key]=value
    assert.equal(laneSpellContacts(g,u.team,30).size,0,key)
    assert.equal(e[key],value)
    e[key]=old
  }
  assert.equal(n.visits.get(relay),1)
  g.hurt(m,a,1e6,true,true)
  assert.ok(forecast().hp<=0)
  step(10)
  assert.equal(m.hp,0)
})

test('a protected first soldier can relay Earworm, while a Shroud stops it before the next target',()=>{
  for(const blocked of [false,true]){
    const {g,a,u,m,minion,step,forecast}=scene(184)
    a.ranks=[1,1,1]
    const first=minion(54,50,1)
    if(blocked)Object.assign(first,{shroud:1,ranks:[1,1,1]})
    else first.teleportGuards=1
    assert.ok(g.cast(a,1,forwardCast))
    step(9)
    assert.equal(forecast().hp<=0,!blocked)
    const trace=laneSpellContacts(g,u.team,25)
    assert.ok(!trace.has(first))
    assert.equal(trace.has(m),!blocked)
    assert.equal(first.hp,1)
    if(blocked)assert.equal(first.shroud,1)
    step(12)
    assert.equal(m.hp===0,!blocked)
    assert.equal(first.hp,1)
  }
})

test('a moving wave can cross the first sweep and change the stun path before a last hit',()=>{
  for(const toward of [true,false]){
    const {g,a,u,m,step,forecast}=scene(184)
    a.ranks=[1,1,1]
    m.hp=3000
    a.y=53.65
    m.y=toward?55.5:54.4
    u.y=a.y
    const bait=g.add(0,'minion',{x:m.x,y:m.y+(toward?-4:4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    assert.ok(g.cast(a,1,forwardCast))
    step(6)
    const start=m.y
    m.speed=3.5
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const expected=forecast().hp
    assert.equal(expected<m.hp,toward)
    assert.equal(m.y,start)
    assert.equal(m.stun,0)
    step(9)
    assert.equal(m.hp,expected)
    assert.equal(m.stun>g.time,toward)
  }
})

test('a committed arrow can remove the first relay and turn a delayed bounce into a direct hit',()=>{
  for(const hp of [1,500]){
    const {g,u,a,m,minion,step,forecast}=scene(184)
    const relay=minion(54,50,hp)
    a.ranks=[1,1,1]
    g.attack(u,relay)
    assert.ok(g.cast(a,1,forwardCast))
    step(6)
    assert.ok(g.shots.some(s=>s.u===u&&!s.launch))
    const trace=laneSpellContacts(g,u.team,20)
    assert.equal(trace.get(m)[0].tick,hp===1?9:15)
    assert.equal(forecast().hp<=0,hp===1)
    assert.equal(relay.hp,hp)
    step(3)
    assert.equal(relay.hp===0,hp===1)
    step(6)
    assert.equal(m.hp===0,hp===1)
    step(6)
    assert.equal(m.hp,0)
  }
})

test('Earworm can leave a defeated hero but cannot bounce back to that life',()=>{
  for(const health of [1,3000]){
    const {g,u,a,m,step}=scene(184)
    m.hp=3000
    const h=Object.assign(g.makeHero(hero(166),1,1),{x:54,y:50,hp:health,max:3000,revealed:10})
    g.units.push(h)
    g.heroes.push(h)
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,1,forwardCast))
    step(6)
    const hits=laneSpellContacts(g,u.team,40).get(m)
    assert.deepEqual(hits.map(h=>h.tick),health===1?[15]:[15,35])
    assert.equal(h.hp,health)
    step(35)
    assert.equal(h.hp===0,health===1)
    assert.ok(Math.abs(m.hp-(3000-hits.reduce((sum,h)=>sum+h.power/1.1,0)))<1e-7)
  }
})

for(const [id,slot,name,release,impact] of [[169,1,'Afterglow',8,23],[112,0,'Blowfish Grenade',3,18],[112,2,'Air Support',1,22]]){
  test(name+' switches Last Hit on the tie, respects manual aim and leaves random selection untouched',()=>{
    const {g,u,a,m,other,step}=scene(id)
    a.ranks=[1,1,1]
    let samples=0
    g.sample=values=>{samples++;return values.includes(m)?m:values.at(-1)}
    assert.ok(g.cast(a,slot,forwardCast))
    step(release-1)
    const trace=()=>laneSpellContacts(g,u.team,30).get(m)
    assert.equal(trace(),undefined)
    step()
    const before=samples
    assert.deepEqual(trace().map(h=>[h.tick,h.magic]),[[impact-release,id===169]])
    assert.equal(samples,before)
    step(impact-14-release)
    assert.equal(lastHitGuide(g)?.unit,m)
    step()
    const previews=new Map()
    assert.equal(lastHitHint(g,m,previews),false)
    assert.equal(lastHitGuide(g,g.attackReach(),previews)?.unit,other)
    assert.equal(lanePlan(g,u,m).target,m)
    step()
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.attackMode='minion'
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    g.input.hover=null
    assert.equal(g.attackTarget(),other)
    g.attack(u,other)
    step(11)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    assert.equal(other.hp,0)
    assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
  })

  test(name+' uses the released damage and correct defense after the owner falls',()=>{
    const {a,g,u,m,step,forecast}=scene(id)
    a.ranks=[1,1,1]
    m.hp=1300
    g.sample=values=>values.includes(m)?m:values.at(-1)
    assert.ok(g.cast(a,slot,forwardCast))
    step(impact-8)
    a.ranks[slot]++
    a.hp=0
    const hp=forecast().hp
    assert.ok(hp<m.hp&&hp>0)
    a.retired=true
    assert.equal(forecast().hp,m.hp)
    a.retired=false
    const concealed=g.concealed
    g.concealed=e=>e===m
    assert.equal(forecast().hp,m.hp)
    g.concealed=concealed
    step(8)
    assert.equal(m.hp,hp)
  })
}

test('Afterglow and Grenade follow soldiers crossing each boundary without moving the live wave',()=>{
  for(const [id,slot,impact,radius] of [[169,1,23,3],[112,0,18,2.5]])for(const toward of [true,false]){
    const {g,u,a,m,step,forecast}=scene(id)
    a.ranks=[1,1,1]
    m.hp=3000
    assert.ok(g.cast(a,slot,forwardCast))
    step(impact-12)
    const start=m.y=50+radius+(toward?.65:-.9)
    m.speed=3.5
    const bait=g.add(0,'minion',{x:m.x,y:start+(toward?-4:4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const expected=forecast().hp
    assert.equal(expected<m.hp,toward)
    assert.equal(m.y,start)
    assert.ok(!m.grenadeSlow&&!m.sunSlow)
    step(12)
    assert.equal(m.hp,expected)
    assert.equal(!!(m.grenadeSlow||m.sunSlow),toward)
  }
})

for(const [id,slot,name,release,first] of [[110,0,'Arrows of Gold',0,24],[152,2,'Winter Is Here',6,21],[152,1,'Frigid Prison',9,36]]){
  test(name+' switches Last Hit on the impact tie, leaving the manual target untouched',()=>{
    const {g,u,a,m,other,step}=scene(id)
    Object.assign(a,{ranks:[1,1,1],shield:0,combatUntil:5})
    assert.ok(g.cast(a,slot,forwardCast))
    const trace=()=>laneSpellContacts(g,u.team,40).get(m)
    if(release){
      step(release-1)
      assert.equal(trace(),undefined)
      step()
    }
    assert.deepEqual(trace().map(h=>h.tick),[first-release])
    step(first-release-14)
    assert.equal(lastHitGuide(g)?.unit,m)
    step()
    const previews=new Map()
    assert.equal(lastHitHint(g,m,previews),false)
    assert.equal(lastHitGuide(g,g.attackReach(),previews)?.unit,other)
    assert.equal(lanePlan(g,u,m).target,m)
    step()
    assert.equal(lanePlan(g,u,m).target,other)
    const concealed=g.concealed
    g.concealed=e=>e===m
    assert.equal(trace(),undefined)
    g.concealed=concealed
    a.life++
    assert.equal(trace(),undefined)
    a.life--
    g.input.attackMode='minion'
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    g.input.hover=null
    g.attack(u,g.attackTarget())
    step(11)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    assert.equal(other.hp,0)
    assert.ok(g.fx.some(f=>f.lastHit&&f.text==='+54g'))
  })

  if(slot===1)continue
  test(name+' respects late arrivals, blocked visits and per-life repeat clocks without spending a live scan',()=>{
    const {g,u,a,m,minion,step}=scene(id)
    Object.assign(a,{ranks:[1,1,1],shield:0,combatUntil:5})
    const late=minion(56,50,4000),blocked=minion(56,50,4000)
    m.hp=4000
    blocked.invulnerable=late.untargetableUntil=(first+1)/tickRate
    assert.ok(g.cast(a,slot,forwardCast))
    step(first-1)
    const field=g.pulseFields[0],gap=id===110?8:3
    const times=e=>laneSpellContacts(g,u.team,31).get(e)?.map(h=>h.tick)
    assert.deepEqual(times(m),[1,16,31])
    assert.deepEqual(times(late),[gap+1,gap+16])
    assert.deepEqual(times(blocked),[16,31])
    assert.equal(field.next,0)
    for(const e of [m,late,blocked])assert.equal(field.visits.has(e),false)
    step()
    assert.ok(m.hp<4000)
    assert.equal(late.hp,4000)
    assert.equal(blocked.hp,4000)
    const spent=field.visits.get(m)
    assert.equal(times(m)[0],15)
    assert.equal(times(blocked)[0],15)
    m.life++
    assert.equal(times(m)[0],gap)
    m.life--
    assert.equal(field.visits.get(m),spent)
    step(gap)
    assert.equal(late.hp,m.hp)
    assert.equal(blocked.hp,4000)
    step(15-gap)
    assert.equal(blocked.hp,late.hp)
    assert.ok(m.hp<late.hp)
    assert.ok(id===110?m.featherSlow>g.time:m.frostEnd>g.time)
  })
}

test('Prison can start or expire between consecutive icicles without transferring the bonus to the wrong hits',()=>{
  for(const mode of ['before','during','expires']){
    const {g,u,a,m,step,forecast}=scene(152,152)
    a.ranks=u.ranks=[1,1,1]
    u.hits=2
    m.hp=4000
    if(mode==='expires')m.frozen=12/tickRate
    else{
      assert.ok(g.cast(a,1,forwardCast))
      step(mode==='before'?28:24)
    }
    const frozen=m.frozen,plan=forecast()
    assert.deepEqual(laneContacts(g,u,m,6).at,[10,13,15])
    assert.equal(m.frozen,frozen)
    g.attack(u,m)
    step(15)
    assert.ok(Math.abs(plan.hp-plan.damage-m.hp)<1e-6)
  }
})

test('marching soldiers can enter a later scan and leave again under the actual movement penalty',()=>{
  for(const [id,slot,first,radius] of [[110,0,24,3],[152,2,21,5]]){
    const {g,u,a,m,step}=scene(id)
    Object.assign(a,{ranks:[1,1,1],shield:0,combatUntil:5})
    m.hp=4000
    assert.ok(g.cast(a,slot,forwardCast))
    step(first-2)
    const start=m.y=50+radius+.4
    m.speed=3.5
    const bait=g.add(0,'minion',{x:m.x,y:start-4},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const hits=()=>laneSpellContacts(g,u.team,30).get(m)?.map(h=>h.tick)??[]
    const planned=hits()
    assert.ok(planned[0]>2)
    assert.equal(m.y,start)
    assert.ok(!m.featherSlow&&!m.frostEnd)
    step(planned[0]-1)
    assert.equal(m.hp,4000)
    step()
    assert.ok(m.hp<4000)
    bait.y=m.y+4
    const next=hits(),actual=[]
    for(let n=1;n<=30;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,next)
    assert.ok(m.y>50+radius)
  }
})

test('a protected hero in front of the wave stops Sling, without disclosing a hidden blocker',()=>{
  for(const hidden of [false,true]){
    const {g,u,a,m,other,step,forecast,launch}=scene(153)
    const p=launch(),e=g.heroes[5]
    Object.assign(e,{x:a.x+4,y:a.y,immune:3,revealed:hidden?0:3,hiddenUntil:hidden?3:0})
    const seed=g.seed
    assert.equal(forecast().hp>0,!hidden)
    assert.ok(lastHitGuide(g).unit===(hidden?other:m))
    assert.ok(!p.seen.size&&!e.dagger&&!m.dagger)
    assert.equal(g.seed,seed)
    step(8)
    assert.ok(!g.daggers.length&&!e.dagger&&!m.dagger)
    assert.equal(m.hp,36)
    assert.ok(lastHitHint(g,m))
  }
})

test('Sling reads each soldier position before walking and never slows the live wave during a preview',()=>{
  for(const toward of [true,false]){
    const {g,u,a,m,launch,step,forecast}=scene(153)
    a.y=u.y=53.65
    m.y=toward?55.6:54.85
    m.hp=3000
    const bait=g.add(0,'minion',{x:m.x,y:m.y+(toward?-4:4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    const p=launch(),start=m.y
    m.speed=3.5
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const expected=forecast().hp
    assert.equal(expected<m.hp,toward)
    assert.equal(m.y,start)
    assert.ok(!m.daggerSlow&&!m.dagger&&!p.seen.size)
    step(12)
    assert.equal(m.hp,expected)
    assert.equal(!!m.dagger,toward)
  }
})

test('a marked soldier is skipped only if the burst beats or ties the player attack',()=>{
  for(const offset of [0,1]){
    const {g,u,a,m,d,step,forecast,other}=scene(153)
    const n=laneContacts(g,u,m,d).at[0]
    m.dagger={owner:a,life:a.life,base:140,rate:.12,until:(n+offset)/30}
    m.shroud=2
    assert.equal(forecast().hp>0,!!offset)
    assert.equal(lanePlan(g,u,m).target===other,!offset)
    assert.equal(m.shroud,2)
    assert.ok(m.dagger)
    g.attack(u,m)
    step(n)
    assert.equal(m.hp,0)
    assert.equal(g.fx.some(f=>f.lastHit),!!offset)
  }
})

test('a Sling burst between icicles includes damage already dealt by the first icicle',()=>{
  const {g,u,a,m,d,step,forecast}=scene(153,152,2)
  u.hits=2
  m.hp=2500
  const at=laneContacts(g,u,m,d).at
  assert.ok(at[1]>at[0])
  const mark=m.dagger={owner:a,life:a.life,base:140,rate:.12,until:at[1]/30}
  const hit=forecast()
  assert.equal(m.hp,2500)
  assert.ok(m.dagger===mark)
  g.attack(u,m)
  step(at.at(-1))
  assert.ok(!m.dagger)
  assert.ok(Math.abs(m.hp-(hit.hp-hit.damage))<1e-7,[m.hp,hit.hp,hit.damage])
})

test('an attached dagger needs no new target lock, while physical immunity still prevents the burst',()=>{
  for(const immune of [false,true]){
    const {g,a,m,step,forecast}=scene(153)
    m.hp=3000
    m.untargetableUntil=.2
    m.immune=immune ? .2 : 0
    m.dagger={owner:a,life:a.life,base:140,rate:.12,until:.1}
    const expected=forecast().hp
    assert.equal(expected<3000,!immune)
    assert.ok(m.dagger)
    step(3)
    assert.equal(m.hp,expected)
    assert.ok(!m.dagger)
  }
})

function marchingDaji(slot,dx,dy,side=0){
  const state=scene(109),{g,u,a,m,step}=state
  state.other.y=57
  a.y=u.y=53.65
  m.y=a.y+side
  m.hp=m.max
  m.baseDefense.resist=270
  const bait=g.add(0,'minion',{x:m.x+dx,y:m.y+dy},4000,0,1)
  Object.assign(bait,{lane:u.lane,speed:0})
  castLane(state,slot)
  step([11,8,15][slot])
  m.speed=3.5
  g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
  return state
}

test('a soldier crossing Soul Impact can take or escape a lethal hit before the next tap',()=>{
  for(const toward of [true,false]){
    const {g,u,m,step,forecast,other}=marchingDaji(0,0,toward?-4:4,toward?2.65:1.9)
    m.hp=36
    const y=m.y,p=g.dajiShots[0],target=toward?other:m
    assert.equal(forecast().hp<=0,toward)
    assert.equal(lastHitHint(g,m),!toward)
    assert.equal(lastHitGuide(g).unit,target)
    assert.equal(lanePlan(g,u,m).target,target)
    assert.ok(m.y===y&&!p.struck.has(m))
    step(12)
    assert.equal(m.hp===0,toward)
    assert.equal(p.struck.has(m),toward)
  }
})

for(const [slot,name,closing,fleeing] of [
  [0,'Soul Impact',[6],[8]],
  [1,'Strike a Pose',[10],[16]],
  [2,'Heartbreaker',[1,3,6,8,10],[1,5,9,13,18]]
]){
  test(name+' follows approaching and retreating soldiers without moving them in the preview',()=>{
    for(const [dx,ticks] of [[-4,closing],[4,fleeing]]){
      const {g,u,m,step,forecast}=marchingDaji(slot,dx,0)
      const x=m.x,seed=g.seed,p=g.dajiShots[0],cache=new Map()
      const hits=laneSpellContacts(g,u.team,24,cache)
      assert.deepEqual(hits.get(m).map(h=>h.tick),ticks)
      assert.equal(laneSpellContacts(g,u.team,20,cache),hits)
      const expected=forecast(15).hp
      assert.ok(!m.captivated&&!m.stun&&m.x===x&&!p.struck.size&&g.seed===seed)
      const actual=[]
      for(let n=1;n<=20;n++){
        const hp=m.hp
        step()
        if(m.hp<hp)actual.push(n)
      }
      assert.deepEqual(actual,ticks)
      assert.ok(Math.abs(expected-m.hp)<1e-7)
      assert.equal(m.stun>g.time,slot===1)
      assert.equal(m.stacksMagic,slot===2?3:1)
    }
  })
}

test('an immune soldier spends a crossing wave but saves full power for the first unblocked heart',()=>{
  for(const slot of [0,2]){
    const {g,u,m,step,forecast}=marchingDaji(slot,-4,0)
    const p=g.dajiShots[0]
    m.invulnerable=advanceTime(g.time,(slot?2:7)/30)
    const hits=laneSpellContacts(g,u.team,20).get(m)??[]
    assert.deepEqual(hits.map(h=>h.power),slot?[p.power,p.power/2,p.power/2,p.power/2]:[])
    const hp=forecast(15).hp
    assert.ok(!p.struck.has(m))
    step(20)
    assert.ok(Math.abs(hp-m.hp)<1e-7)
    assert.ok(p.struck.has(m))
  }
})

test('Soul Impact advances a carried Time Bomb only if it defeats the carrier',()=>{
  for(const lethal of [true,false]){
    const {g,u,m,a,other,step}=scene(118)
    m.hp=4000
    m.baseDefense.resist=270
    Object.assign(other,{x:56,y:52.7,hp:2000})
    assert.ok(g.cast(a,0,forwardCast))
    step(16)
    const bomb=m.bomb
    assert.ok(bomb)
    const fox=Object.assign(g.makeHero(hero(109),u.team,2),{x:50,y:50,ranks:[1,1,1]})
    g.units.push(fox)
    g.heroes.push(fox)
    assert.ok(g.cast(fox,0,forwardCast))
    step(11)
    m.hp=lethal?440:460
    const hp=laneForecast(g,u,other,Math.hypot(6,2.7)).hp
    assert.equal(hp<other.hp,lethal)
    assert.equal(m.bomb,bomb)
    step(6)
    assert.equal(other.hp,2000)
    step()
    assert.equal(m.hp===0,lethal)
    assert.equal(other.hp,hp)
  }
})

test('Oak Bolt weakens only for soldiers still crossing its path when the bolt reaches them',()=>{
  for(const toward of [true,false])for(const count of [1,2,3]){
    const state=scene(174,169,6,9)
    const {g,u,a,m,step,forecast,minion}=state
    a.y=u.y=m.y=53.65
    m.hp=3000
    const line=Array.from({length:count},(_,i)=>minion(m.x-3+i*.7,m.y+(toward?1.3:.75),3000))
    const bait=g.add(0,'minion',{x:m.x-3,y:line[0].y+(toward?-4:4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    castLane(state)
    step(20)
    const p=g.oakBolts[0],x=p.x
    for(const b of line)b.speed=3.5
    g.bot=(e,dt)=>{if(line.includes(e))Match.prototype.bot.call(g,e,dt)}
    const expected=forecast().hp
    const [hit]=laneSpellContacts(g,u.team,12).get(m)
    assert.equal(hit.power,p.damage*(toward?1-.15*count:1))
    assert.ok(!p.seen.size&&p.x===x&&line.every(b=>b.hp===3000))
    for(let n=0;n<hit.tick;n++){
      assert.equal(forecast().hp,expected)
      step()
    }
    assert.equal(p.seen.size,toward?count+1:1)
    assert.equal(m.hp,expected)
  }
})

test('Oak Bolt keeps its penalty for fallen targets but skips soldiers an earlier burst defeats',()=>{
  for(const burst of [true,false]){
    const state=scene(174,169,6,10)
    const {g,u,m,a,step,forecast,minion}=state
    m.hp=3000
    const line=[2,3,4].map(d=>minion(a.x+d,a.y,10))
    castLane(state)
    step(20)
    const p=g.oakBolts[0]
    if(burst)for(const b of line)
      b.dagger={owner:a,life:a.life,base:140,rate:.12,until:advanceTime(g.time,2/30)}
    const expected=forecast().hp
    const [hit]=laneSpellContacts(g,u.team,14).get(m)
    assert.equal(hit.power,p.damage*(burst?1:1-.15*line.length))
    assert.ok(line.every(b=>b.hp===10)&&!p.seen.size)
    step(5)
    assert.ok(line.every(b=>!b.hp))
    assert.equal(p.seen.size,burst?0:line.length)
    assert.equal(forecast().hp,expected)
    assert.equal(m.hp,3000)
    step(hit.tick-5)
    assert.equal(m.hp,expected)
  }
})

test('the helmet and bot keep a soldier walking out of Oak Bolt and skip one entering it',()=>{
  for(const toward of [true,false]){
    const state=scene(174)
    const {g,u,m,a,step,other}=state
    a.y=u.y=53.65
    m.y=toward?54.95:54.4
    const bait=g.add(0,'minion',{x:m.x,y:m.y+(toward?-4:4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    castLane(state)
    step(20)
    m.speed=3.5
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const target=toward?other:m
    assert.equal(lastHitGuide(g).unit,target)
    assert.equal(lanePlan(g,u,m).target,target)
    assert.equal(lastHitHint(g,m),!toward)
    step(12)
    assert.equal(!m.hp,toward)
  }
})

function crossingBasic(id,toward,swing=0){
  const state=scene(id)
  const {g,u,a,m,launch,minion}=state
  a.y=u.y=53.65
  if(swing)Object.assign(a,{swing:swing-1,attackAt:-.2})
  const p=launch(minion(56,a.y,4000))
  m.y=a.y-(p.side??0)+(p.width??1)+(toward?.1:-.1)
  const bait=g.add(0,'minion',{x:m.x,y:m.y+(toward?-4:4)},4000,0,1)
  Object.assign(bait,{lane:u.lane,speed:0})
  m.speed=3.5
  g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
  return {...state,p}
}

for(const [id,name] of [[110,'Keen Feathers'],[112,'Strafe']]){
  test(name+' switches Last Hit and the bot only for a soldier inside the strip at contact',()=>{
    for(const swing of id===110?[0,1,2]:[0])for(const toward of [true,false]){
      const {g,u,a,m,p,other,forecast,step}=crossingBasic(id,toward,swing)
      const target=toward?other:m,y=m.y,seed=g.seed
      const before=[p.x,p.y,p.left,p.distance,p.flight&&{...p.flight}]
      const cache=new Map()
      assert.equal(lastHitHint(g,m,cache),!toward)
      assert.equal(lastHitGuide(g,g.attackReach(),cache).unit,target)
      assert.equal(lanePlan(g,u,m).target,target)
      const hp=forecast().hp
      assert.equal(hp<=0,toward)
      assert.equal(m.y,y)
      assert.equal(g.seed,seed)
      assert.ok(!p.seen.has(m))
      assert.deepEqual([p.x,p.y,p.left,p.distance,p.flight],before)
      if(id===112)interruptBarrage(g,a)
      step(12)
      assert.equal(!m.hp,toward)
      assert.equal(p.seen.has(m),toward)
    }
  })

  test(name+' bypasses a spell guard and never spends a blocked basic a second time',()=>{
    for(const blocked of [true,false]){
      const {g,u,m,p,step,forecast}=crossingBasic(id,true)
      m.hp=3000
      m.shroud=g.time+1
      const [hit]=laneSpellContacts(g,u.team,12).get(m)
      if(blocked)m.invulnerable=advanceTime(g.time,(hit.tick+1)/tickRate)
      const expected=forecast().hp
      assert.equal(expected===m.hp,blocked)
      assert.ok(m.shroud>g.time&&!p.seen.has(m))
      step(hit.tick)
      assert.ok(m.shroud>g.time&&p.seen.has(m))
      assert.equal(m.hp,expected)
      step(6)
      assert.equal(m.hp,expected)
    }
  })
}

test('each Strafe round joins the forecast on release and a canceled round never does',()=>{
  for(const count of [1,2,3]){
    const {g,u,a,m,launch,step,forecast}=scene(112)
    m.hp=m.max
    launch()
    const times=[g.time,...g.queue.filter(j=>j.fn.strafe).map(j=>j.at)]
    assert.equal(times.length,3)
    for(const [n,at] of times.entries()){
      while(g.time+1e-8<at){
        assert.equal(forecast(40).hp,m.hp)
        step()
      }
      const p=g.strafes[0]
      assert.equal(!!p,n<count)
      if(!p)continue
      const predicted=forecast(40).hp
      assert.ok(predicted<m.hp&&!p.seen.has(m))
      assert.equal(laneSpellContacts(g,u.team,50).get(m).length,1)
      if(n+1===count)interruptBarrage(g,a)
      step(5)
      assert.equal(m.hp,predicted)
      assert.ok(p.seen.has(m))
    }
  }
})

function marchTo(g,u,m,dy,dx=0){
  const bait=g.add(u.team,'minion',{x:m.x+dx,y:m.y+dy},4000,0,1)
  Object.assign(bait,{lane:u.lane,speed:0})
  m.speed=3.5
  g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
}

for(const legacy of [false,true]){
  test((legacy?'Widening Legacy':'Wish')+' wave follows a crossing soldier after the bolt loses its lock',()=>{
    for(const toward of [true,false]){
      const state=scene(537,169,5)
      const {g,u,a,m,other,step,forecast,minion}=state
      a.y=u.y=53.65
      other.y=50.5
      const primary=minion(55,a.y,5000)
      releaseBolt(state,primary,true,legacy)
      primary.life++
      const p=g.thunderWaves[0]
      const start=m.y=a.y+(legacy?2.5:1.4)+(toward?.25:-.25)
      marchTo(g,u,m,toward?-4:4)
      const cache=new Map(),target=toward?other:m
      assert.equal(lastHitGuide(g,g.attackReach(),cache).unit,target)
      assert.equal(lastHitHint(g,m,cache),!toward)
      assert.equal(lanePlan(g,u,m).target,target)
      const hp=forecast().hp
      assert.equal(hp<=0,toward)
      assert.equal(p.age,0)
      assert.deepEqual([...p.seen],[primary])
      assert.equal(m.y,start)
      step(10)
      assert.equal(!m.hp,toward)
      assert.equal(p.seen.has(m),toward)
    }
  })
}

test('a Legacy bolt pursues Blade Tempest before deciding whether to bounce to a soldier',()=>{
  for(const enhanced of [false,true])for(const toward of [false,true]){
    const state=scene(537,169,5)
    const {g,u,a,m,other,step}=state
    other.hp=0
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:m.x,y:m.y+(toward?5.3:4.7),ranks:[1,1,1],revealed:10,nextShop:100
    })
    g.heroes.push(e)
    g.units.push(e)
    Object.assign(a,{x:e.x-6,y:e.y})
    const shot=releaseBolt(state,e,enhanced,true)
    assert.ok(g.cast(e,1,{x:0,y:toward?-1:1}))
    if(!enhanced){
      assert.equal(m.hp,0)
      step(10)
      assert.equal(m.hp,0)
      continue
    }
    const read=()=>laneSpellContacts(g,u.team,12).get(m)?.map(h=>[h.kind,h.tick])??[]
    const snapshot=()=>[shot.x,shot.y,e.x,e.y,e.hp,g.seed,g.queue.length]
    const before=snapshot()
    assert.deepEqual(read(),toward?[['homing',9]]:[])
    assert.equal(lastHitHint(g,m),!toward)
    shot.life++
    assert.deepEqual(read(),[])
    shot.life--
    const visible=g.concealed.bind(g)
    g.concealed=(v,t)=>v===e||visible(v,t)
    assert.deepEqual(read(),[])
    g.concealed=visible
    assert.deepEqual(snapshot(),before)
    step(8)
    assert.equal(m.hp,36)
    assert.ok(!shot.done)
    step()
    assert.ok(shot.done)
    assert.equal(m.hp,toward?0:36)
  }
})

test('the final queued Legacy jump follows its moving anchor across the six-unit boundary',()=>{
  for(const toward of [false,true]){
    const state=scene(537,169,5)
    const {g,u,a,m,other,minion,step}=state
    other.hp=0
    const primary=minion(m.x,m.y+8,5000),first=minion(m.x,m.y+7,5000)
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:m.x,y:m.y+(toward?6.3:5.7),ranks:[1,1,1],revealed:10,nextShop:100
    })
    g.heroes.push(e)
    g.units.push(e)
    Object.assign(a,{x:primary.x-6,y:primary.y})
    releaseBolt(state,primary,false,true)
    // Start the dash on the first hit. The third jump now samples
    // its travel after two consecutive two-tick delays.
    assert.ok(g.cast(e,1,{x:0,y:toward?-1:1}))
    let arc
    for(let n=0;n<20;n++){
      step()
      arc=g.queue.find(job=>job.fn.echo)?.fn.echo
      if(arc?.from===e)break
    }
    assert.ok(arc?.from===e)
    const hits=laneSpellContacts(g,u.team,6).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.kind,h.tick]),toward?[['echo',2]]:[])
    assert.equal(lastHitHint(g,m),!toward)
    assert.deepEqual([...arc.seen],[primary,first,e])
    step()
    assert.equal(m.hp,36)
    step()
    assert.equal(arc.seen.has(m),toward)
    assert.equal(m.hp,toward?0:36)
  }
})

test('Legacy measures the bounce radius from both soldiers at bolt impact',()=>{
  for(const toward of [true,false])for(const moveSource of [true,false]){
    const state=scene(537,169,5)
    const {g,u,a,m,other,step,forecast,minion}=state
    Object.assign(other,{x:37,y:62})
    a.y=u.y=51
    const primary=minion(55,51,5000)
    const shot=releaseBolt(state,primary,true,true)
    m.y=primary.y+6+(toward?.25:-.25)
    m.hp=3000
    marchTo(g,u,moveSource?primary:m,toward!==moveSource?-4:4)
    const x=shot.x,y=shot.y
    const expected=forecast().hp
    assert.equal(expected<m.hp,toward)
    assert.equal(shot.x,x)
    assert.equal(shot.y,y)
    assert.ok(!g.queue.some(j=>j.fn.echo))
    const trace=laneSpellContacts(g,u.team,12)
    assert.equal(trace.has(m),toward)
    if(toward)assert.equal(trace.get(m)[0].tick,trace.get(primary)[0].tick)
    step(12)
    assert.equal(m.hp,expected)
  }
})

test('a moving bolt target changes the impact tick without moving the real projectile',()=>{
  const times=[]
  for(const dx of [-4,0,4]){
    const state=scene(537,169,5)
    const {g,u,m,step}=state
    m.hp=3000
    const shot=releaseBolt(state,m,true,false)
    if(dx)marchTo(g,u,m,0,dx)
    const x=shot.x
    const hits=laneSpellContacts(g,u.team,20).get(m)
    assert.deepEqual(hits.map(h=>h.magic),[true,false])
    assert.equal(hits[0].tick,hits[1].tick)
    const n=hits[0].tick
    times.push(n)
    assert.equal(shot.x,x)
    step(n-1)
    assert.equal(m.hp,3000)
    step()
    assert.ok(m.hp<3000&&shot.done)
  }
  assert.ok(times[0]<times[1]&&times[1]<times[2],times.join(','))
})

test('a Legacy arc can jump from a fallen relay while a hidden relay does not reveal its neighbors',()=>{
  const state=scene(537,169,5)
  const {g,u,m,other,minion,step}=state
  Object.assign(other,{x:38,y:62})
  m.hp=3000
  const primary=minion(55.6,50,5000),first=minion(55.5,50,1)
  releaseBolt(state,primary,false,true)
  const arc=g.queue.find(j=>j.fn.echo).fn.echo
  assert.equal(first.hp,0)
  assert.equal(arc.from,first)
  const seen=[...arc.seen]
  const [jump]=laneSpellContacts(g,u.team,10).get(m)
  assert.equal(jump.kind,'echo')
  assert.equal(jump.tick,2)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,team)=>e===first||concealed(e,team)
  assert.ok(!laneSpellContacts(g,u.team,10).has(m))
  g.concealed=concealed
  assert.deepEqual([...arc.seen],seen)
  step()
  assert.equal(m.hp,3000)
  step()
  assert.ok(m.hp<3000)
})

test('a shot that defeats the primary on the same tick suppresses only a later Legacy bolt',()=>{
  for(const first of [false,true]){
    const state=scene(537,169,5)
    const {g,u,m,other,minion,step,forecast}=state
    m.hp=3000
    m.y+=4
    other.x=40
    const primary=minion(55.5,50,1)
    const s=releaseBolt(state,primary,true,true)
    const arrow={u,v:primary,life:primary.life,handX:0,x:s.x,y:s.y,speed:s.speed,flyAt:s.flyAt,damage:100}
    if(first)g.shots.unshift(arrow)
    else g.shots.push(arrow)
    const hp=forecast().hp
    assert.equal(hp===m.hp,first)
    step(10)
    assert.equal(primary.hp,0)
    assert.equal(m.hp,hp)
  }
})

test('Last Hit steers the return with the speed gained from the outgoing fan',()=>{
  for(const [d,ticks] of [[4,[6]],[5,[9,33]]]){
    const {g,u,m,step}=scene(106,106,d)
    u.ranks=[1,1,1]
    m.y++
    m.hp=m.max
    assert.ok(g.cast(u,0,forwardCast))
    step(8)
    const move=g.input.move={x:0,y:1}
    g.playerActions=()=>g.walk(u,move,1/tickRate)
    const trace=laneSpellContacts(g,u.team,60)
    assert.deepEqual(trace.get(m).map(h=>h.tick),ticks)
    assert.ok(!u.breeze&&!u.fan.hits)
    const actual=[]
    for(let n=1;n<=60;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,ticks)
  }
})

test('Judgment changes last-hit priority only when the blast will beat a tap',()=>{
  for(const [distance,tick] of [[4,9],[6,15]]){
    const {g,u,a,m,other,step}=scene(537,169,3,distance)
    other.y=53.5
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,1,{x:1,y:0,distance}))
    assert.ok(!laneSpellContacts(g,u.team,20).has(m))
    assert.ok(lastHitHint(g,m))
    step()
    const [hit]=laneSpellContacts(g,u.team,20).get(m)
    assert.equal(hit.kind,'judgment')
    assert.equal(hit.tick,tick-1)
    assert.equal(hit.power,240)
    if(tick===15){
      assert.ok(lastHitHint(g,m))
      step(6)
    }
    assert.equal(lastHitHint(g,m),false)
    assert.equal(lastHitGuide(g).unit,other)
    // The helmet samples the next tap. The command itself runs one tick later.
    step()
    g.input.attackMode='minion'
    assert.equal(g.attackTarget(),other)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    step(7)
    assert.equal(m.hp,0)
  }
})

test('a melee swing loses a soldier pushed out of reach, including on its exact impact tick',()=>{
  for(const delay of [2,5]){
    const {g,u,a,m,other,step}=scene(537,166,2,4)
    a.ranks=[1,1,1]
    m.hp=275
    other.hp=0
    assert.ok(g.cast(a,1,{x:1,y:0,distance:4}))
    step(delay)
    const before=[m.hp,m.x,m.y,m.stun,g.seed]
    const [hit]=laneSpellContacts(g,u.team,12).get(m)
    const guide=lastHitGuide(g)
    assert.equal(guide?.escaping,m)
    assert.equal(guide.point.x,hit.landing.x)
    assert.equal(guide.point.y,hit.landing.y)
    assert.equal(lastHitHint(g,m),false)
    assert.deepEqual([m.hp,m.x,m.y,m.stun,g.seed],before)
    step()
    g.attack(u,m)
    step(12)
    assert.equal(m.hp,35)
    assert.equal(m.x,hit.landing.x)
    assert.equal(m.y,hit.landing.y)
  }
})

test('Beam counts each soldier independently, including a blocked pulse and an expired stack',()=>{
  const {g,u,a,m,minion,step}=scene(142)
  a.ranks=[1,1,1]
  m.hp=4000
  m.burning=4
  m.burningUntil=g.time+.3
  const edge=minion(m.x,51,4000),outside=minion(m.x,51.001,4000)
  edge.invulnerable=g.time+.4
  assert.ok(g.cast(a,2,forwardCast))
  const trace=laneSpellContacts(g,u.team,100)
  const hits=trace.get(m)
  assert.deepEqual(hits.map(h=>h.tick),[9,17,24,32,39,47,54,62,69,77,84,92])
  const {power,burn}=a.beamShot
  assert.deepEqual(hits.map(h=>h.power),[0,1,2,3,4,5,6,7,8,9,10,10].map(n=>power+n*burn))
  assert.equal(trace.get(edge).length,11)
  assert.equal(trace.get(edge)[0].power,power)
  assert.ok(!trace.has(outside))
  assert.equal(m.burning,4)
  assert.equal(edge.burning,undefined)
  step(92)
  assert.equal(m.burning,10)
  assert.equal(edge.burning,10)
  assert.equal(outside.hp,4000)
})

test('a beam turns after each pulse check and shares the live turn cap without steering the caster',()=>{
  const {g,u,m,step}=scene(537,142)
  u.ranks=[1,1,1]
  m.hp=4000
  assert.ok(g.cast(u,2,{x:0,y:1,distance:6}))
  const face={...u.face}
  g.input.beamAim={x:1,y:0}
  assert.deepEqual(laneSpellContacts(g,u.team,32).get(m).map(h=>h.tick),[17,24,32])
  assert.deepEqual(u.face,face)
  step(16)
  assert.equal(m.hp,4000)
  step()
  assert.equal(m.burning,1)
  g.input.beamAim={x:0,y:1}
  assert.ok(!laneSpellContacts(g,u.team,60).has(m))
  step(15)
  assert.equal(m.burning,1)
})

test('turning away gives the helmet its first target back, manual hover stays explicit',()=>{
  const {g,u,a,m,other,step}=scene(142,169,3,6)
  a.ranks=[1,1,1]
  assert.ok(g.cast(a,2,forwardCast))
  step(2)
  assert.equal(lastHitHint(g,m),false)
  assert.equal(lastHitGuide(g)?.unit,other)
  g.input.attackMode='minion'
  assert.equal(g.attackTarget(),other)
  g.input.hover=m
  assert.equal(g.attackTarget(),m)
  g.input.hover=null
  a.face={x:0,y:-1}
  assert.ok(lastHitHint(g,m))
  assert.equal(lastHitGuide(g)?.unit,m)
  assert.equal(g.attackTarget(),m)
  step(8)
  assert.equal(m.hp,36)
})

test('a hero can screen the second Volley arrow only if the first leaves them alive',()=>{
  for(const defense of ['none','shield','destiny','expired']){
    const {g,u,a,m,step,forecast}=scene()
    a.ranks[2]=1
    assert.ok(g.cast(a,2,{x:1,y:0}))
    step(28)
    const v=Object.assign(g.heroes[5],g.makeHero(hero(167),1,0),{
      x:53,y:50,hp:1,ranks:[1,1,1],shield:defense==='none'?0:300,
      shieldUntil:g.time+(defense==='shield'?1:.01)
    })
    if(defense==='destiny')v.weapons=new Set([1127])
    const survive=defense==='destiny'||defense==='shield'
    const state=()=>[g.seed,v.hp,v.shield,v.curtainReady,v.invulnerable,v.recall]
    const before=state()
    assert.equal(forecast().hp>0,survive,defense)
    assert.equal(!!lastHitHint(g,m),survive)
    assert.deepEqual(laneSpellContacts(g,u.team,10).get(m)?.map(h=>h.tick),survive?undefined:[5])
    assert.deepEqual(state(),before)
    step()
    assert.equal(!!v.hp,survive)
    step(4)
    assert.equal(m.hp,survive?36:0)
  }
})

function globalLane(id){
  const setup=scene(id),{g,a,m,step}=setup
  a.ranks=[1,1,1]
  setup.other.x=48 // Keep the alternative outside the launch knockback.
  const blocker=Object.assign(g.heroes[5],{x:m.x,y:m.y,hp:5000,revealed:270})
  assert.ok(g.cast(a,id===112?1:2,{x:1,y:0}))
  step(id===112?5:8)
  return {...setup,blocker}
}

for(const [id,name,ticks] of [[112,'Shark Cannon',5],[169,'Sun Arrow',8]]){
  test(name+' redirects Last Hit only after release, and only when a hero will trigger the blast',()=>{
    const {g,u,m,other,step,blocker}=globalLane(id)
    g.input.attackMode='minion'
    assert.equal(lastHitGuide(g)?.unit,m)
    step()
    const seed=g.seed
    assert.equal(lastHitGuide(g)?.unit,other)
    assert.equal(g.attackTarget(),other)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    g.input.hover=null
    blocker.y+=4
    assert.equal(lastHitGuide(g)?.unit,m)
    blocker.y=m.y
    assert.equal(g.seed,seed)
    step(ticks-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    assert.equal(other.hp,60)
  })

  test(name+' accounts for armor, physical immunity and missing HP before the explosion',()=>{
    for(const [hp,immune] of [[5000,0],[1200,0],[1200,5]]){
      const {g,u,m,step,forecast}=globalLane(id)
      Object.assign(m,{hp,immune})
      step()
      const expected=forecast().hp
      assert.equal(expected<hp,!immune||id===112)
      assert.equal(laneSpellContacts(g,u.team,ticks-1).has(m),false)
      assert.equal(m.hp,hp)
      step(ticks)
      assert.ok(Math.abs(expected-m.hp)<1e-7)
      if(id===169)assert.ok(m.sunSlow>g.time)
    }
  })

  test(name+' follows recent visible steps out of the collision box, without reading an enemy order',()=>{
    const {g,m,step,forecast,blocker}=globalLane(id)
    m.hp=1200
    step()
    blocker.y+=1.4
    assert.ok(forecast().hp<m.hp)
    blocker.observed={x:blocker.x,y:blocker.y,at:g.time,life:blocker.life,dx:0,dy:1,speed:6}
    assert.equal(forecast().hp,m.hp)
    blocker.observed.at-=1
    assert.ok(forecast().hp<m.hp)
  })
}

test('two rockets can share a tick, the second reaching a soldier only if the first clears the blocker',()=>{
  for(const shield of [0,2000]){
    const {g,u,m,step,forecast}=globalLane(112)
    m.hp=1200
    step()
    const front=Object.assign(g.heroes[6],g.makeHero(hero(167),1,0),
      {x:m.x-4,y:m.y,hp:1,shield,shieldUntil:g.time+1})
    g.rockets.push({...g.rockets[0]})
    assert.equal(laneSpellContacts(g,u.team,5).get(m)?.length??0,shield?0:1)
    const expected=forecast().hp
    assert.deepEqual([front.hp,front.shield],[1,shield])
    step(5)
    assert.equal(!!front.hp,!!shield)
    assert.ok(Math.abs(expected-m.hp)<1e-7)
  }
})

test('A hero starting Recall stops moving even if the last two steps would have left the blast line',()=>{
  for(const id of [112,169]){
    const {g,m,step,forecast,blocker}=globalLane(id)
    m.hp=1200
    step()
    blocker.y+=1.4
    blocker.observed={x:blocker.x,y:blocker.y,at:g.time,life:blocker.life,dx:0,dy:1,speed:6}
    assert.equal(forecast().hp,m.hp)
    blocker.recall=advanceTime(g.time,1)
    const expected=forecast().hp
    assert.ok(expected<m.hp)
    step(id===112?5:8)
    assert.equal(blocker.recall,0)
    assert.ok(Math.abs(expected-m.hp)<1e-7)
  }
})

test('Last Hit follows a second rocket past Recall only if the first rocket cannot interrupt it',()=>{
  for(const mode of ['immune','wounded','shield']){
    const {g,u,m,step,forecast}=globalLane(112)
    step()
    m.hp=1200
    const front=Object.assign(g.heroes[6],g.makeHero(hero(174),1,1),
      {x:m.x-4,y:m.y,revealed:20,hp:5000,max:5000,recall:advanceTime(g.time,2/tickRate)})
    if(mode==='shield')Object.assign(front,{shield:2000,shieldUntil:2})
    else front.immune=2
    if(mode==='wounded')front.hp-=100
    g.rockets.push({...g.rockets[0],x:g.rockets[0].x-3})
    const clear=mode==='immune'
    const before=[front.hp,front.shield,front.recall,m.hp,g.seed]
    assert.equal(laneSpellContacts(g,u.team,9).has(m),clear)
    const expected=forecast().hp
    assert.equal(expected<m.hp,clear)
    assert.deepEqual([front.hp,front.shield,front.recall,m.hp,g.seed],before)
    step(9)
    assert.equal(front.x===front.spawn.x,clear)
    assert.ok(Math.abs(expected-m.hp)<1e-7)
  }
})

test('a bomb killing the interceptor on the impact tick lands after Shark Cannon and before Sun Arrow',()=>{
  for(const id of [112,169]){
    const {g,u,a,m,step,forecast,blocker}=globalLane(id)
    m.hp=1200
    step()
    blocker.hp=1
    const ticks=id===112?5:8
    const center={x:m.x,y:m.y}
    g.bombs.push({kind:'grenade',u:a,center,damage:50,rank:0,at:advanceTime(g.time,ticks/tickRate),
      hit:(b,i,s,d,pure,power)=>g.hurt(a,b,power,false)})
    const kinds=laneSpellContacts(g,u.team,ticks).get(m).map(hit=>hit.kind)
    assert.deepEqual(kinds,id===112?['rocket','ordnance']:['ordnance'])
    const expected=forecast().hp
    assert.equal(blocker.hp,1)
    step(ticks)
    assert.ok(!blocker.hp)
    assert.ok(Math.abs(expected-m.hp)<1e-7)
  }
})

function splitScene(){
  const state=scene(153,169,6,1)
  const {g,u,a}=state
  a.ranks[0]=1
  g.input.attackMode='minion'
  state.cut=()=>assert.ok(g.cast(a,0,{x:1,y:0}))
  state.hits=m=>laneSpellContacts(g,u.team,20).get(m)??[]
  return state
}

test('the white bar, helmet, bot and tap leave a soldier doomed by Split, while hover wins',()=>{
  const {g,u,m,other,cut,hits,step}=splitScene()
  assert.equal(g.attackTarget(),m)
  cut()
  const field=g.queue.find(j=>j.fn.field?.kind==='split').fn.field
  const seed=g.seed,cache=new Map()
  assert.deepEqual(hits(m).map(h=>h.tick),[6])
  assert.equal(lastHitHint(g,m,cache),false)
  assert.equal(lastHitGuide(g,g.attackReach(),cache).unit,other)
  assert.equal(g.attackTarget(),other)
  assert.equal(lanePlan(g,u,m).target,other)
  assert.equal(field.seen.size,0)
  assert.equal(g.seed,seed)
  g.input.hover=m
  assert.equal(g.attackTarget(),m)
  g.input.hover=null
  g.attack(u,g.attackTarget())
  step(5)
  assert.equal(m.hp,36)
  step()
  assert.equal(m.hp,0)
  step(12)
  assert.equal(other.hp,0)
  assert.equal(g.fx.filter(f=>f.lastHit).length,1)
})

test('the shadow does not spend a random roll and follows only its selected visible life',()=>{
  const {g,u,a,m,other,cut,hits,step,forecast}=splitScene()
  m.hp=460
  const nearby=Object.assign(g.add(1,'minion',{x:a.x,y:a.y+1},3000,1,1),{lane:u.lane,speed:0})
  cut()
  const expected=forecast().hp
  assert.ok(expected>0&&expected<100)
  step(7)
  assert.equal(m.hp,expected)
  let rolls=0
  g.sample=list=>{
    if(list.includes(m)){rolls++;assert.ok(list.includes(nearby));return m}
    return list.at(-1)
  }
  assert.equal(hits(m).length,0)
  assert.ok(lastHitHint(g,m))
  assert.equal(g.attackTarget(),m)
  assert.equal(rolls,0)
  step()
  assert.equal(rolls,1)
  assert.equal(hits(nearby).length,0)
  assert.equal(lastHitHint(g,m),false)
  assert.equal(g.attackTarget(),other)
  assert.equal(lanePlan(g,u,m).target,other)
  assert.deepEqual(hits(m).map(h=>h.tick),[5])
  m.x=a.x+5
  assert.deepEqual(hits(m).map(h=>h.tick),[4])
  const concealed=g.concealed
  g.concealed=e=>e===m
  assert.equal(hits(m).length,0)
  g.concealed=concealed
  for(const [obj,key,val] of [[a,'life',a.life+1],[m,'life',m.life+1],[a,'retired',true],[a,'team',1],
    [g,'replay',true],[m,'untargetableUntil',2],[m,'immune',2]]){
    const old=obj[key]
    obj[key]=val
    assert.equal(hits(m).length,0,key)
    obj[key]=old
  }
  step(3)
  assert.equal(m.hp,expected)
  step()
  assert.equal(m.hp,0)
})

test('Split keeps the cast center and consumes one visit even through immunity',()=>{
  for(const n of [6,8,11,12]){
    const {g,a,m,cut,hits,step}=splitScene()
    m.hp=4000
    m.x=a.x+3.5
    m.untargetableUntil=n/30
    cut()
    a.x-=5
    const field=g.queue.find(j=>j.fn.field?.kind==='split').fn.field
    assert.deepEqual(hits(m).map(h=>h.tick),n<12?[n]:[])
    assert.ok(!field.seen.has(m))
    m.immune=(n+1)/30
    assert.equal(hits(m).length,0)
    step(n)
    assert.equal(field.seen.has(m),n<12)
    assert.equal(m.hp,4000)
    assert.equal(hits(m).filter(h=>h.tick<=11-n).length,0)
  }
})

test('a delayed cut reads the soldier before it walks and spends a Sling mark on the copy only',()=>{
  for(const toward of [true,false]){
    const {g,u,a,m,cut,hits,step}=splitScene()
    a.x=m.x
    m.hp=3000
    m.y=toward?54.3:53.2
    const mark=m.dagger={owner:a,life:a.life,base:140,rate:.12,heal:20,until:3}
    Object.assign(g.add(0,'minion',{x:m.x,y:m.y+(toward?-3:3)},4000,0,1),{lane:u.lane,speed:0})
    m.speed=3.5
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    cut()
    const saved=m.y
    const predicted=hits(m)
    assert.equal(predicted.length,Number(toward))
    assert.equal(m.y,saved)
    assert.ok(!mark.triggered&&!m.stun)
    for(let n=1;n<=11;n++){
      step()
      assert.equal(!!mark.triggered,toward&&n>=predicted[0].tick)
    }
    assert.equal(m.hp<3000,toward)
  }
})

if(process.env.SPLIT_SWEEP==='1')test('visible Split contacts match each step across moving lanes and the final scan',()=>{
  let checked=0
  for(const offset of [0,2.8,3.4,3.5,3.51,3.9,4.3,4.6,5])for(const dir of [-1,1])
    for(const speed of [0,1.8,3.5,4])for(const mode of ['plain','immune','mark','late','KO','block','delay']){
      const {g,a,m,u,step}=scene(153,169,6,0)
      a.ranks[0]=1
      Object.assign(m,{hp:4000,y:50+offset,speed})
      Object.assign(g.add(0,'minion',{x:m.x,y:m.y+dir*3},5000,0,1),{lane:m.lane,speed:0})
      g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
      if(mode==='immune')m.immune=.23
      if(mode==='mark')m.dagger={owner:a,life:a.life,until:2,base:140,rate:.12,heal:10}
      if(mode==='late')m.untargetableUntil=8/30
      if(mode==='delay')m.untargetableUntil=11/30
      if(mode==='block')m.invulnerable=.3
      if(mode==='KO')m.hp=38
      assert.ok(g.cast(a,0,{x:1,y:0}))
      const live=[],records=[]
      for(let n=0;n<16;n++){
        const before=m.hp
        const locked=g.queue.some(j=>j.fn.field?.kind==='shadow'&&j.fn.field.target===m)
        const hits=laneSpellContacts(g,u.team,16-n).get(m)??[]
        records.push([n,locked,hits.map(h=>n+h.tick)])
        step()
        if(m.hp<before)live.push(n+1)
      }
      for(const [n,locked,predicted] of records){
        // The cut closes before tick 12. Only a confirmed follow-up
        // is knowable at the time of each observation.
        const expected=live.filter(i=>i>n&&(locked||i<=11))
        assert.deepEqual(predicted,expected,[offset,dir,speed,mode,n].join(' '))
      }
      checked++
    }
  assert.equal(checked,504)
})

function strikeScene(){
  const state=scene(153)
  const {g,a,u,m,other}=state
  a.ranks[2]=1
  other.x=47
  g.input.attackMode='minion'
  state.dash=()=>assert.ok(g.cast(a,2,{x:1,y:0}))
  state.hits=()=>laneSpellContacts(g,u.team,21).get(m)??[]
  return state
}

test('Strike retargets the helmet and bot only once the moving sweep beats the player shot',()=>{
  for(const interrupt of [false,true]){
    const {g,u,a,m,other,step,dash,hits}=strikeScene()
    dash()
    const original={...a.strike}
    assert.deepEqual(hits().map(h=>[h.kind,h.tick]),[['strike',16]])
    assert.equal(g.attackTarget(),m)
    assert.equal(lastHitGuide(g).unit,m)
    assert.deepEqual(a.strike,original)
    assert.equal(a.strike.seen.size,0)
    step(8)
    assert.equal(g.attackTarget(),other)
    assert.equal(lastHitHint(g,m),false)
    assert.equal(lastHitGuide(g).unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.hover=m
    assert.equal(g.attackTarget(),m)
    g.input.hover=null
    if(interrupt){
      a.stun=1
      assert.equal(hits().length,0)
      assert.equal(g.attackTarget(),m)
      assert.ok(lastHitHint(g,m))
    }
    step(8)
    assert.equal(m.hp,interrupt?36:0)
  }
})

test('a stationary Strike scan stays at the landing through stun, but ends on the last tick or a new life',()=>{
  for(const n of [18,19,20,21]){
    const {a,m,step,dash,hits}=strikeScene()
    m.hp=3000
    m.untargetableUntil=n/30
    dash()
    assert.deepEqual(hits().map(h=>[h.kind,h.tick]),n<21?[['tail',n]]:[])
    step(17)
    assert.ok(!a.strike)
    Object.assign(a,{stun:2,x:45,y:48})
    a.life++
    assert.equal(hits().length,0)
    a.life--
    assert.deepEqual(hits().map(h=>h.tick),n<21?[n-17]:[])
    step(n-17)
    assert.equal(m.hp<3000,n<21)
    assert.equal(hits().length,0)
  }
})

test('a protected soldier consumes its visit and cannot be hit twice on the landing',()=>{
  for(const mode of ['plain','immune','late']){
    const {a,m,step,dash,hits,forecast}=strikeScene()
    m.hp=3500
    if(mode==='immune')m.immune=17/30
    if(mode==='late')m.untargetableUntil=18/30
    dash()
    step(10)
    const hit=forecast()
    assert.equal(hit.hp<m.hp,mode!=='immune')
    const seen=a.strike.seen
    assert.equal(seen.size,0)
    step(6)
    assert.equal(seen.has(m),mode!=='late')
    assert.equal(hits().length,mode==='late'?1:0)
    step(5)
    assert.equal(m.hp,hit.hp)
  }
})

if(process.env.STRIKE_SWEEP==='1')test('Strike follows each soldier through the retreat, moving box and last stationary scan',()=>{
  let checked=0
  for(const x of [-1.3,-1.25,0,2.5,5,6,8.25,8.3])for(const dy of [0,2.5,2.501,3.1,4.4])for(const dir of [-1,0,1])for(const mode of ['plain','late','edge','mark','blocked']){
    const {g,a,m,u,step,other}=scene(153)
    other.x=47
    a.ranks[2]=1
    Object.assign(m,{x:a.x+x,hp:4000,y:a.y+dy,speed:dir?3.5:0})
    Object.assign(g.add(0,'minion',{x:m.x,y:m.y+dir*3},5000,0,1),{lane:m.lane,speed:0})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    if(mode==='late')m.untargetableUntil=18/30
    if(mode==='edge')m.untargetableUntil=20/30
    if(mode==='blocked')m.immune=18/30
    if(mode==='mark')m.dagger={owner:a,life:a.life,until:2,base:140,rate:.12,heal:10}
    assert.ok(g.cast(a,2,{x:1,y:0}))
    const live=[],records=[]
    for(let n=0;n<21;n++){
      const before=m.hp
      const hits=laneSpellContacts(g,u.team,21-n).get(m)??[]
      records.push([n,hits.map(h=>n+h.tick)])
      step()
      if(m.hp<before)live.push(n+1)
    }
    for(const [n,predicted] of records){
      const expected=live.filter(i=>i>n)
      assert.deepEqual(predicted,expected,[x,dy,dir,mode,n].join(' '))
    }
    checked++
  }
  assert.equal(checked,600)
})

test('a queued item hit removes a Time Bomb carrier before the next projectile pass',()=>{
  const {g,a,u,m,other,step}=scene(118)
  m.hp=3000
  other.x=55
  assert.ok(g.cast(a,0,forwardCast))
  step(16)
  const bomb=m.bomb
  assert.ok(bomb)
  const ally=g.heroes.find(e=>e.team===u.team&&e.hero.id===142)
  Object.assign(ally,{x:m.x-4,y:m.y,weapons:new Set([1128])})
  g.attack(ally,m)
  const shot=g.shots.find(s=>s.u===ally)
  m.hp=shot.damage
  for(let n=0;n<16&&shot.launch;n++)step()
  const [burst]=laneSpellContacts(g,u.team,15).get(other)
  assert.equal(burst.kind,'fuse')
  assert.equal(burst.power,575)
  assert.equal(m.bomb,bomb)
  assert.equal(lastHitHint(g,other),false)
  step(burst.tick-1)
  assert.ok(m.hp>0&&m.hp<80&&!g.shots.includes(shot))
  assert.equal(other.hp,60)
  assert.equal(laneSpellContacts(g,u.team,1).get(other)[0].tick,1)
  assert.equal(lastHitHint(g,other),false)
  step()
  assert.equal(m.hp,0)
  assert.equal(other.hp,0)
})

test('Earworm lane contacts follow takeoff, an interrupted lock and the first landing tick',()=>{
  for(const delay of [0,6,7,15,29,30,31,36,38])for(const relay of [false,true]){
    const {g,u,a,m,other,step}=scene(184)
    m.hp=3000
    other.hp=0
    const e=Object.assign(g.makeHero(hero(123),1,1),{
      x:relay?56:54,y:relay?52:50,hp:6000,max:6000,revealed:10,ranks:[1,1,1],nextShop:100
    })
    g.units.push(e)
    g.heroes.push(e)
    a.ranks=[1,1,1]
    assert.ok(g.cast(e,2,{x:1,y:0,distance:1}))
    step(delay)
    assert.ok(g.cast(a,1,forwardCast))
    step(6)
    const shot=g.notes[0]
    const state=()=>[e.x,e.y,e.hp,e.untargetableUntil,e.invulnerable,shot.contacts,shot.visits.size,shot.target,m.hp]
    const before=state()
    const ticks=()=>laneSpellContacts(g,u.team,40).get(m)?.map(hit=>hit.tick)??[]
    const expected=ticks()
    assert.deepEqual(state(),before)
    const actual=[]
    for(let tick=1;tick<=40;tick++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(tick)
      if(relay&&delay===0&&tick===9){
        assert.equal(shot.target,e)
        assert.deepEqual(ticks(),[])
        assert.equal(shot.target,e)
      }
    }
    assert.deepEqual(expected,actual,JSON.stringify({delay,relay,expected,actual}))
  }
})

test('Earworm lane relays move with Blade Tempest until a successful stun stops the dash',()=>{
  for(const immune of [false,true])for(const y of [50,53]){
    const {g,u,a,m,other,step}=scene(184)
    m.hp=3000
    other.hp=0
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:54,y,hp:6000,max:6000,revealed:10,ranks:[1,1,1],nextShop:100,indomitable:immune?10:0
    })
    g.units.push(e)
    g.heroes.push(e)
    a.ranks=[1,1,1]
    assert.ok(g.cast(e,1,{x:0,y:-1}))
    assert.ok(g.cast(a,1,forwardCast))
    step(6)
    const dash=e.tempestDash,start=e.y
    const expected=laneSpellContacts(g,u.team,55).get(m).filter(h=>h.kind==='note').map(h=>h.tick)
    assert.equal(e.tempestDash,dash)
    assert.equal(e.y,start)
    const actual=[],effect=g.effect.bind(g)
    g.effect=(kind,target,...args)=>{
      if(kind==='earworm'&&target===m)actual.push(Math.round(g.time*30)-6)
      return effect(kind,target,...args)
    }
    step(55)
    assert.deepEqual(expected,actual,JSON.stringify({immune,y,expected,actual}))
    if(y===53)assert.equal(!!dash.cancelled,!immune)
  }
})

test('a visible Blade Tempest can intercept a released Time Bomb or open Time Lapse over the wave',()=>{
  for(const slot of [0,2])for(const crosses of [false,true]){
    const {g,u,a,m,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    m.hp=3000
    const k=g.makeHero(hero(193),1,1)
    Object.assign(k,{x:a.x+6,y:crosses?54:50,ranks:[1,1,1],revealed:100,nextShop:100})
    g.units.push(k)
    g.heroes.push(k)
    assert.ok(g.cast(k,1,{x:0,y:crosses?-1:1}))
    assert.ok(g.cast(a,slot,forwardCast))
    step(8)
    const before=[k.x,k.y,k.hp,k.bomb,k.silence,g.timeShots[0].left]
    const at=laneSpellContacts(g,u.team,30).get(m)?.[0].tick
    assert.equal(at,crosses?(slot?9:undefined):(slot?19:14))
    const concealed=g.concealed.bind(g)
    g.concealed=(e,...args)=>e===k||concealed(e,...args)
    assert.equal(laneSpellContacts(g,u.team,30).get(m)[0].tick,slot?19:14)
    g.concealed=concealed
    assert.deepEqual([k.x,k.y,k.hp,k.bomb,k.silence,g.timeShots[0].left],before)
    step((at??30)-1)
    assert.equal(m.hp,3000)
    step()
    assert.equal(m.hp<3000,at!=null)
    if(!slot)assert.equal((crosses?k:m).bomb.owner,a)
  }
})

test('a bomb carrier can bring its fuse into the wave on Blade Tempest’s second step',()=>{
  for(const toward of [false,true]){
    const {g,u,a,m,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    m.hp=3000
    const k=g.makeHero(hero(193),1,1)
    Object.assign(k,{x:m.x-6,y:50,ranks:[1,1,1],revealed:100,nextShop:100})
    g.units.push(k)
    g.heroes.push(k)
    assert.ok(g.cast(a,0,forwardCast))
    step(15)
    const bomb=k.bomb
    assert.equal(bomb.owner,a)
    step(Math.round((bomb.until-g.time)*tickRate)-18)
    assert.ok(g.cast(k,1,{x:toward?1:-1,y:0}))
    const hits=laneSpellContacts(g,u.team,18).get(m)
    assert.deepEqual(hits?.map(h=>[h.tick,h.power]),toward?[[18,bomb.damage]]:undefined)
    assert.equal(k.bomb,bomb)
    assert.equal(k.x,m.x-6)
    step(17)
    assert.equal(m.hp,3000)
    step()
    assert.equal(m.hp<3000,toward)
  }
})

test('Sling checks the last Tempest pose before the next step and ignores hidden crossers',()=>{
  for(const [x,offset,lands] of [[3,0,false],[4,0,true],[4,3,false]]){
    const {g,u,a,m,other,step,launch,forecast}=scene(153,169,6,8)
    other.hp=0
    const e=Object.assign(g.makeHero(hero(193),1,1),{x:a.x+x,y:m.y+offset,ranks:[1,1,1],revealed:10,nextShop:100})
    g.units.push(e)
    g.heroes.push(e)
    assert.ok(g.cast(e,1,{x:0,y:offset?-1:1}))
    const shot=launch()
    const before=[e.x,e.y,e.hp,e.dagger,shot.left,shot.seen.size]
    assert.equal(forecast(8).hp<=0,lands)
    const visible=g.concealed.bind(g)
    g.concealed=(v,t)=>v===e||visible(v,t)
    assert.ok(forecast(8).hp<=0)
    g.concealed=visible
    assert.deepEqual([e.x,e.y,e.hp,e.dagger,shot.left,shot.seen.size],before)
    assert.deepEqual(laneSpellContacts(g,u.team,16).get(m)?.map(h=>h.tick)??[],lands?[11]:[])
    step(10)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp===0,lands)
    assert.equal(shot.seen.has(e),!lands)
  }
})

test('Soul Impact, Sling, Oak Bolt and Fan can burst a bomb on a crossing hero before reaching a soldier',()=>{
  for(const [id,draw,at,direct] of [[109,8,6,10],[153,0,7,0],[174,17,5,7],[106,5,10,16]])for(const shield of [0,1000]){
    const {g,u,a,m,other,step,forecast}=scene(id,169,6,8)
    other.hp=0
    m.hp=1650
    a.ranks=[1,1,1]
    const e=Object.assign(g.makeHero(hero(193),1,1),{x:m.x-2.5,y:m.y+3,ranks:[1,1,1],revealed:10,nextShop:100})
    const sun=Object.assign(g.makeHero(hero(118),u.team,2),{x:e.x-3,y:e.y,ranks:[1,1,1]})
    g.units.push(e,sun)
    g.heroes.push(e,sun)
    assert.ok(g.cast(sun,0,{x:1,y:0}))
    step(16)
    const bomb=e.bomb
    assert.ok(bomb)
    Object.assign(e,{hp:100,shield,shieldUntil:10})
    assert.ok(g.cast(a,id===153?1:0,{x:1,y:0}))
    step(draw)
    assert.ok(g.cast(e,1,{x:0,y:-1}))
    step(3)
    const expected=shield?[]:[at]
    if(direct)expected.push(direct)
    assert.deepEqual(laneSpellContacts(g,u.team,18).get(m)?.map(h=>h.tick)??[],expected)
    const hp=forecast(8).hp
    assert.equal(e.bomb,bomb)
    assert.equal(e.shield,shield)
    assert.ok(e.hp>0)
    step(at-1)
    assert.equal(m.hp,1650)
    step()
    assert.equal(m.hp<1650,!shield)
    assert.equal(!!e.bomb,!!shield)
    step((direct||10)-at)
    assert.ok(Math.abs(hp-m.hp)<1e-7)
  }
})

test('Lu Bu leaves Sling’s path on takeoff and can stop it again on landing',()=>{
  for(const [wait,lands] of [[9,false],[10,true],[27,true],[37,false]]){
    const {g,a,m,other,step,launch,forecast}=scene(153,169,6,8)
    other.hp=0
    const e=Object.assign(g.makeHero(hero(123),1,1),{x:a.x+4,y:m.y,ranks:[1,1,1],revealed:10,nextShop:100})
    g.units.push(e)
    g.heroes.push(e)
    assert.ok(g.cast(e,2,{x:1,y:0,distance:1}))
    step(wait)
    const shot=launch()
    const predicted=forecast(8).hp
    assert.equal(predicted<=0,lands)
    assert.equal(shot.seen.size,0)
    step(11)
    assert.equal(m.hp===0,lands)
  }
})

test('Oak Bolt counts a visible Tempest crossing after both heroes move and spends that penalty once',()=>{
  for(const enters of [false,true])for(const first of [false,true]){
    const state=scene(174,169,6,8),{g,u,a,m,other,step,forecast}=state
    other.hp=0
    m.hp=1650
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:a.x+3,y:m.y+(enters?3:0),ranks:[1,1,1],revealed:10,nextShop:100
    })
    g.units.push(e)
    g.heroes.splice(g.heroes.indexOf(a)+Number(!first),0,e)
    castLane(state)
    step(17)
    assert.ok(g.cast(e,1,{x:0,y:enters?-1:1}))
    step(3)
    const bolt=g.oakBolts[0],before=[bolt.x,bolt.distance,bolt.seen.size,e.hp,e.x,e.y]
    const contact=()=>laneSpellContacts(g,u.team,12).get(m)[0]
    const hp=forecast().hp
    assert.equal(contact().tick,7)
    assert.equal(contact().power,bolt.damage*(enters?.85:1))
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(contact().power,bolt.damage)
    g.concealed=visible
    assert.deepEqual([bolt.x,bolt.distance,bolt.seen.size,e.hp,e.x,e.y],before)
    step(4)
    assert.equal(bolt.seen.has(e),enters)
    assert.equal(forecast().hp,hp)
    step(3)
    assert.equal(m.hp,hp)
  }
})

test('equal-distance Oak Bolt contacts use spawn order on a Tempest crossing',()=>{
  for(const first of [false,true]){
    const state=scene(174,169,6,8),{g,u,a,m,other,step,forecast}=state
    other.hp=0
    m.hp=1650
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:m.x,y:m.y+3,ranks:[1,1,1],revealed:10,nextShop:100
    })
    g.heroes.push(e)
    g.units.splice(g.units.indexOf(m)+Number(!first),0,e)
    castLane(state)
    step(17)
    assert.ok(g.cast(e,1,{x:0,y:-1}))
    step(3)
    const bolt=g.oakBolts[0],hp=forecast().hp
    assert.equal(laneSpellContacts(g,u.team,12).get(m)[0].power,bolt.damage*(first?.85:1))
    step(7)
    assert.equal(m.hp,hp)
    assert.deepEqual([...bolt.seen],first?[e,m]:[m,e])
  }
})

test('Blossoming Fan carries the penalty from a visible Tempest crossing into the return',()=>{
  for(const [x,y,guard,rates] of [
    [4,0,'',[1,.8]],[4,3,'',[.8,.6]],[10.75,3,'',[1,.5]],
    [10.75,3,'fallen',[1,.6]],[10.75,3,'shield',[1,.5]]
  ]){
    const state=scene(106,169,6,8),{g,u,a,m,other,step,forecast}=state
    m.hp=2050
    other.hp=0
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:a.x+x,y:a.y+y,ranks:[1,1,1],revealed:10,nextShop:100
    })
    if(guard)e.hp=100
    if(guard==='shield')Object.assign(e,{shield:2000,shieldUntil:10})
    g.heroes.push(e)
    g.units.push(e)
    castLane(state)
    step(5)
    assert.ok(g.cast(e,1,{x:0,y:y?-1:1}))
    step(3)
    const f=a.fan,before=[e.x,e.y,e.hp,e.shield,f.x,f.hits,f.seen.size,a.breeze]
    const powers=()=>laneSpellContacts(g,u.team,36).get(m).map(h=>h.power)
    assert.deepEqual(powers(),rates.map(r=>f.power*r))
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.deepEqual(powers(),[f.power,f.power*.8])
    g.concealed=visible
    const hp=forecast(24).hp
    assert.deepEqual([e.x,e.y,e.hp,e.shield,f.x,f.hits,f.seen.size,a.breeze],before)
    step(25)
    assert.ok(Math.abs(forecast(8).hp-hp)<1e-7)
    step()
    assert.ok(Math.abs(m.hp-hp)<1e-7)
    assert.equal(e.hp===0,guard==='fallen')
  }
})

test('Dark Curtain expiring on the fan return spends another pierce before the soldier',()=>{
  for(const curtainAge of [100,105]){
    const state=scene(106,169,6,2),{g,u,a,m,other,step,forecast}=state
    m.hp=2050
    other.hp=0
    const e=Object.assign(g.makeHero(hero(193),1,1),{
      x:a.x+4,y:a.y+3,hp:100,ranks:[1,1,1],revealed:10,nextShop:100,weapons:new Set([1127]),curtainAge
    })
    g.heroes.push(e)
    g.units.push(e)
    castLane(state)
    step(5)
    assert.ok(g.cast(e,1,{x:0,y:-1}))
    step(3)
    // Tempest crosses the fan on tick 4. The return comes 1.2s later,
    // exactly at expiry or with 10 ms of protection still left.
    const expires=curtainAge===100,f=a.fan
    const before=[e.hp,e.curtainReady,e.curtainUntil,e.invulnerable,f.hits]
    const hits=laneSpellContacts(g,u.team,45).get(m)
    assert.deepEqual(hits.map(h=>[h.tick,h.power]),[[1,f.power],[41,f.power*(expires?.5:.6)]])
    const hp=forecast(43).hp
    assert.deepEqual([e.hp,e.curtainReady,e.curtainUntil,e.invulnerable,f.hits],before)
    step(4)
    assert.equal(e.hp,1)
    assert.equal(e.curtainUntil,advanceTime(g.time,expires?1.2:1.21))
    assert.ok(Math.abs(forecast(39).hp-hp)<1e-7)
    step(36)
    assert.equal(e.hp,expires?0:1)
    step()
    assert.equal(f.hits,expires?4:3)
    assert.ok(Math.abs(m.hp-hp)<1e-7)
  }
})

test('Shroud blocks both fan sweeps around the turn without spending a damage penalty',()=>{
  const state=scene(106,169,6,8),{g,u,a,m,other,step,forecast}=state
  m.hp=2050
  other.hp=0
  const e=Object.assign(g.makeHero(hero(167),1,1),{
    x:a.x+10.75,y:a.y,ranks:[1,1,1],shroud:2,revealed:10,nextShop:100
  })
  g.heroes.push(e)
  g.units.push(e)
  castLane(state)
  step(8)
  const f=a.fan
  const hp=forecast(24).hp
  assert.deepEqual(laneSpellContacts(g,u.team,36).get(m).map(h=>h.power),[f.power,f.power*.8])
  assert.equal(e.shroud,2)
  assert.equal(f.hits,0)
  step(26)
  assert.equal(e.shroud,0)
  assert.equal(f.hits,2)
  assert.ok(Math.abs(m.hp-hp)<1e-7)
})

test('Moonslash redirects Last Hit before either cut and preserves the tap payout',()=>{
  for(const second of [false,true]){
    const {g,u,a,m,other,step,forecast}=scene(538,169,5,2)
    a.ranks=[1,1,1]
    assert.equal(lastHitGuide(g).unit,m)
    if(second)m.invulnerable=.15
    assert.ok(g.cast(a,0,forwardCast))
    if(second)step(5)
    const cuts=g.queue.filter(job=>job.fn.cut)
    const visits=()=>cuts.map(job=>job.fn.cut.seen.size)
    const before=visits()
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(lastHitGuide(g).unit,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual(visits(),before)
    g.attack(u,other)
    step(second?5:2)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(14)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+54g'])
  }
})

test('Moonslash scans approaching soldiers once per cut and launches through physical immunity',()=>{
  for(const [y,immune,expected] of [[51.9,0,[5,11]],[51.1,.3,[11]],[52.65,0,[11]],[53.8,0,[]]]){
    const {g,u,a,m,step}=scene(538,169,6,3)
    a.ranks=[1,1,1]
    Object.assign(m,{hp:3000,speed:3.5,y,immune})
    const bait=g.add(0,'minion',{x:m.x,y:y+(immune?4:-4)},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    assert.ok(g.cast(a,0,forwardCast))
    const read=()=>laneSpellContacts(g,u.team,17).get(m)?.map(h=>h.tick)??[]
    assert.deepEqual(read(),expected)
    assert.deepEqual(read(),expected)
    assert.deepEqual([m.hp,m.y,m.stun],[3000,y,0])
    const actual=[]
    for(let n=1;n<=17;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,expected)
    assert.deepEqual(read(),[])
  }
})

test('Cloudchaser switches Last Hit for both the moving trail and the wider closing slash',()=>{
  for(const slash of [false,true]){
    const {g,u,a,m,other,step,forecast}=scene(538,169,5,slash?6:2)
    Object.assign(a,{ranks:[1,1,1],y:slash?48:50})
    assert.equal(lastHitGuide(g).unit,m)
    assert.ok(g.cast(a,1,forwardCast))
    const dash=a.cloudStrike
    if(slash)step(5)
    const before=[a.x,a.y,dash.previous,dash.seen.size,m.featherSlow]
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(lastHitGuide(g).unit,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual([a.x,a.y,dash.previous,dash.seen.size,m.featherSlow],before)
    g.attack(u,other)
    step(slash?5:7)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    assert.ok(dash.seen.has(m))
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+54g'])
  }
})

test('a moving soldier can enter Cloudchaser on tick 17 after landing, but not on tick 18',()=>{
  for(const [dy,stun,expected] of [[4.33,false,[17]],[4.41,false,[]],[4.33,true,[]]]){
    const {g,u,a,m,step}=scene(538,169,6,6)
    Object.assign(a,{ranks:[1,1,1],y:48})
    Object.assign(m,{hp:3000,speed:3.5,y:a.y+dy})
    const bait=g.add(0,'minion',{x:m.x,y:m.y-4},4000,0,1)
    Object.assign(bait,{lane:u.lane,speed:0})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    assert.ok(g.cast(a,1,forwardCast))
    const dash=a.cloudStrike
    const read=()=>laneSpellContacts(g,u.team,18).get(m)?.map(hit=>hit.tick)??[]
    if(!stun)assert.deepEqual(read(),expected)
    step(12)
    assert.equal(a.sweepDash,null)
    if(stun)a.stun=g.time+1
    assert.deepEqual(read(),expected.map(n=>n-12))
    assert.ok(!dash.seen.has(m)&&!m.featherSlow)
    step(4)
    assert.equal(m.hp,3000)
    step()
    assert.equal(m.hp<3000,!!expected.length)
    assert.equal(!!m.featherSlow,!!expected.length)
    assert.equal(dash.seen.has(m),!!expected.length)
    step()
    assert.deepEqual(read(),[])
  }
})

test('Cloudchaser spends one visit through a block and carries charged damage across the full sweep',()=>{
  for(const [charge,immune] of [[false,false],[true,false],[true,true]]){
    const {g,u,a,m,step}=scene(538,169,6,6)
    Object.assign(a,{x:50,y:48,ranks:[1,1,1]})
    Object.assign(m,{x:60,y:50.5,hp:3000})
    if(charge)a.chargingAt=g.time-1.5
    if(immune)m.invulnerable=.41
    assert.ok(g.cast(a,1,forwardCast))
    const dash=a.cloudStrike
    const read=()=>laneSpellContacts(g,u.team,18).get(m)??[]
    const hits=read()
    assert.equal(hits.length,charge&&!immune?1:0)
    if(hits.length){
      assert.equal(hits[0].power,dash.power)
      assert.equal(hits[0].tick,12)
    }
    step(12)
    assert.equal(dash.seen.has(m),charge)
    assert.deepEqual(read(),[])
    const hp=m.hp
    assert.equal(hp<3000,charge&&!immune)
    step(6)
    assert.equal(m.hp,hp)
  }
})

test('Starburn redirects Last Hit before a pass, a stab or the return without spending the real visit',()=>{
  for(const [start,due] of [[9,15],[17,21],[29,33]]){
    const {g,u,a,m,other,step,forecast}=scene(538,169,5,5)
    Object.assign(a,{y:48,ranks:[1,1,1]})
    if(start>9)m.invulnerable=start/tickRate
    assert.ok(g.cast(a,2,forwardCast))
    step(start)
    const s=a.star,read=()=>[s.seen.size,s.stabs,s.returning,a.x,a.y,m.hp,m.stun]
    const before=read()
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual(read(),before)
    g.attack(u,other)
    step(due-start-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(e=>e.lastHit).map(e=>e.text),['+'+gold+'g'])
  }
})

test('Starburn keeps the two pass histories separate and spends blocked visits once',()=>{
  for(const mode of ['open','invulnerable','untargetable','edge']){
    const {g,u,a,m,step}=scene(538,169,5,5)
    Object.assign(a,{y:48,ranks:[1,1,1]})
    Object.assign(m,{hp:3000,invulnerable:mode==='invulnerable'?.55:0,
      untargetableUntil:mode==='untargetable'?20/30:0,y:mode==='edge'?50.01:50})
    assert.ok(g.cast(a,2,forwardCast))
    const hits=()=>laneSpellContacts(g,u.team,40).get(m)?.map(h=>h.tick)??[]
    const first=mode==='invulnerable'?[]:[mode==='untargetable'?20:15]
    const expected=mode==='edge'?[]:[...first,21,24,26,28,33]
    assert.deepEqual(hits(),expected)
    const actual=[]
    for(let n=1;n<=39;n++){
      const hp=m.hp
      step()
      if(hp>m.hp)actual.push(n)
      if(n===15||n===25||n===33)assert.deepEqual(hits(),expected.filter(i=>i>n).map(i=>i-n))
    }
    assert.deepEqual(actual,expected)
  }
})

function roaringLane(spin){
  const state=scene(538,169,5,spin?2:5),{g,a,m,step}=state
  a.ranks=[1,1,1]
  state.other.x=46
  m.hp=m.max
  assert.ok(g.cast(a,2,forwardCast))
  step(spin?15:42)
  assert.ok(g.cast(a,2,forwardCast))
  const field=g.queue.find(j=>j.fn.spearBurn).fn.field
  assert.equal(field.circle,spin)
  return {...state,field}
}

test('Roaring Sun switches the guide and Last Hit for the spin, sweep and lingering fire',()=>{
  for(const spin of [false,true])for(const fire of [false,true]){
    const {g,u,a,m,other,step,forecast,field}=roaringLane(spin)
    if(fire){
      step(16)
      // The field stays where it was lit when Ying leaves the fight.
      Object.assign(a,{x:30,y:42,stun:g.time+1})
    }
    m.hp=36
    const before=[m.hp,field.seen.size,g.queue.length]
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual([m.hp,field.seen.size,g.queue.length],before)
    g.attack(u,other)
    const n=fire?spin?5:2:spin?8:6
    step(n-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Roaring Sun spends the physical visit once, keeps separate burns and respects the active window',()=>{
  for(const spin of [true,false])for(const mode of ['open','blocked','late','closed','outside']){
    const {g,u,m,step,field}=roaringLane(spin)
    const first=spin?8:6,end=spin?14:18
    const burns=spin?[9,15]:[6,12,18]
    if(mode==='outside')Object.assign(m,{x:field.origin.x-4,y:field.origin.y})
    if(mode==='blocked')m.immune=g.time+.5
    if(mode==='late'||mode==='closed')m.untargetableUntil=advanceTime(g.time,(end-Number(mode==='late'))/30)
    const at=mode==='open'?first:mode==='late'?end-1:0
    const visible=mode==='outside'?[]:burns.filter(n=>!(m.untargetableUntil>advanceTime(g.time,n/30)))
    const list=laneSpellContacts(g,u.team,20).get(m)??[]
    assert.deepEqual(list.filter(h=>h.magic).map(h=>h.tick),visible)
    assert.deepEqual(list.filter(h=>!h.magic).map(h=>h.tick),at?[at]:[])
    const hits=[]
    for(let i=1;i<=20;i++){
      const hp=m.hp
      step()
      if(m.hp<hp)hits.push(i)
    }
    assert.deepEqual(hits,[...new Set([...visible,...(at?[at]:[])])].sort((x,y)=>x-y))
  }
})

function wildfireLane(distance=10){
  const state=scene(538,169,5,distance),{g,a,m,step,minion}=state
  Object.assign(a,{stacks:3,willUntil:g.time+5})
  const front=minion(a.x+3,a.y,2000)
  g.attack(a,front)
  const fire=g.queue.find(job=>job.fn.wildfire).fn.wildfire
  function release(){
    for(let n=0;n<=tickRate&&!fire.origin;n++)step()
    assert.ok(fire.origin&&fire.seen.has(front)&&!fire.seen.has(m))
  }
  return {...state,fire,front,release}
}

test('released Wildfire switches Last Hit through the first soldier even after a stun',()=>{
  for(const [distance,ticks] of [[7,2],[10,6],[11.5,8]]){
    const {g,u,a,m,other,fire,release,forecast,step}=wildfireLane(distance)
    assert.equal(forecast().hp,m.hp)
    release()
    Object.assign(a,{x:46,y:54,stun:g.time+1})
    const before=[a.critCharge,fire.previous,fire.seen.size]
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual([a.critCharge,fire.previous,fire.seen.size],before)
    g.attack(u,other)
    step(ticks-1)
    assert.equal(m.hp,36)
    step()
    assert.ok(fire.seen.has(m)&&!m.hp)
    step(14)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Wildfire spends a crit step on a blocked body and uses remaining HP after an earlier tower shot',()=>{
  const {g,u,a,m,front,fire,step,release,forecast,minion}=wildfireLane()
  release()
  const blocked=minion(fire.origin.x+7,fire.origin.y,2000)
  blocked.immune=g.time+1
  m.hp=4500
  a.bonus={...a.bonus,crit:50}
  a.critCharge=0
  const tower=g.defenses.find(e=>e.kind==='tower'&&e.team===u.team)
  g.shots.push({u:tower,v:m,life:m.life,x:m.x-1,y:m.y,speed:tickRate,damage:1000})
  const {hp}=forecast()
  assert.equal(a.critCharge,0)
  assert.deepEqual([...fire.seen],[front])
  assert.ok(hp>0&&hp<3500)
  step(6)
  assert.ok(fire.seen.has(blocked)&&fire.seen.has(m))
  assert.equal(blocked.hp,2000)
  assert.equal(a.critCharge,0)
  assert.ok(Math.abs(hp-m.hp)<1e-7)
  assert.equal(forecast().hp,m.hp)
})

test('Wildfire respects the final strip edge and drops stale or canceled attacks',()=>{
  const {g,a,m,fire,release,forecast,step}=wildfireLane(11.5)
  release()
  for(const [key,value] of [['life',a.life+1],['retired',true],['team',1-a.team],['hp',0]]){
    const prev=a[key]
    a[key]=value
    assert.equal(forecast().hp,m.hp)
    a[key]=prev
  }
  m.y=fire.origin.y+fire.form.width
  assert.ok(forecast().hp<=0)
  m.y+=.0001
  assert.equal(forecast().hp,m.hp)
  step(10)
  assert.equal(m.hp,36)
  const interrupted=wildfireLane()
  interrupted.a.stun=g.time+2
  interrupted.step(40)
  assert.ok(!interrupted.fire.origin)
  assert.equal(interrupted.forecast().hp,36)
})

function warriorLane(distance=4){
  const state=scene(193,169,5,distance),{g,a}=state
  a.ranks=[1,1,1]
  state.other.x=46
  assert.ok(g.cast(a,2))
  return state
}

test('Invincible Warrior switches Last Hit for the transformation and subsequent armor burns',()=>{
  for(const burn of [false,true]){
    const {g,u,a,m,other,step,forecast}=warriorLane(burn?2:4)
    if(burn)m.invulnerable=1.1
    step(burn?40:25)
    m.immune=m.shroud=a.stun=g.time+1
    const before=[m.hp,m.shroud,a.warrior.count,a.armorUntil,g.queue.length]
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual([m.hp,m.shroud,a.warrior.count,a.armorUntil,g.queue.length],before)
    g.attack(u,other)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Invincible Warrior follows a committed Blade Tempest dash until canceled',()=>{
  for(const stop of [false,true]){
    const {g,u,a,m,step,forecast}=warriorLane(6)
    step(24)
    assert.ok(g.cast(a,1,{x:1,y:0}))
    if(stop)a.stun=g.time+1
    const before=[a.x,a.y,a.warrior.count,a.tempestDash.cancelled]
    const hits=laneSpellContacts(g,u.team,10).get(m)??[]
    assert.deepEqual(hits.map(h=>h.tick),stop?[]:[6])
    assert.equal(forecast().hp<=0,!stop)
    assert.deepEqual([a.x,a.y,a.warrior.count,a.tempestDash.cancelled],before)
    step(6)
    assert.equal(m.hp,stop?36:0)
  }
})

test('Invincible Warrior counts the blast once and stops burning outside the narrower radius',()=>{
  for(const [distance,ticks] of [[3,[30,45,60]],[3.001,[30]],[5,[30]],[5.001,[]]]){
    const {g,u,m,step}=warriorLane(distance)
    m.hp=m.max
    const hits=laneSpellContacts(g,u.team,60).get(m)??[]
    assert.deepEqual(hits.map(h=>h.tick),ticks)
    const actual=[]
    for(let n=1;n<=60;n++){
      const before=m.hp
      step()
      if(before!==m.hp)actual.push(n)
    }
    assert.deepEqual(actual,ticks)
  }
})

function mechLane(i,forward=3){
  const state=scene(114,169,5,forward),{g,a,m,other}=state
  a.ranks=[1,1,1]
  other.x=46
  assert.ok(g.cast(a,i,forwardCast))
  if(!i)g.attack(a,m)
  return state
}

test('Liu Shan redirects Last Hit for Robo Smash, the committed slam and a spin pulse',()=>{
  for(const i of [0,1,2]){
    const {g,u,a,m,other,step,forecast}=mechLane(i)
    step([10,4,13][i])
    a.stun=g.time+1
    const state=()=>[m.hp,m.stun,m.mechSlow,a.x,a.y,a.mechSpin?.count]
    const before=state()
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.deepEqual(state(),before)
    g.attack(u,other)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Liu Shan fixes the slam center at takeoff and sweeps a moving claw at contact',()=>{
  for(const i of [0,1]){
    const {g,u,a,m,step}=mechLane(i)
    const hits=()=>laneSpellContacts(g,u.team,18).get(m)?.map(h=>h.tick)??[]
    a.x-=3
    assert.deepEqual(hits(),i?[]:[15])
    if(i)Object.assign(a,{x:m.x-4.5,y:m.y-1.5})
    assert.deepEqual(hits(),[i?9:15])
    if(i)a.y-=.001
    else m.x=a.mechJump.x+3.001
    assert.deepEqual(hits(),[])
    step(15)
    assert.equal(m.hp,36)
  }
})

test('Liu Shan slows a marching soldier before the next spin without touching the live route',()=>{
  for(const resist of [false,true]){
    const {g,u,a,m,step}=mechLane(2,0)
    step(17)
    Object.assign(m,{hp:4000,speed:3.5,y:a.y+2.35,indomitable:resist?3:0})
    Object.assign(g.add(0,'minion',{x:m.x,y:m.y+4},4000,0,1),{lane:u.lane,speed:0})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const before=[m.x,m.y,m.mechSlow,a.mechSpin.count]
    const planned=laneSpellContacts(g,u.team,16).get(m).map(h=>h.tick)
    assert.deepEqual([m.x,m.y,m.mechSlow,a.mechSpin.count],before)
    const actual=[]
    for(let n=1;n<=16;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,planned)
    assert.deepEqual(actual,resist?[1]:[1,16])
  }
})

test('Liu Shan resolves his own slam before the spin on a tied contact',()=>{
  const {g,u,m,forecast,step}=scene(169,114,3)
  u.ranks=[1,1,1]
  assert.ok(g.cast(u,2))
  m.hp=m.max
  step(18)
  assert.ok(g.cast(u,0))
  m.hp=36
  assert.equal(forecast().hp,36)
  g.attack(u,m)
  step(15)
  assert.equal(m.hp,0)
  assert.ok(g.fx.some(f=>f.lastHit))
})

function hammerLane(i,d){
  const state=scene(117,169,5,d),{g,a,other}=state
  a.ranks=[1,1,1]
  Object.assign(other,{x:46,y:54})
  assert.ok(g.cast(a,i,forwardCast))
  return state
}

test('Wuyan redirects Last Hit through a fixed quake, a spinning hammer and a committed dash',()=>{
  for(const [i,d] of [[1,2.5],[1,6.5],[2,2],[2,3.4],[2,6.75]]){
    const {g,u,a,m,other,step,forecast}=hammerLane(i,d)
    if(d===6.75)assert.ok(g.cast(a,0,forwardCast))
    step(i===1?17:7)
    if(i===1)Object.assign(a,{x:46,y:49,stun:g.time+1})
    const state=()=>[m.hp,m.stoneUntil,a.x,a.y,a.shield,a.hurricane?.speed,a.hurricane?.count,g.seed]
    const before=state()
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual(state(),before)
    g.attack(u,other)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Wuyan uses the inner Shock and Awe bonus and the outer Hurricane bonus at contact',()=>{
  for(const [i,d,k] of [[1,4,1.5],[1,4.001,1],[1,6.501,0],[2,3,1],[2,3.001,1.5],[2,3.5,1.5],[2,3.501,0]]){
    const {g,u,a,m,step}=hammerLane(i,d)
    m.hp=m.max
    const n=i===1?22:12
    const base=(a.quake??a.hurricane).power
    const forecast=laneSpellContacts(g,u.team,n).get(m)??[]
    assert.deepEqual(forecast.map(h=>[h.tick,h.power]),k?[[n,base*k]]:[])
    step(n)
    assert.equal(m.hp<m.max,!!k)
  }
})

test('Hurricane follows moving soldiers through later pulses without rolling petrification',()=>{
  for(const protectedTarget of [false,true]){
    const {g,u,m,step}=hammerLane(2,0)
    step(11)
    Object.assign(m,{y:m.y+1.5,speed:3.5,hp:m.max,stoneUntil:protectedTarget?5:0})
    Object.assign(g.add(0,'minion',{x:m.x,y:m.y+4},4000,0,1),{lane:u.lane,speed:0})
    let rolls=0
    g.sample=()=>{rolls++;return false}
    const hits=laneSpellContacts(g,u.team,13).get(m)
    assert.deepEqual(hits.map(h=>h.tick),[1,13])
    assert.equal(rolls,0)
    const hp=hits.reduce((hp,h)=>hp-minionSpellDamage(g,h.a,m,h.power,
      advanceTime(g.time,h.tick/tickRate),h.magic,hp,h.point),m.hp)
    step(13)
    assert.ok(Math.abs(hp-m.hp)<1e-7)
    assert.equal(m.stoneUntil,protectedTarget?5:0)
    assert.equal(rolls,0)
  }
})

function halberdLane(i=0,d=3){
  const state=scene(123,169,5,d),{g,a,other}=state
  a.ranks=[1,1,1]
  Object.assign(other,{x:46,y:54})
  assert.ok(g.cast(a,i,{x:1,y:0,distance:d}))
  return state
}

test('Lu Bu redirects Last Hit during Impaling Thrust and the delayed arena sweep',()=>{
  for(const [i,d] of [[0,3],[0,5.25],[2,4.75]]){
    const {g,u,a,m,other,step,forecast}=halberdLane(i,d)
    step(i?58:15)
    a.stun=g.time+1
    const before=[a.enchant,a.x,a.y,a.halberdSlash,m.hp,g.seed]
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual([a.enchant,a.x,a.y,a.halberdSlash,m.hp,g.seed],before)
    g.attack(u,other)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Lu Bu uses the committed 200-degree sector after moving, even if facing changes',()=>{
  for(const [d,degrees,inside] of [[5.25,0,true],[5.251,0,false],[4,100,true],[4,100.01,false]]){
    const {g,u,a,m,step}=halberdLane()
    const angle=degrees*Math.PI/180
    step(16)
    Object.assign(a,{x:m.x-d*Math.cos(angle),y:m.y-d*Math.sin(angle),face:{x:-1,y:0}})
    const planned=laneSpellContacts(g,u.team,4).get(m)??[]
    assert.deepEqual(planned.map(h=>h.tick),inside?[4]:[])
    step(4)
    assert.equal(m.hp===0,inside)
  }
})

test('Lu Bu enchants before hitting a soldier only with a visible unblocked hero contact',()=>{
  for(const mode of ['clear','shroud','hidden']){
    const {g,u,a,m,step}=halberdLane()
    const e=Object.assign(g.heroes.find(e=>e.team!==u.team),{x:m.x,y:m.y+1})
    a.enchant=10
    const power=a.halberdSlash.power
    Object.assign(m,{hp:2000,immune:2})
    if(mode==='shroud')e.shroud=5
    if(mode==='hidden')g.concealed=v=>v===e
    const hits=laneSpellContacts(g,u.team,20).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.pure,h.power]),mode==='clear'?[[true,power]]:[])
    assert.equal(a.enchant,10)
    assert.equal(m.hp,2000)
    if(mode==='hidden')continue
    step(20)
    assert.equal(m.hp,mode==='clear'?2000-power:2000)
  }
})

function dianLane(slot,d){
  const state=scene(129,169,5,d),{g,a,other}=state
  a.ranks=[1,1,1]
  Object.assign(other,{x:46,y:54})
  assert.ok(g.cast(a,slot,{x:1,y:0,distance:d}))
  const field=g.queue.find(job=>job.fn.field?.kind==='dian').fn.field
  return {...state,field}
}

test('Dian Wei redirects Last Hit through Outburst or a committed Leap of Fury',()=>{
  for(const [slot,d] of [[1,3],[1,4.2],[2,5]]){
    const {g,u,a,m,other,step,forecast,field}=dianLane(slot,d)
    step(slot===1?3:13)
    const state=()=>[a.x,a.y,a.rage,a.fury,a.outburst,m.hp,m.dianSlow,g.seed,field.seen.size,g.queue.length]
    const before=state()
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual(state(),before)
    g.attack(u,other)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Dian Wei keeps the landing rectangle and the first stomp circle through the last scan',()=>{
  for(const slot of [1,2])for(const late of [5,6]){
    const {g,u,a,m,step,field}=dianLane(slot,4)
    const n=slot===1?8:18
    m.y+=6
    step(n+late-1)
    Object.assign(m,field.center,{hp:1200})
    Object.assign(a,{x:45,y:50})
    a.ranks[slot]++
    const planned=laneSpellContacts(g,u.team,2).get(m)??[]
    assert.deepEqual(planned.map(h=>[h.power,h.pure]),late===5?[[field.power,slot===2]]:[])
    assert.equal(field.seen.size,0)
    step()
    assert.equal(m.hp<1200,late===5)
    assert.equal(field.seen.has(m),late===5)
    assert.equal(laneSpellContacts(g,u.team,4).has(m),false)
  }
})

test('Dian Wei checks the Leap of Fury sides, including physical immunity at impact',()=>{
  for(const [width,depth,inside] of [[1.25,2,true],[1.251,0,false],[0,2.001,false]]){
    const {g,u,m,step,field}=dianLane(2,5)
    Object.assign(m,{x:field.area.center.x+depth,y:field.area.center.y+width,hp:900,immune:2})
    const planned=laneSpellContacts(g,u.team,24).get(m)??[]
    assert.deepEqual(planned.map(h=>h.tick),inside?[18]:[])
    step(24)
    assert.equal(m.hp,inside?900-field.power:900)
  }
})

test('Dian Wei tracks the backstep before an overlapping Outburst locks its center',()=>{
  const {g,u,a,m,step}=dianLane(1,4)
  assert.ok(g.cast(a,2,{x:1,y:0,distance:4}))
  const planned=laneSpellContacts(g,u.team,19).get(m)
  assert.deepEqual(planned.map(h=>h.tick),[18])
  step(17)
  assert.equal(m.hp,36)
  step()
  assert.equal(m.hp,0)
})

function cleaveLane(d,splash=false){
  const state=scene(129,169,5,d),{g,a,m,other,minion}=state
  Object.assign(other,{x:46,y:54})
  a.ranks=[1,1,1]
  const lock=splash?minion(m.x,m.y+1,3000):m
  assert.ok(g.cast(a,0))
  g.attack(a,lock)
  const field=g.queue.find(job=>job.fn.field?.kind==='dian').fn.field
  return {...state,field,lock}
}

test('Dian Wei redirects Last Hit before stationary, charging and collateral Cleave hits',()=>{
  for(const [d,splash] of [[2,false],[5,false],[4,true]]){
    const {g,u,a,m,other,step,forecast,field}=cleaveLane(d,splash)
    const state=()=>[a.x,a.y,a.dianMotion?.lostTarget,a.stun,m.hp,field.seen.size,field.lock,g.seed]
    const before=state()
    assert.equal(a.dianMotion.charge,d>3.2)
    assert.ok(forecast().hp<=0)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.deepEqual(state(),before)
    g.attack(u,other)
    step(2)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Dian Wei drops a lost Cleave lock before release but preserves every subsequent scan',()=>{
  for(const released of [false,true])for(const late of [10,11]){
    const {g,u,a,m,field,lock,step}=cleaveLane(4,true)
    m.y+=7
    step(released?3:2)
    lock.life++
    a.stun=g.time+1
    step(late-(released?3:2))
    Object.assign(m,field.center,{hp:2000})
    const hits=laneSpellContacts(g,u.team,3).get(m)??[]
    const lands=released&&late===10
    assert.deepEqual(hits.map(h=>[h.kind,h.tick]),lands?[['cleave',1]]:[])
    assert.equal(field.seen.has(m),false)
    step(3)
    assert.equal(m.hp<2000,lands)
  }
})

test('Dian Wei spends a protected Cleave contact once and waits for untargetability to end',()=>{
  for(const [status,tick] of [['shroud',3],['immune',0],['invulnerable',0],['untargetableUntil',7]]){
    const {g,u,m,field,step}=cleaveLane(2)
    Object.assign(m,{hp:2000,[status]:7/30})
    const hits=laneSpellContacts(g,u.team,12).get(m)??[]
    assert.deepEqual(hits.map(h=>h.tick),tick?[tick]:[])
    const actual=[]
    for(let n=1;n<=12;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,hits.map(h=>h.tick))
    assert.equal(field.seen.has(m),true)
    if(status==='shroud')assert.equal(m.shroud,7/30)
  }
})

test('Dian Wei reserves a shared Cleave weapon roll for the first eligible soldier',()=>{
  for(const blocked of [false,true]){
    const {g,u,a,m,other}=scene(129,169,5,2)
    a.ranks=[1,1,1]
    a.weapons=new Set([1155])
    Object.assign(other,{x:m.x,y:m.y+1,hp:3000})
    Object.assign(m,{hp:3000,immune:blocked?1:0})
    assert.ok(g.cast(a,0))
    g.attack(a,m)
    const roll=a.weaponRoll
    assert.ok(roll)
    const contacts=laneSpellContacts(g,u.team,8)
    assert.equal(contacts.get(blocked?other:m)[0].roll,roll)
    if(!blocked)assert.ok(!contacts.get(other)[0].roll)
    assert.ok(!roll.used)
  }
})

function magmaLane(d){
  const state=scene(105,169,5,d),{g,a,other}=state
  a.ranks=[1,1,1]
  Object.assign(other,{x:46,y:56})
  assert.ok(g.cast(a,1))
  return state
}

test('Magma Slam redirects Last Hit after pulling a soldier or leaving a protected one on the edge',()=>{
  for(const [d,fixed] of [[2,false],[4,false],[5,true]]){
    const {g,u,a,m,other,step,forecast}=magmaLane(d)
    if(fixed)m.indomitable=2
    step(25)
    const state=()=>[m.x,m.y,m.hp,m.slamSlow,m.slamRate,a.magma,g.queue.length,g.seed]
    const before=state()
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.deepEqual(state(),before)
    g.attack(u,other)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(12)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Lian Po keeps all three Magma Slam rings at the planted point after Burst Ram',()=>{
  for(const [d,scale] of [[1.6,2],[1.61,1.5],[3.3,1.5],[3.31,1],[5,1],[5.01,0]]){
    const {g,u,a,m,step}=magmaLane(d)
    m.indomitable=2
    assert.ok(g.cast(a,0,{x:-1,y:0}))
    const center=a.magma,bonus=a.bonus?.attack||0
    const power=325+.85*bonus+(scale-1)*2*(162+.425*bonus)
    step(20)
    assert.ok(a.x<center.x)
    const hits=laneSpellContacts(g,u.team,10).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.tick,h.power]),scale?[[10,power]]:[])
    step(10)
    assert.equal(m.hp===0,!!scale)
  }
})

test('Magma Slam changes the arrival of a player arrow before the damage scan',()=>{
  for(const [d,ticks] of [[2,9],[4,7],[-3,12]]){
    const {g,u,m,step}=magmaLane(d)
    m.hp=2000
    step(6)
    const contacts=laneContacts(g,u,m,5),before=[m.x,m.y,m.slamSlow,g.seed]
    assert.deepEqual(contacts.at,[11])
    assert.deepEqual(waveFlight(g,m,1,0,contacts).at,[ticks])
    assert.deepEqual([m.x,m.y,m.slamSlow,g.seed],before)
    g.attack(u,m)
    step(ticks-1)
    assert.equal(m.hp,2000)
    step()
    assert.ok(m.hp<2000)
  }
})

test('Tremor Smash redirects the tap and bot to a surviving soldier before each fist',()=>{
  for(const tick of [23,36,77]){
    const {g,u,a,m,other,step,forecast}=scene(105,169,5,5)
    a.ranks=[1,1,1]
    Object.assign(other,{x:46,y:52})
    m.hp=2000
    assert.ok(g.cast(a,2,{x:1,y:0,distance:4}))
    step(tick-5)
    m.hp=36
    const state=()=>[a.x,a.y,a.tremor.stage,a.tremor.landed,m.hp,m.slamSlow,m.stun,g.seed]
    const before=state()
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(g.auxiliaryTarget('minion'),other)
    assert.equal(lanePlan(g,u,m).target,other)
    assert.deepEqual(state(),before)
    g.attack(u,other)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(10)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  }
})

test('Tremor Smash samples center bonuses after steering and launches only on the last fist',()=>{
  const {g,u,m,step}=scene(169,105,4,5)
  Object.assign(u,{ranks:[1,1,1],bonus:{attack:100}})
  Object.assign(m,{hp:5000,baseDefense:null})
  assert.ok(g.cast(u,2,{x:1,y:0,distance:0}))
  g.input.move={x:1,y:0}
  const before=[u.x,u.y,m.hp,m.slamSlow,m.stun,g.seed]
  const hits=laneSpellContacts(g,u.team,77).get(m)
  assert.deepEqual([u.x,u.y,m.hp,m.slamSlow,m.stun,g.seed],before)
  assert.deepEqual(hits.map(h=>[h.tick,h.power]),[[23,250],[36,590],[77,900+.1*u.max]])
  let tick=0
  for(const h of hits){
    const hp=m.hp
    step(h.tick-tick)
    tick=h.tick
    assert.ok(Math.abs(hp-m.hp-h.power)<1e-6)
    assert.ok(Math.abs(u.x-h.point.x)<1e-8)
    assert.equal(m.launchedUntil>g.time,tick===77)
    if(tick<77)assert.equal(m.slamRate,tick===23?.15:.3)
  }
})

test('Burst Ram carries an already queued Tremor Smash over to a new soldier',()=>{
  const {g,u,m,step}=scene(169,105,6,5)
  u.ranks=[1,1,1]
  m.y+=2
  assert.ok(g.cast(u,2,{x:1,y:0,distance:0}))
  step(31)
  assert.ok(!laneSpellContacts(g,u.team,5).has(m))
  assert.ok(g.cast(u,0,{x:1,y:0}))
  const hits=laneSpellContacts(g,u.team,5).get(m)
  assert.deepEqual(hits.map(h=>[h.tick,h.power]),[[5,400]])
  assert.equal(u.sweepDash.seen.size,0)
  step(4)
  assert.equal(m.hp,36)
  step()
  assert.equal(u.x,hits[0].point.x)
  assert.equal(m.hp,0)
})

test('a Tremor Smash slow or launch delays an arrow chasing a marching soldier',()=>{
  for(const [tick,d] of [[23,3.66],[36,3.6],[77,3.4]]){
    const {g,u,a,m,step}=scene(105,169,5,5)
    Object.assign(a,{ranks:[1,1,1]})
    m.hp=5000
    assert.ok(g.cast(a,2,{x:1,y:0,distance:0}))
    step(tick-3)
    Object.assign(m,{x:u.x+d,speed:3.5,skin:'warrior1',moving:true,hp:5000,slamSlow:0,
      retaliation:{attacker:u,life:u.life,until:g.time+4}})
    g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
    const contacts=laneContacts(g,u,m,d)
    const read=()=>waveFlight(g,m,1,0,contacts).at
    const before=[m.x,m.y,m.slamSlow,m.stun]
    m.indomitable=g.time+1
    assert.deepEqual(read(),[7])
    m.indomitable=0
    assert.deepEqual(read(),[8])
    assert.deepEqual([m.x,m.y,m.slamSlow,m.stun],before)
    g.attack(u,m)
    step(3)
    const after=m.hp
    assert.ok(after<5000)
    step(4)
    assert.equal(m.hp,after)
    step()
    assert.ok(m.hp<after)
  }
})

function ramLane(gap,side=0){
  const state=scene(105,169,5,gap),{g,u,a,m,other}=state
  Object.assign(a,{ranks:[1,1,1],y:m.y-side})
  Object.assign(other,{x:47,y:53})
  assert.ok(g.cast(a,0,{x:1,y:0}))
  const dash=a.sweepDash
  const hits=()=>laneSpellContacts(g,u.team,12).get(m)??[]
  return {...state,dash,hits}
}

test('Burst Ram redirects Last Hit and respects the swept width and both end caps',()=>{
  for(const [gap,side,tick] of [[-1.5,0,1],[-1.51,0,0],[4,0,6],[5,1.75,8],[5,1.76,0],[6.5,0,11],[6.51,0,0]]){
    const {g,u,a,m,other,step,dash,hits,forecast}=ramLane(gap,side)
    const before=[a.x,a.y,m.hp,m.stun,dash.wave.end.x,dash.seen.size,g.seed]
    assert.deepEqual(hits().map(h=>[h.kind,h.tick]),tick?[['ram',tick]]:[])
    assert.equal(forecast().hp<=0,!!tick)
    assert.equal(lastHitHint(g,m),!tick)
    assert.equal(lastHitGuide(g)?.unit,tick?other:m)
    assert.equal(g.auxiliaryTarget('minion'),tick?other:m)
    assert.equal(lanePlan(g,u,m).target,tick?other:m)
    assert.deepEqual([a.x,a.y,m.hp,m.stun,dash.wave.end.x,dash.seen.size,g.seed],before)
    if(tick)g.attack(u,other)
    step(tick?tick-1:12)
    assert.equal(m.hp,36)
    if(tick){
      step()
      assert.equal(m.hp,0)
      step(12)
      assert.ok(g.fx.some(f=>f.lastHit))
    }
    assert.equal(dash.seen.has(m),!!tick)
  }
})

test('Burst Ram only spends a visit after the soldier becomes targetable, even on the stationary tail',()=>{
  for(const [key,wait,tick] of [['untargetableUntil',12,12],['untargetableUntil',13,0],['invulnerable',8,0],['immune',8,0]]){
    const {m,step,dash,hits}=ramLane(4)
    m.hp=2000
    m[key]=wait/30
    assert.deepEqual(hits().map(h=>h.tick),tick?[tick]:[])
    assert.equal(dash.seen.size,0)
    step(11)
    assert.equal(m.hp,2000)
    step()
    assert.equal(m.hp<2000,!!tick)
    assert.equal(dash.seen.has(m),wait<=12)
  }
})

test('Burst Ram and Tremor Smash resolve in the same order as combat against Shroud',()=>{
  for(const shield of [false,true]){
    const {g,u,m,step}=scene(169,105,2,5)
    u.ranks=[1,1,1]
    m.hp=5000
    assert.ok(g.cast(u,2,{x:1,y:0,distance:0}))
    step(31)
    if(shield)Object.assign(m,{shroud:g.time+1,ranks:[1,1,1]})
    m.untargetableUntil=advanceTime(g.time,5/tickRate)
    assert.ok(g.cast(u,0,{x:1,y:0}))
    const hits=laneSpellContacts(g,u.team,5).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.kind,h.tick]),shield?[]:[['ram',5],['pulse',5]])
    assert.equal(u.sweepDash.seen.size,0)
    const hp=m.hp
    step(5)
    assert.equal(m.hp===hp,shield)
    assert.equal(!!m.shroud,false)
    assert.ok(u.sweepDash.seen.has(m))
  }
})

test('Burst Ram and a Devara punch award the tied tick in hero order',()=>{
  for(const ramFirst of [false,true]){
    const {g,u,a,m,other,step,forecast}=scene(105,537,2,3.5)
    other.hp=0
    a.ranks=[1,1,1]
    if(ramFirst)g.heroes.unshift(g.heroes.pop())
    assert.ok(g.cast(a,0,{x:1,y:0}))
    assert.deepEqual(laneContacts(g,u,m,2).at,[5])
    assert.deepEqual(laneSpellContacts(g,u.team,5).get(m).map(h=>h.tick),[5])
    assert.equal(forecast().hp<=0,ramFirst)
    g.attack(u,m)
    step(4)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    assert.equal(g.fx.some(f=>f.lastHit),!ramFirst)
  }
})

function blazeLane(gap,side=0){
  const state=scene(537,169,5,gap),{g,u,a,m,other}=state
  Object.assign(a,{ranks:[1,1,1],y:m.y-side})
  Object.assign(other,{x:47,y:53})
  const hits=()=>laneSpellContacts(g,u.team,6).get(m)??[]
  return {...state,hits}
}

test('Thunderblaze redirects Last Hit on the swept front, rear and sides, even through physical immunity',()=>{
  for(const [gap,side,tick] of [[-.5,0,1],[-.501,0,0],[5,1.5,3],[5,1.51,0],[7.02,0,6],[7.021,0,0]]){
    const {g,u,a,m,other,step,hits,forecast}=blazeLane(gap,side)
    if(side&&tick)m.immune=1
    assert.ok(g.cast(a,0,{x:1,y:0}))
    const d=a.lightningDash
    const state=()=>[a.x,a.y,d.seen.size,m.hp,g.seed]
    const before=state()
    assert.deepEqual(hits().map(h=>[h.kind,h.tick,h.power,h.magic]),tick?[['blaze',tick,d.power,true]]:[])
    assert.equal(forecast().hp<=0,!!tick)
    assert.equal(lastHitHint(g,m),!tick)
    assert.equal(lastHitGuide(g)?.unit,tick?other:m)
    assert.equal(g.auxiliaryTarget('minion'),tick?other:m)
    assert.equal(lanePlan(g,u,m).target,tick?other:m)
    assert.deepEqual(state(),before)
    if(tick)g.attack(u,other)
    step(tick?tick-1:6)
    assert.equal(m.hp,36)
    if(tick){
      step()
      assert.equal(m.hp,0)
      step(12)
      assert.ok(g.fx.some(f=>f.lastHit))
    }
    assert.equal(d.seen.has(m),!!tick)
  }
})

test('Thunderblaze follows a walking soldier into the strip but never spends the live dash visit',()=>{
  const {g,u,a,m,step,hits}=blazeLane(6)
  Object.assign(m,{hp:2000,y:51.8,speed:3.5})
  Object.assign(g.add(0,'minion',{x:m.x,y:m.y-4},4000,0,1),{lane:u.lane,speed:0})
  g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
  assert.ok(g.cast(a,0,{x:1,y:0}))
  const dash=a.lightningDash
  assert.deepEqual(hits().map(h=>h.tick),[4])
  assert.equal(m.y,51.8)
  assert.equal(dash.seen.size,0)
  step(3)
  assert.equal(m.hp,2000)
  step()
  assert.ok(m.hp<2000&&dash.seen.has(m))
  const hp=m.hp
  assert.deepEqual(hits(),[])
  step(2)
  assert.equal(m.hp,hp)
})

test('Thunderblaze keeps its landing-tick scan, then stops after a visible Lu Bu launch',()=>{
  for(const [gap,protectedDash,expected] of [[5,false,[3]],[6,false,[]],[6,true,[4]]]){
    const {g,a,m,step,hits}=blazeLane(gap)
    const lu=Object.assign(g.makeHero(hero(123),1,1),{x:a.x+7,y:a.y,ranks:[1,1,1],revealed:10})
    g.heroes.push(lu)
    g.units.push(lu)
    assert.ok(g.cast(lu,2,{x:-1,y:0,distance:5}))
    step(42)
    if(protectedDash)a.indomitable=g.time+1
    assert.ok(g.cast(a,0,{x:1,y:0}))
    assert.deepEqual(hits().map(h=>h.tick),expected)
    step(6)
    assert.equal(m.hp===0,!!expected.length)
    assert.equal(a.launchedUntil>g.time,!protectedDash)
  }
})

function millenniumLane(gap=2){
  const s=scene(537,169,5),{g,u,a,m,other}=s
  Object.assign(a,{x:m.x+gap,ranks:[1,1,1]})
  other.x=46
  assert.ok(g.cast(a,2,{x:1,y:0}))
  const hits=(unit=m)=>laneSpellContacts(g,u.team,45).get(unit)??[]
  return {...s,hits,cast:a.thunderCast}
}

test('Millennium Echo spends each visible bolt at the live radius and redirects the Last Hit tap',()=>{
  for(const [gap,expected] of [[8,true],[8.001,false]]){
    const {g,u,a,m,other,hits,forecast,step,cast}=millenniumLane(gap)
    const state=()=>[cast.fired,cast.struck.size,m.hp,a.resolve,a.shield,g.queue.length,g.seed]
    const before=state()
    assert.deepEqual(hits().map(h=>[h.tick,h.power,h.magic]),expected?[[1,cast.bolt,true]]:[])
    assert.equal(forecast().hp<=0,expected)
    assert.equal(lastHitGuide(g)?.unit,expected?other:m)
    assert.equal(g.auxiliaryTarget('minion'),expected?other:m)
    assert.equal(lanePlan(g,u,m).target,expected?other:m)
    assert.deepEqual(state(),before)
    if(expected)g.attack(u,other)
    step()
    assert.equal(m.hp===0,expected)
    assert.equal(cast.struck.has(m),expected)
    if(expected){
      step(13)
      assert.ok(g.fx.some(f=>f.lastHit))
    }
  }
})

test('Millennium Echo rechecks hero priority after lethal and protected bolts, then scans the landing independently',()=>{
  for(const [hp,expected] of [[1,8],[2000,45]]){
    const {g,u,a,m,step,hits,cast}=millenniumLane()
    const e=Object.assign(g.makeHero(hero(169),1-u.team,1),{x:a.x+4,y:a.y,hp,revealed:5})
    g.heroes.push(e)
    g.units.push(e)
    assert.deepEqual(hits().map(h=>h.tick),[expected])
    assert.equal(e.hp,hp)
    assert.equal(cast.struck.size,0)
    step(expected-1)
    assert.equal(m.hp,36)
    assert.deepEqual(hits().map(h=>[h.tick,h.power]),[[1,expected===8?cast.bolt:cast.blast]])
    assert.equal(lastHitHint(g,m),false)
    step()
    assert.equal(m.hp,0)
  }
})

test('Millennium Echo retains live visits across previews and rotates away from an invulnerable soldier',()=>{
  const {m,step,hits,cast,minion}=millenniumLane()
  const second=minion(m.x-1,m.y,36)
  m.invulnerable=.1
  assert.deepEqual(hits().map(h=>h.tick),[15])
  assert.deepEqual(hits(second).map(h=>h.tick),[8])
  step()
  assert.ok(cast.struck.has(m))
  assert.deepEqual(hits().map(h=>h.tick),[14])
  assert.deepEqual(hits(second).map(h=>h.tick),[7])
  assert.equal(cast.struck.size,1)
  step(7)
  assert.equal(second.hp,0)
  assert.equal(m.hp,36)
  step(7)
  assert.equal(m.hp,0)
})

test('Millennium Echo uses the seven-unit landing radius after all five bolts miss an untargetable soldier',()=>{
  for(const [gap,inside] of [[7,true],[7.001,false]]){
    const {m,step,hits,cast}=millenniumLane(gap)
    m.untargetableUntil=1.3
    assert.deepEqual(hits().map(h=>[h.tick,h.power]),inside?[[45,cast.blast]]:[])
    step(44)
    assert.equal(m.hp,36)
    assert.equal(cast.fired,5)
    step()
    assert.equal(m.hp===0,inside)
  }
})

test('Millennium Echo releases a soldier from competition with a fallen camp on the third bolt',()=>{
  const {g,m,a,step,hits}=millenniumLane()
  const camp=g.camps[0]
  Object.assign(camp,{x:a.x,y:a.y,hp:1,revealed:5})
  m.hp=150
  assert.deepEqual(hits().map(h=>h.tick),[8,15])
  assert.deepEqual(hits(camp),[])
  assert.equal(camp.hp,1)
  step()
  assert.equal(camp.hp,0)
  step(7)
  assert.ok(m.hp>0&&m.hp<150)
  step(7)
  assert.equal(m.hp,0)
})

function sweepBlocker(g,a,id,offset,early){
  const e=Object.assign(g.makeHero(hero(id),1,1),{x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5})
  g.units.push(e)
  g.heroes.splice(g.heroes.indexOf(a)+Number(!early),0,e)
  const y=offset>1?-1:1
  if(id===537||id===193)assert.ok(g.cast(e,id===537?0:1,{x:0,y}))
  else{
    const target=g.add(0,'minion',{x:e.x,y:e.y+(id===167?4.6:5.5)*y},5000,1,1)
    if(id===167)e.empowered=g.time+4
    else e.charge=g.time+4
    g.attack(e,target)
    assert.ok(e.chargeDash||e.staffDash)
    return {e,target}
  }
  return {e}
}

for(const [name,burst,slot,release,ticks,cases] of [
  ['Volley',false,2,26,6,[[167,0,1],[166,1.5,0],[193,1.5,0]]],
  ['Burst',true,2,45,5,[[537,0,3],[167,1.5,0]]],
  ['Scorching Barrage',false,0,8,12,[[166,3.5,2],[193,2.5,0],[537,0,5]]],
  ['Chaos Cinders',false,1,6,11,[[193,0,1],[167,2.5,0],[537,3.5,0]]]
])test(name+' checks moving blockers after both heroes have advanced',()=>{
  for(const [id,offset,count] of cases)for(const early of [false,true]){
    const {g,u,a,m,other,step,forecast}=scene(slot===2?110:142)
    other.y=53
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,slot,burst?{x:0,y:-1}:forwardCast))
    if(burst){step(30);assert.ok(g.cast(a,2))}
    step(burst?release-30:release)
    const {e,target}=sweepBlocker(g,a,id,offset,early)
    const before=()=>[e.x,e.y,e.hp,e.stun,g.seed,m.hp,m.burning,g.feathers[0]?.left,
      g.fireballs.map(p=>[p.left,p.struck?.size,p.seen?.size])]
    const snapshot=before()
    const trace=()=>laneSpellContacts(g,u.team,ticks).get(m)??[]
    assert.equal(lastHitHint(g,m),!count)
    if(!burst)assert.equal(lastHitGuide(g)?.unit,count?other:m)
    m.hp=3000
    assert.deepEqual(trace().map(h=>h.tick),Array(count).fill(ticks))
    const predicted=forecast().hp
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(trace().length,burst?3:slot===0?5:1)
    g.concealed=visible
    if(target&&slot===2){
      target.life++
      assert.equal(trace().length,offset?burst?3:1:0)
      target.life--
    }
    m.hp=36
    assert.deepEqual(before(),snapshot)
    m.hp=3000
    step(ticks-1)
    assert.equal(m.hp,3000)
    step()
    assert.ok(Math.abs(m.hp-predicted)<1e-7)
  }
})

test('Volley ignores Lu Bu from the exact takeoff tick until the first landing tick',()=>{
  for(const [age,clear] of [[14,false],[15,true],[38,true],[39,false]]){
    const {g,u,a,m,step,forecast}=scene()
    const e=Object.assign(g.makeHero(hero(123),1,1),{x:a.x+3,y:a.y,ranks:[1,1,1],revealed:5})
    g.units.push(e)
    g.heroes.push(e)
    a.ranks=[1,1,1]
    const leap=()=>assert.ok(g.cast(e,2,{x:1,y:0,distance:1}))
    const volley=()=>assert.ok(g.cast(a,2,forwardCast))
    if(age<26){volley();step(26-age);leap();step(age)}
    else{leap();step(age-26);volley();step(26)}
    assert.equal(forecast().hp<=0,clear)
    assert.equal(laneSpellContacts(g,u.team,6).has(m),clear)
    step(6)
    assert.equal(!m.hp,clear)
  }
})

test('a fallen hero lets only the surviving lanes of Scorching Barrage reach the soldier',()=>{
  for(const [hp,shield,burning,count] of [[1,0,0,4],[300,0,0,3],[300,0,10,4],[300,600,0,0],[800,0,0,0]]){
    const {g,u,a,m,other,step,forecast}=scene(142)
    a.ranks=[1,1,1]
    other.y=53
    const e=Object.assign(g.makeHero(hero(166),1,1),{
      x:a.x+3,y:a.y,revealed:5,hp,shield,shieldUntil:2,burning,burningUntil:2
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,forwardCast))
    step(8)
    const snapshot=()=>[e.hp,e.shield,e.burning,e.burningUntil,a.blaze,g.seed,
      g.fireballs.map(p=>[p.x,p.y,p.seen.size,p.struck.size])]
    const before=snapshot()
    assert.equal(lastHitGuide(g)?.unit,count?other:m)
    assert.equal(lastHitHint(g,m),!count)
    m.hp=3000
    const hits=laneSpellContacts(g,u.team,12).get(m)??[]
    assert.deepEqual(hits.map(h=>h.tick),Array(count).fill(12))
    const hpAfter=forecast().hp
    assert.deepEqual(snapshot(),before)
    step(11)
    assert.equal(m.hp,3000)
    step()
    assert.ok(Math.abs(m.hp-hpAfter)<1e-7)
    assert.equal(!e.hp,!!count)
  }
})

test('Earworm counts a visible dash before interception and stops it only on a successful stun',()=>{
  for(const [id,offset,immune,ticks] of [
    [166,.75,false,[9]],[167,0,false,[9]],[537,0,false,[9]],
    [166,1.5,false,[19,50]],[167,2.5,false,[19,49]],[537,2.5,false,[19,49]],
    [166,1.5,true,[19]],[167,2.5,true,[19]],[537,2.5,true,[19]]
  ])for(const early of [false,true]){
    const {g,u,a,m,other,step}=scene(184)
    a.ranks=[1,1,1]
    other.hp=0
    assert.ok(g.cast(a,1,forwardCast))
    step(6)
    const {e,target}=sweepBlocker(g,a,id,offset,early)
    if(immune)e.indomitable=g.time+3
    assert.equal(lastHitHint(g,m),ticks[0]>9)
    m.hp=3000
    const snapshot=()=>[g.seed,e.x,e.y,e.stun,e.hp,m.hp,g.notes[0].contacts,g.notes[0].visits.size]
    const before=snapshot()
    const trace=()=>laneSpellContacts(g,u.team,50).get(m).filter(h=>h.kind==='note').map(h=>h.tick)
    assert.deepEqual(trace(),ticks)
    if(target){
      target.life++
      assert.equal(trace()[0],offset>1?9:19)
      target.life--
    }
    const visible=g.concealed.bind(g)
    g.concealed=(subject,team)=>subject===e||visible(subject,team)
    assert.deepEqual(trace(),[9])
    g.concealed=visible
    assert.deepEqual(snapshot(),before)
    const actual=[]
    for(let n=1;n<=50;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,ticks)
  }
})

test('a visible charge, staff lunge or Thunderblaze can carry an attached fuse into a last hit',()=>{
  for(const id of [166,167,537])for(const direction of [-1,1]){
    const {g,u,a,m,other,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    Object.assign(other,{x:50,y:55})
    const e=Object.assign(g.makeHero(hero(id),1,1),{
      x:m.x-6,y:m.y,ranks:[1,1,1],revealed:10,nextShop:100
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,forwardCast))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-8)
    const clear=direction<0
    assert.equal(lastHitGuide(g)?.unit,m)
    let target
    if(id===537)assert.ok(g.cast(e,0,{x:direction,y:0}))
    else{
      if(id===167)e.empowered=g.time+4
      else e.charge=g.time+4
      target=g.add(0,'minion',{x:e.x+5.5*direction,y:e.y},5000,1,1)
      g.attack(e,target)
      assert.ok(e.staffDash||e.chargeDash)
    }
    const snapshot=()=>[g.seed,e.x,e.y,e.hp,e.bomb,m.hp,g.queue.length]
    const before=snapshot()
    const check=()=>laneSpellContacts(g,u.team,8).get(m)??[]
    assert.equal(lastHitHint(g,m),clear)
    assert.equal(lastHitGuide(g)?.unit,clear?m:other)
    assert.deepEqual(check().map(h=>[h.kind,h.tick,h.power]),clear?[]:[['fuse',8,bomb.damage]])
    const visible=g.concealed.bind(g)
    g.concealed=(subject,team)=>subject===e||visible(subject,team)
    assert.deepEqual(check(),[])
    g.concealed=visible
    if(target)target.life++
    else e.stun=g.time+1
    assert.deepEqual(check(),[])
    if(target)target.life--
    else e.stun=0
    assert.deepEqual(snapshot(),before)
    step(7)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,clear?36:0)
  }
})

test('a carried fuse crosses the soldier on the airborne leap tick before Lu Bu lands',()=>{
  for(const [direction,age,burst] of [[1,21,false],[1,22,true],[1,30,true],[-1,19,true],[-1,20,false]]){
    const {g,u,a,m,other,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    other.y=55
    const e=Object.assign(g.makeHero(hero(123),1,1),{
      x:m.x-(direction>0?6:2),y:m.y,ranks:[1,1,1],revealed:10,nextShop:100
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,forwardCast))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-age)
    assert.ok(g.cast(e,2,{x:direction,y:0,distance:6}))
    step(age-9)
    const snapshot=()=>[g.seed,e.x,e.y,e.untargetableUntil,e.bomb,m.hp]
    const before=snapshot()
    const hits=()=>laneSpellContacts(g,u.team,9).get(m)??[]
    assert.deepEqual(hits().map(h=>[h.kind,h.tick]),burst?[['fuse',9]]:[])
    assert.equal(lastHitHint(g,m),!burst)
    assert.deepEqual(snapshot(),before)
    step(8)
    assert.equal(m.hp,36)
    step()
    assert.ok(e.untargetableUntil>g.time)
    assert.equal(m.hp,burst?0:36)
  }
})

function vaultRelay(g,a,offset){
  const e=Object.assign(g.makeHero(hero(167),1,1),{
    x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5,nextShop:Infinity
  })
  g.heroes.push(e)
  g.units.push(e)
  const y=offset>1?-1:1
  g.add(0,'minion',{x:e.x,y:e.y+y*1.3},5000,1,1)
  assert.ok(g.cast(e,1,{x:0,y}))
  return e
}

test('Volley and Scorching Barrage see the previous Furious Advance vault sample before the next walk',()=>{
  for(const [id,offset,count] of [[110,0,0],[110,.5,1],[110,1.5,0],[110,2.5,1],[142,0,5],[142,2,2],[142,4,4]]){
    const {g,u,a,m,other,step,forecast}=scene(id)
    const arrow=id===110,ticks=arrow?6:12
    a.ranks=[1,1,1]
    other.y=55
    assert.ok(g.cast(a,arrow?2:0,{x:1,y:0}))
    step(arrow?24:6)
    const e=vaultRelay(g,a,offset)
    step(2)
    assert.ok(e.leap)
    assert.equal(lastHitHint(g,m),!count)
    m.hp=3000
    const trace=()=>laneSpellContacts(g,u.team,ticks).get(m)??[]
    const snapshot=()=>[g.seed,e.x,e.y,e.hp,e.leap,m.hp]
    const before=snapshot()
    assert.deepEqual(trace().map(h=>h.tick),Array(count).fill(ticks))
    const predicted=forecast().hp
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(trace().length,arrow?1:5)
    g.concealed=visible
    if(arrow){
      e.stun=g.time+1
      assert.equal(trace().length,offset<=.5?0:1)
      e.stun=0
    }
    assert.deepEqual(snapshot(),before)
    step(ticks-1)
    assert.equal(m.hp,3000)
    step()
    assert.ok(Math.abs(m.hp-predicted)<1e-7)
  }
})

test('Earworm stops a vault on contact unless Wukong resists its stun',()=>{
  for(const [immune,ticks] of [[false,[19,49]],[true,[19]]]){
    const {g,u,a,m,other,step}=scene(184)
    Object.assign(a,{ranks:[1,1,1]})
    other.hp=0
    m.hp=3000
    assert.ok(g.cast(a,1,forwardCast))
    step(4)
    const e=vaultRelay(g,a,1.5)
    step(2)
    assert.ok(e.leap)
    if(immune)e.indomitable=g.time+3
    const before=[g.seed,e.hp,e.y,e.leap,e.stun,m.hp]
    assert.deepEqual(laneSpellContacts(g,u.team,50).get(m).map(h=>h.tick),ticks)
    assert.deepEqual([g.seed,e.hp,e.y,e.leap,e.stun,m.hp],before)
    const actual=[]
    for(let n=1;n<=50;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,ticks)
  }
})

test('a vault carries Time Bomb into the wave only after its movement step',()=>{
  for(const [age,burst] of [[11,false],[12,true]]){
    const {g,u,a,m,other,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    other.hp=0
    const e=Object.assign(g.makeHero(hero(167),1,1),{
      x:m.x-6,y:m.y,ranks:[1,1,1],revealed:10,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,forwardCast))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-age)
    g.add(0,'minion',{x:e.x+1.3,y:e.y},5000,1,1)
    assert.ok(g.cast(e,1,forwardCast))
    step(2)
    assert.ok(e.leap)
    const trace=()=>laneSpellContacts(g,u.team,age-2).get(m)??[]
    assert.deepEqual(trace().map(h=>h.tick),burst?[age-2]:[])
    e.leap.life++
    assert.deepEqual(trace(),[])
    e.leap.life--
    assert.equal(e.bomb,bomb)
    step(age-3)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,burst?0:36)
  }
})

test('Volley and Barrage cross Burst Ram and Cloudchaser on the current sweep sample',()=>{
  for(const [id,offset,arrows,flames] of [
    [105,0,1,5],[105,2,0,3],[105,3,0,2],[538,0,1,5],[538,2,0,2],[538,3,1,2]
  ])for(const arrow of [true,false]){
    const {g,u,a,m,other,step,forecast}=scene(arrow?110:142)
    const ticks=arrow?6:12,count=arrow?arrows:flames
    a.ranks=[1,1,1]
    other.y=55
    assert.ok(g.cast(a,arrow?2:0,{x:1,y:0}))
    step(arrow?26:8)
    const e=Object.assign(g.makeHero(hero(id),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(e,id===105?0:1,{x:0,y:offset?-1:1}))
    const sweep=e.sweepDash
    assert.ok(sweep)
    const snapshot=()=>[g.seed,e.x,e.y,e.hp,e.sweepDash,sweep.wave.end.y,sweep.seen.size,m.hp]
    const trace=()=>laneSpellContacts(g,u.team,ticks).get(m)??[]
    assert.equal(lastHitHint(g,m),!count)
    m.hp=3000
    const before=snapshot()
    assert.deepEqual(trace().map(h=>h.tick),Array(count).fill(ticks))
    const predicted=forecast().hp
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(trace().length,arrow?1:5)
    g.concealed=visible
    if(arrow){
      e.stun=g.time+1
      assert.equal(trace().length,offset?1:0)
      e.stun=0
      sweep.life++
      assert.equal(trace().length,offset?1:0)
      sweep.life--
    }
    assert.deepEqual(snapshot(),before)
    step(ticks-1)
    assert.equal(m.hp,3000)
    step()
    assert.ok(Math.abs(m.hp-predicted)<1e-7)
  }
})

test('a sweep interrupted by Earworm relays a repeat sooner than a protected one',()=>{
  for(const [id,immune,ticks] of [[105,false,[19]],[538,false,[19,49]],[538,true,[19,55]]]){
    const {g,u,a,m,other,step}=scene(184)
    other.hp=0
    m.hp=3000
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,1,forwardCast))
    step(6)
    const e=Object.assign(g.makeHero(hero(id),1,1),{
      x:a.x+3,y:a.y+2,ranks:[1,1,1],revealed:g.time+5
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(e,id===105?0:1,{x:0,y:-1}))
    if(immune)e.indomitable=g.time+3
    assert.deepEqual(laneSpellContacts(g,u.team,60).get(m).map(h=>h.tick),ticks)
    const actual=[]
    for(let n=1;n<=60;n++){
      const hp=m.hp
      step()
      if(m.hp<hp)actual.push(n)
    }
    assert.deepEqual(actual,ticks)
  }
})

test('the fuse follows the current sweep before it reaches the landing point',()=>{
  for(const [id,ticks,hit] of [[105,8,true],[538,8,false],[538,9,true]]){
    const {g,u,a,m,other,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    other.hp=0
    const e=Object.assign(g.makeHero(hero(id),1,1),{
      x:m.x-6,y:m.y,ranks:[1,1,1],revealed:10,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,forwardCast))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-ticks)
    assert.ok(g.cast(e,id===105?0:1,{x:1,y:0}))
    const hits=laneSpellContacts(g,u.team,ticks).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.kind,h.tick]),hit?[['fuse',ticks]]:[])
    assert.equal(e.bomb,bomb)
    step(ticks-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,hit?0:36)
  }
})

test('Dian Wei can block Volley or several Fireballs during the Fury backstep and Cleave charge',()=>{
  for(const [slot,offset,arrows,flames] of [
    [0,0,1,5],[0,2,0,4],[0,3,0,2],[2,0,0,5],[2,2,0,4],[2,3,1,2]
  ])for(const arrow of [true,false]){
    const {g,u,a,m,other,step,forecast}=scene(arrow?110:142)
    other.y=55
    a.ranks=[1,1,1]
    const ticks=arrow?6:12,count=arrow?arrows:flames
    assert.ok(g.cast(a,arrow?2:0,{x:1,y:0}))
    step((arrow?26:8)-(slot?7:0))
    const e=Object.assign(g.makeHero(hero(129),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5
    })
    g.heroes.push(e)
    g.units.push(e)
    const y=offset?-1:1
    const target=g.add(0,'minion',{x:e.x,y:e.y+y*5.5},5000,1,1)
    assert.ok(g.cast(e,slot,{x:0,y,distance:5.5}))
    if(slot)step(7)
    else g.attack(e,target)
    const d=e.dianMotion
    assert.ok(d)
    assert.equal(lastHitHint(g,m),!count)
    m.hp=3000
    const before=[g.seed,m.hp,e.x,e.y,e.hp,d.safe,d.lostTarget]
    const trace=()=>laneSpellContacts(g,u.team,ticks).get(m)??[]
    assert.deepEqual(trace().map(h=>h.tick),Array(count).fill(ticks))
    const predicted=forecast().hp
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.equal(trace().length,arrow?1:5)
    g.concealed=visible
    if(arrow){
      e.stun=g.time+1
      assert.equal(trace().length,slot?count:offset?1:0)
      e.stun=0
    }
    assert.deepEqual([g.seed,m.hp,e.x,e.y,e.hp,d.safe,d.lostTarget],before)
    step(ticks-1)
    assert.equal(m.hp,3000)
    step()
    assert.ok(Math.abs(m.hp-predicted)<1e-7)
  }
})

test('a Time Bomb can reach a soldier only during the retreat of a point-blank Fury',()=>{
  for(const [age,burst] of [[5,false],[6,true],[10,true],[13,false]]){
    const {g,u,a,m,other,step}=scene(118,169,6,10)
    a.ranks=[1,1,1]
    other.hp=0
    const e=Object.assign(g.makeHero(hero(129),1,1),{
      x:m.x-4,y:m.y,ranks:[1,1,1],revealed:10,nextShop:Infinity
    })
    g.heroes.push(e)
    g.units.push(e)
    assert.ok(g.cast(a,0,forwardCast))
    step(20)
    const bomb=e.bomb
    step(Math.round((bomb.until-g.time)*30)-age)
    g.add(0,'minion',{x:e.x-.5,y:e.y},5000,1,1)
    assert.ok(g.cast(e,2,{x:-1,y:0,distance:.5}))
    assert.equal(e.dianMotion.end.x,e.x)
    const hits=laneSpellContacts(g,u.team,age).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.kind,h.tick]),burst?[['fuse',age]]:[])
    assert.equal(e.bomb,bomb)
    step(age-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,burst?0:36)
  }
})

test('Storm and Stress blocks Volley at its live speed, including during Hurricane Hammer',()=>{
  for(const [offset,spinning,blocked] of [[0,false,false],[2.5,false,true],[2.5,true,false],[1.5,true,true]]){
    const {g,u,a,m,step}=scene()
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,2,{x:1,y:0}))
    step(26)
    const e=Object.assign(g.makeHero(hero(117),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5
    })
    g.heroes.push(e)
    g.units.push(e)
    if(spinning)assert.ok(g.cast(e,2))
    assert.ok(g.cast(e,0,{x:0,y:offset?-1:1}))
    const before=[g.seed,e.x,e.y,e.hammerDash,m.hp]
    const hit=()=>laneSpellContacts(g,u.team,6).get(m)?.length??0
    assert.equal(lastHitHint(g,m),blocked)
    e.stun=g.time+1
    assert.equal(hit(),offset?1:0)
    e.stun=0
    assert.equal(hit(),blocked?0:1)
    assert.deepEqual([g.seed,e.x,e.y,e.hammerDash,m.hp],before)
    step(5)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,blocked?36:0)
  }
})

test('Excalibur can clear or catch a Volley before landing, changing Last Hit',()=>{
  for(const [age,offset,blocked] of [[3,0,true],[6,0,false],[3,2,true],[6,3,true],[3,3,false]]){
    const {g,u,a,m,step}=scene()
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,2,{x:1,y:0}))
    step(26-age)
    const y=offset?-1:1
    const e=Object.assign(g.makeHero(hero(166),1,1),{
      x:a.x+2.4,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5
    })
    const target=Object.assign(g.makeHero(hero(169),u.team,1),{x:e.x,y:e.y+4*y,revealed:g.time+5})
    g.heroes.push(e,target)
    g.units.push(e,target)
    assert.ok(g.cast(e,2,{x:0,y,distance:4}))
    assert.equal(e.excalibur.target,target)
    step(age)
    const leap=e.excalibur,state=()=>[g.seed,e.x,e.y,leap.center.x,leap.center.y,leap.lost,m.hp]
    const before=state()
    assert.equal(lastHitHint(g,m),blocked)
    const hits=laneSpellContacts(g,u.team,6).get(m)??[]
    assert.deepEqual(hits.map(h=>h.tick),blocked?[]:[6])
    assert.deepEqual(state(),before)
    step(5)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,blocked?36:0)
  }
})

test('Last Hit tracks a Nimbus rider before each detached arrow and stops the flight on contact',()=>{
  for(const [age,offset,blocked] of [[.55,0,true],[.65,0,false],[.55,1.5,true],[.55,4,false],[.65,4,true]]){
    const {g,u,a,m,step}=scene()
    a.ranks=[1,1,1]
    assert.ok(g.cast(a,2,{x:1,y:0}))
    step(26)
    // Isolate the released arrows. A later cast tick could issue another
    // shaft and ground the rider before these projectiles pass.
    a.volley=null
    const e=Object.assign(g.makeHero(hero(167),1,1),{
      x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:g.time+5,recall:g.time+5,
      shield:900,shieldUntil:g.time+3
    })
    e.spawn={x:e.x,y:e.y+(offset?-45:45)}
    g.heroes.push(e)
    g.units.push(e)
    lateFlight(e,g.time+.65-age)
    const n=e.nimbus,state=()=>[e.x,e.y,e.hp,e.shield,e.recall,n.safe.x,n.safe.y,g.seed]
    const before=state()
    assert.equal(lastHitHint(g,m),blocked)
    assert.deepEqual((laneSpellContacts(g,u.team,6).get(m)??[]).map(h=>h.tick),blocked?[]:[6])
    assert.equal(e.nimbus,n)
    assert.deepEqual(state(),before)
    step(6)
    assert.equal(m.hp,blocked?36:0)
    assert.equal(!e.nimbus,blocked)
    assert.equal(e.shield<900,blocked)
  }
})

for(const [spell,id,slot,age,ticks,kind] of [['Volley',110,2,26,3,'volley'],['Earworm',184,1,6,4,'note']]){
test(`a killing ${spell} advances a carried bomb to impact and removes Last Hit only in blast range`,()=>{
  for(const [gap,save,burst] of [[3,'none',true],[3.1,'none',false],[3,'shield',false],[3,'shroud',false],[3,'curtain',false]]){
    const {g,u,a,m,step}=scene(id)
    a.ranks=[1,1,1]
    const e=Object.assign(g.makeHero(hero(167),1,1),{x:m.x-gap,y:m.y,revealed:g.time+5,nextShop:Infinity})
    const sun=Object.assign(g.makeHero(hero(118),u.team,1),{x:e.x-4,y:e.y,ranks:[1,1,1]})
    g.heroes.push(e,sun)
    g.units.push(e,sun)
    assert.ok(g.cast(sun,0,{x:1,y:0}))
    step(16)
    const bomb=e.bomb
    assert.ok(bomb&&g.cast(a,slot,{x:1,y:0,distance:6}))
    step(age)
    e.hp=10
    if(save==='shield')Object.assign(e,{shield:900,shieldUntil:g.time+2})
    if(save==='curtain')e.weapons=new Set([1127])
    if(save==='shroud')e.shroud=g.time+2
    const before=[e.shield,e.shroud,e.curtainReady,g.seed,g.feathers.length,g.notes[0]?.contacts]
    assert.equal(lastHitHint(g,m),!burst)
    const hits=laneSpellContacts(g,u.team,6).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.kind,h.tick,h.a===sun]),burst?[[kind,ticks,true]]:[])
    assert.equal(e.bomb,bomb)
    assert.deepEqual([e.shield,e.shroud,e.curtainReady,g.seed,g.feathers.length,g.notes[0]?.contacts],before)
    step(ticks-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(!e.hp,save==='none')
    assert.equal(m.hp,burst?0:36)
  }
})
}

test('a hero killed by Sun Bin carries the blast onto a nearby soldier before Last Hit',()=>{
  for(const combo of [false,true])for(const saved of [false,true]){
    const {g,u,a,m,step}=scene(118)
    a.ranks=[1,1,1]
    const e=Object.assign(g.makeHero(hero(167),1,1),{x:m.x-3,y:m.y,revealed:g.time+5,nextShop:Infinity})
    g.heroes.push(e)
    g.units.push(e)
    if(combo){
      assert.ok(g.cast(a,0,{x:1,y:0}))
      step(21)
      assert.ok(e.bomb)
    }
    assert.ok(g.cast(a,combo?2:0,{x:1,y:0,distance:6}))
    step(8)
    e.hp=10
    if(saved)e.weapons=new Set([1127])
    m.hp=combo?500:36
    const bomb=e.bomb
    const hits=laneSpellContacts(g,u.team,4).get(m)??[]
    assert.equal(hits.length,Number(combo)+Number(!saved))
    assert.ok(hits.every(h=>h.tick===2&&h.a===a&&h.kind==='timeShot'))
    assert.equal(lastHitHint(g,m),saved)
    assert.equal(e.bomb,bomb)
    assert.equal(e.hp,10)
    step()
    assert.equal(m.hp,combo?500:36)
    step()
    assert.equal(!!m.hp,saved)
    assert.equal(!!e.hp,saved)
  }
})

test('a basic arrow removes Last Hit only after release onto a visible, lethal Time Bomb carrier',()=>{
  for(const save of ['none','curtain','immune','shield','shroud']){
    const {g,u,a,m,step}=scene(169)
    const e=Object.assign(g.makeHero(hero(167),1,1),{x:m.x-3,y:m.y,revealed:g.time+5,nextShop:Infinity})
    const sun=Object.assign(g.makeHero(hero(118),u.team,1),{x:e.x-4,y:e.y,ranks:[1,1,1]})
    g.heroes.push(e,sun)
    g.units.push(e,sun)
    assert.ok(g.cast(sun,0,{x:1,y:0}))
    step(16)
    const bomb=e.bomb
    assert.ok(bomb)
    e.hp=10
    g.attack(a,e)
    assert.equal(lastHitHint(g,m),true)
    step(5)
    const shot=g.shots.find(s=>s.u===a)
    assert.ok(shot&&!shot.launch&&shot.handX!=null)
    if(save==='immune')e.immune=g.time+2
    if(save==='curtain')e.weapons=new Set([1127])
    if(save==='shield')Object.assign(e,{shield:900,shieldUntil:g.time+2})
    if(save==='shroud')e.shroud=g.time+2
    const burst=save==='none'||save==='shroud'
    const before=[shot.x,shot.y,e.hp,e.shield,e.shroud,e.curtainReady,g.seed]
    const hits=laneSpellContacts(g,u.team,4).get(m)??[]
    assert.deepEqual(hits.map(h=>[h.kind,h.tick,h.a===sun]),burst?[['homing',2,true]]:[])
    assert.equal(lastHitHint(g,m),!burst)
    assert.deepEqual([shot.x,shot.y,e.hp,e.shield,e.shroud,e.curtainReady,g.seed],before)
    assert.equal(e.bomb,bomb)
    step()
    assert.equal(m.hp,36)
    step()
    assert.equal(!e.hp,burst)
    assert.equal(!m.hp,burst)
  }
})

test('Last Hit sees the combined damage of a flying Time Bomb and allied shot in either order',()=>{
  for(const [volley,delay,ticks,kind] of [[true,18,3,'volley'],[true,20,2,'timeShot'],[false,2,2,'timeShot'],[false,3,1,'homing']]){
    for(const save of ['none','shield','shroud','curtain']){
      const {g,u,a,m:v,step}=scene(volley?110:169)
      a.ranks=[1,1,1]
      const e=Object.assign(g.makeHero(hero(167),1,1),{x:v.x-3,y:v.y,revealed:g.time+5,nextShop:Infinity})
      const sun=Object.assign(g.makeHero(hero(118),u.team,1),{x:a.x,y:a.y,ranks:[1,1,1]})
      g.heroes.push(e,sun)
      g.units.push(e,sun)
      if(volley){
        assert.ok(g.cast(a,2,{x:1,y:0}))
        step(delay)
      }
      assert.ok(g.cast(sun,0,{x:1,y:0}))
      if(!volley){
        step(delay)
        g.attack(a,e)
      }
      step(volley?8:Math.max(8-delay,6))
      e.hp=230
      if(save==='shield')Object.assign(e,{shield:120,shieldUntil:g.time+2})
      if(save==='shroud')e.shroud=g.time+2
      if(save==='curtain')e.weapons=new Set([1127])
      assert.ok(!e.bomb&&!g.timeShots[0].drawing)
      const before=[e.hp,e.shield,e.shroud,e.curtainReady,g.timeShots[0].left,g.seed]
      const burst=save==='none'
      const hits=laneSpellContacts(g,u.team,ticks).get(v)??[]
      assert.deepEqual(hits.map(h=>[h.kind,h.tick,h.a===sun]),burst?[[kind,ticks,true]]:[])
      if(burst)assert.equal(lastHitHint(g,v),false)
      assert.deepEqual([e.hp,e.shield,e.shroud,e.curtainReady,g.timeShots[0].left,g.seed],before)
      step(ticks-1)
      assert.equal(v.hp,36)
      step()
      assert.equal(!e.hp,burst)
      assert.equal(v.hp,burst?0:36)
    }
  }
})
