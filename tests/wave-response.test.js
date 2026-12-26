import test from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,sendSignal,signalTarget,trackCall} from '../web/signals.js'
import {waveInRange} from '../web/wave-response.js'
import {arrivalAt} from '../web/travel-time.js'

function scene(){
  const g=new Match(heroes[0]),[,a,b,c,d]=g.heroes
  g.time=100
  g.wave=Infinity
  g.defend=()=>{}
  const squad={}
  const soldier=(x,y)=>Object.assign(g.add(1,'minion',{x,y},5000,1,2),
    {lane:1,squad,step:4,stun:900,revealed:900})
  for(const [u,x] of [[a,48],[b,45],[c,41],[d,39]]){
    Object.assign(u,{x,y:100-x,range:3,speed:4,nextShop:Infinity,cd:[900,900,900],commonReady:900})
  }
  const bot=g.bot.bind(g)
  const run=u=>{g.bot=(actor,dt)=>{if(!actor.hero||actor===u)bot(actor,dt)}}
  return {g,a,b,c,d,soldier,run}
}

const responders=g=>[...g.call.responders.keys()].map(u=>u.hero.name)

test('the bot walks toward the reachable flank of a split squad from outside local targeting range',()=>{
  const {g,a,b,c,d,soldier,run}=scene()
  const leader=soldier(39,58),rear=soldier(45,55)
  for(const u of [a,c,d])Object.assign(u,u.spawn)
  Object.assign(b,{x:38,y:41,range:8.25})
  assert.ok(dist(b,leader)>14&&dist(b,rear)>14)
  assert.ok(sendSignal(g,'wave',leader))
  assert.equal(signalTarget(g,b,g.call),rear)
  const eta=g.call.waveArrivals.get(b)
  assert.ok(eta<arrivalAt(g,b,leader,g.attackReach(b))-.6)
  run(b)
  for(let i=0;i<75&&!waveInRange(g,g.call,b);i++)g.tick(1/30)
  assert.ok(waveInRange(g,g.call,b))
  assert.ok(Math.abs(g.time-eta)<=1/30)
  assert.equal(g.call.waveTarget,leader)
  assert.equal(signalTarget(g,b,g.call),rear)
})

test('an approaching march favors defenders ahead of the wave and reaches them on the predicted tick',()=>{
  const {g,a,b,c,d,soldier,run}=scene()
  const m=Object.assign(soldier(50,50),{stun:0,moving:true,speed:3.8})
  Object.assign(a,{x:57,y:43})
  Object.assign(b,{x:56,y:44})
  assert.ok(dist(a,m)<dist(c,m)&&dist(b,m)<dist(d,m))
  assert.ok(sendSignal(g,'wave',m))
  assert.deepEqual(responders(g),[c.hero.name,d.hero.name])
  const at=g.call.waveArrivals.get(c)
  assert.ok(at<arrivalAt(g,c,m,g.attackReach(c))-1)
  run(c)
  for(let i=0;i<75&&!waveInRange(g,g.call,c);i++)g.tick(1/30)
  assert.equal(g.time,at)
  assert.equal(activeCall(g,c),g.call)
})

test('a fading Sprint only helps for its remaining duration',()=>{
  for(const seconds of [.2,5]){
    const {g,a,b,c,soldier}=scene()
    Object.assign(b,{x:38,y:62,sprintUntil:g.time+seconds})
    Object.assign(c,{x:40,y:60})
    assert.ok(sendSignal(g,'wave',soldier(50,50)))
    assert.deepEqual(responders(g),[a.hero.name,(seconds===5?b:c).hero.name])
  }
})

test('a nearby bot channeling a spell must still be able to act before the call ends',()=>{
  const {g,a,b,c,soldier}=scene()
  const m=soldier(50,50)
  assert.ok(dist(m,a)<=g.attackReach(a))
  a.shotReady=g.time+7
  assert.ok(sendSignal(g,'wave',m))
  assert.deepEqual(responders(g),[b.hero.name,c.hero.name])
})

test('locks, channel commitments and other-lane defense release a seat immediately',()=>{
  for(const reason of ['stun','moonUntil','walkFrom','beam','shotReady','star','portal','teleport','post','mana','life']){
    const {g,a,b,c,soldier}=scene()
    assert.ok(sendSignal(g,'wave',soldier(50,50)))
    const call=g.call
    g.time+=3.1
    trackCall(g)
    const release=call.until-.5
    if(reason==='star')b.star={returnAt:release}
    else if(reason==='portal')g.portal.channel={u:b}
    else if(reason==='teleport')b.teleport={v:g.bases[0]}
    else if(reason==='post'){
      const objective=g.defenses.find(t=>!t.team&&t.lane===2&&t.tier===1)
      g.defenders=new Map([[b,{life:b.life,order:{objective}}]])
    }else if(reason==='mana')Object.assign(b,{mana:1,maxMana:100})
    else if(reason==='life')b.life++
    else b[reason]=release
    trackCall(g)
    assert.deepEqual(responders(g),[a.hero.name,c.hero.name],reason)
    assert.ok(!call.waveArrivals.has(b)&&call.waveArrivals.get(c)<call.until)
    assert.equal(call.replyUntil,g.time+3)
  }
})

test('a moving formation can outrun a responder after the reply fades without recruiting late arrivals or new lives',()=>{
  const {g,a,b,c,d,soldier}=scene()
  const m=soldier(50,50)
  Object.assign(d,d.spawn)
  assert.ok(sendSignal(g,'wave',m))
  c.life++
  Object.assign(d,{x:57,y:43})
  g.time+=4
  Object.assign(m,{x:57,y:43})
  trackCall(g)
  assert.deepEqual(responders(g),[a.hero.name])
  assert.ok(g.call.waveArrivals.get(a)>g.time+2)
  assert.equal(activeCall(g,b),null)
  assert.equal(g.call.replyUntil,g.call.until)
})

test('losing the preferred member keeps the original leader and excludes hidden or protected rear troops',()=>{
  const {g,a,soldier}=scene()
  const leader=soldier(55,45),rear=soldier(48,51),other=soldier(47,52)
  assert.ok(sendSignal(g,'wave',leader))
  assert.equal(signalTarget(g,a,g.call),rear)
  g.concealed=m=>m===rear
  other.invulnerable=g.time+2
  trackCall(g)
  assert.equal(waveInRange(g,g.call,a),false)
  assert.equal(signalTarget(g,a,g.call),leader)
  assert.ok(g.call.waveArrivals.get(a)>g.time+1)
  g.concealed=()=>false
  trackCall(g)
  assert.equal(signalTarget(g,a,g.call),leader)
})
