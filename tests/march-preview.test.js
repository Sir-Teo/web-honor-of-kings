import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {deployWave} from '../web/waves.js'
import {marchPreview} from '../web/march-preview.js'
import {alliedAdvances,approach,lanePressure,nextDefense,scoutPressure,scoutSiege} from '../web/lane-pressure.js'
import {sendSignal} from '../web/signals.js'
import {structureReport,clearReport} from '../web/match-ui.js'

function scene(team=0,lane=1,time=300){
  const g=new Match(heroes[0])
  g.time=time
  g.wave=Infinity
  g.defend=()=>{}
  g.bot=(u,dt)=>{if(!u.hero)Match.prototype.bot.call(g,u,dt)}
  const step=n=>{while(n-->0)g.tick(1/30)}
  deployWave(g,team,lane)
  const troops=g.units.filter(m=>m.kind==='minion')
  const d=nextDefense(g,lane,1-team)
  for(let i=0;i<1000&&dist(troops[0],d)>d.range+7.5;i++)step(1)
  assert.ok(dist(troops[0],d)>d.range&&dist(troops[0],d)<=d.range+7.5)
  if(team)g.scout(g.player,d,25,10)
  const forecast=()=>team?lanePressure(g)[lane]:alliedAdvances(g).get(d)
  const inRange=()=>troops.some(m=>dist(m,d)<=d.range)
  return {g,d,troops,step,forecast,inRange}
}

test('live marching time includes expiring slows, fear and stuns on every lane, for both teams',()=>{
  for(const team of [0,1])for(const lane of [0,1,2]){
    const {g,d,troops,forecast,step,inRange}=scene(team,lane,584)
    const normal=approach(troops[0],d,g.time).seconds
    for(const m of troops)Object.assign(m,{
      siegeSlow:g.time+3,siegeSpeed:.4,frostEnd:g.time+1.5,frostRate:.3,
      stun:g.time+.8,fearUntil:g.time+.4,fleeDir:{x:-m.face.x,y:-m.face.y}
    })
    const plan=forecast()
    assert.ok(plan.seconds>normal+1.5&&plan.seconds<6)
    assert.equal(plan.blocker,undefined)
    if(!team)assert.equal(scoutSiege(g,d),undefined)
    const ticks=Math.round(plan.seconds*30)
    step(ticks-1)
    assert.equal(inRange(),false)
    assert.equal(forecast().seconds,1/30)
    step(1)
    assert.ok(inRange())
    assert.equal(forecast().seconds,0)
  }
})

test('a faster rear soldier takes over the estimate and control never delays existing cover',()=>{
  const {g,d,troops,step,forecast,inRange}=scene()
  troops[0].stun=g.time+5
  const plan=forecast()
  assert.equal(plan.m,troops[1])
  step(Math.round(plan.seconds*30)-1)
  assert.equal(inRange(),false)
  step(1)
  assert.ok(inRange())
  troops[1].stun=g.time+10
  assert.equal(scoutSiege(g,d).seconds,0)
})

test('the forecast stops on a visible moving deployment and identifies the troop that actually draws fire',()=>{
  const {g,d,troops,forecast,step}=scene()
  deployWave(g,1,1)
  const foes=g.units.filter(m=>m.kind==='minion'&&m.team)
  foes.forEach((m,i)=>Object.assign(m,{x:52+i,y:48-i,step:4}))
  const before=troops.concat(foes).map(m=>({...m}))
  const seed=g.seed
  const run=scoutSiege(g,d)
  assert.equal(run.blocker,foes[0])
  assert.match(structureReport(g),/Wave contested/)
  assert.ok(dist(run.points.at(-1),d)>d.range)
  assert.equal(g.seed,seed)
  assert.equal(g.shots.length,0)
  assert.deepEqual(troops.concat(foes).map(u=>({...u})),before)
  g.heroes[2].common='teleport'
  assert.ok(sendSignal(g,'objective',d))
  assert.equal(g.call.reinforcement,undefined)
  for(let n=0;n<90&&!run.m.windup;n++)step(1)
  assert.equal(run.m.windup.v,run.blocker)
  assert.ok(dist(run.points.at(-1),run.m)<.01)
  const shot=run.m.windup
  assert.equal(forecast().blocker,run.blocker)
  assert.equal(run.m.windup,shot)
  assert.ok(!shot.done)
  for(const m of foes)m.hp=0
  assert.equal(forecast().blocker,undefined)
  assert.equal(scoutSiege(g,null,run),undefined)
})

test('fog cannot disclose a future interception, even when the path will enter sight',()=>{
  const {g,d,forecast}=scene()
  const initial=forecast()
  const end=initial.points.at(-1),p={x:end.x+.4,y:end.y-.4}
  const foe=g.add(1,'minion',p,3000,300,7)
  Object.assign(foe,{lane:1,step:4,stun:g.time+3})
  const hero=g.heroes[5]
  Object.assign(hero,p,{hiddenUntil:g.time+3})
  assert.ok(g.concealed(foe,0)&&g.concealed(hero,0))
  assert.deepEqual(forecast(),initial)
  g.scout(g.player,p,3,2)
  const run=scoutSiege(g,d)
  assert.equal(run.blocker,foe)
  assert.ok(sendSignal(g,'wave',run.blocker))
  assert.equal(scoutSiege(g,d),undefined)
  foe.hp=0
  assert.equal(scoutSiege(g,null,run),undefined)
  assert.deepEqual(forecast(),initial)
  hero.revealed=g.time+2
  assert.equal(forecast().blocker,hero)
  assert.equal(scoutSiege(g,d),undefined)
})

test('incoming wave timing sees a public defender and never depends on invisible enemy observers',()=>{
  const {g,troops,forecast}=scene(1)
  const ally=g.heroes[1],m=troops[0]
  Object.assign(ally,{x:m.x,y:m.y,hiddenUntil:g.time+1})
  const visible=g.concealed.bind(g)
  g.concealed=(actor,viewer,...args)=>{
    assert.equal(viewer,g.player.team)
    return visible(actor,viewer,...args)
  }
  assert.equal(forecast().blocker,undefined)
  ally.hiddenUntil=0
  assert.equal(forecast().blocker,ally)
  assert.equal(scoutPressure(g,m).blocker,ally)
  assert.match(clearReport(g),/Contested/)
})

test('an interception after an early tower order lets the player redirect the call before Teleport',()=>{
  const {g,d,step,troops}=scene()
  const u=g.heroes[2]
  u.common='teleport'
  Object.assign(g.player,{x:50,y:50})
  assert.ok(sendSignal(g,'objective',d))
  step(30)
  assert.ok(g.call.reinforcement.waiting)
  assert.equal(scoutSiege(g,d),undefined)
  deployWave(g,1,1)
  const foes=g.units.filter(m=>m.kind==='minion'&&m.team)
  foes.forEach((m,i)=>Object.assign(m,{x:52+i,y:48-i,step:4}))
  const run=scoutSiege(g,d)
  assert.ok(foes.includes(run.blocker))
  assert.equal(g.call.objective,d)
  assert.ok(sendSignal(g,'wave',run.blocker))
  assert.equal(g.call.waveTarget,run.blocker)
  assert.equal(scoutSiege(g,d),undefined)
  for(const m of foes)m.hp=0
  step(45)
  assert.ok(troops.some(m=>dist(m,d)<=d.range))
  assert.equal(u.commonReady,0)
  assert.ok(!u.teleport)
  assert.equal(scoutSiege(g,d).seconds,0)
})

test('projected opponents take the same closing step as live troops before either stops to attack',()=>{
  const g=new Match(heroes[0])
  g.wave=Infinity
  g.heroBot=()=>{}
  const troops=[0,1].map(team=>{
    const m=g.add(team,'minion',{x:team?51.14:48.86,y:50},1000,50,2.2)
    return Object.assign(m,{lane:1,squad:{},skin:'warrior'+team})
  })
  const forecast=marchPreview(g,troops,0,2)
  forecast.step(1)
  for(const m of troops){
    const copy=forecast.copies.get(m)
    assert.ok(!copy.opponent&&dist(m,copy)>.1)
  }
  g.tick(1/30)
  for(const m of troops)assert.equal(dist(m,forecast.copies.get(m)),0)
  forecast.step(2)
  g.tick(1/30)
  for(const [i,m] of troops.entries()){
    const copy=forecast.copies.get(m)
    assert.equal(dist(m,copy),0)
    assert.equal(copy.opponent,troops[1-i])
    assert.equal(m.windup.v,copy.opponent)
  }
})
