import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {terrainCulling} from '../web/terrain-culling.js'

test('terrain keeps the union of two moving views in face order and restores the full mesh for endings',()=>{
  const geometry=new T.BufferGeometry()
  const positions=[0,40,1].flatMap(x=>[x,0,0,x+1,0,0,x,1,0])
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const repeat=faces=>Array.from({length:260},()=>faces).flat()
  const source=repeat([0,1,2,3,4,5,6,7,8])
  geometry.setIndex(source)
  const culling=terrainCulling(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,100)
  const mesh=new T.Mesh(geometry)
  culling.add(geometry,0,mesh)
  function view(x){
    if(x!==null)camera.position.set(x,0,10)
    culling.update(x===null?null:camera)
    return Array.from(geometry.index.array.slice(0,geometry.drawRange.count))
  }
  assert.deepEqual(view(0),repeat([0,1,2,6,7,8]))
  const version=geometry.index.version
  view(1.49)
  assert.equal(geometry.index.version,version)
  const aim=camera.clone()
  aim.position.x=40
  culling.update(camera,aim)
  const drawn=()=>Array.from(geometry.index.array.slice(0,geometry.drawRange.count))
  assert.deepEqual(drawn(),source)
  camera.position.x=80
  culling.update(camera,aim)
  assert.deepEqual(drawn(),repeat([3,4,5]))
  aim.position.x=0
  culling.update(camera,aim)
  assert.deepEqual(drawn(),repeat([0,1,2,6,7,8]))
  culling.update(camera)
  assert.deepEqual(drawn(),[])
  assert.equal(mesh.visible,false)
  assert.deepEqual(view(40),repeat([3,4,5]))
  assert.equal(mesh.visible,true)
  assert.deepEqual(view(80),[])
  assert.deepEqual(view(null),source)
  assert.equal(mesh.visible,true)
  assert.deepEqual(view(40),repeat([3,4,5]))
})

test('terrain uploads only the changed suffix and retains pending edits between draws',()=>{
  const geometry=new T.BufferGeometry()
  const positions=[0,9,18,27].flatMap(x=>[x,0,0,x+1,0,0,x,1,0])
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const group=i=>Array.from({length:160},()=>[i,i+1,i+2]).flat()
  const source=[0,3,6,9].flatMap(group)
  geometry.setIndex(source)
  const culling=terrainCulling(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,100)
  culling.add(geometry)
  const index=geometry.index,device=Uint16Array.from(source),size=group(0).length
  function move(x){
    camera.position.set(x,0,10)
    culling.update(camera)
  }
  function upload(){
    for(const {start,count} of index.updateRanges)device.set(index.array.subarray(start,start+count),start)
    index.clearUpdateRanges()
    return Array.from(device.subarray(0,geometry.drawRange.count))
  }
  move(0)
  assert.deepEqual(upload(),group(0))
  move(4)
  assert.deepEqual(index.updateRanges,[{start:size,count:size}])
  assert.deepEqual(upload(),[0,3].flatMap(group))
  move(9) // No upload before the next camera change.
  move(13)
  assert.deepEqual(upload(),[3,6].flatMap(group))
  culling.update(null)
  assert.deepEqual(upload(),source)
})
