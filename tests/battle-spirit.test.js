import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gainSpirit,heavyImpact,spiritReduction,spiritSpeed} from '../web/lian-po.js'
import {spiritBursts} from '../web/battle-spirit.js'
import {curveValue} from '../web/particle-frame.js'

const load=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
const high=load('battle-spirit-3'),low=load('battle-spirit-4')
const collect=(layer,t)=>{
  const events=[]
  spiritBursts(layer,t,(age,seed)=>events.push([age,seed]))
  return events
}

test('second hit and full Battle Spirit have independent activation times',()=>{
  const hero={spirit:90}
  const g={time:4}
  heavyImpact(g,hero,null,2)
  gainSpirit(hero,5,5)
  assert.equal(hero.heavyAt,4)
  assert.equal(hero.fullSpiritAt,undefined)
  assert.equal(spiritSpeed(hero),0)
  gainSpirit(hero,8,6)
  gainSpirit(hero,8,7)
  assert.equal(hero.fullSpiritAt,6)
  assert.equal(spiritSpeed(hero),.3)
  assert.equal(spiritReduction(hero),.2)
  hero.spirit-=10
  gainSpirit(hero,10,10)
  assert.equal(hero.fullSpiritAt,10)
  assert.equal(hero.heavyAt,4)
})

test('the Low gauntlet emitters omit sparks and fire but preserve both streaks',()=>{
  const sources=load('sources')
  const names=new Set(Object.values(load('105').nodes).map(n=>n.name))
  for(const n of ['01','02'])assert.ok(names.has('Bone  artillery'+n))
  for(const [i,layers] of low.entries()){
    assert.deepEqual(Object.keys(layers),['ci'])
    assert.deepEqual(layers.ci,high[i].ci)
    for(const tier of [3,4])assert.ok(sources['battle-spirit/LianPo_buff0'+(i+1)+'_LOD'+tier])
    for(const layer of Object.values(high[i]))assert.ok(sources[layer.file]?.key)
  }
  assert.equal(low[0].ci.period,.1)
  assert.equal(low[1].ci.period,.3)
})

test('the 16-cell fire sheet starts after the two-second delay and plays in reverse',()=>{
  for(const {fire} of high){
    assert.deepEqual(collect(fire,1.99),[])
    assert.equal(collect(fire,2.05).length,2)
    assert.equal(collect(fire,2.15).length,1)
    assert.equal(collect(fire,2.25).length,0)
    const cells=Array.from({length:16},(_,i)=>Math.floor((fire.start+curveValue(fire.frames,(i+.5)/16))%1*16))
    assert.deepEqual(cells,[15,14,13,12,11,10,9,8,7,6,5,4,3,2,1,0])
  }
})

test('rewinding or sampling a late match emits only the current lifetime window',()=>{
  for(const tier of high)for(const layer of Object.values(tier)){
    const first=collect(layer,2.062)
    const late=collect(layer,3600.062)
    assert.ok(late.length<=30)
    assert.ok(late.every(([age])=>age>=0&&age<=layer.life[1]))
    assert.deepEqual(collect(layer,2.062),first)
  }
})
