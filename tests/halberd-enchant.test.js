import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {animate,instantiate} from '../web/models.js'
import {enchantPool} from '../web/halberd-enchant.js'
import {heroes} from '../web/heroes.js'
import {Match} from '../web/game.js'
import {beginRecording,captureFrame,finishRecording} from '../web/map-recording.js'
import {fieldPlayback} from '../web/field-playback.js'

const asset=file=>JSON.parse(readFileSync(new URL('../web/assets/'+file+'.json',import.meta.url)))
const {enchant}=asset('lu-bu')

test('both mobile Lu Bu weapon prefabs share the enchanted blade and flash',()=>{
  const sources=asset('sources')
  for(const [name,n,triangles,life] of [['ms_2',220,178,30],['baodian',220,178,.3],['qiliu01',105,144,.5]]){
    const layer=enchant[name]
    assert.equal(layer.position.length,3*n)
    assert.equal(layer.rgba.length,4*n)
    assert.equal(layer.uv.length,2*n)
    assert.equal(layer.index.length,3*triangles)
    assert.ok(layer.index.every(j=>j>=0&&j<n))
    assert.equal(layer.life,life)
    assert.equal(layer.opacity[0][1],0)
    const ref=lod=>'lu-bu/enchant-lod'+lod+'/'+name+'/'
    for(const type of ['mesh','material',name==='baodian'?'_MainTex':'_MainTex1']){
      assert.ok(sources[ref(3)+type])
      if(name==='qiliu01')assert.ok(!sources[ref(4)+type])
      else assert.deepEqual(sources[ref(3)+type],sources[ref(4)+type])
    }
  }
  assert.deepEqual(enchant.ms_2.position,enchant.baodian.position)
  assert.notDeepEqual(enchant.ms_2.uv,enchant.baodian.uv)
})

test('the blade follows the point of the animated weapon in both mirrored preview and world space',()=>{
  const {nodes,parts}=asset('123')
  const rig=instantiate(nodes,parts,new T.Texture())
  const mesh=rig.children.find(o=>o.isSkinnedMesh),weapon=rig.getObjectByName('Bip001 Prop1')
  const scene=new T.Scene()
  scene.add(rig)
  rig.position.set(43,.1,52)
  rig.rotation.y=1.3
  const texture=new T.Texture()
  for(const parent of [scene,rig]){
    const pool=enchantPool(parent,enchant,texture,texture,false)
    for(const action of ['idle','run','atk1','atk2','atk3','atk4','spell1','spell2','spell3_1','spell3_2']){
      const clip=asset('123-'+action)
      for(let i=0;i<clip.rows.length;i++){
        animate(rig,clip,i/clip.rate,false,true)
        rig.updateMatrixWorld(true)
        pool.draw(weapon,1,false)
        pool.finish()
        scene.updateMatrixWorld(true)
        const blade=parent.children.find(m=>m.name===enchant.ms_2.name)
        const tip=mesh.getVertexPosition(663,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
        const light=blade.getVertexPosition(7,new T.Vector3()).applyMatrix4(blade.matrixWorld)
        assert.ok(tip.distanceTo(light)<.06,action+' frame '+i+' gap '+tip.distanceTo(light))
      }
    }
    pool.finish()
    assert.equal(parent.children.find(m=>m.name===enchant.ms_2.name).visible,false)
  }
})

test('saved matches restore contact, loss on a miss, and rewinding through the enchant',()=>{
  const g=new Match(heroes.find(h=>h.id===123)),p=g.player,e=g.heroes[5]
  g.bot=g.defend=()=>{}
  g.wave=Infinity
  Object.assign(p,{x:50,y:50,ranks:[1,1,1]})
  Object.assign(e,{x:55,y:50,hp:20000,max:20000})
  beginRecording(g)
  for(let i=0;i<181;i++){
    if(i===0||i===153)assert.ok(g.cast(p,0,{x:i===0?1:-1,y:0}))
    g.tick(1/30)
    captureFrame(g)
  }
  const {game,seek}=fieldPlayback(g,structuredClone(finishRecording(g).field))
  for(const [t,active] of [[.66,false],[.67,true],[5.76,true],[5.77,false],[.7,true],[0,false]]){
    seek(t,0)
    assert.equal(game.player.enchant>t,active,'at '+t)
  }
})
