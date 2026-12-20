import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {hurtFrame,recordHurt,bindHurt,updateHurt} from '../web/hurt.js'
import {hurtWeights} from '../web/canvas-raster.js'
import {groundAspect} from '../web/terrain.js'

function close(a,b){
  assert.ok(Math.abs(a-b)<.00001,a+' vs '+b)
}

test('health hits follow the APK white, red and narrowing edge keys before clearing',()=>{
  const g=new Match(heroes[0]),p=g.player,e=g.heroes[5]
  p.shield=200
  g.hurt(e,p,50,false,true)
  assert.equal(hurtFrame(p,0),undefined)
  p.invulnerable=1
  g.hurt(e,p,500,false,true)
  assert.equal(hurtFrame(p,0),undefined)
  p.shield=0
  g.time=1
  g.hurt(e,p,50,false,true)
  assert.deepEqual(hurtFrame(p,1),[1,1,1,1.5])
  close(hurtFrame(p,1.015)[3],2)
  const red=hurtFrame(p,1.032)
  for(const [i,n] of [1.5,.1,.1].entries())close(red[i],n)
  close(hurtFrame(p,1.063)[3],3)
  assert.equal(hurtFrame(p,1.04,true),undefined)
  assert.equal(hurtFrame(p,1.1),undefined)
})

test('rapid hits preserve the original edge pulse and never carry over to a new life',()=>{
  const u={hero:{},hp:200,life:1}
  recordHurt(u,0)
  const first=hurtFrame(u,.05)
  recordHurt(u,.05)
  assert.deepEqual(hurtFrame(u,.05),first)
  recordHurt(u,.2)
  assert.equal(hurtFrame(u,.2),undefined)
  recordHurt(u,.4)
  assert.ok(hurtFrame(u,.4))
  u.hp=0
  assert.equal(hurtFrame(u,.4),undefined)
  u.hp=200
  u.life++
  assert.equal(hurtFrame(u,.4),undefined)
  recordHurt(u,.41)
  assert.ok(hurtFrame(u,.41))
})

test('lane and jungle units share the short hurt curve. Structures use their own track',()=>{
  for(const kind of ['minion','golem','tower','base']){
    const u={kind,hp:100}
    recordHurt(u,0)
    if(kind==='minion'||kind==='golem'){
      close(hurtFrame(u,0)[1],.3)
      close(hurtFrame(u,.06)[3],2.5)
      assert.equal(hurtFrame(u,.111),undefined)
    }else{
      close(hurtFrame(u,0)[0],4)
      close(hurtFrame(u,.066)[0],2)
      assert.equal(hurtFrame(u,.067),undefined)
    }
  }
})

test('cloned structures keep independent uniforms, and reused bodies clear immediately',()=>{
  const mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
  const a=mesh.clone(),b=mesh.clone()
  bindHurt(a,true)
  bindHurt(b,true)
  const tower={hp:400,kind:'tower'}
  recordHurt(tower,10)
  updateHurt(a,tower,10)
  assert.notEqual(a.material,b.material)
  assert.equal(a.hurtColor.value[0],4)
  assert.equal(b.hurtColor.value[0],0)
  updateHurt(a,{hp:500},10)
  assert.equal(a.hurtColor.value[0],0)
  assert.equal(a.hurt,undefined)
})

test('Canvas edge weights follow posed normals, independent of bone translation',()=>{
  const tilt=Math.sqrt(1-groundAspect**2)
  const mesh=new T.Mesh(new T.BufferGeometry())
  mesh.geometry.setAttribute('normal',new T.Float32BufferAttribute([0,groundAspect,tilt,1,0,0],3))
  mesh.matrixWorld.makeTranslation(17,19,25)
  const weights=hurtWeights(mesh,1)
  close(weights[0],0)
  close(weights[1],1)
  mesh.geometry.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0,1,0,0,0],4))
  mesh.geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute([0,0,0,0,0,0,0,0],4))
  mesh.skeleton={boneMatrices:new T.Matrix4().makeRotationX(Math.PI).setPosition(50,100,80).elements}
  close(hurtWeights(mesh,1)[0],1)
})
