import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {weaponSwings} from '../web/weapon-swings.js'
import {prepareMelee} from '../web/melee.js'
import {strikes} from '../web/assets/strike-origins.js'
import {fieldLift} from '../web/attack-motion.js'
import {particleAngle} from '../web/particle-frame.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const read=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const sources=read('sources')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,`${a} vs ${b}`)
const point={x:12,y:35}

function setup(id,tier,preview=false){
  const scene=preview?new T.Group():new T.Scene()
  const data=read(id+'-swings-'+tier)
  const maps=new Map(data.layers.flat().map(l=>[l.file,new T.Texture()]))
  const fx=weaponSwings(scene,id,data,maps,tier===4)
  function finish(){
    fx.finish()
    scene.updateMatrixWorld(true)
    return scene.children.filter(o=>o.visible)
  }
  return {data,fx,finish}
}

function attack(id,swing,duration){
  const u={hero:{id},hp:1,face:{x:1,y:0},action:'Atk'+(swing+1),swing,attackAt:1,busy:1+duration}
  const shot={u}
  prepareMelee(shot)
  const t=u.swingMotion.landed=shot.meleeAt+.008
  return {u,t}
}

test('each staff, axe, blade, sword and hammer attack links its mobile prefab, material, texture and mesh',()=>{
  const keys=new Set(),textures=new Set()
  for(const id of [117,129,153,166,167])for(const tier of [3,4]){
    const {data}=setup(id,tier)
    const name={117:'zhongwuyan',129:'DianWei',153:'LanLingWang',166:'XiangYu',167:'Wukong'}[id]
    for(const [i,layers] of data.layers.entries()){
      const effect=id===153&&i===2?4:i+1
      keys.add(sources[`swings/${name}_attack_0${effect}_LOD${tier}/prefab`].key)
      for(const layer of layers){
        for(const role of ['Material','Texture2D'])assert.ok(sources['swings/'+layer.name+'/'+role])
        assert.equal(sources[layer.file].match,'visual')
        textures.add(layer.file)
        if(layer.mesh){
          const g=data.geometry[layer.mesh]
          assert.ok(sources['swings/'+layer.mesh+'/Mesh'])
          assert.equal(g.position.length/3,g.uv.length/2)
          assert.ok(g.index.every(j=>j>=0&&j<g.position.length/3))
        }
      }
    }
  }
  assert.equal(keys.size,28)
  assert.equal(textures.size,20)
})

test('Arthur’s two arcs follow the sword tip in previews and at variable attack speeds',()=>{
  for(const tier of [3,4])for(const i of [0,1]){
    const [frame,x,y,z]=strikes[166][i]
    const preview=setup(166,tier,true)
    const {fx,finish,data}=setup(166,tier)
    assert.equal(data.layers[i][0].delay,.28)
    assert.equal(data.layers[i][0].life,.15)
    const glint=mesh=>new T.Vector3().fromArray(data.glint).applyMatrix4(mesh.matrixWorld)
    preview.fx.draw(i,frame/30)
    near(glint(preview.finish()[0]).distanceTo(new T.Vector3(x,y,z)),0)
    for(const duration of [.42,.88]){
      const {u,t}=attack(166,i,duration)
      fx.battle(u,t,t+.02,point)
      const tip=new T.Vector3(point.x+z*1.25,fieldLift+y*1.25,point.y+x*1.25)
      near(glint(finish()[0]).distanceTo(tip),0)
      fx.battle(u,u.busy,u.busy,point)
      assert.deepEqual(finish(),[])
    }
  }
})

test('Arthur’s live blade transforms and opacity survive a reverse 3D replay seek',()=>{
  const g=new Match(heroes.find(h=>h.id===166)),u=g.player,v=g.heroes[5]
  Object.assign(u,{x:50,y:50})
  Object.assign(v,{x:53,y:50,hp:20000,max:20000})
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  const {fx,finish}=setup(166,3)
  function pose(game){
    fx.battle(game.player,game.time,game.time,game.player)
    return finish().map(mesh=>[mesh.material.opacity,...mesh.matrixWorld.elements])
  }
  beginRecording(g)
  const samples=[]
  for(let i=0;i<2;i++){
    g.time+=1
    g.attack(u,v)
    assert.equal(u.action,'Atk'+(i+1))
    captureFrame(g)
    const hit=g.shots[0].meleeAt
    g.tick(hit-g.time+.003)
    captureFrame(g)
    const blade=pose(g)
    assert.equal(blade.length,1)
    samples.push([g.time,blade])
    g.tick(.25)
    captureFrame(g)
    assert.deepEqual(pose(g),[])
    samples.push([g.time,[]])
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [time,expected] of samples.reverse()){
    seek(time,0)
    assert.deepEqual(pose(game),expected)
  }
})

test('Gao keeps the blade fade on Low and adds two layers to each swing on Standard',()=>{
  for(const tier of [3,4]){
    const {data,fx,finish}=setup(153,tier,true)
    const blade=data.geometry['shadow-blade']
    assert.equal(blade.rgba.length,42*4)
    assert.equal(new Set(blade.rgba.filter((_,i)=>i%4===3)).size,6)
    for(const i of [0,1]){
      fx.draw(i,.3)
      const names=finish().map(m=>m.name).sort()
      assert.deepEqual(names,tier===4?['swing-shadow-blade']:
        ['swing-shadow-base','swing-shadow-blade','swing-shadow-glow'])
      fx.draw(i,.61)
      assert.deepEqual(finish(),[])
    }
  }
})

test('Gao’s third thrust plays attack_04 once and seeks across independent fades',()=>{
  for(const tier of [3,4]){
    const {data,fx,finish}=setup(153,tier)
    const layers=data.layers[2]
    const high=tier===3
    const names=high?['shadow-flare','shadow-ray','shadow-trail']:['shadow-ray']
    assert.deepEqual(layers.map(l=>l.name),names)
    assert.ok(layers.every(l=>l.count===1&&l.delay===.2))
    if(high)assert.equal(layers[2].file,'sling-trail.png')
    const sample=t=>{
      fx.draw(2,t,point)
      return finish().map(m=>[m.name.slice(6),m.matrix.toArray()])
    }
    assert.deepEqual(sample(.19),[])
    const atContact=sample(.3)
    assert.deepEqual(atContact.map(x=>x[0]).sort(),names)
    const [,matrix]=atContact.find(x=>x[0]==='shadow-ray')
    // The ray changes width but holds its length at 0.4 × 9 units.
    near(Math.hypot(...matrix.slice(0,3)),3.6)
    near(matrix[14],point.y-.911+1+1.8)
    assert.deepEqual(sample(.36).map(x=>x[0]).sort(),high?['shadow-flare','shadow-trail']:[])
    assert.deepEqual(sample(.46).map(x=>x[0]),high?['shadow-flare']:[])
    assert.deepEqual(sample(.51),[])
    assert.deepEqual(sample(.3),atContact)
    for(const duration of [.25,.5,1]){
      const {u,t}=attack(153,2,duration)
      fx.battle(u,t,t,point)
      assert.deepEqual(finish().map(m=>m.name.slice(6)).sort(),names)
    }
  }
})

test('the low tier retains the rotating axe edge and blade but omits the shadow and halo',()=>{
  for(const tier of [3,4]){
    const {layers,geometry}=read('129-swings-'+tier)
    assert.equal(layers.length,3)
    for(const swing of layers){
      assert.deepEqual(swing.map(l=>l.name),tier===3?
        ['axe-shadow','axe-blade','axe-edge','axe-halo']:['axe-blade','axe-edge'])
      for(const layer of swing){
        assert.equal(layer.limit,1)
        assert.ok(layer.hierarchy)
        if(layer.name==='axe-halo')assert.equal(layer.count,30)
        else assert.ok(geometry[layer.mesh].rgba.some((v,i)=>i%4===3&&v<1))
        if(layer.name==='axe-edge')near(layer.angularVelocity[0][1],-50*Math.PI/3)
        if(layer.name==='axe-shadow')assert.ok(layer.length.length&&layer.depth.length)
      }
    }
  }
})

test('Dian Wei’s outer rim meets the moving axe head on the damage tick in both tiers',()=>{
  for(const tier of [3,4]){
    const {data,fx,finish}=setup(129,tier)
    const preview=setup(129,tier,true)
    const arc=data.geometry['axe-arc']
    assert.equal(arc.rgba[98*4+3],1)
    const rim=new T.Vector3().fromArray(arc.position,98*3)
    function check(meshes,target){
      assert.equal(meshes.length,tier===3?4:2)
      const blade=meshes.find(m=>m.name==='swing-axe-blade')
      assert.equal(blade.material.blending,T.NormalBlending)
      assert.ok(meshes.every(m=>m.matrixWorld.elements.every(Number.isFinite)&&m.material.opacity>0))
      near(rim.clone().applyMatrix4(blade.matrixWorld).distanceTo(target),0)
      return blade.material.opacity
    }
    for(const [i,[frame,x,y,z]] of strikes[129].entries()){
      preview.fx.draw(i,frame/30)
      check(preview.finish(),new T.Vector3(x,y,z))
      for(const duration of [.22,.32,.5]){
        const {u,t}=attack(129,i,duration)
        fx.battle(u,t,t+.014,point)
        const opacity=check(finish(),new T.Vector3(point.x+z,fieldLift+y,point.y+x))
        u.swingMotion.step=t
        fx.battle(u,t,t+.08,point)
        near(finish().find(m=>m.name==='swing-axe-blade').material.opacity,opacity/2)
        fx.battle(u,t,t+.16,point)
        assert.equal(finish().length,0)
        for(const change of [{stun:t+1},{hp:0},{action:'Spell4'}]){
          fx.battle({...u,...change},t,t,point)
          assert.equal(finish().length,0)
        }
      }
    }
  }
})

test('the axe edge integrates the APK spin curve on an absolute clock',()=>{
  const layer=read('129-swings-4').layers[0].find(l=>l.name==='axe-edge')
  const angle=age=>particleAngle(layer,age,layer.angularVelocity)
  near(angle(0),80*Math.PI/180)
  near(angle(.05),-.49048634)
  near(angle(.2),angle(.5))
  near(angle(.05),-.49048634)
})

test('long axe swings follow target distance at windup, then reset on a close attack',()=>{
  for(const tier of [3,4]){
    const {data,fx,finish}=setup(129,tier)
    const rim=new T.Vector3().fromArray(data.geometry['axe-arc'].position,98*3)
    for(const [i,[,x,y,z]] of strikes[129].entries()){
      const prefab=`swings/DianWei_attack_0${i+1}_A_LOD${tier}/prefab`
      assert.ok(sources[prefab].sha256)
      for(const [distance,range,extension] of [[5.3,5.3,2.1],[4.6,5.3,1.4],[3.55,3.55,.35],[2,5.3,0]]){
        const u={hero:{id:129,range:3.2},range,hp:1,x:0,y:0,face:{x:0,y:1},action:'Atk'+(i+1),swing:i,attackAt:1,busy:1.4}
        const shot={u,v:{x:0,y:distance}}
        prepareMelee(shot)
        near(u.swingMotion.axeExtension,extension)
        u.range=u.hero.range
        shot.v.y=2
        const t=u.swingMotion.landed=shot.meleeAt+.004
        fx.battle(u,t,t,point)
        const blade=finish().find(m=>m.name==='swing-axe-blade')
        const target=new T.Vector3(point.x-x,fieldLift+y,point.y+z+extension)
        near(rim.clone().applyMatrix4(blade.matrixWorld).distanceTo(target),0)
        const layer=data.layers[i].find(l=>l.name==='axe-blade')
        const alpha=(extension?layer.extended:layer).opacity[0][1]
        near(blade.material.opacity,alpha*.68)
      }
    }
  }
})

test('a confirmed swing holds its own contact frame at every attack speed, then yields to movement',()=>{
  for(const id of [117,167])for(const tier of [3,4]){
    const {fx,finish}=setup(id,tier)
    for(const i of [0,1,2]){
      let original
      for(const speed of [.32,.43,.5]){
        const {u,t}=attack(id,i,speed)
        const floor=id===117&&i===2
        // Sample five clip frames after contact, accounting for the
        // fractional tick already consumed by the confirmed hit.
        const age=floor?t+(u.busy-t)*5/(41-14):t
        fx.battle(u,age,age,point)
        const shown=finish()
        assert.equal(shown.length,floor?(tier===3?3:4):i===2&&tier===3?2:1)
        for(const mesh of shown){
          assert.ok(mesh.matrixWorld.elements.every(Number.isFinite))
          assert.ok(mesh.material.opacity>0)
        }
        // A tick can land after the exact contact frame. Rendering the
        // next fraction of that same tick must still display the contact.
        if(!original)original=shown[0].matrixWorld.clone()
        else original.elements.forEach((v,j)=>near(v,shown[0].matrixWorld.elements[j]))
        if(floor)continue
        const opacity=shown[0].material.opacity
        u.swingMotion.step=t
        fx.battle(u,t,t+.08,point)
        near(finish()[0].material.opacity,opacity*.5)
        fx.battle(u,t,t+.17,point)
        assert.equal(finish().length,0)
      }
    }
  }
})

test('the hammer rings start below the weapon and keep their original delay and burst counts',()=>{
  for(const tier of [3,4]){
    const {fx,finish}=setup(117,tier)
    const [frame,side,,forward]=strikes[117][2],floor=(frame+1)/30
    fx.draw(2,floor-.001,point)
    assert.equal(finish().length,0)
    fx.draw(2,floor+.01,point)
    const rings=finish()
    assert.equal(rings.length,2)
    for(const ring of rings){
      near(ring.matrixWorld.elements[12],point.x-side)
      near(ring.matrixWorld.elements[14],point.y+forward)
    }
    fx.draw(2,floor+.12,point)
    assert.equal(finish().length,tier===3?3:4)
    fx.draw(2,floor+.61,point)
    assert.equal(finish().length,0)
  }
})

test('two simultaneous staff strikes keep separate transforms and never resume a cancelled pose',()=>{
  const {fx,finish}=setup(167,3)
  const {u,t}=attack(167,0,.4)
  fx.battle(u,t,t,point)
  fx.battle(u,t,t,{x:22,y:55})
  const [a,b]=finish()
  near(b.matrixWorld.elements[12]-a.matrixWorld.elements[12],10)
  near(b.matrixWorld.elements[14]-a.matrixWorld.elements[14],20)
  for(const change of [{stun:2},{hp:0},{attackAt:1.3},{action:'Atk4_2'},{action:'Spell1'}]){
    fx.battle({...u,...change},t,t,point)
    assert.equal(finish().length,0)
  }
})

test('preview alpha masks hide black quads and the thrust uses its selected atlas row',()=>{
  for(const tier of [3,4])for(const id of [167,117]){
    const {data,fx,finish}=setup(id,tier,true)
    for(let i=0;i<3;i++){
      fx.draw(i,strikes[id][i][0]/30+(id===117&&i===2?.17:0))
      const shown=finish()
      for(const layer of data.layers[i]){
        const {material}=shown.find(m=>m.name==='swing-'+layer.name)
        assert.equal(material.alphaMap===material.map,layer.opaque)
        if(layer.rows){
          near(material.map.repeat.y,1/layer.rows)
          near(material.map.offset.y,tier===3?0:.75)
        }
      }
    }
  }
})
