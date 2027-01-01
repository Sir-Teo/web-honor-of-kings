import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../web/lib/three.module.min.js'
import {wishLayers,wishStrikes} from '../web/wish-effects.js'
import {wishArt} from '../web/assets/wish.js'
import {effectPool} from '../web/effect-pool.js'
import {readFileSync} from 'node:fs'

test('Wish places one, two and three staggered strikes across the original bearing in Legacy',()=>{
  function sample(form,age){
    const hits=[]
    wishStrikes(form,age,10,12,1,0,1,(x,z)=>hits.push([x,z]))
    return hits
  }
  assert.deepEqual(sample(0,.065),[])
  assert.deepEqual(sample(0,.066),[[12,12]])
  assert.deepEqual(sample(0,.216),[[12,12],[14.85,12]])
  assert.deepEqual(sample(0,.366),[[12,12],[14.85,12],[17.75,12]])
  assert.equal(sample(1,.19).length,1)
  assert.equal(sample(1,.191).length,3)
  assert.deepEqual(sample(1,.316),[[12,12],[14.85,13],[14.85,11],[17.75,14],[17.75,12],[17.75,10]])
  assert.deepEqual(sample(1,1.32),[])
})

test('Wish uses five flash frames and the weapon fall, respects sight and resets on a seek',()=>{
  const scene=new T.Scene(),eye=new T.Quaternion()
  const art=JSON.parse(readFileSync('web/assets/echo.json'))
  const weapon=effectPool(scene,art.weapon,new T.Texture())
  const layers=wishLayers(scene,new T.Texture(),new T.Texture())
  const flash=scene.getObjectByName('Wish lightning'),ground=scene.getObjectByName('Wish cracks')
  const blades=()=>scene.children.filter(m=>m.visible&&m.name===art.weapon.name)
  const draw=(age,reduced=false,visible=p=>p.y<4)=>{
    layers.draw(1,age,0,0,0,1,weapon,eye,reduced,visible)
    layers.finish()
    weapon.finish()
    return [flash.geometry.drawRange.count/6,ground.geometry.drawRange.count/6,blades().length]
  }
  for(let i=0;i<5;i++){
    assert.deepEqual(draw(.096+.06*i),[1,1,1])
    assert.ok(Math.abs(flash.geometry.attributes.uv.getX(0)-i/5)<1e-6)
    if(!i)assert.ok(blades()[0].position.y>5)
    else assert.ok(blades()[0].position.y<.52)
  }
  assert.deepEqual(draw(.41,false,()=>true),[5,6,6])
  assert.deepEqual(draw(.41,true,()=>true),[0,6,6])
  assert.deepEqual(draw(.41,false,()=>false),[0,0,0])
  assert.deepEqual(draw(.41,false,p=>p.x===-2),[1,1,1])
  assert.deepEqual(draw(1.3),[0,0,0])
  assert.deepEqual(draw(.096),[1,1,1])
  assert.equal(flash.geometry.attributes.uv.getX(0),0)
  assert.equal(wishArt.variants.length,3)
})
