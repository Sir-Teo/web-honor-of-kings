import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from '../web/lib/three.module.min.js'
import {crystalCamera,crystalStart} from '../web/crystal-break.js'
import {routes} from '../web/assets/terrain/routes.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b)
const bases=routes.map(({crystal},team)=>({...crystal,team}))
const fracture=5-crystalStart

test('the ending uses the arena scene, the battle design and the crystal prefab',()=>{
  const sources=JSON.parse(readFileSync(new URL('../web/assets/sources.json',import.meta.url)))
  assert.deepEqual(sources['crystal-camera/scene'],sources['fountain/prefab'])
  assert.deepEqual(sources['crystal-camera/design'],sources['terrain/camera.js'])
  assert.equal(sources['crystal-camera/prefab'].key,'e740e02a55226748')
})

test('frame 150 reaches the Camp 1 camera for each defeated crystal',()=>{
  const shot=crystalCamera()
  for(const base of bases){
    const camera=shot(base,844,390,fracture)
    assert.ok(camera.isPerspectiveCamera)
    near(camera.fov,45)
    near(camera.near,.3/1.11)
    near(camera.far,1000/1.11)
    near(camera.rotation.x,-57.497605*Math.PI/180)
    const [x,y,z]=base.team?[-.711983,12.612613,5.990271]:[-.441442,12.657658,7.519821]
    near(camera.position.x-base.x,x)
    near(camera.position.y,y)
    near(camera.position.z-base.y,z)
    const end=camera.position.clone()
    assert.deepEqual(shot(base,844,390,2.32).position,end)
    assert.ok(shot(base,844,390,0).position.y>end.y)
  }
})

test('rotating the screen keeps the anchor and footprint inside the short dimension',()=>{
  const shot=crystalCamera()
  for(const base of bases){
    let expected
    for(const [w,h] of [[1280,720],[390,844],[320,740],[844,390]]){
      const camera=shot(base,w,h,fracture)
      camera.updateMatrixWorld()
      const origin=new Vector3(base.x,0,base.y).project(camera)
      const x=origin.x*w/Math.min(w,h),y=origin.y*h/Math.min(w,h)
      expected??=[x,y]
      near(x,expected[0])
      near(y,expected[1])
      for(const [dx,height,dz] of [[0,5,0],[-3,0,0],[3,0,0],[0,0,-3],[0,0,3]]){
        const point=new Vector3(base.x+dx,height,base.y+dz).project(camera)
        assert.ok([point.x,point.y,point.z].every(n=>Math.abs(n)<1))
      }
    }
  }
})
