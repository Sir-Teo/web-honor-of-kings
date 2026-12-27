import {test} from 'node:test'
import assert from 'node:assert/strict'
import {areaLanding,shape} from '../web/aim.js'
import {Group} from '../web/lib/three.module.min.js'
import {castAreas,groundAim} from '../web/ground-aim.js'
import {heroes} from '../web/heroes.js'
import {iceBurstRadius} from '../web/zhaojun.js'

function preview(id,slot){
  const hero=heroes.find(h=>h.id===id)
  return {winner:null,player:{hero,hp:100,x:50,y:50},
    input:{shape:shape(hero,slot),preview:{x:.6,y:-.8,fraction:.5}}}
}

test('area previews preserve placement, damage radii and inner bonuses across every kit',()=>{
  for(const hero of heroes)for(const slot of [0,1,2]){
    const g=preview(hero.id,slot),{shape:s,preview:v}=g.input
    const marks=castAreas(g)
    if(s.kind==='area'){
      assert.deepEqual(marks.map(m=>m.radius),s.inner?[s.width,s.inner]:[s.width])
      for(const mark of marks){
        assert.equal(mark.name,'zone')
        assert.deepEqual(mark.point,areaLanding(g.player,s,v))
      }
    }else if(s.kind==='box'){
      assert.equal(marks.length,1)
      const [{point,name,angle,radius,depth}]=marks
      assert.deepEqual(point,{x:51.2,y:48.4})
      assert.deepEqual([name,angle,radius,depth],['line',Math.atan2(v.y,v.x)-Math.PI/2,1.5,2.5])
    }else if(s.kind==='sector'){
      assert.equal(marks.length,1)
      assert.equal(marks[0].radius,s.reach)
      assert.equal(marks[0].point,g.player)
      assert.equal(marks[0].angle,Math.atan2(v.y,v.x))
      assert.equal(marks[0].name,'sector200')
    }else if(s.kind==='self'&&s.inner){
      assert.equal(marks[0].radius,s.inner)
      assert.equal(marks[0].point,g.player)
    }else assert.equal(marks,undefined)
    if(marks){
      for(const flag of ['castError','dashPath','cancel']){
        g.input[flag]=true
        assert.equal(castAreas(g),undefined)
        delete g.input[flag]
      }
      g.player.hp=0
      assert.equal(castAreas(g),undefined)
      g.player.hp=1
      g.winner=0
      assert.equal(castAreas(g),undefined)
    }
  }
})

test('Arthur tracks a moving target, Dian Wei stops short, ice burst stays with the caster',()=>{
  const target={x:56,y:50}
  const arthur=preview(166,2),dian=preview(129,2),ice=preview(152,2)
  arthur.input.castTarget=dian.input.castTarget=target
  const sample=u=>({x:u.x-.25,y:u.y})
  assert.deepEqual(castAreas(arthur,sample)[0].point,sample(target))
  assert.deepEqual(castAreas(dian,sample),[{name:'line',point:{x:56.9,y:50},
    radius:1.25,depth:2,angle:-Math.PI/2,opacity:.8}])
  ice.player.shield=1
  const [burst,storm]=castAreas(ice,sample)
  assert.equal(burst.radius,iceBurstRadius)
  assert.deepEqual(burst.point,sample(ice.player))
  ice.player.shield=0
  assert.deepEqual(castAreas(ice,sample),[storm])
})

test('Dian Wei aims along his previous facing when a target overlaps his center',()=>{
  const g=preview(129,2)
  g.player.face={x:0,y:-1}
  g.input.castTarget={x:50,y:50}
  const [box]=castAreas(g)
  assert.equal(box.angle,-Math.PI)
  assert.deepEqual(box.point,{x:50,y:48.6})
})

test('Lian Po previews the three damage bands and a reachable Tremor landing',()=>{
  const g=preview(105,1)
  assert.equal(g.input.shape.reach,5)
  assert.deepEqual(castAreas(g).map(m=>m.radius),[1.6,3.3])
  const leap=preview(105,2)
  Object.assign(leap.player,{x:43,y:41})
  leap.input.preview={x:1,y:0,distance:5}
  const marks=castAreas(leap)
  assert.deepEqual(marks.map(m=>m.radius),[5,3.5])
  assert.ok(marks[0].point.x<48)
  assert.deepEqual(marks[0].point,marks[1].point)
})

test('WebGL prepares the basic attack strip for both piercing ranged heroes',async t=>{
  const previous=globalThis.Image
  globalThis.Image=class {}
  t.after(()=>{
    if(previous)globalThis.Image=previous
    else delete globalThis.Image
  })
  for(const id of [110,112]){
    const g=preview(id,0),scene=new Group()
    g.settings={}
    const tex=async()=>({image:{width:256,height:256}})
    const view=await groundAim(scene,tex,[],g,()=>false)
    view.place([{name:'line',point:g.player,radius:1,depth:5,angle:0,opacity:.6}])
    const strip=scene.getObjectByName('Cast area line0')
    assert.ok(strip.visible)
    view.place(null)
    assert.ok(!strip.visible)
  }
})
