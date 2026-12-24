import test from 'node:test'
import assert from 'node:assert/strict'
import {advanceTime,matchClock,secondsLeft,tickRate} from '../web/match-clock.js'

test('cheap simulation batches catch up on the second slow frame',()=>{
  for(const hz of [2,3]){
    const clock=matchClock()
    let ticks=0
    for(let frame=0;frame<10*hz;frame++){
      const {steps,remainder}=clock.advance(1/hz)
      assert.ok(steps<=tickRate)
      if(frame===1)assert.equal(steps,Math.floor(2*tickRate/hz)-8)
      assert.ok(remainder>=0&&remainder<1/tickRate)
      ticks+=steps
      clock.measured(steps,steps)
    }
    assert.equal(ticks,300)
  }
})

test('slow frames scale to the measured cost while fast frames and pauses reset the budget',()=>{
  const clock=matchClock()
  assert.equal(clock.advance(.5).steps,8)
  clock.measured(8,36)
  assert.equal(clock.advance(.5).steps,8)
  clock.measured(8,4)
  assert.equal(clock.advance(.01).steps,8)
  clock.measured(8,4)
  clock.pause()
  assert.equal(clock.advance(.5).steps,8)
  clock.measured(8,16)
  assert.equal(clock.advance(.5).steps,16)
  clock.measured(16,70)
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

test('consecutive long draws retain active time and contiguous input deadlines',()=>{
  for(const pattern of [[.75],[.58],[.33,.85],[.96,.24,.14],[.45,.75,.14],[1]]){
    const clock=matchClock()
    let now=0,ticks=0
    function render(seconds){
      now+=seconds*1000
      const {steps,remainder}=clock.advance(seconds)
      assert.ok(steps<=tickRate)
      assert.ok(remainder>=0&&remainder<1/tickRate)
      for(let i=steps-1;i>=0;i--){
        const deadline=clock.tickEnd(now,i)
        assert.ok(Math.abs(deadline-++ticks*1000/tickRate)<1e-6,pattern+' at '+now)
      }
      clock.measured(steps,steps*.5)
    }
    for(let i=0;i<60;i++)pattern.forEach(render)
    for(let i=0;i<3;i++)render(0)
    assert.equal(ticks,Math.floor(now*tickRate/1000+1e-8))
  }
})

test('an extended batch cannot carry old tick debt through a suspension',()=>{
  const clock=matchClock()
  assert.equal(clock.advance(.75).steps,8)
  clock.measured(8,0)
  assert.equal(clock.advance(80).steps,tickRate)
  assert.equal(clock.advance(0).steps,0)
})

test('regular combat ticks land on their exact grid and partial movement steps retain their offset',()=>{
  let time=0
  for(let i=1;i<=40*60*tickRate;i++){
    time=advanceTime(time,1/tickRate)
    assert.equal(time,i/tickRate)
  }
  assert.equal(advanceTime(.005,.012),.005+.012)
  for(const phase of [0,1,4,8,14,29]){
    for(const cd of [5,20,45,60,120]){
      const deadline=advanceTime(phase/tickRate,cd)
      for(let s=0;s<=cd;s++){
        const now=(s*tickRate+phase)/tickRate
        assert.equal(secondsLeft(deadline,now),cd-s)
        assert.equal(secondsLeft(deadline,now-1/tickRate),cd-s+1)
      }
    }
  }
})

test('a stall followed by 4 FPS catches up on the first affordable frame with continuous input time',()=>{
  for(const seconds of [.15,.2,.25,.26]){
    const clock=matchClock()
    let now=0,ticks=0
    for(const elapsed of [.96,seconds,seconds]){
      now+=elapsed*1000
      const {steps,remainder}=clock.advance(elapsed)
      for(let i=steps-1;i>=0;i--)
        assert.ok(Math.abs(clock.tickEnd(now,i)-++ticks*1000/tickRate)<1e-6)
      if(ticks===8)assert.equal(now,960)
      else assert.ok(Math.abs(now/1000-ticks/tickRate-remainder)<1e-8)
      clock.measured(steps,steps*.5)
    }
  }
  const busy=matchClock()
  assert.equal(busy.advance(.96).steps,8)
  busy.measured(8,40)
  assert.equal(busy.advance(.25).steps,8)
})

test('skill inputs commit complete ticks once, leaving fractional time for the draw',()=>{
  const clock=matchClock()
  const at=ticks=>clock.beforeCommand(ticks/tickRate)
  assert.equal(at(5.5),5)
  assert.equal(at(0),0)
  assert.equal(at(1),1)
  assert.equal(clock.advance(1.5/tickRate).steps,2)
  assert.equal(clock.advance(0).steps,0)
  assert.equal(at(16.5),16)
  assert.equal(clock.advance(.5/tickRate).steps,1)
})

test('a delayed cast can land inside pending time without draining later ticks',()=>{
  const clock=matchClock()
  assert.equal(clock.advance(.55).steps,8)
  assert.equal(clock.beforeCommand(-.35),0)
  assert.equal(clock.beforeCommand(-.15),4)
  assert.ok(Math.abs(clock.tickEnd(550,0)-400)<1e-6)
  assert.equal(clock.beforeCommand(-.15),0)
  assert.equal(clock.advance(.05).steps,6)
  assert.equal(clock.beforeCommand(30),30)
  assert.equal(clock.advance(0).steps,0)
})

test('interleaving ability presses with frames preserves all 1,800 ticks in a minute',()=>{
  for(const fps of [4,30,60,120]){
    const clock=matchClock()
    let ticks=0,through=0
    for(let i=1;i<=60*fps;i++){
      const end=i/fps
      if(i%3===1){
        const press=(i-.65)/fps
        ticks+=clock.beforeCommand(press-through)
        assert.equal(ticks,Math.floor(press*tickRate+1e-8))
        through=press
      }
      ticks+=clock.advance(end-through).steps
      assert.equal(ticks,Math.floor(end*tickRate+1e-8))
      through=end
    }
    assert.equal(ticks,1800)
  }
})

test('a command after two slow frames keeps the entire pending input timeline',()=>{
  for(const [draw,press] of [[27,18],[30,30],[26.5,17.75],[28,20.5]]){
    const clock=matchClock()
    const before=clock.advance(draw/tickRate).steps
    const through=(draw+press)*1000/tickRate
    const steps=clock.beforeCommand(press/tickRate)
    assert.equal(before+steps,Math.floor(draw+press))
    for(let i=0;i<steps;i++){
      const deadline=clock.tickEnd(through,steps-i-1)
      assert.ok(Math.abs(deadline-(before+i+1)*1000/tickRate)<1e-6)
    }
    assert.equal(clock.beforeCommand(0),0)
    assert.equal(clock.advance(0).steps,0)
    assert.equal(clock.advance((1-(draw+press)%1)/tickRate).steps,1)
  }
})

test('a command after a suspension discards stale steps like a resumed draw',()=>{
  const clock=matchClock()
  assert.equal(clock.advance(.95).steps,8)
  assert.equal(clock.beforeCommand(3.25),tickRate)
  assert.equal(clock.tickEnd(4200,0),4200)
  assert.equal(clock.advance(.5/tickRate).steps,0)
})

test('changing practice speed discards backlog and fractional credit from the previous time scale',()=>{
  const c=matchClock()
  c.advance(12.75/tickRate)
  c.measured(8,1)
  c.reset()
  assert.deepEqual(c.advance(0),{steps:0,remainder:0})
  assert.equal(c.beforeCommand(0),0)
  assert.equal(c.tickEnd(0,0),0)
  assert.equal(c.advance(14/tickRate).steps,8)
})
