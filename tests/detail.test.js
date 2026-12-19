import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const mesh=id=>JSON.parse(readFileSync('web/assets/'+id+'.json'))
for(const id of [537,538,'azure','crimson','lizard'])test(id+' detail mesh uses the battle skeleton and valid skin weights',()=>{
  const base=mesh(id),detail=mesh(id+'-detail')
  const indices=m=>m.parts.reduce((n,p)=>n+p.index.length,0)
  assert.ok(indices(detail)>indices(base))
  assert.deepEqual(detail.nodes,base.nodes)
  for(const p of detail.parts){
    const count=p.position.length/3
    assert.equal(p.uv.length,count*2)
    assert.equal(p.weights.length,count*4)
    assert.equal(p.joints.length,count*4)
    assert.equal(p.bind.length,p.bones.length)
    assert.ok(p.bones.every(k=>detail.nodes[k]))
    assert.ok(p.joints.every(j=>Number.isInteger(j)&&j>=0&&j<p.bones.length))
    assert.ok(p.index.every(i=>Number.isInteger(i)&&i>=0&&i<count))
    assert.ok(p.weights.every(w=>w>=0&&w<=1))
    for(let i=0;i<p.weights.length;i+=4){
      const sum=p.weights.slice(i,i+4).reduce((a,b)=>a+b,0)
      assert.ok(Math.abs(sum-1)<.001,'weight sum '+sum+' at vertex '+i/4)
    }
  }
})
