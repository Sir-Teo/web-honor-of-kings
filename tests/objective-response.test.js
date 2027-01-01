import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match,dist} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {activeCall,objectiveReply,sendSignal,signalTarget,trackCall} from '../web/signals.js'
import {approachLength} from '../web/ground-route.js'
import {arrivalAt} from '../web/travel-time.js'
import {phaseOf} from '../web/river-clock.js'
import {wouldReset} from '../web/jungle.js'

function setup(){
  const g=new Match(heroes[0]),b=g.bosses[0]
  const [,a,c,d,j,e]=g.heroes
  g.time=260
  b.hp=b.max
  for(const [i,u] of [j,a,c,d,e].entries())Object.assign(u,{x:b.x-i,y:b.y+1+i})
  return {g,b,a,c,d,j,e}
}

test('Objective calls skip unavailable teammates and protect an existing high ground defense',()=>{
  for(const mode of ['teleport','channel','recall','retreat','hp','mana','stun','moon','defense','fighting']){
    const {g,b,j,a,c,d}=setup()
    switch(mode){
      case 'teleport':j.teleport={v:g.bases[0]};break
      case 'channel':g.portal.channel={u:j};break
      case 'recall':j.recall=g.time+5;break
      case 'retreat':j.retreat=true;break
      case 'hp':j.hp=j.max*.1;break
      case 'mana':j.mana=0;break
      case 'stun':j.stun=g.time+7;break
      case 'moon':j.moonUntil=g.time+7;break
      case 'defense':g.defenders=new Map([[j,{life:j.life,order:{objective:g.bases[0]}}]]);break
      case 'fighting':Object.assign(j,{x:19,y:32,heroCombat:g.time});break
    }
    d.retreat=true
    assert.ok(sendSignal(g,'objective',b))
    assert.deepEqual([...g.call.responders.keys()].map(u=>u.hero.name),[a.hero.name,c.hero.name],mode)
    assert.equal(objectiveReply(g).text,'Assigned · '+a.hero.name+' + '+c.hero.name)
    assert.equal(g.teamMessages.length,1)
  }
})

test('A remote Smite responder can cross the river before spawn, with the lock and route charged to the deadline',()=>{
  for(const delay of [0,4]){
    const {g,b,j,a,c,d,e}=setup()
    g.time=225
    b.hp=0
    for(const h of [a,c,d,e])Object.assign(h,h.spawn)
    Object.assign(j,{x:47,y:68,stun:g.time+delay})
    assert.ok(dist(j,b)>34)
    assert.ok(approachLength(j,b,2.5)>dist(j,b)+4)
    assert.ok(sendSignal(g,'objective',b))
    if(delay){
      assert.equal(activeCall(g,j),null)
      assert.equal(objectiveReply(g).text,'No allies available')
      continue
    }
    assert.equal(activeCall(g,j),g.call)
    for(let i=0;i<445;i++){
      g.time+=1/30
      g.bot(j,1/30)
    }
    assert.ok(g.time<g.call.spawnAt&&dist(j,b)<=2.5)
    assert.equal(g.call.smite,j)
  }
})

test('The speed platform and short boosts cannot pay for a full rotation across the map',()=>{
  const {g,b,j,a,c,d}=setup()
  b.hp=0
  g.time=225
  for(const u of [a,c,d,j])Object.assign(u,u.spawn)
  j.sprintUntil=g.time+.4
  assert.ok(approachLength(j,b,2.5)<g.walkSpeed(j)*15)
  assert.ok(sendSignal(g,'objective',b))
  assert.equal(g.call.responders.size,0)
  assert.equal(objectiveReply(g).text,'No allies available')
  g.time+=3
  assert.equal(objectiveReply(g),undefined)
})

test('Objective helpers compare reachable attack positions around the bank and a short remaining lock',()=>{
  const {g,b,j,a,c,d}=setup()
  j.commonReady=g.time+30
  Object.assign(j,{x:48,y:29})
  Object.assign(d,{x:18,y:32})
  c.stun=g.time+5
  assert.ok(dist(j,b)<dist(d,b))
  assert.ok(sendSignal(g,'objective',b))
  assert.ok(g.call.responders.has(a)&&g.call.responders.has(d))
  assert.equal(g.call.smite,undefined)
})

test('A fresh golem call favors the first safe pull over a ranged attack across the bank',()=>{
  for(const mode of ['bank only','both','open']){
    const g=new Match(heroes[0]),b=g.camps[0],[,a,c,,j]=g.heroes
    g.wave=Infinity
    g.time=80
    g.golem(b,0)
    Object.assign(j,b.spawn)
    Object.assign(c,mode==='open'?{x:22,y:49}:{x:32.5,y:41})
    if(mode!=='bank only')Object.assign(a,{x:21,y:49})
    assert.ok(dist(c,b)<g.attackReach(c)&&dist(a,b)>g.attackReach(a))
    assert.equal(wouldReset(b,c),mode!=='open')
    assert.ok(sendSignal(g,'objective',b))
    const helper=g.call.guard
    assert.equal(helper,mode==='both'?a:c)
    // Isolate the helper's first hit, including its real walk and projectile.
    const bot=g.bot.bind(g)
    g.bot=(u,dt)=>{if(u===helper)bot(u,dt)}
    Object.assign(helper,{ranks:[0,0,0],nextShop:Infinity})
    while(g.time<86&&b.hp===b.max)g.tick(1/30)
    assert.equal(b.aggro,helper)
    assert.ok(b.hp<b.max&&!wouldReset(b,helper))
    // A reachable point within the golem's attack range is enough.
    // The bank detour ends before the helper reaches the golem itself.
    if(mode==='bank only'){
      assert.ok(g.time>81&&g.time<82&&dist(helper,b)>b.range)
      for(let i=0;i<14;i++)g.tick(1/30)
      assert.ok(!b.returning&&b.aggro===helper)
    }else assert.ok(g.time<81)
  }
})

test('Only a late opening pull costs a helper their place across the bank',()=>{
  for(const mode of ['fresh','engaged','smite']){
    const g=new Match(heroes[0]),b=g.camps[0],[,a,c,,j]=g.heroes
    g.time=80
    g.golem(b,0)
    Object.assign(j,b.spawn)
    Object.assign(c,{x:32,y:43})
    Object.assign(a,{x:21,y:49,recall:g.time+1})
    if(mode==='engaged')g.hurt(j,b,100)
    if(mode==='smite'){c.common='smite';j.common='flash';b.hp=1200}
    assert.ok(wouldReset(b,c)&&sendSignal(g,'objective',b))
    assert.ok(activeCall(g,c))
    g.time+=4
    a.recall=0
    trackCall(g)
    assert.equal(g.call.responders.has(c),mode!=='fresh')
    assert.equal(g.call.responders.has(a),mode==='fresh')
    if(mode==='smite'){
      g.bot(c,1/30)
      assert.equal(b.hp,0)
      assert.ok(c.commonReady>g.time)
    }
  }
})

test('The guard intercepts only a visible, vulnerable enemy near the objective and rejoins for the finish',()=>{
  for(const name of ['boss','sprite','falcon','golem']){
    const {g,b,j,a,c,d,e}=setup()
    const unit=name==='boss'?b:name==='golem'?g.camps[0]:g[name]
    c.recall=d.recall=g.time+2
    unit.hp=unit.max
    for(const [i,h] of [j,a,e].entries())Object.assign(h,{x:unit.x+i,y:unit.y})
    assert.ok(sendSignal(g,'objective',unit))
    const order=g.call
    assert.equal(order.guard,a)
    assert.equal(signalTarget(g,j,order),unit)
    assert.equal(signalTarget(g,a,order),e)
    e.hiddenUntil=g.time+1
    assert.equal(signalTarget(g,a,order),unit)
    e.hiddenUntil=0
    e.untargetableUntil=g.time+1
    assert.equal(signalTarget(g,a,order),unit)
    e.untargetableUntil=0
    e.x=unit.x+10
    assert.equal(signalTarget(g,a,order),unit)
    e.x=unit.x+1
    if(unit.sideObjective){
      unit.hp=1250
      assert.ok(unit.hp>unit.max*.2)
      assert.equal(signalTarget(g,a,order),unit)
      j.commonReady=g.time+3
      assert.equal(signalTarget(g,a,order),e)
    }
    unit.hp=unit.max*.19
    assert.equal(signalTarget(g,a,order),unit)
  }
})

test('A guard contests an advertised spawn without reading monster health through fog',()=>{
  const {g,b,a,j,e}=setup()
  g.time=230
  b.hp=0
  assert.ok(sendSignal(g,'objective',b))
  assert.equal(g.call.guard,a)
  assert.equal(signalTarget(g,a,g.call),e)
  assert.equal(signalTarget(g,j,g.call),null)
  e.hiddenUntil=234
  assert.equal(signalTarget(g,a,g.call),null)
})

test('Losing helpers fills only vacant slots, preserves chat and never reassigns a revived hero',()=>{
  const {g,b,a,j,c,d}=setup()
  assert.ok(sendSignal(g,'objective',b))
  const call=g.call,last=g.teamMessages.at(-1),until=call.until
  assert.equal(call.guard,a)
  j.life++
  trackCall(g)
  assert.equal(call.smite,undefined)
  assert.ok(call.responders.has(a)&&call.responders.has(c))
  assert.equal(call.guard,c)
  assert.match(objectiveReply(g).text,/Assigned/)
  a.retreat=true
  trackCall(g)
  assert.ok(call.responders.has(c)&&call.responders.has(d))
  assert.equal(activeCall(g,j),null)
  assert.equal(call.guard,d)
  d.recall=g.time+4
  trackCall(g)
  assert.equal(call.guard,undefined)
  assert.equal(call.responders.size,1)
  assert.equal(call.until,until)
  assert.equal(g.teamMessages.at(-1),last)
  assert.equal(g.teamMessages.length,2)
  assert.equal(sendSignal(g,'retreat',b),false)
  b.life++
  c.retreat=true
  trackCall(g)
  assert.equal(objectiveReply(g),undefined)
  assert.equal(activeCall(g,c),null)
})

test('A new lock only costs a responder their seat if the remaining walk misses the call',()=>{
  for(const lock of ['stun','moonUntil','shotReady','walkFrom','beam']){
    const {g,b,j,a,c,d}=setup()
    Object.assign(a,{x:45,y:42})
    c.recall=d.recall=g.time+1
    assert.ok(sendSignal(g,'objective',b))
    const call=g.call
    assert.equal(call.guard,a)
    g.time+=3
    c.recall=d.recall=0
    a.heroCombat=g.time
    a[lock]=g.time+.2
    const eta=()=>arrivalAt(g,a,call,g.attackReach(a))
    assert.ok(eta()<call.until)
    trackCall(g)
    assert.equal(call.guard,a,'keep a reachable commitment over closer reserves')
    a[lock]=g.time+1.5
    assert.ok(a[lock]<call.until&&eta()>call.until)
    trackCall(g)
    assert.equal(activeCall(g,a),null,lock)
    assert.equal(call.guard,c,lock)
    assert.equal(call.smite,j)
    assert.equal(call.responders.size,2)
    a[lock]=0
    c.retreat=true
    trackCall(g)
    assert.equal(call.guard,d,'a released helper cannot inherit their old call')
  }
})

test('A diverging route loses a seat even without a new lock or visible monster',()=>{
  const {g,b,a,c,d,j}=setup()
  g.time=230
  b.hp=0
  assert.ok(sendSignal(g,'objective',b))
  const call=g.call
  assert.equal(call.guard,a)
  Object.assign(a,a.spawn)
  g.time=239
  assert.ok(arrivalAt(g,a,call,2.5)>call.until)
  trackCall(g)
  assert.equal(activeCall(g,a),null)
  assert.equal(call.guard,c)
  assert.equal(call.smite,j)
  assert.equal(activeCall(g,d),null)
})

test('A live defensive post or a travel channel releases a seat immediately',()=>{
  for(const reason of ['defense','teleport','portal']){
    const {g,b,j,a,c}=setup()
    assert.ok(sendSignal(g,'objective',b))
    const call=g.call,post={life:j.life-1,order:{objective:g.bases[0]}}
    g.defenders=new Map([[j,post]])
    trackCall(g)
    assert.equal(call.smite,j,'a stale assignment does not override the order')
    if(reason==='defense')post.life=j.life
    if(reason==='teleport')j.teleport={v:g.bases[0]}
    if(reason==='portal')g.portal.channel={u:j}
    trackCall(g)
    assert.equal(activeCall(g,j),null,reason)
    assert.equal(call.smite,undefined)
    assert.equal(call.guard,c)
    assert.equal(activeCall(g,a),call)
  }
})

test('A responder can still contribute by covering a visible enemy or casting Smite in place',()=>{
  for(const mode of ['guard','hidden','smite','silenced']){
    const {g,b,a,c,j,e}=setup()
    assert.ok(sendSignal(g,'objective',b))
    const call=g.call
    g.time=call.until-.3
    const guard=mode==='guard'||mode==='hidden',u=guard?a:j
    if(guard){
      Object.assign(a,{x:b.x-10,y:b.y})
      Object.assign(e,{x:b.x-8,y:b.y})
      if(mode==='hidden')e.hiddenUntil=call.until
    }else{
      Object.assign(j,{x:37,y:24,shotReady:g.time+1})
      if(mode==='silenced')j.silence=call.until
    }
    assert.ok(arrivalAt(g,u,call,g.attackReach(u))>call.until)
    trackCall(g)
    const keep=mode==='guard'||mode==='smite'
    assert.equal(call.responders.has(u),keep,mode)
    assert.equal(call.responders.has(c),!keep,mode)
  }
})

test('A helper who would arrive just after the public departure gives way before the radio expires',()=>{
  const {g,b,a,c,d}=setup()
  const end=phaseOf(b).until
  g.time=end-4
  Object.assign(a,{x:45,y:42})
  c.recall=d.recall=g.time+.1
  assert.ok(sendSignal(g,'objective',b))
  const call=g.call
  assert.equal(call.guard,a)
  g.time+=.1
  c.recall=d.recall=0
  a.stun=g.time+1
  const at=arrivalAt(g,a,call,g.attackReach(a))
  assert.ok(end<at&&at<call.until)
  trackCall(g)
  assert.equal(call.guard,c)
  assert.equal(call.until,end+3)
})
