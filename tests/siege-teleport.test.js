import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {deployWave} from '../web/waves.js'
import {portalForecast} from '../web/portal-preview.js'
import {activeCall,sendSignal,signalTarget} from '../web/signals.js'
import {siegeReply} from '../web/siege-teleport.js'

function scene(crystal=false,early=0){
  const g=new Match(heroes.find(h=>h.id===166))
  const p=g.player,u=g.heroes[2]
  const tower=(team,tier)=>g.defenses.find(d=>d.team===team&&d.lane===1&&d.tier===tier)
  const d=crystal?g.bases[1]:tower(1,3)
  if(crystal){
    for(const tier of [1,2,3])tower(1,tier).hp=0
    for(const e of g.heroes)if(e.team)Object.assign(e,{x:6,y:8})
  }
  g.time=300
  g.wave=Infinity
  g.bot=(m,dt)=>{if(!m.hero)Match.prototype.bot.call(g,m,dt)}
  const step=n=>{while(n-->0)g.tick(1/30)}
  deployWave(g,0,1)
  const wave=g.units.filter(m=>m.kind==='minion')
  // Once Mid is breached, the three units start at 3.85 instead of 3.5.
  step((crystal?784:501)-early)
  Object.assign(p,crystal?{x:d.x-10,y:d.y+10}:{x:50,y:50})
  u.common='teleport'
  const call=()=>assert.ok(sendSignal(g,'auto',d))
  const defend=()=>{tower(0,1).underAttackUntil=g.time+1}
  return {g,p,u,d,tower,wave,step,call,defend}
}

for(const crystal of [false,true])test('a remote Attack responder joins a real wave at the '+(crystal?'crystal':'outer tower'),()=>{
  const {g,p,u,d,wave,step,call}=scene(crystal)
  Object.assign(u,{x:15,y:42})
  const lane=u.lane
  g.heroes[3].common='teleport'
  Object.assign(g.heroes[1],{x:d.x-20,y:d.y+15})
  assert.ok(dist(u,d)>34)
  call()
  assert.equal(g.call.responders.size,1)
  step(1)
  const cast=u.teleport
  assert.equal(cast.v,wave[2])
  assert.equal(g.call.responders.size,2)
  assert.equal(g.heroes[3].commonReady,0)
  assert.equal(cast.v.teleportGuards,1)
  assert.ok(g.teamMessages.some(m=>m.sender===u.hero.name&&m.text==='Teleporting'))
  assert.equal(siegeReply(g).text,u.hero.name+' · Teleporting')
  const plan=portalForecast(g,cast.v,true,2,u)
  assert.ok(dist(plan.point,portalForecast(g,cast.v,true,2,p).point)>.01)
  step(59)
  assert.equal(u.teleport,cast)
  step(1)
  assert.ok(dist(plan.point,u)<1e-6)
  assert.equal(u.teleportedAt,g.time)
  assert.equal(u.portalRotation.lane,lane)
  assert.equal(u.lane,1)
  assert.equal(u.commonDuration,75)
  assert.equal(cast.v.teleportGuards,0)
  assert.equal(siegeReply(g),undefined)
  assert.equal(signalTarget(g,u,activeCall(g,u)),d)
  g.bot=(m,dt)=>{if(!m.hero||m===u)Match.prototype.bot.call(g,m,dt)}
  step(45)
  assert.ok(u.attackAt>cast.end)
})

test('no spell is spent without an open slot, a safe caster, a healthy escort and grounded cover',()=>{
  for(const reason of ['local','escort','health','recall','pressure','wave','lane','cooldown','danger','guard','life','late']){
    const {g,p,u,d,wave,step,call,defend}=scene()
    if(reason==='local')for(const i of [1,3])Object.assign(g.heroes[i],{x:46,y:54})
    if(reason==='escort')Object.assign(p,p.spawn)
    if(reason==='health')p.hp=p.max*.2
    if(reason==='recall')u.recall=g.time+3
    if(reason==='pressure')defend()
    if(reason==='wave')wave[1].hp=wave[2].hp=0
    if(reason==='lane')for(const m of wave)m.lane=2
    if(reason==='cooldown')u.commonReady=g.time+1
    if(reason==='danger')u.lastFight=g.time
    if(reason==='guard')for(const m of wave)m.teleportGuards=1
    const ready=u.commonReady
    call()
    if(reason==='life')u.life++
    if(reason==='late')g.call.until=g.time+1
    step(2)
    assert.equal(u.commonReady,ready,reason)
    assert.equal(activeCall(g,u),null,reason)
    assert.equal(siegeReply(g),undefined,reason)
    assert.equal(g.call.objective,d)
  }
})

test('a repeated tower call and a location report preserve one channel and its original cooldown',()=>{
  const {g,u,step,call}=scene()
  call()
  step(30)
  const cast=u.teleport,ready=u.commonReady
  call()
  step(30)
  assert.ok(sendSignal(g,'missing',{x:20,y:40}))
  assert.equal(u.teleport,cast)
  step(1)
  assert.equal(u.teleportedAt,g.time)
  assert.equal(activeCall(g,u),g.call)
  assert.equal(u.commonReady,ready)
  assert.equal(g.teamMessages.filter(m=>m.text==='Teleporting').length,1)
})

test('losing the push even on the final tick refunds the cast and releases only the remote assignment',()=>{
  for(const reason of ['retreat','tower','escort','stun','pressure','cover','divert','defenders','overlap']){
    const {g,u,p,d,wave,step,call,defend,tower}=scene()
    const local=g.heroes[1]
    Object.assign(local,{x:42,y:58})
    call()
    step(60)
    const cast=u.teleport,order=g.call
    assert.ok(cast)
    if(reason==='retreat')assert.ok(sendSignal(g,'retreat',p))
    if(reason==='tower')d.hp=0
    if(reason==='escort')Object.assign(p,p.spawn)
    if(reason==='stun')u.stun=g.time+1
    if(reason==='pressure')defend()
    if(reason==='cover')for(const m of wave)Object.assign(m,{x:44,y:56})
    if(reason==='divert')Object.assign(cast.v,{x:44,y:56})
    if(reason==='defenders')for(const h of g.heroes.slice(5,7))Object.assign(h,{x:54,y:45})
    if(reason==='overlap')Object.assign(tower(1,2),{x:cast.v.x,y:cast.v.y})
    step(1)
    assert.equal(u.teleport,null,reason)
    assert.equal(u.teleportedAt,undefined,reason)
    assert.equal(cast.v.teleportGuards,0,reason)
    assert.equal(u.commonDuration,50,reason)
    assert.equal(order.responders.has(u),false,reason)
    assert.ok(order.responders.has(local),reason)
    assert.equal(g.teamMessages.at(-1).text,'Teleport canceled')
    if(reason!=='retreat')assert.match(siegeReply(g).text,/canceled/)
    step(46)
    assert.equal(siegeReply(g),undefined)
  }
})

test('the response counts visible defenders only, both when casting and at arrival',()=>{
  for(const hidden of [false,true]){
    const {g,u,step,call}=scene()
    for(const e of g.heroes.slice(5,7))Object.assign(e,{x:54,y:45,hiddenUntil:hidden?g.time+5:0})
    call()
    step(61)
    assert.equal(u.teleportedAt===g.time,hidden)
    assert.equal(u.commonDuration===75,hidden)
  }
})

for(const crystal of [false,true])test('an early Attack call waits for cover at the '+(crystal?'crystal':'tower'),()=>{
  const {g,u,d,wave,step}=scene(crystal,80)
  assert.ok(sendSignal(g,'objective',d))
  assert.equal(g.call.reinforcement.squad,wave[0].squad)
  step(1)
  assert.match(siegeReply(g).text,/Waiting for minions/)
  for(let n=0;n<90&&!u.teleport;n++){
    assert.equal(activeCall(g,u),null)
    assert.equal(u.commonReady,0)
    assert.ok(wave.every(m=>dist(m,d)>d.range&&!m.teleportGuards))
    step(1)
  }
  assert.ok(wave.some(m=>dist(m,d)<=d.range))
  assert.equal(u.teleport.v.squad,wave[0].squad)
  assert.equal(activeCall(g,u),g.call)
  assert.match(siegeReply(g).text,/Teleporting/)
  step(60)
  assert.equal(u.teleportedAt,g.time)
  assert.ok(g.time<g.call.until)
})

test('an early request never spends the spell on a replacement wave or inherits a changed order',()=>{
  for(const reason of ['replacement','one left','stalled','late','combat','retreat','pressure','new life','death']){
    const {g,u,p,d,wave,step,defend}=scene(false,80)
    assert.ok(sendSignal(g,'objective',d))
    if(reason==='replacement'){
      for(const m of wave)m.hp=0
      deployWave(g,0,1)
      for(const m of g.units)if(m.kind==='minion'&&m.hp)Object.assign(m,{x:d.x-4,y:d.y+4,step:5})
    }
    if(reason==='one left')wave[0].hp=wave[1].hp=0
    if(reason==='stalled')for(const m of wave)m.stun=g.time+6
    if(reason==='late')g.call.until=g.time+3
    if(reason==='combat')u.lastFight=g.time
    if(reason==='retreat'){
      step(30)
      assert.ok(sendSignal(g,'retreat',p))
    }
    if(reason==='pressure')defend()
    if(reason==='new life')u.life++
    if(reason==='death')d.hp=0
    step(210)
    assert.equal(u.commonReady,0,reason)
    assert.equal(activeCall(g,u),null,reason)
    assert.equal(g.call.reinforcement,undefined,reason)
    assert.equal(siegeReply(g),undefined,reason)
    assert.ok(!g.teamMessages.some(m=>m.text==='Teleporting'),reason)
  }
})
