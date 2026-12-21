import test from 'node:test'
import assert from 'node:assert/strict'
import {battleProjection} from '../web/battle-projection.js'
import {battleCamera} from '../web/assets/terrain/camera.js'
import {cameraRig,cameraDrag,scrollCamera} from '../web/camera.js'

const landscape={width:45,height:35,portrait:false}
const portrait={width:20,height:60,portrait:true}
const player={x:50,y:50}
const shot={shape:{kind:'line',reach:140},preview:{x:1,y:0,fraction:1}}

test('shop clearance follows the player along the west edge only',()=>{
  const view={...landscape,leftClearance:18},rig=cameraRig()
  const frame=(x,input={})=>rig.frame({x,y:50,hp:1},input,view,.03).x
  assert.equal(frame(5),9.5)
  assert.equal(frame(18),22.5)
  assert.equal(frame(50),50)
  assert.equal(frame(95),95-45*.19)
  assert.equal(frame(5,{freeCamera:{x:70,y:50}}),70)
})

test('manual camera respects the map and does not jump on a drag from spawn',()=>{
  const rig=cameraRig(),spawn={x:5,y:95}
  const origin=rig.frame(spawn,{},landscape,.03)
  const camera={origin,x:origin.x+1,y:origin.y-1}
  const result=rig.frame(spawn,{camera},landscape,.03)
  assert.equal(result.x,camera.x)
  assert.equal(result.y,camera.y)
  assert.deepEqual(rig.frame(spawn,{camera:{x:135,y:-20}},landscape,.03),{x:77.5,y:17.5})
})

test('aim shifts ease in and out and keep the caster visible',()=>{
  const rig=cameraRig()
  assert.deepEqual(rig.frame(player,shot,portrait,.1,false),{x:50,y:53})
  const first=rig.frame(player,shot,portrait,.03,true)
  assert.ok(first.x>50&&first.x<54.8)
  const end=rig.frame(player,shot,portrait,1,true)
  assert.ok(Math.abs(end.x-54.8)<.001)
  const cancel=rig.frame(player,{...shot,cancel:true},portrait,.03,true)
  assert.ok(cancel.x<end.x&&cancel.x>50)
  assert.deepEqual(rig.frame(player,{},portrait,1,true),{x:50,y:53})
  assert.deepEqual(rig.frame(player,{...shot,camera:{x:70,y:40}},portrait,.1,true),{x:70,y:40})
  assert.deepEqual(rig.frame(player,{...shot,shape:{kind:'self',reach:18}},portrait,.1,true),{x:50,y:53})
})

test('short placements stay centered and the unshifted mouse controls direction',()=>{
  const rig=cameraRig(),area={shape:{kind:'area',reach:9},preview:{x:1,y:0,fraction:.25}}
  assert.equal(rig.frame(player,area,portrait,1,true).x,50)
  assert.ok(rig.frame(player,shot,landscape,1,true,{x:-16,y:0}).x<40)
  assert.ok(rig.frame({x:84,y:50},shot,landscape,1,true,{x:20,y:0}).x<=77.5)
})

test('drag threshold, speed, ownership and release preserve another camera source',()=>{
  const game={input:{},settings:{panSpeed:'slow'}}
  const el={classList:{add(){},remove(){}},setPointerCapture(){}}
  const drag=cameraDrag(el,game,{cameraCenter:()=>player,groundDelta:(x,y)=>({x:x/10,y:y/5})})
  const e={pointerId:1,pointerType:'touch',button:0,clientX:50,clientY:80,preventDefault(){}}
  assert.equal(drag.start(e),true)
  drag.move({...e,clientX:48})
  assert.equal(game.input.camera,undefined)
  drag.move({...e,clientX:30,clientY:100})
  assert.equal(game.input.camera.x,51.3)
  assert.equal(game.input.camera.y,47.4)
  drag.release({pointerId:3})
  assert.ok(game.input.camera)
  const ally={x:46,y:56}
  game.input.camera=ally
  drag.release(e)
  assert.equal(game.input.camera,ally)
})

test('diagonal desktop shots keep their heading while the camera eases forward',()=>{
  const rig=cameraRig()
  for(let i=0;i<20;i++){
    const center=rig.frame(player,shot,landscape,.03,true,{x:9,y:-4})
    assert.ok(center.x>50)
    assert.ok(Math.abs((center.x-50)*4+(center.y-50)*9)<.001)
  }
})

test('leftward touch aim keeps the hero clear of the landscape cancel button',()=>{
  const rig=cameraRig()
  const center=rig.frame(player,{...shot,preview:{x:-1,y:0}},landscape,1,true)
  assert.ok(center.x<46&&center.x>44)
})

test('spectator follows live movement, yields to map panning and releases on respawn',()=>{
  const rig=cameraRig(),hero={x:40,y:40,hp:0}
  const input={spectator:{x:50,y:55,hp:50}}
  const frame=()=>rig.frame(hero,input,landscape,.016)
  assert.deepEqual(frame(),{x:50,y:55})
  input.camera={x:30,y:40}
  input.spectator.x=60
  assert.deepEqual(frame(),{x:30,y:40})
  input.camera=null
  assert.deepEqual(frame(),{x:60,y:55})
  hero.hp=1
  assert.deepEqual(frame(),{x:40,y:40})
})

test('free camera holds its ground through movement, skill follow and an ally peek',()=>{
  const rig=cameraRig(),input={...shot,freeCamera:{x:42,y:61}}
  const hero={hp:20,x:65,y:75}
  assert.deepEqual(rig.frame(hero,input,landscape,.1,true),{x:42,y:61})
  input.camera={x:70,y:50}
  assert.deepEqual(rig.frame(hero,input,landscape,.1,true),input.camera)
  input.camera=null
  hero.x=60
  assert.deepEqual(rig.frame(hero,input,landscape,.1,true),{x:42,y:61})
  hero.hp=0
  input.spectator={hp:30,x:36,y:56}
  assert.deepEqual(rig.frame(hero,input,landscape,.1,true),{x:36,y:56})
})

test('edge scroll respects drag settings, frame time, zoom and immediate reversal at map bounds',()=>{
  const input={freeCamera:{x:77,y:50}},held=new Set()
  const view={groundDelta:(x,y)=>({x:x/20,y:y/10})}
  const scroll=(pos,speed='normal')=>scrollCamera(input,held,pos,view,1000,600,.1,speed)
  scroll([1000,300],'off')
  scroll([500,300])
  assert.equal(input.freeCamera.x,77)
  scroll([1000,300])
  const step=2/1.11
  assert.equal(input.freeCamera.x,77+step)
  cameraRig().frame({...player,hp:1},input,landscape,.1)
  assert.equal(input.freeCamera.x,77.5)
  held.add('arrowleft')
  scroll([1000,300])
  assert.equal(input.freeCamera.x,77.5-step)
  input.camera={x:4,y:6}
  scroll([0,0])
  assert.equal(input.freeCamera.x,77.5-step)
  held.clear()
  input.camera=null
  scroll([500,600],'fast')
  assert.equal(input.freeCamera.y,50+step*1.65)
})

test('the APK free camera covers the same ground at every zoom, heading and frame rate',()=>{
  assert.equal(battleCamera.movementRate,20)
  assert.equal(battleCamera.edgeHoverOffset,10)
  const aspect=Math.sin(42*Math.PI/180)
  for(const pixels of [17,28,45])for(const fps of [15,30,60,120]){
    const view={groundDelta:(x,y)=>({x:x/pixels,y:y/pixels/aspect})}
    for(const [keys,pointer,amount] of [
      [['arrowup'],null,1],[['arrowright'],null,1],[['arrowup','arrowright'],null,1],
      [[],[999,599],1],[[],[995,300],.5],[[],[500,10],0],[[],[500,1],.9]
    ]){
      const input={freeCamera:{x:0,y:0}},held=new Set(keys)
      for(let i=0;i<fps;i++)scrollCamera(input,held,pointer,view,1000,600,1/fps,'normal')
      const {x,y}=input.freeCamera
      assert.ok(Math.abs(Math.hypot(x,y)-20*amount/1.11)<1e-9)
      if(keys.length===2)assert.ok(Math.abs(x+y*aspect)<1e-9)
    }
  }
})

test('an off-centre drag keeps the same ground point under the pointer throughout the gesture',()=>{
  const el={classList:{add(){},remove(){}},setPointerCapture(){}}
  for(const [width,height] of [[1280,720],[390,844]])for(const webgl of [true,false]){
    const projection=battleProjection(width,height,32,webgl)
    const game={input:{},settings:{panSpeed:'normal'}}
    const drag=cameraDrag(el,game,{cameraCenter:()=>player,groundOffset:projection.offset})
    const finger=(x,y)=>({pointerId:2,pointerType:'touch',button:0,clientX:x*width,clientY:y*height,preventDefault(){}})
    const start=finger(.7,.25),anchor=projection.offset(start.clientX,start.clientY)
    drag.start(start)
    for(const move of [finger(.75,.3),finger(.55,.7),finger(.7,.65),start]){
      drag.move(move)
      const point=projection.offset(move.clientX,move.clientY)
      assert.ok(Math.abs(game.input.camera.x+point.x-player.x-anchor.x)<1e-8)
      assert.ok(Math.abs(game.input.camera.y+point.y-player.y-anchor.y)<1e-8)
    }
    drag.release(start)
    assert.equal(game.input.camera,null)
  }
})
