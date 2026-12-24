import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Texture,Mesh,Vector3} from '../web/lib/three.module.min.js'
import {windSchedule,winterLayers} from '../web/winter-layers.js'
import {winterInterval,winterPulses,crackDuration,frostDuration} from '../web/zhaojun.js'
import {particleFrame} from '../web/particle-frame.js'
import {winterParticles} from '../web/assets/winter-particles.js'
import {freezeCage} from '../web/winter-effects.js'

const data=JSON.parse(readFileSync('web/assets/winter.json'))
const {wind,standard,eco}=data.tracks
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)

function stage(low=false){
  const scene=new Scene(),pools={}
  const maps=Object.fromEntries(['mist','wind','ground','flash','cracks','fracture','ripple','spark','spark-low','flakes','freeze','glint'].map(k=>[k,new Texture()]))
  const layers=winterLayers(scene,pools,data,low,maps)
  function place(key,x,y,z,size,opacity,pitch){
    const mesh=pools[key].take(opacity)
    mesh.position.set(x,y,z)
    mesh.scale.setScalar(size)
    mesh.rotation.set(pitch,0,0)
    return mesh
  }
  function draw(...casts){
    for(const [name,age,reduced=false,x=43,left=2] of casts){
      if(name==='freeze')layers.freeze(place,x,51,1,age,left,reduced)
      else layers[name](place,x,51,4,age,reduced)
    }
    for(const p of Object.values(pools))p.finish()
    return key=>scene.children.filter(o=>o.name===key&&o.visible)
  }
  return draw
}

test('Wang emitters retain both mobile tiers and the five second emission cap',()=>{
  assert.equal(wind.duration,winterInterval*winterPulses)
  assert.equal(wind.rate,5)
  assert.equal(wind.limit,5)
  assert.equal(standard.impact.frames.length,62)
  assert.equal(standard.impact.rate,60)
  assert.equal(eco.impact.life,.35)
  for(const tier of [standard,eco]){
    assert.equal(tier.floor.life,frostDuration)
    assert.equal(tier.prison.cracks.life,crackDuration)
    assert.equal(tier.prison.wall.life,.8)
    assert.equal(tier.prison.fracture.life,.2)
  }
  const source=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const key of ['ground','wind','mist','flash','fracture','cracks','freeze','glint'])
    assert.equal(source['winter-'+key+'.png'].match,'visual')
  const schedule=windSchedule(wind)
  assert.deepEqual(schedule,windSchedule(wind))
  assert.deepEqual(schedule.slice(0,5).map(p=>p.start),[0,.2,.4,.6,.8])
  for(const p of schedule){
    for(const key of ['alpha','size','spin','angle','life']){
      assert.ok(p[key]>=Math.min(...wind[key])&&p[key]<=Math.max(...wind[key]))
    }
    assert.equal(particleFrame(p,0),undefined)
    assert.equal(particleFrame(p,p.life),undefined)
  }
  for(let i=0;i<600;i++){
    const age=i/120
    assert.ok(schedule.filter(p=>age>=p.start&&age<p.start+p.life).length<=5)
  }
})

test('overlapping Shattered Ice clips keep independent UVs and leave the storm untouched',()=>{
  const draw=stage()
  const visible=draw(['impact',.1],['impact',.2,false,46],['storm',.9])
  const [a,b]=visible(data.burst.name)
  assert.notEqual(a.material.map,b.material.map)
  close(a.material.map.offset.x,standard.impact.frames[6][3])
  close(b.material.map.offset.y,standard.impact.frames[12][4])
  close(a.scale.x,.4)
  close(b.scale.x,.8)
  close(visible(data.storm.name)[0].material.map.offset.y,0)
  assert.equal(visible(data.wind.name).length,5)
  assert.equal(new Set(visible(data.wind.name).map(o=>o.material.opacity)).size,5)
  const next=draw(['impact',.8],['storm',4.7])
  assert.equal(next(data.burst.name).length,1)
  close(next(data.burst.name)[0].material.map.offset.y,standard.impact.frames[48][4])
  assert.equal(draw(['impact',1.05])(data.burst.name).length,0)
  assert.equal(draw(['impact',1.31])('Ice_bo_02').length,1)
  assert.equal(draw(['impact',1.5])('Ice_bo_02').length,0)
})

test('shard, ground and impact visibility are independent of the storm and reduced motion',()=>{
  for(const low of [true,false]){
    const draw=stage(low)
    const simplified=draw(['impact',.1,true],['prison',.1,true],['storm',1,true])
    assert.equal(simplified(data.wind.name).length,0)
    assert.equal(simplified(data.storm.name).length,1)
    assert.equal(simplified(data.burst.name).length,0)
    assert.equal(simplified('Ice_bo_02').length,1)
    assert.equal(simplified(data.tracks.fracture.name).length,0)
    const normal=draw(['prison',.1],['impact',.1])
    assert.equal(normal('Glow_CPxs_kx_035').length,Number(!low))
    assert.equal(normal(data.tracks.fracture.name).length,1)
    const late=draw(['prison',.85],['impact',.4])
    assert.equal(late(data.cage.name).length,0)
    assert.equal(late('magic_CPxs_kx_018').length,1)
    assert.equal(late(data.burst.name).length,Number(!low))
    assert.equal(draw(['prison',1.7])('magic_CPxs_kx_018').length,0)
  }
})

test('the snow batch samples world height and angle identically after a seek and clears between casts',()=>{
  for(const low of [true,false]){
    const scene=new Scene(),pools={}
    const maps=Object.fromEntries(['mist','wind','ground','flash','cracks','fracture','ripple','spark','spark-low','flakes','freeze','glint']
      .map(k=>[k,new Texture()]))
    const layers=winterLayers(scene,pools,data,low,maps)
    const frame=(age,reduced=false)=>{
      layers.storm(name=>pools[name].take(),50,47,5,age,reduced,-Math.PI/2,scene.quaternion)
      for(const pool of Object.values(pools))pool.finish()
      const {mesh}=pools.snow
      const count=mesh.geometry.drawRange.count/6
      assert.equal(mesh.visible,count>0)
      return Array.from(mesh.geometry.attributes.position.array.slice(0,count*12))
    }
    const normal=frame(1)
    assert.equal(normal.length,12*(low?12:36))
    assert.notDeepEqual(normal,frame(2))
    assert.deepEqual(normal,frame(1))
    const heights=[]
    for(let i=0;i<normal.length;i+=12){
      const x=(normal[i]+normal[i+9])/2,y=(normal[i+1]+normal[i+10])/2,z=normal[i+2]
      assert.ok(Math.hypot(x-50,z-47)<5)
      heights.push(y)
    }
    assert.ok(Math.max(...heights)-Math.min(...heights)>3)
    assert.equal(frame(1,true).length,8*12)
    assert.deepEqual(frame(1,true),frame(2,true))
    assert.deepEqual(frame(5),[])
    assert.deepEqual(frame(-.51),[])
  }
})

test('confirmed hits emit independent rings at their landing coordinates, including during the next fall',async()=>{
  const {winterLandings}=await import('../web/winter-effects.js')
  const target={x:70},late={},blocked={},hidden={}
  const impacts=[{unit:target,x:52,scan:0},{unit:late,x:53,scan:1},
    {unit:blocked,x:54,scan:1,blocked:true},{unit:hidden,x:55,scan:1}]
  const sample=active=>{
    const hits=[]
    winterLandings({impacts},active,new Set([hidden]),(u,p,age)=>hits.push([p.x,Math.round(age*1000)]))
    return hits
  }
  assert.deepEqual(sample(-.01),[])
  assert.deepEqual(sample(0),[[52,0]])
  assert.deepEqual(sample(.21),[[52,210],[53,110]])
  assert.deepEqual(sample(.3),[[53,200]])
  assert.deepEqual(sample(.4),[])
  for(const low of [true,false]){
    const draw=stage(low)
    const visible=draw(['landing',.21,false,52],['landing',.11,false,53])
    const bursts=visible('WinterSpark')
    assert.deepEqual(bursts.map(m=>m.position.x),[52,53])
    assert.ok(bursts[0].material.opacity<bursts[1].material.opacity)
    assert.equal(visible('Ice_bo_03').length,low?0:2)
    assert.equal(draw(['landing',.3])('WinterSpark').length,0)
  }
})

test('the prison patch follows its own victim and stops with control on both graphics tiers',()=>{
  const {freeze,glint}=winterParticles
  assert.equal(glint.life,.25)
  assert.equal(freeze.life,10)
  assert.equal(freeze.lift,.25)
  assert.equal(Math.round(freeze.width[1][0]*freeze.life*1000),114)
  assert.deepEqual(winterParticles['freeze-low'].width,freeze.width)
  for(const low of [false,true]){
    const draw=stage(low),patch='Ice_xjj_02',flash='paokou_van_01'
    const sample=draw(['freeze',.05,false,38],['freeze',.35,false,44])
    const [first,second]=sample(patch)
    assert.equal(sample(flash).length,low?0:1)
    assert.deepEqual([first.position.x,second.position.x],[38,44])
    assert.ok(first.scale.x<second.scale.x)
    assert.ok(first.material.opacity<second.material.opacity)
    assert.equal(second.scale.x,4)
    close(first.rotation.x,low?0:-Math.PI/2)
    const reduced=draw(['freeze',.05,true])
    assert.equal(reduced(patch).length,1)
    assert.equal(reduced(patch)[0].scale.x,4)
    assert.equal(reduced(flash).length,0)
    assert.equal(draw(['freeze',.05,false,38,0])(patch).length,0)
    assert.equal(draw(['freeze',.25])(flash).length,0)
    assert.equal(draw(['freeze',.05])(flash).length,low?0:1)
    assert.equal(draw()(patch).length,0)
  }
})

test('all five growing crystals stay rooted at the same point as they expand',()=>{
  const model=JSON.parse(readFileSync('web/assets/winter-shard.json'))
  const heights=model.position.filter((n,i)=>i%3===1)
  const top=Math.min(...heights),base=Math.max(...heights)
  for(const preview of [false,true]){
    function points(growth){
      const meshes=[]
      freezeCage((name,x,y,z)=>{
        assert.equal(name,'ice')
        const mesh=new Mesh()
        mesh.position.set(x,y,z)
        meshes.push(mesh)
        return mesh
      },50,52,preview?.58:1,growth,preview)
      assert.equal(meshes.length,5)
      return meshes.map(m=>{
        const foot=m.localToWorld(new Vector3(0,base,0))
        const tip=m.localToWorld(new Vector3(0,top,0))
        close(foot.y,0)
        assert.ok(tip.y>0)
        assert.ok(Math.hypot(tip.x-50,tip.z-52)>Math.hypot(foot.x-50,foot.z-52))
        return foot
      })
    }
    const full=points(1)
    points(.21).forEach((p,i)=>close(p.distanceTo(full[i]),0))
  }
})
