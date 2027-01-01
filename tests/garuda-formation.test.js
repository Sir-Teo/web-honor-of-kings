import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Texture,TextureLoader,Scene} from '../web/lib/three.module.min.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {formationLayers} from '../web/garuda-formation.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const data=JSON.parse(readFileSync('web/assets/feathers.json'))
const {poses,clips,meshes}=data.formation
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-4,a+' != '+b)

test('all four skill02 prefabs bind two spin rates and discrete activation tracks',()=>{
  const sources=JSON.parse(readFileSync('web/assets/sources.json'))
  for(const side of ['enemy','ally']){
    const {frames,rate}=clips[side]
    assert.equal(rate,30)
    assert.equal(frames.length,106)
    assert.deepEqual([71,72,81,82,104].map(i=>[frames[i][11],frames[i][15]]),
      [[1,0],[1,1],[1,1],[0,1],[0,0]])
    for(const tier of [3,4]){
      const key=side+tier
      assert.ok(sources['garuda/formation/'+key])
      assert.equal(poses[key].dart.spin,150)
      assert.equal(poses[key].blades.spin,1000)
      assert.equal(!!poses[key].rim,side==='enemy'&&tier===3)
      assert.equal(!!poses[key].ground,tier===3)
    }
  }
  for(const name of ['crest','hostile','blessing','aura','remnant','rim','ground']){
    const ref=sources['garuda-'+name+'.png']
    assert.ok(sources[ref.texture])
    assert.equal(ref.match,['crest','hostile','blessing'].includes(name)?'visual':'substitute')
  }
})

for(const low of [false,true])for(const side of ['enemy','ally']){
  test(side+' formation, shield and replay poses on LOD'+(low?4:3),async t=>{
    const urls=[]
    t.mock.method(TextureLoader.prototype,'loadAsync',async url=>{urls.push(url);return new Texture()})
    const scene=new Scene(),enemy=side==='enemy'
    const layers=await formationLayers(scene,data,new Texture(),low,new Set([side]))
    const loaded=name=>urls.includes('assets/garuda-'+name+'.png')
    assert.equal(loaded('crest'),!enemy)
    assert.equal(loaded('hostile'),enemy)
    assert.equal(loaded('ground'),!low)
    assert.equal(loaded('rim'),enemy&&!low)
    function draw(age,reduced=false){
      layers.draw(34,51,age,4,enemy,reduced)
      layers.finish()
    }
    const get=name=>scene.getObjectByName(name)
    const shown=name=>!!get(name)?.visible
    draw(.45)
    assert.ok(shown(meshes.crest.name))
    assert.equal(shown(meshes.rim.name),enemy&&!low)
    const central=get(data.dart.name),wings=get(data.blades.name)
    const q1=central.quaternion.clone(),q2=wings.quaternion.clone()
    near(central.position.x,34-poses[side+(low?4:3)].dart.p[0]*4/3.32)
    draw(.55)
    near(q1.angleTo(central.quaternion),15*Math.PI/180)
    near(q2.angleTo(wings.quaternion),100*Math.PI/180)
    draw(3.1)
    assert.ok(!wings.visible&&!central.visible&&!shown(meshes.crest.name))
    assert.ok(shown(meshes.remnant.name))
    draw(3.5)
    assert.ok(scene.children.every(m=>!m.visible))
    draw(.45)
    assert.ok(q1.equals(central.quaternion))
    assert.ok(q2.equals(wings.quaternion))
    draw(.52,true)
    wings.updateMatrix()
    const pose=wings.matrix.clone()
    draw(1.8,true)
    wings.updateMatrix()
    assert.deepEqual(pose,wings.matrix)
    layers.burst(40,50,.22,5)
    layers.shield(41,51,.22)
    layers.finish()
    assert.equal(get(meshes.blessing.name).position.x,40)
    assert.equal(get('anguang').position.x,41)
    assert.equal(get('anguang').position.y,1.25)
    layers.burst(40,50,.63,5)
    layers.shield(42,51,.63)
    layers.finish()
    assert.ok(!shown(meshes.blessing.name)&&shown('anguang'))
    layers.finish()
    assert.ok(scene.children.every(m=>!m.visible))
  })
}

test('rewind preserves the cast team, ground origin, moving shield and post-damage fade',()=>{
  const g=new Match(heroes.find(h=>h.id===110)),u=g.player
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:40,y:48,ranks:[1,1,1]})
  beginRecording(g)
  assert.ok(g.cast(u,0,{x:1,y:0}))
  const frames=[]
  function snapshot(game){
    return game.fx.filter(f=>f.kind==='formation'||f.blessing)
      .map(f=>[f.kind,f.team,f.blessing,f.p.x,f.p.y,f.duration])
  }
  for(let i=0;i<135;i++){
    if(i===30)assert.ok(g.cast(u,1))
    u.y+=.02
    g.tick(1/30)
    captureFrame(g)
    frames.push([g.time,snapshot(g),u.shield,u.wingSpeed])
  }
  assert.equal(frames[35][1].length,2)
  assert.equal(frames[90][1][0][1],u.team)
  assert.equal(frames[110][1].length,1)
  assert.equal(frames[115][1].length,0)
  assert.ok(frames.at(-1)[0]>u.wingSpeed&&u.shield>0)
  const {seek,game}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [time,fx,shield,speed] of frames.reverse()){
    seek(time,0)
    assert.deepEqual(snapshot(game),fx)
    assert.equal(game.player.shield,shield)
    assert.equal(game.player.wingSpeed,speed)
  }
})

test('formation catches a late entrant at the next 250 ms scan and respects the 400 ms repeat delay',()=>{
  const g=new Match(heroes.find(h=>h.id===110)),u=g.player,e=g.heroes[5]
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:40,y:48,ranks:[1,1,1]})
  Object.assign(e,{x:45,y:48})
  const hits=[]
  assert.ok(g.cast(u,0,{x:1,y:0,distance:5}))
  for(let i=1;i<=102;i++){
    if(i===23)e.x=48.01
    if(i===30)e.x=48
    const hp=e.hp
    g.tick(1/30)
    if(e.hp<hp)hits.push(i)
    if(i===24)assert.ok(!(e.featherSlow>g.time))
  }
  // The first check missed. The second is at 1.05 seconds, rounded
  // up to tick 32. Each later check of this victim skips one scan.
  assert.deepEqual(hits,[32,47,62,77,92])
  assert.equal(e.max-e.hp,750)
})

test('Golden Winged Blessing strikes once at the four-unit boundary',()=>{
  const g=new Match(heroes.find(h=>h.id===110)),u=g.player
  g.wave=Infinity;g.bot=g.defend=()=>{}
  Object.assign(u,{x:40,y:48,ranks:[1,1,1]})
  const inRange=g.add(1,'minion',{x:44,y:48},1000,0,0)
  const outside=g.add(1,'minion',{x:44.01,y:48},1000,0,0)
  g.cast(u,1)
  assert.equal(inRange.hp,800)
  assert.equal(outside.hp,1000)
  g.tick(.5)
  assert.equal(inRange.hp,800)
})
