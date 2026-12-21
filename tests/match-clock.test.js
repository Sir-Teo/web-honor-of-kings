import test from 'node:test'
import assert from 'node:assert/strict'
import {matchClock,tickRate} from '../web/match-clock.js'

test('cheap simulation batches keep up when rendering drops to two or three FPS',()=>{
  for(const hz of [2,3]){
    const clock=matchClock()
    let ticks=0
    for(let frame=0;frame<10*hz;frame++){
      const {steps,remainder}=clock.advance(1/hz)
      assert.ok(steps<=16)
      assert.ok(remainder>=0&&remainder<1/tickRate)
      ticks+=steps
      clock.measured(steps,steps)
    }
    assert.equal(ticks,300)
  }
})

test('expensive simulation, fast frames and pausing all disable extended batches',()=>{
  const clock=matchClock()
  assert.equal(clock.advance(.5).steps,8)
  clock.measured(8,24)
  assert.equal(clock.advance(.5).steps,8)
  clock.measured(8,4)
  assert.equal(clock.advance(.01).steps,8)
  clock.measured(8,4)
  clock.pause()
  assert.equal(clock.advance(.5).steps,8)
  clock.measured(8,4)
  assert.equal(clock.advance(.5).steps,16)
  clock.measured(16,40)
  assert.equal(clock.advance(.5).steps,8)
})

test('active time advances at one second per second across refresh rates and short stalls',()=>{
  for(const hz of [5,15,30,60,90,120,144]){
    const clock=matchClock()
    let ticks=0
    for(let i=0;i<hz*10;i++){
      const {steps,remainder}=clock.advance(1/hz)
      ticks+=steps
      assert.ok(remainder>=0&&remainder<1/tickRate)
    }
    assert.equal(ticks,300)
  }
  const clock=matchClock()
  const frames=[.55,.05,.05,.05,.05,.05,.05,.05,.05,.05].map(s=>clock.advance(s))
  assert.equal(frames[0].steps,8)
  assert.ok(frames.every(f=>f.steps<=8&&f.remainder<1/tickRate))
  assert.equal(frames.reduce((n,f)=>n+f.steps,0),30)
})
test('suspension is bounded and pausing discards pending steps without losing the subframe',()=>{
  const c=matchClock()
  assert.equal(c.advance(80).steps,8)
  assert.equal(c.advance(0).steps,8)
  assert.equal(c.advance(0).steps,8)
  assert.equal(c.advance(0).steps,6)
  assert.equal(c.advance(-.5).steps,0)
  assert.equal(c.advance(.55).steps,8)
  c.pause()
  assert.equal(c.advance(0).steps,0)
  assert.equal(c.advance(1/60).steps,1)
})
