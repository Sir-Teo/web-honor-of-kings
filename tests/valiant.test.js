import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Texture} from '../web/lib/three.module.min.js'
import {valiantEffects} from '../web/valiant-effects.js'
import {Match} from '../web/game.js'
import {heroes} from '../web/heroes.js'
import {chargeWindow} from '../web/arthur.js'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const {valiant:data}=asset('arthur')
const sources=asset('sources')

function pool(low){
  const scene=new Scene(),burst=low?data.glow:data.ring
  const effects=valiantEffects(scene,data,burst,new Texture(),new Texture())
  function finish(){
    effects.finish()
    return scene.children.filter(o=>o.visible)
  }
  function sample(t){
    effects.draw(t,{x:50,y:50},Math.PI/2)
    return finish()
  }
  return {effects,sample,finish}
}

test('both Valiant Charge renderers follow their own APK material and emitter clocks',()=>{
  assert.equal(data.mesh.name,'fangpian_van_01')
  assert.equal(data.mesh.index.length,6)
  assert.equal(data.blade.delay,.2)
  assert.ok(Math.abs(data.blade.spin+800*Math.PI/180)<.0001)
  for(const low of [false,true]){
    const burst=low?data.glow:data.ring,lod=low?4:3
    assert.equal(sources['arthur/charge/LOD'+lod].prefab,'XiangYu_attack_spell01_LOD'+lod)
    for(const layer of [burst,data.blade]){
      assert.equal(layer.life,.25)
      assert.equal(sources[layer.map+'.png'].match,'visual')
      for(const type of ['material','texture'])assert.ok(sources[layer.map+'/'+type])
    }
    assert.equal(burst.delay,.26)
    const {sample}=pool(low)
    assert.deepEqual(sample(.199),[])
    assert.deepEqual(sample(.24).map(m=>m.name),['valiant-blade'])
    const [arc,wave]=sample(10/30)
    assert.equal(wave.name,low?'valiant-glow':'valiant-ring')
    assert.ok(arc.material.opacity>.8&&wave.material.opacity>0)
    assert.ok(Math.abs(arc.position.y-1.705)<1e-6)
    const [tail]=sample(.5099)
    assert.equal(tail.name,wave.name)
    assert.ok(Math.abs(Math.abs(tail.scale.x)-(low?5:6.25))<.01)
    assert.deepEqual(sample(.51),[])
  }
})

test('a charged swing survives buff consumption at point blank or during a dash and expires on the next attack',()=>{
  for(const distance of [1,6])for(const swing of [0,1]){
    const g=new Match(heroes[0]),u=g.player,v=g.heroes[5]
    g.bot=g.defend=()=>{}
    g.wave=Infinity
    Object.assign(u,{x:50,y:50,ranks:[1,1,1],bonus:{speed:swing?90:0}})
    Object.assign(v,{x:50+distance,y:50,hp:10000,max:10000})
    assert.ok(g.cast(u,0))
    assert.equal(u.charge,chargeWindow)
    g.tick(.25)
    if(swing)Object.assign(u,{attackAt:-1,swing:0})
    g.attack(u,v)
    assert.equal(u.charge,0)
    assert.equal(!!u.chargeDash,distance===6)
    const m=u.swingMotion
    assert.equal(m.valiant,true)
    assert.equal(m.action,'Atk'+(swing+1))
    g.tick(m.contact-g.time+.01)
    const {effects,finish}=pool(false)
    const read=()=>{
      effects.battle(u,g.time,g.time+.012,u)
      return finish()
    }
    assert.equal(m.landed,g.time)
    const [blade,wave]=read()
    assert.equal(blade.name,'valiant-blade')
    assert.equal(wave.name,'valiant-ring')
    assert.equal(blade.position.x,u.x)
    u.stun=g.time+.2
    assert.deepEqual(read(),[])
    g.tick(1)
    g.attack(u,v)
    assert.equal(u.swingMotion.valiant,undefined)
  }
})

