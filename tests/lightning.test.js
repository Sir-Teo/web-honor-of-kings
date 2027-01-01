import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {effectPool} from '../web/effect-pool.js'
import {legacyEndpoints,legacyFrame} from '../web/devara-link.js'
import {arc,sparkBatches,legacyBatch} from '../web/lightning.js'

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
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync('web/'+url)))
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
    const line=body.getObjectByName('Legacy lightning')
    const direct=legacy&&i>=4&&i!==7
    assert.equal(line.visible,direct)
    assert.equal(visible.length,i>=4&&!direct?1:0)
    if(i<4)continue
    const pos=line.geometry.attributes.position
    const origin=direct?new T.Vector3().fromBufferAttribute(pos,0).lerp(new T.Vector3().fromBufferAttribute(pos,2),.5):
      visible[0].position.clone()
    origin.multiplyScalar(1.25)
    assert.ok(origin.distanceTo(new T.Vector3(side,height,forward))<.02,JSON.stringify({legacy,i,origin}))
  }
})

test('Legacy holds eight separate frames, keeps both actor heights and resets on a backward seek',()=>{
  const scene=new T.Scene(),camera=new T.OrthographicCamera()
  camera.rotation.x=-Math.PI/2
  const batch=legacyBatch(scene,camera,new T.Texture())
  const mesh=scene.getObjectByName('Legacy lightning')
  const {uv,position,color}=mesh.geometry.attributes
  const a=new T.Vector3(42,2.5,50),b=new T.Vector3(48,1,50)
  for(const age of [.025,.125,.199,.01,.17,.2]){
    batch.draw(a,b,age,.2,false)
    batch.finish()
    assert.equal(mesh.visible,age<.2)
    if(!mesh.visible)continue
    assert.equal(uv.getY(0),1-Math.floor(age*40)/8)
    assert.equal(uv.getY(2),uv.getY(0)-1/8)
    assert.equal((position.getY(0)+position.getY(2))/2,2.5)
    assert.equal((position.getY(1)+position.getY(3))/2,1)
    assert.equal(mesh.geometry.drawRange.count,6)
  }
  assert.equal(legacyFrame(.28,.3,false),7)
  assert.equal(legacyFrame(.3,.3,false),undefined)
  batch.draw(a,b,.1,.2,true)
  batch.draw(b,a,.2,.3,true)
  batch.finish()
  assert.equal(mesh.geometry.drawRange.count,12)
  assert.equal(uv.getY(0),1)
  assert.equal(color.getW(0),.5)
  assert.ok(Math.abs(color.getW(4)-1/3)<1e-6)
})

test('Legacy stops following hidden and replacement actors independently',()=>{
  const g={concealed:e=>e.hidden},owner={x:1,y:2,hp:50,life:1},target={x:1,y:7,hp:50,life:2}
  const f={owner,target,ownerLife:1,targetLife:2,p:{x:0,y:2},end:{x:0,y:7},forward:1.1}
  assert.deepEqual(legacyEndpoints(g,f,0),[{x:1,y:3.1},target])
  f.forward=0
  target.hidden=true
  assert.deepEqual(legacyEndpoints(g,f,0),[owner,f.end])
  target.hidden=false
  owner.life++
  assert.deepEqual(legacyEndpoints(g,f,0),[f.p,target])
  target.hp=0
  assert.deepEqual(legacyEndpoints(g,f,0),[f.p,f.end])
})

test('Spark plays six link frames per impact, with a separate short flash and reduced-motion strip',()=>{
  const scene=new T.Scene(),camera=new T.OrthographicCamera()
  camera.rotation.x=-Math.PI/2
  const batch=sparkBatches(scene,camera,new T.Texture(),new T.Texture())
  const link=scene.getObjectByName('Spark link'),flash=scene.getObjectByName('Spark flash')
  const {uv,position,color}=link.geometry.attributes
  const a=new T.Vector3(1,1.5,0),b=new T.Vector3(6,1.5,0)
  const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-5,x+' vs '+y)
  const draw=(age,reduced=false)=>batch.draw(a,b,age,.5,reduced)
  draw(0)
  batch.finish()
  assert.ok(flash.visible&&!link.visible)
  for(let i=0;i<6;i++){
    const age=.031+i/16
    draw(age)
    batch.finish()
    assert.equal(flash.visible,age<.2)
    assert.equal(link.geometry.drawRange.count,12)
    near(uv.getX(0),i%2/2)
    near(uv.getX(5),(i%2+1)/2)
    near(uv.getY(0),1-Math.floor(i/2)/3)
    near(uv.getY(7),1-(1+Math.floor(i/2))/3)
    near(position.getX(0),1)
    near(position.getX(5),6)
    near(position.getY(5),1.5)
    near(Math.abs(position.getZ(0)),.5)
    near(color.getX(1),1)
    assert.ok(color.getX(0)<.02)
  }
  draw(.48);draw(.04)
  batch.finish()
  assert.equal(link.geometry.drawRange.count,24)
  assert.equal(flash.geometry.drawRange.count,6)
  near(uv.getX(0),.5);near(uv.getX(8),0)
  draw(.15,true)
  batch.finish()
  assert.ok(!flash.visible)
  near(uv.getX(0),0);near(uv.getY(0),1);near(color.getW(0),.7)
  draw(.5)
  batch.finish()
  assert.ok(!link.visible&&!flash.visible)
})

test('the higher tier emits two Spark discharges 100 ms apart and restores them on seek',()=>{
  const scene=new T.Scene(),camera=new T.OrthographicCamera()
  const batch=sparkBatches(scene,camera,new T.Texture(),new T.Texture(),new T.Texture())
  const mesh=scene.getObjectByName('Spark impact')
  function draw(age,reduced=false){
    batch.draw(new T.Vector3(),new T.Vector3(4,1.5,0),age,.5,reduced,42)
    batch.finish()
    return mesh.geometry.drawRange.count
  }
  assert.equal(draw(.05),6)
  assert.equal(draw(.11),12)
  const {position,uv}=mesh.geometry.attributes
  const vertices=position.array.slice(),tiles=uv.array.slice()
  assert.equal(draw(.22),12)
  assert.notDeepEqual(uv.array,tiles)
  assert.equal(draw(.5),0)
  assert.equal(draw(.11,true),0)
  assert.equal(draw(.11),12)
  assert.deepEqual(position.array,vertices)
  assert.deepEqual(uv.array,tiles)
})
