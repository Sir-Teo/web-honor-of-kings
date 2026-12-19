import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {soulMaps,soulShield} from '../web/soul-shield.js'

const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const data=read('lu-bu'),{souls}=data

test('Souleater uses both five-second emitters and the two texture transforms of the APK wind mesh',async()=>{
  const sources=read('sources')
  assert.equal(sources['lu-bu/souls/prefab'].key,sources['lu-bu/shield/prefab'].key)
  assert.equal(sources['lu-bu/souls/mesh'].key,sources['lu-bu/shield/Mesh'].key)
  for(const layer of Object.values(souls)){
    assert.equal(layer.life,5)
    for(const {texture} of layer.maps)assert.equal(sources[texture].match,'visual')
  }
  const scene=new T.Scene()
  const maps=await soulMaps({loadAsync:async()=>new T.Texture()},souls)
  const draw=soulShield(scene,data,maps)
  const hero={x:31,y:54,shield:700,soulSize:700}
  const frame=(age,bone,reduced)=>{draw.draw(age,hero,bone,reduced);draw.finish()}
  frame(.1)
  const orb=scene.getObjectByName('qiu_an'),wind=scene.getObjectByName('ms_CPmj_lzq_101')
  const start=orb.scale.x
  assert.ok(orb.visible&&wind.visible)
  assert.deepEqual(wind.material.map.repeat.toArray(),[1,2.5])
  assert.deepEqual(wind.material.alphaMap.repeat.toArray(),[1,-1])
  frame(1.5)
  assert.ok(orb.scale.x>start*3)
  assert.equal(wind.material.map.offset.x,-15)
  const peak=wind.material.opacity
  hero.shield=100
  const bone=new T.Bone()
  bone.position.set(34,7,52)
  frame(2,bone)
  assert.ok(wind.material.opacity<peak)
  assert.ok(Math.abs(wind.position.y-7)<1e-6&&orb.position.y>7)
  frame(4.9)
  assert.ok(wind.material.opacity<peak*.15)
  draw.finish()
  assert.ok(!wind.visible&&!orb.visible)
  frame(.5,null,true)
  assert.ok(wind.visible&&orb.visible)
  assert.equal(wind.material.map.offset.x,0)
  frame(5)
  assert.ok(!wind.visible&&!orb.visible)
})
