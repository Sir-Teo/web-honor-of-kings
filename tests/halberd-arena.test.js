import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {arenaFrame,arenaPool} from '../web/halberd-arena.js'

const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const {arena}=read('lu-bu'),clip=read('halberds-rise')

test('Lu Bu arena has a linked APK clip and all bones resolve',()=>{
  const refs=read('sources')
  assert.equal(refs['lu-bu/arena/AnimationClip'].key,'7ecdd0cdec4147e3')
  const [part]=arena.parts
  assert.equal(part.bones.length,33)
  assert.equal(part.bind.length,33)
  assert.ok(part.bones.every(key=>arena.nodes[key]))
  assert.ok(clip.tracks.every(([key])=>arena.nodes[key]))
  assert.equal(clip.tracks.length,160)
  assert.equal(clip.rows.length,143)
  assert.equal(clip.rate,30)
})

test('The two waves surface at the same speed in combat and the shorter hero preview',()=>{
  const scene=new T.Scene(),pool=arenaPool(scene,arena,new T.Texture(),clip)
  const group=pool.take(),mesh=group.children.find(m=>m.isSkinnedMesh)
  const point=new T.Vector3()
  function above(age,duration,reduced=false){
    group.pose(age,duration,reduced)
    group.updateMatrixWorld(true)
    let count=0
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,point)
      if(point.y>0)count++
    }
    return count
  }
  for(const duration of [5,1.3]){
    assert.equal(above(0,duration),0)
    const first=above(1/30,duration),partial=above(2/30,duration),full=above(.6,duration)
    assert.ok(first>0&&first<partial&&partial<full)
    assert.equal(arenaFrame(0,duration),1)
    assert.equal(arenaFrame(.6,duration),19)
    mesh.computeBoundingBox()
    assert.ok(Math.abs(mesh.boundingBox.max.z-6)<.2)
    assert.ok(above(duration-.1,duration)<full)
    assert.equal(above(duration,duration),0)
    assert.equal(arenaFrame(.5,duration,true),arenaFrame(duration,duration,true))
    assert.ok(above(0,duration,true)>0)
  }
  pool.finish()
  pool.finish()
  assert.equal(group.visible,false)
  assert.equal(pool.take(),group)
  assert.equal(scene.children.length,1)
})
