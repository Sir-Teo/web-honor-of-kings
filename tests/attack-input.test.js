import test from 'node:test'
import assert from 'node:assert/strict'
import {attackInput} from '../web/attack-input.js'
import {matchClock} from '../web/match-clock.js'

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
    assert.deepEqual(input,{attackMode:null,attack:false,attackPressed:false})
  }
})
