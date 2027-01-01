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
  assert.equal(sample(approachDuration/2).length,2)
  const full=sample(approachDuration)
  assert.deepEqual(full.map(p=>p.x),[1,2,3,4])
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

test('the two execution meshes keep their UVs, vertex fades and all five mobile emitters',()=>{
  const {particles:{execute:e}}=JSON.parse(readFileSync(new URL('../web/assets/wukong.json',import.meta.url)))
  assert.equal(e.start,1/30)
  for(const [name,count,delay] of [
    ['ci',1,60],['trail1',1,30],['lizi1',10,75],['wind_03',6,170],['xianxian03',1,70]
  ]){
    const layer=e[name]
    assert.equal(layer.count,count)
    assert.equal(Math.round(layer.delay*1000),delay)
    for(const slot of [layer.map,layer.mask].filter(Boolean)){
      const file=readFileSync(new URL('../web/assets/'+slot.file,import.meta.url))
      assert.equal(file.readUInt32BE(16),name==='trail1'?256:128)
      assert.equal(file.readUInt32BE(20),file.readUInt32BE(16))
    }
  }
  for(const [layer,vertices,triangles] of [[e.wind_03,224,372],[e.xianxian03,48,60]]){
    const {position,uv,index,rgba}=layer.mesh
    assert.equal(position.length,vertices*3)
    assert.equal(uv.length,vertices*2)
    assert.equal(rgba.length,vertices*4)
    assert.equal(index.length,triangles*3)
    assert.ok(index.every(i=>i>=0&&i<vertices))
    assert.ok(rgba.some((c,i)=>i%4===3&&c===0))
  }
})

test('simultaneous finishing doubles keep independent fades and release every mesh on a seek',async()=>{
  const T=await import('../web/lib/three.module.min.js')
  const {vaultFinish}=await import('../web/vault-finish.js')
  const {particles:{execute}}=JSON.parse(readFileSync(new URL('../web/assets/wukong.json',import.meta.url)))
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  camera.position.set(0,10,9)
  camera.lookAt(0,0,0)
  const fx=await vaultFinish(scene,execute,{loadAsync:async()=>new T.Texture()})
  const draw=(age,x=0,reduced=false)=>fx.draw(age,x,.08,50,Math.PI/2,1.25,camera,reduced)
  function show(){
    fx.finish()
    return scene.children.filter(m=>m.visible)
  }
  draw(.025)
  assert.equal(show().length,0)
  draw(.135)
  draw(.21,20)
  const all=show()
  const rays=all.filter(m=>m.name.endsWith('xianxian03'))
  assert.equal(rays.length,2)
  assert.ok(rays[0].position.distanceTo(rays[1].position)>19)
  assert.notEqual(rays[0].material.map.offset.x,rays[1].material.map.offset.x)
  const gusts=all.filter(m=>m.name.endsWith('wind_03'))
  assert.equal(gusts.length,12)
  assert.notEqual(gusts[0].userData.dissolve.x,gusts[6].userData.dissolve.x)
  const saved=gusts[0].position.clone(),phase=rays[0].material.map.offset.x
  draw(.5)
  assert.equal(show().length,0)
  draw(.15,10,true)
  assert.deepEqual(show().map(m=>m.name),['Furious Advance finish trail1'])
  draw(.135)
  const rewind=show()
  assert.ok(rewind.includes(gusts[0])&&!rewind.includes(gusts[6]))
  assert.deepEqual(gusts[0].position,saved)
  assert.equal(rays[0].material.map.offset.x,phase)
})
