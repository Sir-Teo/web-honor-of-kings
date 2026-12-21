import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {approachDuration,vaultReach} from '../web/wukong.js'
import {trailSamples} from '../web/vault-particles.js'

const {particles:{smoke}}=JSON.parse(readFileSync(new URL('../web/assets/wukong.json',import.meta.url)))
function sample(time,distance=vaultReach,reduced=false){
  const puffs=[]
  trailSamples(smoke,time,distance,reduced,(x,tile,frame,angle)=>puffs.push({x,tile,frame,angle}))
  return puffs
}

test('vault smoke stops emitting at interception and keeps the same ages while fading',()=>{
  assert.deepEqual(sample(0),[])
  assert.equal(sample(approachDuration/2).length,3)
  const full=sample(approachDuration)
  assert.deepEqual(full.map(p=>p.x),[1,2,3,4,5,6])
  assert.deepEqual(sample(approachDuration,2.65),full.slice(0,2))
  assert.deepEqual(sample(approachDuration,6,true),full.filter((_,i)=>i%2===0))
  assert.deepEqual(sample(approachDuration+.41),[])
  assert.deepEqual(sample(approachDuration),full)
})

test('one puff advances through four atlas tiles in order even across skipped frames',()=>{
  const tiles=new Set()
  let alpha=1
  for(let frame=0;frame<=48;frame++){
    const [puff]=sample(approachDuration/vaultReach+frame/120,1)
    if(!puff)break
    assert.ok(puff.frame.alpha<alpha)
    alpha=puff.frame.alpha
    tiles.add(puff.tile)
  }
  assert.deepEqual([...tiles],[0,1,2,3])
})
