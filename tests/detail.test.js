import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {instantiate,animate} from '../web/models.js'
import * as T from '../web/lib/three.module.min.js'

const mesh=id=>JSON.parse(readFileSync('web/assets/'+id+'.json'))
for(const id of [167,537,538,'azure','crimson','lizard','sprite','falcon'])test(id+' alternate mesh uses the battle skeleton and valid skin weights',()=>{
  const base=mesh(id),detail=mesh(id+(id===167?'-low':'-detail'))
  const indices=m=>m.parts.reduce((n,p)=>n+p.index.length,0)
  if(id===167){
    assert.equal(indices(detail),797*3)
    assert.equal(indices(base),2978*3)
    const original=base.parts[0],small=detail.parts[0]
    assert.equal(small.name,'1671_SunWuKong_Low')
    assert.equal(small.position.length/3,798)
    assert.equal(small.bones.length,33)
    small.bones.forEach((key,i)=>{
      const transform=original.bind[original.bones.indexOf(key)]
      assert.ok(small.bind[i].every((x,j)=>Math.abs(x-transform[j])<1e-6))
    })
  }else assert.ok(indices(detail)>indices(base))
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

test('Low Wukong follows all 23 clips including both doubles, vault and cloud jumps',()=>{
  const models=['167','167-low'].map(name=>{
    const {nodes,parts}=mesh(name)
    return instantiate(nodes,parts,new T.Texture())
  })
  const clips=Object.keys(JSON.parse(readFileSync('tools/clips.json'))[167])
  assert.equal(clips.length,23)
  for(const action of clips){
    const clip=mesh('167-'+action.toLowerCase())
    for(let i=0;i<clip.rows.length;i++){
      const bounds=models.map(model=>{
        animate(model,clip,i/clip.rate,false,true)
        model.updateMatrixWorld(true)
        const box=new T.Box3().setFromObject(model,true)
        return [...box.min,...box.max]
      })
      assert.ok(bounds[0].every((x,j)=>Math.abs(x-bounds[1][j])<.1),action+' frame '+i)
    }
  }
})

for(const id of ['falcon','sprite'])test(id+' retains its animated size and position on High',()=>{
  const models=[id,id+'-detail'].map(name=>{
    const {nodes,parts}=mesh(name)
    return instantiate(nodes,parts,new T.Texture())
  })
  for(const action of ['idle','dead']){
    const clip=mesh(id+'-'+action)
    for(const time of [0,.36]){
      const bounds=models.map(model=>{
        animate(model,clip,time)
        model.updateMatrixWorld(true)
        const box=new T.Box3().setFromObject(model,true)
        return [...box.min,...box.max]
      })
      assert.ok(bounds[0].every((x,i)=>Math.abs(x-bounds[1][i])<.03),action+' at '+time)
    }
  }
})

test('High Azure Golem stays aligned through every battle animation frame',()=>{
  const models=['azure','azure-detail'].map(id=>{
    const {nodes,parts}=mesh(id)
    return instantiate(nodes,parts,new T.Texture())
  })
  for(const action of ['idle','run','born','atk1','atk2','atk3','stun','dead']){
    const clip=mesh('azure-'+action)
    for(let i=0;i<clip.rows.length;i++){
      const bounds=models.map(model=>{
        animate(model,clip,i/clip.rate,false,true)
        model.updateMatrixWorld(true)
        const box=new T.Box3().setFromObject(model,true)
        return [...box.min,...box.max]
      })
      assert.ok(bounds[0].every((x,j)=>Math.abs(x-bounds[1][j])<.1),action+' frame '+i)
    }
  }
})
