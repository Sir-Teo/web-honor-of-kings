import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,heroReply,sendSignal,trackCall} from '../web/signals.js'

function setup(){
  const g=new Match(heroes[0]),[p,a,b,c,d,e]=g.heroes
  g.time=60
  g.wave=Infinity
  g.defend=()=>{}
  for(const [i,u] of [p,a,b,c,d].entries())Object.assign(u,{x:50+2*i,y:50,speed:4,range:3})
  Object.assign(e,{x:49,y:50,revealed:80})
  return {g,p,a,b,c,d,e}
}

test('Protect chooses the two quickest routes around a river bank and displays separate arrival estimates',()=>{
  const {g,p,a,b,c,d}=setup()
  const gate=g.defenses.find(t=>t.team===0&&t.lane===1&&t.tier===3)
  Object.assign(p,{x:gate.x,y:gate.y})
  Object.assign(a,{x:47,y:67})
  Object.assign(b,{x:29,y:69})
  Object.assign(c,{x:26,y:63})
  Object.assign(d,{x:10,y:10})
  assert.ok(dist(p,a)<dist(p,b)&&dist(p,a)<dist(p,c))
  assert.ok(sendSignal(g,'protect',p))
  assert.deepEqual([...g.call.responders.keys()],[c,b])
  assert.equal(heroReply(g).text,c.hero.name+' ~3s · '+b.hero.name+' ~4s')
  assert.equal(heroReply(g).image,'assets/signal-gather.png')
  Object.assign(p,{x:c.x,y:c.y,hp:p.max*.2})
  g.time+=.5
  trackCall(g)
  assert.ok(heroReply(g).text.startsWith(c.hero.name+' nearby'))
  assert.equal(heroReply(g).image,'assets/signal-wounded.png')
  g.time+=2.5
  assert.equal(heroReply(g),undefined)
  assert.equal(activeCall(g,b),g.call)
})

test('a moving caller can reach an ally between estimate updates',()=>{
  const {g,p,b}=setup()
  sendSignal(g,'protect',p)
  assert.ok(heroReply(g).text.endsWith(b.hero.name+' ~1s'))
  p.x=b.x
  g.time+=.1
  trackCall(g)
  assert.ok(heroReply(g).text.endsWith(b.hero.name+' nearby'))
})

test('backup skips allies who cannot reach the caller in time or must stay on defense',()=>{
  for(const reason of ['low','retreat','mana','recall','stun','stasis','teleport','portal','defense','late']){
    const {g,p,a,b,c,d}=setup()
    if(reason==='low')a.hp=a.max*.1
    if(reason==='retreat')a.retreat=true
    if(reason==='mana')Object.assign(a,{mana:1,maxMana:100})
    if(reason==='recall')a.recall=g.time+1
    if(reason==='stun')a.stun=g.time+7
    if(reason==='stasis')a.moonUntil=g.time+7
    if(reason==='teleport')a.teleport={}
    if(reason==='portal')g.portal.channel={u:a}
    if(reason==='defense')g.defenders=new Map([[a,{life:a.life,order:{objective:g.bases[0]}}]])
    if(reason==='late')Object.assign(a,{x:53,stun:g.time+6.98})
    d.hp=0
    assert.ok(sendSignal(g,'protect',p))
    assert.deepEqual([...g.call.responders.keys()],[b,c],reason)
    assert.equal(activeCall(g,a),null)
  }
})

test('a retreating responder is replaced without recruiting a late arrival or a new life',()=>{
  const {g,p,a,b,c,d}=setup()
  d.x=99
  sendSignal(g,'protect',p)
  const order=g.call
  assert.deepEqual([...order.responders.keys()],[a,b])
  g.time+=3.1
  d.x=50
  a.retreat=true
  trackCall(g)
  assert.deepEqual([...order.responders.keys()],[b,c])
  assert.equal(activeCall(g,a),null)
  assert.ok(heroReply(g).text.includes(c.hero.name))
  a.retreat=false
  b.life++
  c.recall=g.time+3
  trackCall(g)
  assert.equal(order.responders.size,0)
  assert.equal(heroReply(g).text,'No allies available')
  assert.equal(order.until,67)
  assert.ok(sendSignal(g,'retreat',p))
  assert.equal(heroReply(g),undefined)
  assert.equal(activeCall(g,d).type,'retreat')
  c.recall=0
  trackCall(g)
  assert.equal(order.responders.size,0)
})

test('reserve lives and remaining time are rechecked when a slot opens',()=>{
  const {g,p,a,b,c,d}=setup()
  sendSignal(g,'protect',p)
  g.time+=6.8
  a.hp=0
  c.life++
  c.x=51
  trackCall(g)
  assert.equal(activeCall(g,c),null)
  assert.equal(activeCall(g,d),null)
  assert.deepEqual([...g.call.responders.keys()],[b])
  assert.equal(g.call.replyUntil,g.call.until)
})

test('Attack stops tracking a hidden hero before assigning any replacement',()=>{
  const {g,a,b,e}=setup()
  assert.ok(sendSignal(g,'auto',e))
  assert.equal(g.call.heroTarget,e)
  assert.equal(g.call.type,'attack')
  assert.ok(heroReply(g).text.startsWith(a.hero.name+' in range'))
  const x=g.call.x
  a.retreat=true
  e.revealed=0
  e.hiddenUntil=70
  e.x=70
  trackCall(g)
  assert.equal(g.call.x,x)
  assert.equal(heroReply(g),undefined)
  assert.equal(activeCall(g,b),null)
  e.hiddenUntil=0
  trackCall(g)
  assert.equal(activeCall(g,b),null)
})

test('a report replaces the on-screen reply while preserving the backup order',()=>{
  const {g,p,a}=setup()
  assert.ok(sendSignal(g,'protect',p))
  const order=g.call
  g.time++
  assert.ok(sendSignal(g,'missing',p))
  assert.equal(heroReply(g),undefined)
  assert.equal(activeCall(g,a),order)
})
