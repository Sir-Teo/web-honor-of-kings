import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Texture,AdditiveBlending,NormalBlending} from '../web/lib/three.module.min.js'
import {bladeFrame,strikeBlades} from '../web/strike-blades.js'

const {blades}=JSON.parse(readFileSync('web/assets/gao.json'))
function setup(low=false){
  const scene=new Scene(),texture=new Texture()
  const {draw,finish}=strikeBlades(scene,blades,texture,low)
  const visible=()=>scene.children.filter(m=>m.visible)
  return {draw,finish,visible}
}

test('Strike keeps the five APK cuts and the four bright Low layers with vertex fades',()=>{
  assert.equal(blades.rate,30)
  assert.equal(blades.rgba.length,8*4)
  assert.equal(blades.index.length,6*3)
  const {cuts}=blades
  assert.deepEqual(cuts.map(c=>c.frames.length),[16,16,16,16,16,16,15,15,15,15])
  for(let i=0;i<cuts.length;i+=2){
    assert.equal(cuts[i].dark,false)
    assert.equal(cuts[i+1].dark,true)
    assert.deepEqual(cuts[i].position,cuts[i+1].position)
  }
  assert.deepEqual(cuts.filter(c=>c.low).map(c=>c.trail),[false,false,true,true])
  const keys=cuts[0].frames
  assert.equal(bladeFrame(keys,2.5)[1],(keys[2][1]+keys[3][1])/2)
  assert.deepEqual(bladeFrame(keys,10.9),keys[10])
  assert.equal(bladeFrame(keys,11),null)
})

test('Shortened Strike compresses its trailing cuts without moving the impact',()=>{
  for(const low of [false,true]){
    const {draw,finish,visible}=setup(low)
    draw(4/30,8,9,Math.PI/2,4.5)
    finish()
    const layers=visible()
    assert.ok(layers.some(m=>m.scale.z===.5))
    assert.ok(layers.some(m=>m.scale.z===1))
    assert.ok(layers.every(m=>m.position.x===8&&m.position.z===9&&m.rotation.y===Math.PI/2))
    assert.equal(layers.some(m=>m.material.blending===NormalBlending),!low)
    assert.ok(layers.some(m=>m.material.blending===AdditiveBlending))
    draw(4/30,8,9,0,0)
    finish()
    assert.equal(visible().length,layers.filter(m=>m.scale.z===1).length)
    assert.ok(visible().every(m=>m.scale.z===1))
    draw(.5,8,9,0,9)
    finish()
    assert.deepEqual(visible(),[])
  }
})

test('Mirror casts and backwards seeks keep independent UV offsets and opacity',()=>{
  const {draw,finish,visible}=setup()
  // Pools allocate on demand, so scene order depends on which cuts were
  // enabled on the previous frame. Compare by mesh position and layer.
  const state=x=>visible().filter(m=>m.position.x===x).map(({geometry,material:m})=>
    [geometry.attributes.position.getX(0),m.blending,m.opacity,m.map.offset.x,m.map.repeat.x,...m.color.toArray()]
  ).sort(([ax,ab],[bx,bb])=>ax-bx||ab-bb)
  draw(4/30,2,0,0,9)
  const first=state(2)
  assert.ok(first.length)
  draw(5/30,3,0,0,9)
  finish()
  const second=state(3)
  assert.notDeepEqual(second,first)
  assert.deepEqual(state(2),first)
  assert.equal(new Set(visible().map(m=>m.material.map)).size,visible().length)
  draw(5/30,3,0,0,9)
  finish()
  assert.deepEqual(state(3),second)
  assert.deepEqual(state(2),[])
  draw(4/30,2,0,0,9)
  finish()
  assert.deepEqual(state(2),first)
})
