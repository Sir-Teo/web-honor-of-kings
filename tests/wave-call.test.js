import test from 'node:test'
import assert from 'node:assert/strict'
import {Match} from '../web/game.js'
import {heroes,replaceBot} from '../web/heroes.js'
import {clearReport} from '../web/match-ui.js'
import {waveReply,waveStatus,waveTeam,sendSignal,trackCall} from '../web/signals.js'

function scene(){
  const g=new Match(heroes[0]),[p,a,b,c,d]=g.heroes
  g.time=60
  g.wave=Infinity
  const tower=g.defenses.find(v=>!v.team&&v.lane===1&&v.tier===3)
  const troop=(gap,squad)=>Object.assign(g.add(1,'minion',{x:tower.x+gap,y:tower.y-gap},3000,20,2),
    {lane:1,step:4,squad,stun:90})
  const m=troop(4,1),rear=troop(5,1)
  g.concealed=u=>!!u.unseen
  for(const [u,gap] of [[a,1],[b,5],[c,7],[d,9]]){
    Object.assign(u,{x:m.x-gap,y:m.y+gap,speed:4,range:3})
  }
  return {g,p,a,b,c,d,m,rear,troop}
}

test('the visible wave and response have separate clocks and follow only the original deployment',()=>{
  const {g,a,b,m,rear,troop}=scene()
  assert.ok(sendSignal(g,'wave',m))
  const call=g.call
  assert.deepEqual(waveTeam(g),[{name:a.hero.name,status:'in range'},{name:b.hero.name,status:'~2s'}])
  assert.equal(waveReply(g).text,a.hero.name+' in range · '+b.hero.name+' ~2s')
  assert.equal(waveStatus(g,call,a),'in range')
  const html=clearReport(g)
  assert.match(html,/class="markedWave"/)
  assert.match(html,/Mid call · 7s left/)
  assert.ok(html.includes(a.hero.name+' <b>in range</b>'))
  g.time+=3
  m.hp=0
  trackCall(g)
  assert.equal(waveReply(g),undefined)
  assert.equal(call.waveTarget,rear)
  assert.match(clearReport(g),/Mid call · 4s left/)
  // A new deployment can overtake the assigned wave. Keep its row distinct.
  const other=troop(0,2)
  rear.x+=10
  rear.y-=10
  assert.doesNotMatch(clearReport(g),/markedWave|waveTeam/)
  other.hp=0
  assert.match(clearReport(g),/markedWave/)
  rear.unseen=true
  trackCall(g)
  rear.unseen=false
  assert.equal(waveTeam(g),undefined)
  assert.equal(waveStatus(g,call,a),undefined)
  assert.doesNotMatch(clearReport(g),/waveTeam/)
})

test('the refreshed reply announces a substitute once without spending the signal cooldown again',()=>{
  const {g,a,b,c,m}=scene()
  assert.ok(sendSignal(g,'wave',m))
  const call=g.call,ready=call.ready
  g.time+=3
  trackCall(g)
  assert.equal(waveReply(g),undefined)
  a.retreat=true
  trackCall(g)
  assert.equal(waveStatus(g,call,a),undefined)
  assert.deepEqual(waveTeam(g).map(u=>u.name),[b.hero.name,c.hero.name])
  assert.ok(waveReply(g).text.includes(c.hero.name))
  assert.equal(g.teamMessages.length,1)
  assert.equal(call.ready,ready)
  g.time+=3
  assert.equal(waveReply(g),undefined)
  assert.match(clearReport(g),/Mid call · 1s left/)
  g.time=call.until
  assert.doesNotMatch(clearReport(g),/waveTeam/)
})

test('unanswered orders, reports, replacement signals and nonplaying modes keep distinct feedback',()=>{
  const {g,p,a,b,c,d,m}=scene()
  for(const u of [a,b,c,d])u.retreat=true
  assert.ok(sendSignal(g,'wave',m))
  assert.equal(waveReply(g).text,'No allies available')
  assert.match(clearReport(g),/No allies available/)
  for(const key of ['replay','practice','botPlayer']){
    g[key]=true
    assert.equal(waveReply(g),undefined)
    assert.doesNotMatch(clearReport(g),/waveTeam/)
    g[key]=false
  }
  g.time++
  assert.ok(sendSignal(g,'missing',p))
  assert.equal(waveReply(g),undefined)
  assert.match(clearReport(g),/Mid call · 6s left/)
  g.time++
  assert.ok(sendSignal(g,'retreat',p))
  assert.equal(waveTeam(g),undefined)
  assert.doesNotMatch(clearReport(g),/waveTeam/)
})

test('a split formation can call a nearby ally even if the tapped soldier is far ahead',()=>{
  const {g,a,b,c,d,m,rear}=scene()
  for(const u of [b,c,d])u.retreat=true
  Object.assign(m,{x:70,y:30})
  assert.ok(Math.hypot(a.x-m.x,a.y-m.y)>34)
  assert.ok(sendSignal(g,'wave',m))
  assert.equal(g.call.waveTarget,m)
  assert.equal(g.call.waveChecks.get(a).target,rear)
  assert.equal(waveStatus(g,g.call,a),'in range')
})

test('an airborne troop cannot start or carry a ground wave assignment',()=>{
  const {g,m,rear}=scene()
  m.flight={}
  assert.equal(sendSignal(g,'wave',m),false)
  assert.ok(sendSignal(g,'wave',rear))
  assert.deepEqual(g.call.squad,[rear])
  rear.flight={}
  trackCall(g)
  assert.equal(waveReply(g),undefined)
  assert.equal(waveTeam(g),undefined)
})

test('a ranged cast can delay a moving interception without falsely announcing basic attack range',()=>{
  const pick=heroes.find(h=>h.name==='Arthur')
  const pool=replaceBot(pick,heroes,0,'Mid Lane',152)
  const g=new Match(pick,{},null,pool),[p,a,b,c,d]=g.heroes
  g.time=80
  g.wave=Infinity
  g.spawnWave()
  g.settings.autoBuy=false
  const mid=g.units.filter(m=>m.kind==='minion'&&m.team===1&&m.lane===1)
  for(const [i,m] of mid.entries())Object.assign(m,{x:54+i,y:46-i,step:4,moving:true,revealed:100,hp:20000,max:20000})
  for(const [u,x] of [[a,43],[b,40],[c,37],[d,49]]){
    Object.assign(u,{x,y:100-x,speed:4,range:3,nextShop:100,level:4,ranks:[1,2,1]})
  }
  d.retreat=true
  d.hp=d.max*.1
  Object.assign(p,{x:48,y:56})
  assert.ok(sendSignal(g,'wave',mid[0]))
  const call=g.call,first=call.waveArrivals.get(a)
  const step=n=>{while(n-->0)g.tick(1/30)}
  step(15)
  b.hp=b.max*.1
  step(45)
  assert.ok(a.cd[0]>g.time&&a.cd[1]>g.time)
  assert.ok(g.time>first)
  assert.ok(mid.every(m=>Math.hypot(a.x-m.x,a.y-m.y)>g.attackReach(a)))
  assert.equal(waveStatus(g,call,a),'~1s')
  step(10)
  assert.equal(waveStatus(g,call,a),'in range')
  assert.ok(waveReply(g).text.includes(a.hero.name+' in range'))
})
