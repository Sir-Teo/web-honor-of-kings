import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {laneForecast,lastHitHint,laneContacts} from '../web/lane-impact.js'
import {lanePlan} from '../web/bot-lane.js'
import {lastHitGuide} from '../web/attack-hints.js'
import {lastHitDamage} from '../web/strikes.js'
import {tickRate} from '../web/match-clock.js'
const hero=id=>heroes.find(h=>h.id===id)
const east={x:1,y:0}
function scene(d=6,player=169,forward=d){
  const g=new Match(hero(player),{arcana:{}}),u=g.player
  g.bot=g.defend=g.playerActions=()=>{}
  g.wave=Infinity
  Object.assign(u,{x:50,y:50})
  const a=player===193?u:g.makeHero(hero(193),u.team,1)
  if(a!==u){g.heroes.push(a);g.units.push(a)}
  Object.assign(a,{x:50+d-forward,y:50,ranks:[1,1,1]})
  const minion=(x,y,hp)=>Object.assign(g.add(1,'minion',{x,y},5000,1,1),{
    hp,lane:u.lane,speed:0,baseDefense:{armor:180,resist:60},reward:{gold:42,xp:65}
  })
  const m=minion(50+d,50,36),other=minion(48,52,60)
  const step=(n=1)=>{while(n-->0)g.tick(1/tickRate)}
  return {g,u,a,m,other,d,step,minion,forecast:(start=0)=>laneForecast(g,u,m,d,start)}
}

for(const [slot,name,impact] of [[0,'Vortex Brand',11],[1,'Blade Tempest',16]]){
  test(name+' updates the bar, helmet, bot and real gold without overriding hover',()=>{
    const {g,u,a,m,other,step,forecast}=scene()
    assert.ok(g.cast(a,slot,east))
    step(2)
    assert.equal(forecast().hp,m.hp)
    assert.equal(lastHitGuide(g).unit,m)
    step()
    // The queued launch lands before the next input's shot, but an
    // attack started this tick by a bot still has a one-tick lead.
    if(slot){
      assert.equal(lanePlan(g,u,m).target,m)
      assert.equal(lastHitGuide(g).unit,other)
      step()
    }
    const seed=g.seed,cd=a.cd.slice(),jobs=g.queue.slice(),x=a.blade?.x
    assert.ok(forecast().hp<=0)
    assert.equal(lastHitHint(g,m),false)
    assert.equal(lanePlan(g,u,m).target,other)
    g.input.hover=m
    assert.equal(g.auxiliaryTarget('minion'),m)
    assert.ok(!lastHitGuide(g))
    g.input.hover=null
    const {unit,gold}=lastHitGuide(g)
    assert.equal(unit,other)
    assert.equal(g.seed,seed)
    assert.equal(a.blade?.x,x)
    assert.deepEqual(a.cd,cd)
    assert.deepEqual(g.queue,jobs)
    assert.equal(a.blade?.seen.size??jobs[0].fn.field.seen.size,0)
    g.attack(u,unit)
    step(impact-(slot?4:3)-1)
    assert.equal(m.hp,36)
    step()
    assert.equal(m.hp,0)
    step(6)
    assert.equal(other.hp,0)
    assert.deepEqual(g.fx.filter(f=>f.lastHit).map(f=>f.text),['+'+gold+'g'])
  })

  test(name+' ignores retired, opposing and concealed sources of damage to this lane',()=>{
    const {g,u,a,m,step,forecast}=scene()
    assert.ok(g.cast(a,slot,east))
    step(5)
    assert.ok(forecast().hp<=0)
    a.retired=true
    assert.equal(forecast().hp,m.hp)
    a.retired=false
    a.team=m.team
    assert.equal(forecast().hp,m.hp)
    a.team=u.team
    const concealed=g.concealed.bind(g)
    g.concealed=(e,...args)=>e===m||concealed(e,...args)
    assert.equal(forecast().hp,m.hp)
    g.concealed=concealed
    m.teleportGuards=1
    assert.equal(forecast().hp,m.hp)
  })
}

test('a bounce starts at the blade edge and carries its partial tick into a moving lock',()=>{
  const {g,u,a,m,minion,step,forecast}=scene()
  const first=minion(54.5,50,5000)
  assert.ok(g.cast(a,0,east))
  step(3)
  // From the first body center this would be early enough for a
  // 12-tick attack. The actual throw hits off center and needs 13.
  assert.equal(laneContacts(g,u,m,6).at[0],12)
  assert.equal(forecast().hp,m.hp)
  assert.ok(forecast(1).hp<=0)
  step(6)
  assert.equal(a.blade.target,m)
  assert.equal(a.blade.seen.size,1)
  assert.equal(laneForecast(g,u,first,4.5).hp,first.hp)
  assert.ok(forecast().hp<=0)
  const locked=a.blade
  m.life++
  assert.equal(forecast().hp,m.hp)
  m.life--
  m.untargetableUntil=1
  assert.equal(forecast().hp,m.hp)
  m.untargetableUntil=0
  assert.equal(a.blade,locked)
  step(6)
  assert.equal(m.hp,36)
  step()
  assert.equal(m.hp,0)
  assert.equal(a.blade.target,a)
  const newcomer=minion(53,50,36)
  assert.equal(laneForecast(g,u,newcomer,3).hp,36)
})

test('hidden or guarded relays never leak into the forecast and a lost lock cannot jump to a new life',()=>{
  const {g,a,m,step,minion,forecast}=scene()
  const front=minion(54,50,5000)
  g.cast(a,0,east)
  step(3)
  assert.equal(forecast().hp,m.hp)
  const concealed=g.concealed.bind(g)
  g.concealed=(e,...args)=>e===front||concealed(e,...args)
  assert.ok(forecast().hp<=0)
  g.concealed=concealed
  step(3)
  assert.ok(forecast().hp<=0)
  front.shroud=3
  assert.equal(forecast().hp,m.hp)
  front.shroud=0
  front.immune=3
  assert.equal(forecast().hp,m.hp)
  front.immune=0
  step(2)
  assert.equal(a.blade.target,m)
  m.life++
  assert.equal(forecast().hp,m.hp)
  step(9)
  assert.equal(m.hp,36)
})

test('an armored throw includes the wider edge only at release, including a point blank catch',()=>{
  for(const armor of [false,true]){
    const {g,a,m,step,forecast}=scene()
    m.y=51.7
    if(armor)a.armorUntil=.05
    g.cast(a,0,east)
    step(2)
    assert.equal(forecast().hp,m.hp)
    step()
    assert.equal(forecast().hp<=0,armor)
    step(10)
    assert.equal(m.hp===0,armor)
  }
  const {g,a,m,other,step,forecast}=scene(3,169,0)
  other.x=30
  g.cast(a,0,east)
  step(3)
  const ready=a.cd[0]
  assert.ok(forecast().hp<=0)
  assert.equal(a.cd[0],ready)
  assert.ok(!a.brand&&!a.blade.seen.size)
  step()
  assert.ok(!a.blade&&a.brand>g.time&&a.cd[0]<ready)
  assert.equal(m.hp,0)
})

test('Blade Tempest checks each cut once and recomputes isolation after a soldier falls',()=>{
  for(const hp of [1,5000]){
    const {g,a,m,minion,step,forecast}=scene(6,169,3)
    m.hp=1500
    const ally=minion(m.x,50.4,hp)
    g.cast(a,1,east)
    step(3)
    const predicted=forecast().hp
    const seen=g.queue.map(job=>job.fn.field.seen)
    assert.ok(seen.every(s=>!s.size))
    step(3)
    assert.equal(ally.hp===0,hp===1)
    assert.ok(seen[0].has(m)&&!seen[1].has(m))
    const first=1500-m.hp
    assert.ok(Math.abs(m.hp-predicted-first*(hp===1?1.5:1))<1e-7)
    assert.equal(forecast().hp,predicted)
    step(9)
    assert.equal(m.hp,predicted)
    assert.equal(forecast().hp,m.hp)
    assert.ok(seen[1].has(m))
  }
})

test('a stopped dash cancels both warnings and an unspent second cut can still hit after recovery',()=>{
  for(const mode of ['cancel','late','expired']){
    const {g,a,m,step,forecast}=scene()
    g.cast(a,1,east)
    step(5)
    assert.ok(forecast().hp<=0)
    if(mode==='cancel')a.stun=1
    else m.y+=3
    assert.equal(forecast().hp,m.hp)
    step(mode==='expired'?15:14)
    assert.ok(!a.tempestDash)
    m.y=50
    assert.equal(forecast().hp<=0,mode==='late')
    step()
    assert.equal(m.hp===0,mode==='late')
  }
})

test('a released blade can restore isolation before Kaizer’s own swing lands',()=>{
  const {g,u,m,other,minion,step,forecast}=scene(2.75,193)
  other.x=30
  m.hp=450
  minion(50.1,50,1)
  const neighbor=minion(53,51,36)
  g.cast(u,0,east)
  step(12)
  assert.equal(u.blade.target,neighbor)
  const {hp,damage}=forecast()
  assert.ok(hp>lastHitDamage(g,m)&&hp<=damage)
  assert.equal(lastHitGuide(g).unit,m)
  assert.equal(neighbor.hp,36)
  g.attack(u,m)
  step(5)
  assert.equal(neighbor.hp,0)
  assert.ok(Math.abs(m.hp-hp)<1e-7)
  step()
  assert.equal(m.hp,0)
})

test('a bot waits until its shot can follow the second cut on the same tick',()=>{
  const {g,u,a,m,other,step,forecast}=scene(6,169,3)
  m.hp=other.hp=5000
  g.cast(a,1,east)
  const cuts=m.hp-forecast(3).hp
  m.hp=cuts+lastHitDamage(g,m)-1
  for(let i=0;i<3;i++){
    assert.ok(lanePlan(g,u,m).wait)
    step()
  }
  const plan=lanePlan(g,u,m)
  assert.equal(plan.target,m)
  assert.ok(!plan.wait)
  g.attack(u,plan.target)
  step(11)
  assert.ok(m.hp>lastHitDamage(g,m))
  step()
  assert.equal(m.hp,0)
  assert.ok(g.fx.some(f=>f.lastHit))
})

test('Blade Tempest lane damage respects a leaping defender and the cut canceled on landing',()=>{
  for(const tick of [4,12,28,30,32,39])for(const safe of [false,true]){
    const {g,a,m,other,step,forecast}=scene(6,169,3)
    m.hp=1500
    other.hp=0
    const foe=g.makeHero(hero(123),1,1)
    Object.assign(foe,{x:m.x-1,y:m.y+1,revealed:10,nextShop:100,ranks:[1,1,1]})
    g.heroes.push(foe)
    g.units.push(foe)
    assert.ok(g.cast(foe,2,{x:-1,y:0,distance:1}))
    step(tick)
    if(safe)a.indomitable=5
    assert.ok(g.cast(a,1,east))
    // A delayed basic sees both cuts before its arrow arrives.
    const predicted=forecast(8).hp
    step(20)
    assert.ok(Math.abs(m.hp-predicted)<1e-6,JSON.stringify({tick,safe,predicted,actual:m.hp}))
  }
})

test('Vortex Brand sees a lane unit behind an airborne blocker and drops a relay on takeoff',()=>{
  for(const tick of [0,9,12,18,33,38,40,44]){
    const {g,a,m,other,step,forecast}=scene()
    m.hp=1500
    other.hp=0
    const foe=g.makeHero(hero(123),1,1)
    Object.assign(foe,{x:a.x+2,y:50,revealed:10,nextShop:100,ranks:[1,1,1]})
    g.heroes.push(foe)
    g.units.push(foe)
    assert.ok(g.cast(foe,2,{x:-1,y:0,distance:1}))
    step(tick)
    assert.ok(g.cast(a,0,east))
    step(3)
    const predicted=forecast(18).hp
    step(28)
    assert.ok(Math.abs(m.hp-predicted)<1e-6,JSON.stringify({tick,predicted,actual:m.hp}))
  }
})

test('Vortex Brand sees a crossing Tempest on the caster’s turn in both hero orders',()=>{
  for(const offset of [0,3])for(const first of [false,true]){
    const {g,a,m,other,step,forecast}=scene(6,169,8)
    m.hp=1700
    other.hp=0
    const e=g.makeHero(hero(193),1,1)
    Object.assign(e,{x:a.x+3,y:m.y+offset,revealed:10,nextShop:100,ranks:[1,1,1]})
    // Keep spawn-order ties fixed while changing only the order of movement.
    g.units.push(e)
    g.heroes.splice(g.heroes.indexOf(a)+Number(!first),0,e)
    assert.ok(g.cast(e,1,{x:0,y:offset?-1:1}))
    assert.ok(g.cast(a,0,east))
    step(3)
    const before=[e.x,e.y,e.hp,e.brandSlow,a.blade.x,a.blade.seen.size]
    const predicted=forecast(18).hp
    assert.equal(predicted<m.hp,first&&offset===0)
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.ok(forecast(18).hp<m.hp)
    g.concealed=visible
    assert.equal(forecast(18).hp,predicted)
    assert.deepEqual([e.x,e.y,e.hp,e.brandSlow,a.blade.x,a.blade.seen.size],before)
    step(10)
    assert.equal(m.hp,1700)
    step()
    assert.equal(m.hp,predicted)
  }
})

test('Tempest isolation samples both dashes after the hero phase on each cut',()=>{
  const {g,a,m,other,step,forecast}=scene(6,169,3)
  m.hp=1700
  other.hp=0
  const e=g.makeHero(hero(193),1,1)
  Object.assign(e,{x:m.x+.5,y:m.y,revealed:10,nextShop:100,ranks:[1,1,1]})
  g.units.push(e)
  g.heroes.push(e)
  assert.ok(g.cast(a,1,east))
  assert.ok(g.cast(e,1,{x:0,y:1}))
  step(3)
  const predicted=forecast(8).hp
  step(3)
  const first=1700-m.hp
  assert.ok(first>0)
  step(9)
  assert.ok(Math.abs((1700-m.hp)-first*2.5)<1e-7)
  assert.equal(m.hp,predicted)
})

function crossingBlade(slot,offset,dir){
  const s=scene(5,169,4),{g,a,m,step}=s
  m.y+=offset
  assert.ok(g.cast(a,slot,east))
  step(3)
  m.speed=3.5
  Object.assign(g.add(0,'minion',{x:m.x,y:m.y+dir*4},5000,1,1),{speed:0,lane:m.lane})
  g.bot=(e,dt)=>{if(e===m)Match.prototype.bot.call(g,e,dt)}
  return s
}

for(const [slot,name,cases] of [
  [0,'Vortex Brand',[[1.9,-1,5],[2,-1,6],[1.3,1,0]]],
  [1,'Blade Tempest',[[2.3,-1,4],[2.8,-1,8],[1.7,1,0]]]
])test(name+' switches Last Hit when soldiers march into or out of its path',()=>{
  for(const [offset,dir,n] of cases){
    const {g,u,a,m,other,step,forecast}=crossingBlade(slot,offset,dir)
    const before=()=>[m.hp,m.x,m.y,m.route,m.brandSlow,g.seed,a.x,a.blade?.x,a.blade?.seen.size,g.queue.length]
    const snapshot=before(),cache=new Map()
    assert.equal(forecast().hp<=0,!!n)
    assert.equal(lastHitHint(g,m,cache),!n)
    assert.equal(lastHitGuide(g)?.unit,n?other:m)
    assert.equal(g.auxiliaryTarget('minion'),n?other:m)
    assert.equal(lanePlan(g,u,m).target,n?other:m)
    assert.deepEqual(before(),snapshot)
    step(n?n-1:11)
    assert.equal(m.hp,36)
    if(n){step();assert.equal(m.hp,0)}
  }
})

test('a pending lane walk can move Brand past a soldier before its first contact',()=>{
  const {g,u,m,d,step}=crossingBlade(0,1.02,1)
  const health=()=>laneForecast(g,u,m,d).hp
  assert.ok(health()<=0)
  const count=g.laneCount
  g.laneCount=g.units.length
  assert.equal(health(),36)
  g.laneCount=count
  step(5)
  assert.equal(m.hp,0)
})

test('moving neighbors delay Brand’s bounce and can leave the second Tempest hit isolated',()=>{
  for(const slot of [0,1]){
    const {g,a,u,m,d,other,step,minion}=scene(6,169,slot?3:6)
    other.x=30
    m.hp=3000
    const neighbor=minion(slot?56:54,slot?51:51.9,3000)
    assert.ok(g.cast(a,slot,east))
    step(3)
    neighbor.speed=3.5
    Object.assign(g.add(0,'minion',{x:neighbor.x,y:neighbor.y+(slot?4:-4)},5000,1,1),{speed:0,lane:m.lane})
    g.bot=(e,dt)=>{if(e===neighbor)Match.prototype.bot.call(g,e,dt)}
    const cache=new Map()
    const later=laneForecast(g,u,m,d,5,cache).hp
    const now=laneForecast(g,u,m,d,0,cache).hp
    assert.equal(now,slot?later:3000)
    assert.equal(neighbor.hp,3000)
    assert.ok(!neighbor.brandSlow)
    if(slot){
      step(3)
      assert.equal(neighbor.hp,m.hp)
      const first=3000-m.hp
      assert.ok(first>0&&Math.abs(m.hp-later-1.5*first)<1e-7)
      step(9)
    }else{
      step(5)
      assert.ok(neighbor.brandSlow>g.time)
      assert.equal(a.blade.target,m)
      step(8)
      assert.equal(m.hp,3000)
      step()
    }
    assert.ok(Math.abs(m.hp-later)<1e-7)
  }
})

function crossingGuard(g,a,id,first,offset){
  const e=Object.assign(g.makeHero(hero(id),1,1),{x:a.x+3,y:a.y+offset,ranks:[1,1,1],revealed:5})
  g.units.push(e)
  g.heroes.splice(g.heroes.indexOf(a)+Number(!first),0,e)
  const y=offset>1.5?-1:1
  if(id===537)assert.ok(g.cast(e,0,{x:0,y}))
  else{
    const lock=g.add(0,'minion',{x:e.x,y:e.y+y*5.5},5000,1,1)
    if(id===167)e.empowered=g.time+4
    else e.charge=g.time+4
    g.attack(e,lock)
    assert.ok(e.staffDash||e.chargeDash)
    return {e,lock}
  }
  return {e}
}

test('Vortex Brand accounts for a visible dash entering or clearing its path on the caster’s turn',()=>{
  for(const [id,offset] of [[166,3],[167,.5],[537,0]])for(const first of [false,true]){
    const {g,a,m,u,other,step,forecast}=scene(6,169,8)
    assert.ok(g.cast(a,0,east))
    step(3)
    const {e,lock}=crossingGuard(g,a,id,first,offset)
    const clear=first!==(id===166)
    const before=[e.x,e.y,e.hp,e.brandSlow,a.blade.x,a.blade.seen.size]
    assert.equal(forecast().hp<=0,clear)
    assert.equal(lastHitGuide(g)?.unit,clear?other:m)
    assert.equal(g.auxiliaryTarget('minion'),clear?other:m)
    assert.equal(lanePlan(g,u,m).target,clear?other:m)
    assert.deepEqual([e.x,e.y,e.hp,e.brandSlow,a.blade.x,a.blade.seen.size],before)
    const visible=g.concealed.bind(g)
    g.concealed=(unit,t)=>unit===e||visible(unit,t)
    assert.ok(forecast().hp<=0)
    g.concealed=visible
    if(lock)lock.life++
    else e.stun=g.time+1
    assert.equal(forecast().hp<=0,id===166)
    if(lock)lock.life--
    else e.stun=0
    step(10)
    assert.equal(m.hp,36)
    step()
    assert.equal(!m.hp,clear)
  }
})

test('Blade Tempest samples a visible dash after the last hero moves on both cuts',()=>{
  for(const id of [166,167,537])for(const first of [false,true]){
    const {g,a,m,step,forecast}=scene(6,169,3)
    m.hp=1700
    assert.ok(g.cast(a,1,east))
    step(3)
    crossingGuard(g,a,id,first,0)
    const predicted=forecast(8).hp
    step(3)
    const shared=1700-m.hp
    step(9)
    assert.ok(shared>0&&Math.abs(1700-m.hp-2.5*shared)<1e-7)
    assert.ok(Math.abs(m.hp-predicted)<1e-7)
  }
})

test('Kaizer checks whether a tower removes the blocker before the strike or on the same tick',()=>{
  for(const slot of [0,1])for(const early of [false,true]){
    const {g,a,u,m,minion,other,step,forecast}=scene(6,169,slot?3:8)
    m.hp=slot?380:36
    const neighbor=minion(slot?56:51,slot?50.25:50,300)
    const tower=g.defenses.find(e=>e.team===u.team&&e.kind==='tower')
    Object.assign(tower,{x:neighbor.x,y:neighbor.y+2})
    g.attack(tower,neighbor)
    step(early?8:7)
    assert.ok(g.cast(a,slot,east))
    step(3)
    const shot=g.shots[0],before=[shot.x,shot.y,shot.towerPath.length]
    const predicted=forecast(8).hp
    assert.equal(predicted<=0,early)
    if(!slot)assert.equal(lastHitGuide(g)?.unit,early?other:m)
    assert.deepEqual([shot.x,shot.y,shot.towerPath.length],before)
    assert.equal(neighbor.hp,300)
    step(2)
    assert.equal(!neighbor.hp,early)
    step()
    assert.equal(neighbor.hp,0)
    step(9)
    assert.ok(Math.abs(m.hp-Math.max(0,predicted))<1e-7)
  }
})
