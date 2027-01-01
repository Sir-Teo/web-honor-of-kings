import {activeCall,liveCall,mapSignal,sendSignal,signalTarget} from '../web/signals.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {nextPit,riverPhase,riverTick} from '../web/river.js'
import {campSeconds} from '../web/jungle.js'

test('fixed pit clocks follow the next actual spawn and never predict the random pit',()=>{
  const g=new Match(heroes[0]),[b,t]=g.bosses
  g.time=212.2
  assert.equal(nextPit(g,b).seconds,28)
  g.time=240
  riverTick(g,b,0)
  assert.equal(nextPit(g,b),null)
  g.time=589.8
  b.hp=0;b.deadUntil=790
  assert.equal(nextPit(g,b).name,'Shadow Overlord')
  assert.equal(nextPit(g,b).seconds,11)
  t.deadUntil=600
  assert.equal(nextPit(g,t).icon,'tyrant-dark')
  g.time=600
  riverTick(g,b,0)
  assert.equal(nextPit(g,b),null)
  g.time=1192
  b.hp=0;b.deadUntil=1200
  assert.equal(nextPit(g,b),null)
  g.time=1200
  riverPhase(g)
  g.storm.deadUntil=1380
  assert.equal(nextPit(g,g.storm),null)
})

test('golem timers require a witnessed death after the public opening spawn',()=>{
  const g=new Match(heroes[0]),b=g.camps[0]
  assert.equal(campSeconds(g,b),30)
  g.time=30;g.golem(b,0)
  assert.equal(campSeconds(g,b),0)
  g.hurt(g.heroes[5],b,1e6)
  g.scout(g.player,b,5,1)
  assert.equal(campSeconds(g,b),0)
  g.time=120;g.golem(b,0)
  Object.assign(g.player,b.spawn)
  g.hurt(g.player,b,1e6)
  g.time+=2.1
  assert.equal(campSeconds(g,b),88)
})

test('a wild pack clock requires vision of the last kill',()=>{
  for(const visible of [false,true]){
    const g=new Match(heroes[0]),[a,b]=g.camps.find(m=>m.buff==='cheetah').wild.pack
    g.time=30
    for(const m of [a,b])g.golem(m,0)
    Object.assign(g.player,a.spawn)
    g.hurt(g.player,a,1e6)
    assert.equal(campSeconds(g,a),0)
    if(!visible)Object.assign(g.player,g.player.spawn)
    g.hurt(g.heroes[5],b,1e6)
    assert.equal(campSeconds(g,a),visible?70:0)
    assert.equal(campSeconds(g,b),0)
  }
})

test('an advance rally brings allies to the pit, then attacks exactly the promised boss life',()=>{
  for(const at of [240,600,900]){
    const g=new Match(heroes[0]),b=g.bosses[0],ally=g.heroes[1]
    b.dark=at===900
    b.deadUntil=at===600?750:at
    g.time=at-16
    assert.equal(mapSignal(g,b).type,'caution')
    g.time++
    Object.assign(ally,{x:b.x+9,y:b.y})
    assert.ok(sendSignal(g,'auto',b.spawn))
    const c=g.call
    assert.equal(c.type,'gather')
    assert.equal(c.label,at===240?'Assemble · Overlord in 15s':'Assemble · Shadow Overlord in 15s')
    assert.equal(activeCall(g,ally),c)
    assert.equal(signalTarget(g,ally,c),null)
    // A rock blocks the straight approach from the east.
    for(let i=0;i<150;i++){
      g.bot(ally,.05)
      g.time+=.05
    }
    assert.ok(Math.hypot(ally.x-b.x,ally.y-b.y)<=2.5)
    g.time=at
    riverTick(g,b,0)
    assert.equal(activeCall(g,ally),c)
    assert.equal(c.type,'attack')
    assert.equal(signalTarget(g,ally,c),b)
    g.hurt(ally,b,1e6)
    assert.equal(liveCall(g),false)
  }
})

test('a retreat supersedes an advance rally and the random pit never accepts one',()=>{
  const g=new Match(heroes[0]),b=g.bosses[0]
  g.time=235
  assert.ok(sendSignal(g,'auto',b))
  g.time=239
  assert.ok(sendSignal(g,'retreat',b))
  g.time=240
  riverTick(g,b,0)
  assert.equal(g.call.type,'retreat')
  g.time=1200
  riverPhase(g)
  g.storm.deadUntil=1210
  for(const pit of g.pits)assert.equal(mapSignal(g,pit).type,'caution')
})

test('lane rallies wait at the spawn in fog and attack only on first sight',()=>{
  for(const key of ['falcon','sprite']){
    const g=new Match(heroes[0]),unit=g[key],ally=g.heroes[1]
    g.bot=()=>{};g.wave=Infinity
    g.time=unit.deadUntil-15.1
    assert.equal(mapSignal(g,unit.spawn).type,'caution')
    g.time+=.1
    Object.assign(ally,{x:unit.x+(key==='falcon'?-20:20),y:unit.y})
    assert.ok(sendSignal(g,'auto',unit.spawn))
    assert.equal(g.call.spawnAt,unit.deadUntil)
    assert.ok(activeCall(g,ally))
    g.time=unit.deadUntil
    g.tick(.01)
    assert.ok(unit.hp)
    assert.equal(g.call.type,'gather')
    unit.x+=2
    g.tick(.01)
    assert.equal(g.call.x,unit.spawn.x)
    assert.equal(signalTarget(g,ally,g.call),null)
    Object.assign(ally,unit.spawn)
    g.tick(.01)
    assert.equal(g.call.type,'attack')
    assert.equal(g.call.x,unit.x)
    assert.equal(signalTarget(g,ally,g.call)?.id,unit.id)
    g.hurt(ally,unit,1e6,false,true)
    assert.equal(liveCall(g),false)
    if(key==='falcon')assert.equal(nextPit(g,unit),null)
    else{
      g.time=unit.deadUntil-12
      assert.equal(mapSignal(g,unit.spawn).pit.seconds,12)
      unit.deadUntil=240;g.time=230
      assert.equal(nextPit(g,unit),null)
    }
  }
})
