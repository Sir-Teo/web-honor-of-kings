import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,heroReply,liveCall,protectCount,sendSignal,signalTarget,trackCall} from '../web/signals.js'
import {quickOrders,issueOrder} from '../web/battle-chat.js'
import {moonguard} from '../web/moonguard.js'
import {arrivalAt} from '../web/travel-time.js'

function setup(){
  const g=new Match(heroes[0]),[p,a,b,c,d,e]=g.heroes
  g.time=60
  g.wave=Infinity
  g.defend=()=>{}
  for(const [i,u] of [p,a,b,c,d].entries())Object.assign(u,{x:50+2*i,y:50,speed:4,range:3})
  Object.assign(e,{x:49,y:50,revealed:80})
  return {g,p,a,b,c,d,e}
}

test('Protect previews count reachable responders without starting or changing a call',()=>{
  const {g,p,a,b,c,d}=setup()
  assert.equal(protectCount(g,a),2)
  c.stun=g.time+10
  d.recall=g.time+3
  assert.equal(protectCount(g,a),1)
  b.stun=g.time+10
  assert.equal(protectCount(g,a),0)
  assert.ok(!g.call&&!g.teamMessages?.length)
  b.stun=0
  const count=protectCount(g,a)
  assert.ok(sendSignal(g,'protect',a))
  const call=g.call
  assert.equal(call.responders.size,count)
  assert.equal(protectCount(g,p),2)
  assert.ok(g.call===call)
  assert.deepEqual([...call.responders.keys()],[b])
  assert.equal(g.teamMessages.length,1)
})

test('an explicit Protect selects a living teammate even under another map marker and expires with that life',()=>{
  const {g,p,a,b,c,d,e}=setup()
  for(const target of [e,{...a},g.bases[0],null])assert.equal(sendSignal(g,'protect',target),false)
  d.hp=0
  assert.equal(sendSignal(g,'protect',d),false)
  Object.assign(a,{x:p.x,y:p.y,hp:a.max*.2})
  assert.ok(sendSignal(g,'protect',a))
  const call=g.call
  assert.ok(call.heroTarget===a)
  assert.equal(call.label,'Protect '+a.hero.name)
  assert.deepEqual([...call.responders.keys()],[b,c])
  assert.equal(heroReply(g).image,'assets/signal-wounded.png')
  assert.ok(heroReply(g).text.includes(b.hero.name))
  assert.equal(sendSignal(g,'protect',p),false)
  assert.equal(sendSignal(g,'retreat',p),false)
  assert.ok(g.call===call)
  a.x++
  trackCall(g)
  assert.equal(call.x,a.x)
  g.hurt(e,a,1e6)
  g.respawn(a)
  assert.ok(a.hp&&a.life!==call.life)
  trackCall(g)
  assert.equal(liveCall(g),false)
  assert.equal(activeCall(g,b),null)
  assert.equal(heroReply(g),undefined)
  g.time++
  assert.ok(sendSignal(g,'protect',a))
  assert.equal(g.call.life,a.life)
})

test('backup and Protect intercept a lethal attacker instead of waiting for a nearer Moonguard',()=>{
  for(const source of ['chat','ally','map']){
    const g=new Match(heroes[0],{autoAttack:false})
    const [p,helper,ally,,,enemy,shielded]=g.heroes
    const target=source==='chat'?p:ally
    g.time=90
    g.wave=Infinity
    Object.assign(helper,{x:49,y:50,cd:[500,500,500],gold:0,commonReady:500})
    Object.assign(target,{x:50,y:50,hp:60})
    Object.assign(enemy,{x:53,y:50,hp:60,next:g.time+.9})
    Object.assign(shielded,{x:51,y:50,magicItems:new Set([1239])})
    assert.ok(moonguard(g,shielded))
    g.bot=(u,dt)=>{
      if(u===helper)Match.prototype.bot.call(g,u,dt)
      if(u===enemy&&target.hp)g.attack(enemy,target)
    }
    assert.ok(source==='chat'?issueOrder(g,quickOrders(g)[0]):sendSignal(g,source==='ally'?'protect':'auto',target))
    assert.ok(activeCall(g,helper)?.heroTarget===target)
    for(let i=0;i<44;i++)g.tick(1/30)
    assert.ok(target.hp>0,source)
    assert.equal(enemy.hp,0)
    assert.equal(shielded.hp,shielded.max)
  }
})

test('protectors stay near the only visible threat and never redirect a named Attack',()=>{
  const {g,p,a,e}=setup(),other=g.heroes[6]
  Object.assign(e,{x:51,y:50,invulnerable:62})
  Object.assign(other,{x:54,y:50,hiddenUntil:62})
  assert.ok(sendSignal(g,'protect',p))
  assert.ok(signalTarget(g,a,g.call)===e)
  other.hiddenUntil=0
  assert.ok(signalTarget(g,a,g.call)===other)
  g.time++
  assert.ok(sendSignal(g,'auto',e))
  assert.ok(signalTarget(g,a,g.call)===e)
})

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

test('a late stun releases a Protect assignment only if an original reserve can arrive in time',()=>{
  const {g,p,a,b,c,d}=setup()
  Object.assign(d,d.spawn)
  assert.ok(sendSignal(g,'protect',p))
  const call=g.call
  g.time+=3.1
  trackCall(g)
  assert.equal(heroReply(g),undefined)
  // Still available before expiry, but too late to walk the last leg.
  b.stun=call.until-.1
  a.stun=b.stun
  assert.ok(arrivalAt(g,b,call,2.5)>call.until)
  trackCall(g)
  assert.deepEqual([...call.responders.keys()],[a,c])
  assert.ok(!call.arrivals.has(b)&&call.arrivals.get(c)<call.until)
  assert.ok(heroReply(g).text.includes(c.hero.name))
  // Recovering faster than the replacement does not take the seat back.
  b.stun=0
  b.x=p.x
  g.time++
  trackCall(g)
  assert.deepEqual([...call.responders.keys()],[a,c])
})

test('Attack rechecks a fleeing hero after the reply fades, retaining a helper already in range',()=>{
  const {g,a,b,c,d,e}=setup()
  g.settings.autoAttack=false
  Object.assign(c,{x:55,cd:[99,99,99],commonReady:99,gold:0})
  Object.assign(d,d.spawn)
  assert.ok(sendSignal(g,'auto',e))
  const call=g.call
  assert.deepEqual([...call.responders.keys()],[a,b])
  g.time=call.until-.4
  a.x=50
  e.x=55
  b.walkFrom=call.until+.2
  assert.ok(arrivalAt(g,a,e,g.attackReach(a))>call.until)
  g.bot=(u,dt)=>{if(u===c)Match.prototype.bot.call(g,u,dt)}
  g.tick(1/30)
  assert.deepEqual([...call.responders.keys()],[b,c])
  assert.equal(call.replyUntil,call.until)
  assert.equal(heroReply(g).text,b.hero.name+' in range · '+c.hero.name+' in range')
  assert.equal(c.attackAt,g.time)
  for(let i=0;i<10;i++)g.tick(1/30)
  assert.ok(e.hp<e.max&&g.time<call.until)
})

test('a lost speed bonus makes a delayed helper yield to a reachable reserve without recruiting new lives',()=>{
  const {g,p,a,b,c,d}=setup()
  b.sprintUntil=g.time+10
  assert.ok(sendSignal(g,'protect',p))
  const call=g.call
  c.x=p.x
  c.life++
  d.x=p.x+1
  g.time=call.until-.32
  assert.ok(arrivalAt(g,b,call,2.5)<call.until)
  b.sprintUntil=0
  assert.ok(arrivalAt(g,b,call,2.5)>call.until)
  trackCall(g)
  assert.deepEqual([...call.responders.keys()],[a,d])
  assert.equal(activeCall(g,c),null)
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
