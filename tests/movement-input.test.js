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
