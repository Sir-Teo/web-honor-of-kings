import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heroBounds,placeBars} from '../web/health.js'
import {instantiate,animate} from '../web/models.js'
import {heroes} from '../web/heroes.js'
import {Group,Texture} from '../web/lib/three.module.min.js'

const data=id=>JSON.parse(readFileSync('web/assets/'+id+'.json'))
const scale=20
const screen=({x,y},height)=>[400+scale*x,240+scale*(.8*y-.6*height)]
function actor(id,clip='idle'){
  const {nodes,parts}=data(id)
  const m=instantiate(nodes,parts,new Texture())
  animate(m,data(id+'-'+clip),.1)
  m.scale.multiplyScalar(1.25)
  m.updateMatrixWorld(true)
  return m
}

test('health layout follows the head and torso of every active hero rig',()=>{
  for(const {id} of heroes){
    const u={team:0}
    const m=actor(id)
    const bounds=heroBounds(u,m,screen,scale)
    const cached=heroBounds(u,m,screen,scale)
    assert.deepEqual(cached,bounds)
    for(const name of ['Bip001 Head','Bip001 Spine']){
      const pos=m.getObjectByName(name).matrixWorld.elements
      const [x,y]=screen({x:pos[12],y:pos[14]},pos[13])
      assert.ok(bounds.left<x&&bounds.right>x&&bounds.top<y&&bounds.bottom>y,id+' '+name)
    }
    // Canvas keeps a cached pose between raster updates.
    m.position.set(2,1,-1)
    const moved=heroBounds(u,m,screen,scale)
    assert.ok(Math.abs(moved.left-bounds.left-40)<1e-6)
    assert.ok(Math.abs(moved.top-bounds.top+28)<1e-6)
    m.visible=false
    assert.equal(heroBounds(u,m,screen,scale),undefined)
  }
})

test('Devara changes protected bounds with the active form',()=>{
  const m=new Group(),u={team:0}
  m.base=actor(537)
  m.transformed=actor('legacy')
  m.add(m.base,m.transformed)
  m.transformed.visible=false
  m.transformed.position.x=2
  m.updateMatrixWorld(true)
  assert.deepEqual(heroBounds(u,m,screen,scale),heroBounds(u,m.base,screen,scale))
  m.transformed.visible=true
  m.base.visible=false
  assert.deepEqual(heroBounds(u,m,screen,scale),heroBounds(u,m.transformed,screen,scale))
})

test('compact bars reserve space below for marks and recall, leaving Captivate to the side',()=>{
  for(const width of [48,65,105]){
    const k=Math.max(.32,width/186)
    function depth(effect,t=1){
      const bounds=[],u={team:0,...effect}
      placeBars([{u,x:130,y:120,width}],u,t,bounds)
      return bounds[0].bottom-120
    }
    const plain=depth({})
    const mark={mark:{until:2,left:3}}
    assert.ok(depth(mark)>=31*k+1.5*Math.max(11,24*k))
    assert.equal(depth(mark,2),plain)
    assert.equal(depth({mark:{until:2,left:0}}),plain)
    assert.equal(depth({captivated:2}),plain)
    assert.ok(depth({recall:2,dagger:{until:2}})>=40*k+5)
    assert.equal(depth({captivated:2,recall:2},2),plain)
  }
})
