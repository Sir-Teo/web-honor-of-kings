import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {dist} from '../web/kits.js'
import {deployWave} from '../web/waves.js'
import {grantVanguard,summon} from '../web/shadow.js'
import {beginPortal,cancelTeleport,teleportLanding} from '../web/portal.js'
import {portalForecast,channelForecast,arrivalRisk} from '../web/portal-preview.js'

function scene(time=300){
  const g=new Match(heroes[0]),p=g.player
  g.time=time
  g.wave=Infinity
  p.common='teleport'
  g.defend=()=>{}
  g.bot=(u,dt)=>{if(!u.hero)Match.prototype.bot.call(g,u,dt)}
  const step=n=>{while(n-->0)g.tick(1/30)}
  const troops=()=>g.units.filter(u=>u.kind==='minion'&&!u.team)
  const openPortal=()=>{
    Object.assign(p,g.sprite.spawn)
    Object.assign(g.sprite,{hp:0,deadUntil:g.time+60})
    Object.assign(g.portal,{open:true,owner:p})
  }
  return {g,p,step,troops,openPortal}
}

for(const spell of [false,true]){
  const name=spell?'Teleport':'Lane portal'
  test(name+' follows the selected file, side lane turns, speed ramp, stun and expiring slows',()=>{
    for(const time of [10,586,1064]){
      const {g,p,step,troops}=scene(time)
      for(let lane=0;lane<3;lane++)deployWave(g,0,lane)
      step(time===10?55:390)
      const wave=troops()
      Object.assign(wave[0],{stun:g.time+.4,siegeSlow:g.time+1.2,siegeSpeed:.4})
      const plans=wave.map(m=>portalForecast(g,m,spell))
      step(spell?60:90)
      for(const [i,m] of wave.entries()){
        assert.ok(dist(m,plans[i].target)<1e-7,m.skin+' '+time)
        assert.ok(dist(plans[i].point,spell?teleportLanding(p,m):m)<1e-7)
      }
    }
  })

  test(name+' reports tower danger before the wave enters range and reaches its predicted landing',()=>{
    const {g,p,step,troops,openPortal}=scene()
    deployWave(g,0,1)
    step(450)
    if(!spell)openPortal()
    const m=troops()[0],plan=portalForecast(g,m,spell)
    assert.ok(dist(m,plan.defense)>plan.defense.range)
    assert.equal(arrivalRisk(plan),'Tower range')
    assert.ok(spell?g.useCommon(p,{destination:m}):beginPortal(g,p,m))
    for(let n=0;n<(spell?60:90);n++){
      const live=channelForecast(g)
      assert.equal(live,channelForecast(g))
      assert.ok(dist(live.point,plan.point)<1e-7)
      step(1)
    }
    assert.equal(channelForecast(g),undefined)
    assert.equal(p.teleportedAt,g.time)
    assert.ok(dist(plan.point,p)<1e-7)
  })
}

test('the forecast stops to fight a visible wave and never spends a swing or pops a live route',()=>{
  const {g,step,troops}=scene()
  g.spawnWave()
  step(390)
  g.scout(g.player,{x:50,y:50},100,10)
  const wave=troops().filter(m=>m.lane===1)
  const routes=wave.map(m=>m.route?.slice())
  const initial=wave.map(m=>[m.x,m.y,m.step,m.bend,m.next,m.runDistance])
  const {seed}=g,plans=wave.map(m=>portalForecast(g,m,true))
  assert.equal(g.seed,seed)
  assert.deepEqual(wave.map(m=>m.route?.slice()),routes)
  assert.deepEqual(wave.map(m=>[m.x,m.y,m.step,m.bend,m.next,m.runDistance]),initial)
  assert.equal(g.shots.length,0)
  step(60)
  assert.ok(wave.some(m=>m.attackAt))
  for(const [i,m] of wave.entries())assert.ok(dist(m,plans[i].target)<1e-7)
})

test('a hidden hero or wave cannot block the estimate, even on a future map cell',()=>{
  const {g,p,step,troops}=scene()
  deployWave(g,0,1)
  step(390)
  const m=troops()[0],e=g.heroes[5]
  const before=portalForecast(g,m,false)
  assert.ok(before.fog)
  Object.assign(e,before.point,{hiddenUntil:g.time+10})
  const other=g.add(1,'minion',before.point,3000,50,4)
  other.lane=1
  other.stun=g.time+5
  assert.ok(g.concealed(e,p.team)&&g.concealed(other,p.team))
  assert.deepEqual(portalForecast(g,m,false),before)
  g.scout(p,before.point,6,5)
  const seen=portalForecast(g,m,false)
  assert.ok(!seen.fog)
  assert.equal(seen.nearby,0)
  e.revealed=g.time+1
  assert.equal(portalForecast(g,m,false).nearby,1)
  assert.ok(dist(seen.point,before.point)>2)
})

test('Shadow Vanguard projection follows the flight and stop without sweeping the live map',()=>{
  const {g,p,step,troops}=scene()
  grantVanguard(g,p)
  assert.ok(summon(g,p,1))
  const dragon=troops()[0],path=g.paths[0]
  const before=structuredClone(path.points)
  const enemy=g.add(1,'minion',dragon,3000,50,4)
  enemy.lane=1
  const flight=portalForecast(g,dragon,true)
  assert.ok(!flight.fog)
  assert.deepEqual(path.points,before)
  assert.equal(dragon.flight.struck.size,0)
  assert.equal(enemy.hp,3000)
  step(60)
  assert.equal(enemy.hp,0)
  assert.ok(dist(flight.target,dragon)<1e-7)
  const landing=portalForecast(g,dragon,true)
  assert.ok(landing.fog)
  step(60)
  assert.ok(!dragon.flight)
  assert.ok(dist(landing.target,dragon)<1e-7)
})

test('new control updates a live estimate and cancellation, replay and spectating clear it',()=>{
  const {g,p,step,troops}=scene()
  deployWave(g,0,2)
  const m=troops()[0]
  assert.ok(g.useCommon(p,{destination:m}))
  const start=channelForecast(g)
  m.stun=g.time+4
  step(1)
  const after=channelForecast(g)
  assert.ok(dist(start.point,after.point)>5)
  assert.equal(dist(after.target,m),0)
  for(const key of ['replay','botPlayer']){
    g[key]=true
    assert.equal(channelForecast(g),undefined)
    g[key]=false
  }
  cancelTeleport(p)
  assert.equal(channelForecast(g),undefined)
  assert.equal(m.teleportGuards,0)
})

test('a portal closing on the arrival tick takes priority over the estimated landing',()=>{
  for(const time of [90,597]){
    const {g,p,openPortal,step}=scene(time)
    openPortal()
    if(time===90)g.sprite.deadUntil=93
    const d=g.defenses.find(v=>!v.team&&v.tier===1)
    assert.ok(!portalForecast(g,d,true).closes)
    const plan=portalForecast(g,d,false)
    assert.equal(arrivalRisk(plan),'Portal closes before arrival')
    assert.ok(beginPortal(g,p,d))
    step(90)
    assert.ok(!g.portal.open&&!g.portal.channel)
    assert.equal(p.teleportedAt,undefined)
  }
})
