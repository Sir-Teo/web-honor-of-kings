import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {terrainCulling} from '../web/terrain-culling.js'

test('terrain splits distant neighbors, keeps face order and restores the full mesh for a second view',()=>{
  const geometry=new T.BufferGeometry()
  const positions=[0,40,1].flatMap(x=>[x,0,0,x+1,0,0,x,1,0])
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  const repeat=faces=>Array.from({length:260},()=>faces).flat()
  const source=repeat([0,1,2,3,4,5,6,7,8])
  geometry.setIndex(source)
  const culling=terrainCulling(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,100)
  culling.add(geometry)
  function view(x){
    if(x!==null)camera.position.set(x,0,10)
    culling.update(x===null?null:camera)
    return Array.from(geometry.index.array.slice(0,geometry.drawRange.count))
  }
  assert.deepEqual(view(0),repeat([0,1,2,6,7,8]))
  const version=geometry.index.version
  view(1.99)
  assert.equal(geometry.index.version,version)
  assert.deepEqual(view(40),repeat([3,4,5]))
  assert.deepEqual(view(80),[])
  assert.deepEqual(view(null),source)
  assert.deepEqual(view(40),repeat([3,4,5]))
})
