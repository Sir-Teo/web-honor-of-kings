import test from 'node:test'
import assert from 'node:assert/strict'
import {attackInput,cancelAttack} from '../web/attack-input.js'
import {matchClock} from '../web/match-clock.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'

function scene(delay=0){
  const g=new Match(heroes.find(h=>h.id===169),{autoAttack:false,target:'near',portraits:true})
  const {input,player}=g,attack=attackInput(input)
  g.wave=Infinity
  g.bot=g.defend=()=>{}
  Object.assign(player,{x:50,y:50,next:delay})
  const hero=Object.assign(g.heroes[5],{x:54,y:50})
  const near=Object.assign(g.heroes[6],{x:52,y:50})
  const minion=g.add(1,'minion',{x:51,y:50},4000,10,2)
  let keys=null
  function press(mode,hold=false){
    if(mode==='hero')keys=mode
    else attack.pointers.set(1,{mode})
    attack.record(4,keys,mode,null,null,1)
    if(!hold){
      keys=null
      attack.pointers.delete(1)
      attack.record(9,null)
    }
  }
  function step(){
    const action=attack.sample((g.time+1/30)*1000,attack.current(keys),input)
    g.tick(1/30,input.attackPressed?action.direct:null)
  }
  return {g,player,hero,near,minion,press,step}
}

test('a new destination beats an earlier tap in the same tick without suppressing holds or fresh presses',()=>{
  for(const mode of ['basic','hero','tower','minion']){
    const input={order:{goal:{x:23,y:13}}},attack=attackInput(input)
    attack.record(4,mode,mode)
    attack.record(5,null)
    input.order={goal:{x:4,y:17}}
    attack.sample(33,null,input)
    assert.ok(!input.attack&&!input.attackPressed)
    attack.record(36,mode,mode)
    input.order={target:{life:1}}
    attack.sample(66,mode,input)
    assert.ok(input.attack&&!input.attackPressed)
    assert.equal(input.attackMode,mode)
    attack.record(72,null)
    attack.record(85,mode,mode)
    attack.record(86,null)
    attack.sample(100,null,input)
    assert.ok(input.attackPressed)
    assert.equal(input.attackMode,mode)
  }
})

test('an earlier direct press never supersedes a newer portrait reservation',()=>{
  const target={life:1},lock={target,life:1}
  const input={lock},attack=attackInput(input)
  attack.record(2,null,'basic',null,target,1,{target,life:1,lock})
  input.lock={target:{life:2},life:2}
  const queued=input.bufferedAttack={lock:input.lock,target:input.lock.target}
  attack.sample(33,null,input)
  assert.equal(input.attack,false)
  assert.equal(input.attackPressed,false)
  assert.equal(input.bufferedAttack,queued)
})

test('an earlier released attack cannot take a newer portrait strike in the same tick',()=>{
  for(const mode of ['minion','tower','basic'])for(const delay of [0,.15]){
    const {g,player,hero,press,step}=scene(delay)
    press(mode)
    assert.ok(g.tapPortrait(hero))
    const queued=g.input.bufferedAttack
    step()
    if(delay)assert.equal(g.input.bufferedAttack,queued,mode)
    for(let i=0;i<5;i++)step()
    assert.equal(player.lastStrike?.target,hero,mode)
  }
})

test('a locked tap cannot transfer to another enemy during its tick, but a hold can on the next',()=>{
  for(const mode of ['basic','hero'])for(const hold of [false,true]){
    const {g,player,hero,near,minion,press,step}=scene()
    assert.ok(g.lockHero(hero))
    press(mode,hold)
    g.later(null,.01,()=>{hero.hiddenUntil=1})
    step()
    assert.ok(!player.lastStrike&&!g.input.bufferedAttack)
    assert.equal(g.pursuitHint?.text,'Target lost · Attack canceled')
    step()
    if(hold)assert.equal(player.lastStrike?.target,mode==='hero'?near:minion)
    else assert.ok(!player.lastStrike)
  }
})

test('a tap released before its first tick reports a target lost later in that tick',()=>{
  for(const hold of [true,false]){
    const {g,hero,press,step}=scene(.15)
    g.bot=u=>{if(u===hero)hero.hiddenUntil=1}
    assert.ok(g.lockHero(hero))
    press('basic',hold)
    step()
    assert.equal(g.input.bufferedAttack,null)
    assert.equal(g.pursuitHint?.text,hold?undefined:'Target lost · Attack canceled')
  }
})

test('tapping a selected portrait to unlock silently cancels an unsampled attack',()=>{
  const {g,player,hero,press,step}=scene()
  assert.ok(g.lockHero(hero))
  press('basic')
  g.tapPortrait(hero)
  step()
  assert.ok(!g.input.lock&&!g.input.bufferedAttack&&!player.lastStrike)
  assert.ok(!g.pursuitHint)
})

test('unlocked attacks and filters outside the saved lock still select their usual targets',()=>{
  for(const mode of ['basic','hero','minion']){
    const {g,player,hero,near,minion,press,step}=scene()
    if(mode==='hero')assert.ok(g.lockTarget(minion))
    if(mode==='minion')assert.ok(g.tapPortrait(hero))
    press(mode)
    step()
    assert.equal(player.lastStrike?.target,mode==='hero'?near:minion,mode)
  }
})

test('attack taps and releases keep their ticks through a multi-frame backlog',()=>{
  const clock=matchClock(),attack=attackInput(),input={}
  attack.record(30,'basic','basic')
  attack.record(310,'minion','minion')
  attack.record(317,'basic')
  attack.record(390,null)
  attack.record(425,'tower','tower')
  attack.record(441,null)
  const presses=[],modes=[]
  for(const elapsed of [.5,0]){
    const {steps}=clock.advance(elapsed)
    for(let i=0;i<steps;i++){
      attack.sample(clock.tickEnd(500,steps-i-1),null,input)
      modes.push(input.attackMode)
      if(input.attackPressed)presses.push(modes.length)
      assert.equal(input.attack,!!input.attackMode)
    }
  }
  assert.deepEqual(modes,[...Array(9).fill('basic'),'minion','basic',null,'tower',null,null])
  assert.deepEqual(presses,[1,10,13])
})

test('overlapping presses keep the selected filter, target and finger through a late draw',()=>{
  const attack=attackInput(),input={},aux={mode:'minion',slide:true},basic={mode:'basic'},target={life:7}
  attack.pointers.set(1,aux)
  attack.record(5,null,'minion',[4,8],target,1)
  attack.pointers.set(2,basic)
  attack.record(14,null,'basic',[1,0],{life:2},2)
  attack.pointers.delete(1)
  attack.record(44,null)
  const tap=attack.sample(33,attack.current(null),input)
  assert.equal(input.attackMode,'minion')
  assert.equal(input.attackPressed,true)
  assert.equal(tap.owner,aux)
  assert.equal(tap.target,target)
  assert.equal(tap.life,7)
  assert.deepEqual(tap.aim,[4,8])
  tap.owner.buffer=input.bufferedAttack={target}
  attack.sample(66,attack.current(null),input)
  assert.equal(input.attackMode,'basic')
  assert.equal(input.attackPressed,false)
  cancelAttack(basic,input)
  assert.equal(input.bufferedAttack.target,target)
  cancelAttack(aux,input)
  assert.equal(input.bufferedAttack,null)
})

test('lifting Last Hit or Tower before the next tick preserves its tap unless interrupted',()=>{
  for(const mode of ['minion','tower'])for(const interrupted of [false,true]){
    const attack=attackInput(),input={},aux={mode,slide:true},basic={mode:'basic'}
    attack.pointers.set(1,aux)
    attack.record(5,null,mode,null,null,1)
    attack.pointers.set(2,basic)
    attack.record(14,null,'basic',null,null,2)
    if(interrupted)cancelAttack(aux,input)
    attack.pointers.delete(1)
    attack.record(24,null)
    const tap=attack.sample(33,attack.current(null),input)
    assert.equal(input.attackMode,interrupted?'basic':mode)
    assert.ok(input.attackPressed)
    assert.equal(tap.owner,interrupted?basic:aux)
    attack.sample(66,attack.current(null),input)
    assert.equal(input.attackMode,'basic')
    assert.equal(input.attackPressed,false)
  }
})

test('Basic cannot repeat an older filtered press and wins after the filter is released',()=>{
  const attack=attackInput(),input={}
  attack.record(2,'hero','hero')
  attack.record(8,'hero','basic')
  attack.sample(33,'hero',input)
  assert.equal(input.attackMode,'hero')
  assert.equal(input.attackPressed,true)
  attack.record(45,'hero','basic')
  attack.sample(66,'hero',input)
  assert.equal(input.attackMode,'hero')
  assert.equal(input.attackPressed,false)
  attack.record(70,'hero','basic')
  attack.record(76,'basic')
  attack.sample(99,'basic',input)
  assert.equal(input.attackMode,'basic')
  assert.equal(input.attackPressed,false)
  attack.record(105,'tower','tower')
  attack.record(110,null)
  attack.record(115,'basic','basic')
  attack.sample(132,'basic',input)
  assert.equal(input.attackMode,'basic')
  assert.equal(input.attackPressed,true)
})

test('sliding keeps each filter on its own tick through a delayed frame',()=>{
  const attack=attackInput(),input={},thumb={mode:'basic',slide:true}
  attack.pointers.set(5,thumb)
  attack.record(5,null,'basic',null,null,5)
  thumb.mode='minion'
  attack.record(75,null,'minion',null,null,5)
  thumb.mode='tower'
  attack.record(150,null,'tower',null,null,5)
  thumb.mode='basic'
  attack.record(205,null,'basic',null,null,5)
  attack.pointers.delete(5)
  attack.record(215,null)
  for(const [i,mode] of ['basic','basic','minion','minion','tower','tower','basic',null].entries()){
    const action=attack.sample((i+1)*1000/30,null,input)
    assert.equal(input.attackMode,mode)
    assert.equal(input.attackPressed,[0,2,4,6].includes(i))
    if(input.attackPressed)assert.equal(action.owner,thumb)
  }
})

test('sliding onto Tower takes priority over a second held filter until release or cancellation',()=>{
  for(const cancel of [false,true]){
    const attack=attackInput(),input={},thumb={mode:'basic',slide:true}
    attack.pointers.set(1,thumb)
    attack.record(5,null,'basic',null,null,1)
    attack.pointers.set(2,{mode:'minion',slide:true})
    attack.record(40,null,'minion',null,null,2)
    thumb.mode='tower'
    attack.record(75,null,'tower',null,null,1)
    assert.equal(attack.current(null),'tower')
    // Deliver the first three ticks together. The slide must not change
    // which filter was held before the thumb reached Tower.
    for(const [i,mode] of ['basic','minion','tower'].entries()){
      const tap=attack.sample((i+1)*1000/30,attack.current(null),input)
      assert.equal(input.attackMode,mode)
      if(mode==='tower')assert.equal(tap.owner,thumb)
    }
    attack.sample(133,attack.current(null),input)
    assert.equal(input.attackMode,'tower')
    assert.equal(input.attackPressed,false)
    if(cancel)cancelAttack(thumb,input)
    attack.pointers.delete(1)
    attack.record(140,null)
    attack.sample(166,attack.current(null),input)
    assert.equal(input.attackMode,'minion')
    assert.equal(input.attackPressed,false)
  }
})

test('canceling a slide drops its queued changes without clearing a second finger',()=>{
  const attack=attackInput(),thumb={mode:'tower',slide:true},input={}
  attack.pointers.set(1,{mode:'basic'})
  attack.record(1,null,'basic',null,null,1)
  attack.pointers.set(2,thumb)
  attack.record(40,null,'tower',null,null,2)
  thumb.mode='minion'
  attack.record(80,null,'minion',null,null,2)
  cancelAttack(thumb,input)
  attack.pointers.delete(2)
  attack.record(120,null)
  for(const tick of [1,2,3,4]){
    attack.sample(tick*1000/30,attack.current(null),input)
    assert.equal(input.attackMode,'basic')
    assert.equal(input.attackPressed,tick===1)
  }
})

test('high-frequency cursor moves keep the press, the last point per tick and the release',()=>{
  const attack=attackInput(),input={},target={life:4}
  attack.record(2,'basic','basic',[1,0],target)
  // More events than the queue capacity in each of the first three ticks.
  for(let i=1;i<=900;i++)attack.move(2+i/10,[i,0],0)
  attack.record(104,null)
  const tap=attack.sample(1000/30,null,input)
  assert.equal(input.attackPressed,true)
  assert.equal(tap.target,target)
  assert.equal(tap.life,4)
  assert.deepEqual(tap.aim,[1,0])
  assert.deepEqual(attack.sample(2000/30,null,input).aim,[646,0])
  assert.equal(input.attackPressed,false)
  assert.deepEqual(attack.sample(100,null,input).aim,[900,0])
  attack.sample(4000/30,null,input)
  assert.equal(input.attack,false)
})

test('stop and suspension discard past attacks without queuing another swing',()=>{
  for(const stop of [true,false]){
    const attack=attackInput(),input={}
    attack.record(5,'hero','hero')
    attack.record(12,null)
    if(stop)attack.clear()
    attack.sample(stop?33:2500,null,input)
    assert.deepEqual(input,{attackMode:null,attack:false,attackPressed:false,tapReleased:false})
  }
})

test('canceling one finger preserves the other hold during delayed frames',()=>{
  const attack=attackInput(),input={}
  attack.pointers.set(1,{mode:'basic'})
  attack.record(2,null,'basic',null,null,1)
  const minion={mode:'minion'}
  attack.pointers.set(2,minion)
  attack.record(36,null,'minion',null,null,2)
  assert.equal(attack.current(null),'minion')
  cancelAttack(minion,input)
  attack.pointers.delete(2)
  attack.record(80,null)
  const current=attack.current(null)
  assert.equal(current,'basic')
  for(const deadline of [33,66,99]){
    attack.sample(deadline,current,input)
    assert.equal(input.attackMode,'basic')
    assert.equal(input.attackPressed,deadline===33)
  }
})

test('reusing a canceled pointer ID keeps the completed tap and keyboard hold',()=>{
  const attack=attackInput(),input={}
  attack.pointers.set(1,{mode:'minion'})
  attack.record(2,'hero','minion',null,null,1)
  attack.pointers.delete(1)
  attack.record(4,'hero')
  const tower={mode:'tower'}
  attack.pointers.set(1,tower)
  attack.record(6,'hero','tower',null,null,1)
  cancelAttack(tower,input)
  attack.pointers.delete(1)
  attack.record(80,'hero')
  attack.sample(33,'hero',input)
  assert.equal(input.attackMode,'minion')
  assert.equal(input.attackPressed,true)
  attack.sample(66,'hero',input)
  assert.equal(input.attackMode,'hero')
  assert.equal(input.attackPressed,false)
})

test('interrupted presses can only cancel their own reserved attack',()=>{
  const buffer={mode:'basic'},input={bufferedAttack:buffer}
  cancelAttack({buffer:{...buffer}},input)
  assert.equal(input.bufferedAttack,buffer)
  cancelAttack({buffer},input)
  assert.equal(input.bufferedAttack,null)
})

test('Shadow drops older tap edges without erasing held aim or a new press in the same tick',()=>{
  for(const hold of [true,false]){
    const input={},attack=attackInput(input)
    const aim=[340,201]
    attack.record(4,'basic','basic',aim)
    if(!hold)attack.record(7,null)
    attack.discardTaps()
    const action=attack.sample(33,hold?'basic':null,input)
    assert.equal(input.attack,hold)
    assert.equal(input.attackPressed,false)
    if(hold)assert.equal(action.aim,aim)
    attack.record(41,'basic','basic')
    attack.record(44,null)
    attack.discardTaps()
    attack.record(50,'minion','minion')
    attack.record(51,null)
    attack.sample(66,null,input)
    assert.equal(input.attackPressed,true)
    assert.equal(input.attackMode,'minion')
  }
})
