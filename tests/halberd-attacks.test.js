import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {attackMaps,bladeAngle,halberdAttacks,swingFrame,thrustDistance} from '../web/halberd-attacks.js'
import {curveValue} from '../web/particle-frame.js'
import {prepareMelee} from '../web/melee.js'

const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const data=read('lu-bu'),{attacks}=data
const loader={loadAsync:async()=>new T.Texture()}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
const origin={x:0,y:0}

test('both Lu Bu quality tiers link the basic attacks to their original meshes, materials and tracks',async()=>{
  const refs=read('sources'),keys=new Set()
  assert.equal(attacks.edge.position.length/3,102)
  assert.equal(data.swing.position.length/3,153)
  for(const i of [1,2,3,4]){
    for(const lod of [3,4]){
      const path=`lu-bu/attack${i}-lod${lod}/`
      keys.add(refs[path+'prefab'].key)
      for(const layer of attacks[i].layers){
        if(lod===4&&layer.name==='shadow'){
          assert.ok(!refs[path+'shadow/material'])
          continue
        }
        assert.ok(refs[path+layer.name+'/material'])
        for(const map of layer.maps){
          assert.equal(refs[map.file].match,'visual')
          if(!map.motion)continue
          assert.equal(map.motion.rate,30)
          assert.equal(map.motion.frames.length,i===4?58:42)
          assert.ok(refs[path+'motion']&&refs[path+'controller'])
          assert.ok(refs[path+layer.name+'/mesh'])
        }
      }
    }
  }
  assert.equal(keys.size,8)
  const high=await attackMaps(loader,attacks,'high'),eco=await attackMaps(loader,attacks,'eco')
  assert.equal(high.size,9)
  assert.deepEqual([...high.keys()].filter(file=>!eco.has(file)),['halberd-attack-shadow.png'])
})

test('Lu Bu angles integrate the signed velocity through every tangent and hold the last key',()=>{
  for(const i of [1,4])for(const layer of attacks[i].layers){
    const steps=6000
    let angle=layer.angle
    for(let j=0;j<steps;j++){
      angle+=curveValue(layer.spin,(j+.5)/steps)*layer.life/steps
      if(j%250===249)close(bladeAngle(layer,layer.life*(j+1)/steps),angle)
    }
  }
})

test('Lu Bu’s heavy attack holds the initial UVs until the delayed samples move',()=>{
  const [edge,trail]=attacks[4].layers
  const firstShift=map=>map.motion.frames.findIndex(row=>row[2]!==map.motion.frames[0][2])
  assert.deepEqual(edge.maps.map(firstShift),[4])
  assert.deepEqual(trail.maps.map(firstShift),[7,7])
})

test('Lu Bu thrust particles keep their signed velocity limit when frames are skipped',()=>{
  for(const layer of attacks[3].layers){
    let v=layer.speed,distance=0
    for(let i=0;i<layer.life*30;i++){
      close(thrustDistance(layer,(i+.25)/30),distance+v/120)
      distance+=v/30
      v+=(Math.sign(v)*layer.limit-v)*layer.dampen
    }
  }
})

test('attack speed changes preserve the Lu Bu contact pose and fade after movement',()=>{
  for(const duration of [.35,.68,1.4])for(const [swing,frame] of [9,10,9,9].entries()){
    const u={hero:{id:123},hp:500,face:{x:1,y:0},action:'Atk'+(swing+1),swing,attackAt:2,busy:2+duration}
    const shot={u}
    prepareMelee(shot)
    const t=u.swingMotion.landed=shot.meleeAt+.01
    const pose=swingFrame(u,t,t+.005)
    assert.equal(pose.index,swing+1)
    close(pose.age,frame/30)
    close(pose.yaw,Math.PI/2)
    u.swingMotion.step=t
    close(swingFrame(u,t+.02,t+.08).fade,.5)
    assert.equal(swingFrame(u,t+.17),undefined)
    for(const change of [{stun:t+1},{hp:0},{action:'Skill1'},{attackAt:t}]){
      assert.equal(swingFrame({...u,...change},t),undefined)
    }
  }
})

test('two Lu Bu casts scroll independently and reset without leaving visible layers',async()=>{
  const maps=await attackMaps(loader,attacks,'high')
  const scene=new T.Scene(),first=halberdAttacks(scene,data,maps),second=halberdAttacks(scene,data,maps,true)
  first.draw(1,.3,origin)
  first.finish()
  const [a,b]=scene.children
  const edge=a.getObjectByName('LuBu_edge'),trail=a.getObjectByName('LuBu_trail')
  const offset=edge.material.map.offset.clone()
  second.draw(2,.38,{x:5,y:9},Math.PI)
  second.finish()
  const other=b.getObjectByName('LuBu_edge')
  assert.ok(offset.equals(edge.material.map.offset))
  assert.ok(!offset.equals(other.material.map.offset))
  assert.notEqual(trail.material.alphaMap,b.getObjectByName('LuBu_trail').material.alphaMap)
  assert.equal(b.position.z,9)
  assert.equal(b.rotation.y,Math.PI)
  first.draw(4,.3,origin)
  first.finish()
  assert.ok(!edge.visible&&!trail.visible&&other.visible)
  const {map,alphaMap}=a.getObjectByName('LuBu_heavy-trail').material
  for(const [i,tex] of [map,alphaMap].entries()){
    const frame=attacks[4].layers[1].maps[i].motion.frames[9]
    assert.deepEqual([...tex.repeat,...tex.offset],frame)
  }
  first.finish()
  second.finish()
  scene.traverseVisible(o=>assert.ok(!o.isMesh))
})

test('a missing Lu Bu mask suppresses only the affected layer',async()=>{
  const maps=await attackMaps(loader,attacks,'standard')
  maps.delete('halberd-attack-trail-mask.png')
  const scene=new T.Scene(),fx=halberdAttacks(scene,data,maps)
  fx.draw(1,.3,origin)
  fx.finish()
  assert.ok(scene.getObjectByName('LuBu_edge').visible)
  assert.ok(!scene.getObjectByName('LuBu_trail'))
})
