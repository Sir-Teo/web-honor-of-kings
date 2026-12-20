import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {magmaPool} from '../web/magma.js'

const parts=JSON.parse(readFileSync(new URL('../web/assets/lian-po.json',import.meta.url)))
const {magmaMotion:motion}=parts

function sceneFor(low){
  const scene=new T.Scene()
  const textures=Object.fromEntries(['tide','cloud','vortex','glow','halo','crater','cracks','band','rocks']
    .map(k=>[k,new T.Texture()]))
  const pool=magmaPool(scene,parts,low,textures)
  function draw(...times){
    times.forEach((t,i)=>pool.draw(t,{x:20+20*i,y:40},false))
    pool.finish()
    return name=>scene.children.filter(m=>m.visible&&m.name===name)
  }
  return draw
}

test('Spell02D animates both material layers on different meshes',()=>{
  assert.equal(parts.rim.name,'xuanzeyuanhuan_van_01')
  assert.equal(parts.magma.name,'zeze_van_Plane001b')
  assert.equal(parts.pull.name,'zeze_van_Plane001')
  for(const key of ['rim','magma','orbit','pull']){
    assert.equal(motion[key].rate,60)
    assert.equal(motion[key].frames.length,92)
  }
  const shown=sceneFor(false)(.5)
  const [rim]=shown(parts.rim.name),[tide]=shown(parts.magma.name)
  assert.equal(rim.material.alphaMap.offset.x,.54545)
  assert.equal(rim.material.alphaMap.repeat.x,.9296)
  assert.equal(tide.material.alphaMap.offset.y,.38728)
  assert.equal(tide.material.opacity,.76738)
  assert.equal(rim.material.map.repeat.x,5)
  assert.equal(tide.material.map.repeat.y,-1)
  assert.equal(shown('shitou').length,4)
  assert.equal(shown(parts.pull.name).length,0)
})

test('overlapping Magma Slams retain independent offsets and release pooled fragments',()=>{
  const draw=sceneFor(false)
  const shown=draw(1.15,1.3)
  const [a,b]=shown(parts.pull.name)
  assert.notEqual(a.material.map,b.material.map)
  assert.deepEqual([a.position.x,b.position.x],[20,40])
  assert.ok(Math.abs(a.material.map.offset.y+.05871)<1e-5)
  assert.notEqual(a.material.map.offset.y,b.material.map.offset.y)
  const after=draw(1.7)
  assert.equal(after(parts.pull.name).length,0)
  assert.equal(after('glow1').length,1)
  assert.equal(after('shitou').length,0)
  assert.equal(draw(2.16)('glow1').length,0)
})

test('Low uses a delayed particle burst with its own UV offset and no debris',()=>{
  const draw=sceneFor(true)
  const first=draw(.45)
  for(const key of ['shitou','glow1_1',parts.ground.name,parts.rim.name,parts.pull.name])
    assert.equal(first(key).length,0)
  assert.equal(first(parts.magma.name).length,1)
  assert.equal(draw(1.04)(parts.pull.name).length,0)
  const [burst]=draw(1.15)(parts.pull.name)
  assert.equal(burst.material.map.offset.y,motion.burst.offset)
  assert.equal(draw(1.32)(parts.pull.name).length,0)
})
