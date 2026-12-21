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
