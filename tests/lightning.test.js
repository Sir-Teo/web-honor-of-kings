import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {effectPool} from '../web/effect-pool.js'
import {arc} from '../web/lightning.js'

const read=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
const parts=read('lightning')

test('four APK lightning silhouettes retain usable UVs and tapered ends on their local axis',()=>{
  const refs=read('sources')
  for(const key of ['lightning/prefab','lightning/Mesh','lightning/Material','healing-streak.png'])
    assert.match(refs[key].sha256,/^[a-f0-9]{64}$/)
  assert.equal(new Set(parts.map(p=>p.name)).size,4)
  for(const {position,uv,index} of parts){
    assert.equal(uv.length*3,position.length*2)
    assert.ok(index.length&&index.every(i=>Number.isInteger(i)&&i>=0&&i<position.length/3))
    for(const end of [0,1])assert.ok(position.some((z,i)=>i%3===2&&z===end&&position[i-1]===0&&position[i-2]===0))
  }
})

test('lightning joins the release hand to each target and reuses independent materials',()=>{
  const scene=new T.Scene()
  const pools=parts.map(part=>effectPool(scene,part,new T.Texture(),{}))
  const a=new T.Vector3(14,2.6,4)
  for(const b of [new T.Vector3(10,1,2),new T.Vector3(18,1,6),new T.Vector3(14,1,4)]){
    const shapes=new Set()
    for(const age of [0,.25,.5,.75]){
      const mesh=arc(pools,a,b,age,'#9ffaff',3)
      shapes.add(mesh.name)
      mesh.updateMatrix()
      assert.ok(new T.Vector3(0,0,1).applyMatrix4(mesh.matrix).distanceTo(b)<1e-6)
      assert.ok(mesh.position.equals(a))
    }
    assert.equal(shapes.size,4)
    for(const pool of pools)pool.finish()
  }
  assert.equal(scene.children.length,4)
  const one=arc(pools,a,new T.Vector3(),.1,'#9ffaff',2,true)
  const two=arc(pools,a,new T.Vector3(),.7,'#ffda83',2,true)
  assert.equal(one.name,two.name)
  assert.notEqual(one.material,two.material)
  assert.ok(one.material.opacity>two.material.opacity)
  assert.equal(one.material.color.getHexString(),'9ffaff')
  assert.equal(arc(pools,a,a,.1,'#ffffff',0),undefined)
  assert.equal(arc(pools,a,new T.Vector3(),1,'#ffffff',0),undefined)
  for(const pool of pools){pool.finish();pool.finish()}
  assert.ok(scene.children.every(m=>!m.visible))
})

test('both Devara forms attach preview bolts to the striking hand and skip melee attacks',async t=>{
  const {loadBody,animate,motion}=await import('../web/models.js')
  const {stageEffects}=await import('../web/stage-effects.js')
  const {thunderHands}=await import('../web/devara.js')
  t.mock.method(globalThis,'fetch',async url=>({ok:true,json:()=>JSON.parse(readFileSync('web/'+url))}))
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
  const body=await loadBody(537)
  const draw=await stageEffects(body,537)
  const camera=new T.OrthographicCamera()
  for(const legacy of [false,true])for(const [i,[frame,,forward,side,height]] of thunderHands[+legacy].entries()){
    const clip=await motion(legacy?'legacy':537,'Atk'+(i+1))
    const time=frame/clip.rate
    animate(body,clip,time,legacy)
    draw(null,time,1,0,camera,0,time,null,i)
    const visible=body.children.filter(m=>m.visible&&parts.some(p=>p.name===m.name))
    assert.equal(visible.length,i%2===0?1:0)
    if(!visible.length)continue
    const origin=visible[0].position.clone().multiplyScalar(1.25)
    assert.ok(origin.distanceTo(new T.Vector3(side,height,forward))<.02,JSON.stringify({legacy,i,origin}))
  }
})
