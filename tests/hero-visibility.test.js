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

test('the watched hero keeps priority when spectating an airborne ally',()=>{
  const player={team:0,hp:0},ally={team:0},enemy={team:1}
  const focus=heroBounds(ally,actor(167,'spell2_2'),screen,scale)
  const occupied=[]
  const bars=placeBars([{u:enemy,x:385,y:focus.top,width:90},{u:ally,body:focus,x:400,y:focus.top-40,width:90}],
    player,1,occupied,'off',null,800,ally)
  assert.equal(bars.at(-1).u,ally)
  assert.equal(occupied.length,2)
  for(const r of occupied)assert.ok(r.bottom<=focus.top||r.left>=focus.right||r.right<=focus.left)
})

test('ten-hero formations leave every health strip visible with names on or off',()=>{
  const spots=[[0,0],[-3,-1.9],[-5,-3],[3,-1.9],[6,-3],[-6,3],[-3,1.9],[0,2.5],[3,1.9],[6,3]]
  for(const [w,h] of [[1280,720],[844,390],[390,844],[740,320],[320,640]]){
    const s=w<h?Math.max(w/23,h/46):Math.max(w/45,h/27)
    const width=Math.min(105,s*5)
    const strip=w>h?{left:w*.35,right:w*.65,bottom:36}:null
    for(const names of ['off','all']){
      const group=spots.map(([a,b],i)=>{
        const x=w/2+a*s,y=h/2+b*s*.8,u={team:i<5?0:1}
        return {u,x,y:y-2.55*s-8,width,body:{u,left:x-.6*s,right:x+.6*s,top:y-1.95*s,bottom:y-.45*s}}
      })
      const player=group[0].u
      const bars=placeBars(group,player,1,[],names,strip,w)
      assert.equal(bars.at(-1).width,width)
      assert.ok(bars.some(b=>b.width<width))
      assert.ok(bars.every(b=>b.width>=.75*width))
      if(names==='all'){
        assert.ok(bars.some(b=>b.hideName))
        assert.ok(bars.some(b=>!b.hideName))
      }
      const boxes=bars.map(({x,y,width})=>{
        const k=Math.max(.32,width/186)
        return {left:x-149*k,right:x+97*k,top:y-17*k,bottom:y+43*k}
      })
      for(const [i,a] of boxes.entries())for(const b of boxes.slice(i+1)){
        assert.ok(a.left>=b.right||a.right<=b.left||a.top>=b.bottom||a.bottom<=b.top,w+' '+names)
      }
    }
  }
})

test('portrait controls displace a single bar without shrinking it or hiding its name',()=>{
  const portraits={left:400,right:620,top:45,bottom:92}
  const u={team:1},bounds=[]
  const [bar]=placeBars([{u,x:500,y:94,width:100}],{team:0},1,bounds,'all',null,740,undefined,[portraits])
  assert.equal(bar.width,100)
  assert.equal(bar.hideName,false)
  assert.equal(bounds.length,1)
  assert.ok(bounds[0].top>=portraits.bottom)
})

test('compact bars reserve space for visible marks, hearts and recall until expiry',()=>{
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
    assert.ok(depth({captivated:2})>=30*k+.8*Math.max(19,width*.26))
    assert.ok(depth({recall:2,dagger:{until:2}})>=40*k+5)
    assert.equal(depth({captivated:2,recall:2},2),plain)
  }
})
