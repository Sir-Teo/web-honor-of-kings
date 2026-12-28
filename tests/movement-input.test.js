import test from 'node:test'
import assert from 'node:assert/strict'
import {movementInput} from '../web/movement-input.js'
import {matchClock} from '../web/match-clock.js'

const right={x:1,y:0},up={x:0,y:-1},stop={x:0,y:0}
const match=()=>({player:{life:1},input:{order:null}})

function path(frames){
  const motion=movementInput(match()),clock=matchClock()
  const events=[[49,right],[186,up],[254,stop],[370,right],[376,stop],[502,up],[755,stop]]
  let physical=stop,previous=0,result=''
  for(const now of frames){
    while(events.length&&events[0][0]<=now){
      const [at,direction]=events.shift()
      physical=direction
      motion.record(at,direction,direction===stop)
    }
    const {steps}=clock.advance((now-previous)/1000)
    for(let i=0;i<steps;i++){
      const d=motion.sample(clock.tickEnd(now,steps-i-1),physical)
      result+=d.x?'R':d.y?'U':'.'
    }
    previous=now
  }
  return result
}

test('the same turns, stops and brief nudge follow the same path across frame rates',()=>{
  const expected='.RRRRUU....R...UUUUUUU........'
  for(const fps of [5,15,24,30,60,90,120,144]){
    assert.equal(path(Array.from({length:fps},(_,i)=>(i+1)*1000/fps)),expected,fps+' Hz')
  }
  assert.equal(path([10,14,566,581,599,780,935,1000]),expected)
  assert.equal(path([1000,1000,1000,1000]),expected)
})

test('new orders, new lives and cancellation discard unprocessed movement',()=>{
  for(const cancel of ['order','life','clear']){
    const game=match(),motion=movementInput(game)
    motion.record(1,right)
    motion.record(4,stop,true)
    if(cancel==='order')game.input.order={goal:{x:2,y:1}}
    if(cancel==='life')game.player.life++
    if(cancel==='clear')motion.clear()
    assert.equal(motion.sample(33,stop),stop)
  }
})

test('a long suspension skips old taps while retaining a hold across the skipped interval',()=>{
  const motion=movementInput(match())
  motion.record(1,right)
  motion.record(12,stop,true)
  assert.equal(motion.sample(2500,stop),stop)
  motion.record(2600,right)
  motion.record(5095,stop,true)
  assert.equal(motion.sample(5050,stop),right)
  assert.equal(motion.sample(5100,stop),stop)
})

test('a final drag adjustment before release does not add a step',()=>{
  const motion=movementInput(match())
  motion.record(1,right)
  assert.equal(motion.sample(33,right),right)
  motion.record(42,up)
  motion.record(45,stop,true)
  assert.equal(motion.sample(66,stop),stop)
})

test('a full lift lets a second flick land once during the same tick',()=>{
  const motion=movementInput(match())
  motion.record(1,right,false,0)
  motion.record(40,stop,true)
  motion.record(44,up,false,0)
  motion.record(49,stop,true)
  assert.deepEqual([33,66,99].map(t=>motion.sample(t,stop)),[right,up,stop])
})

test('only a new direction can replace a completed flick before the next tick',()=>{
  for(const [next,lift,expected] of [[stop,false,right],[stop,true,right],[up,true,up]]){
    const motion=movementInput(match())
    motion.record(1,right,false,0)
    motion.record(11,stop,true)
    motion.record(23,next,false,0)
    if(lift)motion.record(30,stop,true)
    assert.deepEqual([33,66].map(t=>motion.sample(t,stop)),[expected,stop])
  }
})

test('releasing only one direction during a hold cannot add a step',()=>{
  const motion=movementInput(match())
  const diagonal={x:1,y:-1}
  motion.record(1,diagonal)
  motion.sample(33,diagonal)
  motion.record(40,up,true)
  motion.record(49,stop,true)
  assert.equal(motion.sample(66,stop),stop)
})

test('high-rate joystick samples keep one heading per tick without dropping a short release',()=>{
  const motion=movementInput(match())
  const origin=345.5
  // A long dispatch can exceed the queue capacity before its first draw.
  for(let n=1;n<=900;n++){
    const ms=n/10
    motion.record(origin+ms,ms<34?right:ms<67?up:right,false,origin)
  }
  motion.record(origin+105,stop,true)
  const step=n=>motion.sample(origin+n*1000/30,stop)
  assert.deepEqual([step(1),step(2),step(3),step(4)],[right,up,right,stop])
  motion.record(origin+135,up,false,origin)
  motion.record(origin+137,right,false,origin)
  motion.record(origin+140,stop,true)
  assert.equal(step(5),right)
  assert.equal(step(6),stop)
})

test('a turn just after a tick cannot replace a sample on the tick boundary',()=>{
  const motion=movementInput(match())
  const ms=1000/30
  motion.record(1,right,false,0)
  motion.record(ms,up,false,0)
  motion.record(ms+.001,right,false,0)
  assert.equal(motion.sample(ms,right),up)
  assert.equal(motion.sample(2*ms,right),right)
})

test('previewing a pending flick never spends the step or carries it into a new command',()=>{
  const game=match(),motion=movementInput(game)
  motion.record(2,right)
  motion.record(6,stop,true)
  assert.equal(motion.flick(33),right)
  assert.equal(motion.flick(33),right)
  motion.record(12,up)
  motion.record(15,stop,true)
  assert.equal(motion.flick(33),up)
  assert.equal(motion.sample(33,stop),up)
  assert.equal(motion.flick(66),undefined)
  motion.record(41,right)
  assert.equal(motion.sample(66,right),right)
  motion.record(70,stop,true)
  assert.equal(motion.flick(99),undefined)
  assert.equal(motion.sample(99,stop),stop)
  motion.record(102,right)
  motion.record(110,stop,true)
  game.input.order={goal:{x:9,y:12}}
  assert.equal(motion.flick(132),undefined)
  assert.equal(motion.sample(132,stop),stop)
})

test('a queued cast can distinguish the sampled flick from a sustained hold in a catch-up frame',()=>{
  const game=match(),motion=movementInput(game)
  motion.record(2,right)
  motion.record(6,stop,true)
  motion.record(52,right)
  assert.equal(motion.sample(33,right),right)
  assert.equal(game.input.sampledFlick,true)
  assert.equal(motion.sample(66,right),right)
  assert.equal(game.input.sampledFlick,false)
  motion.record(74,stop,true)
  motion.record(76,up)
  motion.record(78,stop,true)
  game.input.flick=motion.flick(99)
  assert.equal(game.input.flick,up)
  motion.clear()
  assert.equal(game.input.flick,undefined)
})
