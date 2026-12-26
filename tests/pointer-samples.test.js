import test from 'node:test'
import assert from 'node:assert/strict'
import {earlierMoves,firstOutside,moveTime,roundedLift,tapSample} from '../web/pointer-samples.js'

test('only a lift within the rounding tolerance keeps the last aim',()=>{
  const up={type:'pointerup',clientX:80,clientY:30}
  assert.ok(roundedLift(up,79.5,30.5))
  assert.ok(!roundedLift(up,80.75,30))
  assert.ok(!roundedLift({...up,type:'pointermove'},79.9,30))
})

test('a tap uses the final real position at the button edge and the travel limit',()=>{
  const press={x:30.375,y:10}
  const up={type:'pointerup',clientX:41,clientY:10}
  assert.equal(tapSample({...up,clientX:30},press).x,press.x)
  const point=tapSample({...up,type:'pointermove',clientX:40.375},press)
  assert.equal(point.x,40.375)
  assert.equal(tapSample(up,press),point)
  assert.equal(tapSample({...up,clientX:41.125},press),null)
  assert.equal(tapSample({...up,type:'pointermove'},press),null)
  assert.equal(tapSample({...up,type:'pointermove',clientX:31,
    getCoalescedEvents(){return [up,this]}},press),null)
})

test('a bundled turn shares its oldest timestamp and its full path with the controls',()=>{
  const first={clientX:1,clientY:0,timeStamp:970}
  const turn={clientX:25,clientY:5,timeStamp:981}
  let reads=0
  const end={type:'pointermove',clientX:2,clientY:1,timeStamp:999,
    getCoalescedEvents(){reads++;return [first,turn,this]}}
  assert.equal(moveTime(end,1000),970)
  assert.equal(firstOutside(end,0,0,10),turn)
  const path=[]
  earlierMoves(end,e=>path.push(e))
  assert.deepEqual(path,[first,turn])
  assert.equal(reads,1)
})

test('an empty or stale path leaves the dispatched time intact',()=>{
  const event={type:'pointermove',timeStamp:995,clientX:2,clientY:3}
  assert.equal(moveTime(event,1000),995)
  for(const path of [[],[{timeStamp:750}],[{timeStamp:1200}],[{}]]){
    const e={...event,getCoalescedEvents:()=>[...path,event]}
    assert.equal(moveTime(e,1000),995)
  }
  const up={...event,type:'pointerup',getCoalescedEvents:()=>assert.fail('read a lift as a move')}
  assert.equal(moveTime(up,1000),995)
  assert.equal(firstOutside(up,0,0,10),null)
})
