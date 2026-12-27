import test from 'node:test'
import assert from 'node:assert/strict'
import {battleProjection} from '../web/battle-projection.js'
import {battleCamera} from '../web/assets/terrain/camera.js'
import {cameraRig,cameraDrag,scrollCamera,panScale} from '../web/camera.js'
import {spawnSlot} from '../web/fountain.js'
import {lanes} from '../web/lane-routes.js'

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

test('a visible short cast preserves camera shift through aim, release and cancellation',()=>{
  const rig=cameraRig(),cameraOffset={x:.4,y:-.45}
  const frame=input=>rig.frame(player,{cameraOffset,...input},landscape,1,true)
  const shifted=frame({})
  assert.ok(shifted.x>50&&shifted.y<50)
  const near=frame({shape:{kind:'area',reach:9},preview:{x:1,y:0,fraction:.3}})
  const atOffset=actual=>assert.ok(Math.hypot(actual.x-shifted.x,actual.y-shifted.y)<.001)
  atOffset(near)
  atOffset(frame({}))
  assert.ok(frame(shot).x>shifted.x)
  atOffset(frame({...shot,cancel:true}))
})

test('drag threshold, speed, ownership and release preserve another camera source',()=>{
  const game={input:{},settings:{panSpeed:0}}
  const el={classList:{add(){},remove(){}},setPointerCapture(){}}
  const drag=cameraDrag(el,game,{cameraSpan:landscape,cameraCenter:()=>player,groundOffset:(x,y)=>({x:x/10,y:y/5})})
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

test('desktop follow uses the first cursor position before the first target pick',()=>{
  const rig=cameraRig(),input={shape:shot.shape,preview:null}
  const center=rig.frame(player,input,landscape,1/60,true,{x:15,y:0})
  assert.ok(center.x>50)
  assert.equal(center.y,50)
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

test('portrait peeks and spectator views keep allies in frame at outer towers and fountain slots',()=>{
  const ally=Object.freeze({...player,hero:{},hp:100})
  const positions=[lanes[2][3],lanes[0][3],lanes[2][5],lanes[0][5],{x:14,y:86},
    ...[1,2,3,4].map(i=>spawnSlot(0,i))]
  for(const [w,h] of [[320,568],[740,320],[1280,720]])for(const webgl of [true,false]){
    const scale=w<h?Math.max(w/23,h/46):Math.max(w/45,h/27)
    const projection=battleProjection(w,h,scale,webgl)
    const view={...projection,portrait:w<h}
    const rig=cameraRig()
    for(const p of positions)for(const alive of [true,false]){
      const input=alive?{camera:ally}:{spectator:ally}
      const center=rig.frame({...player,hp:alive?100:0},input,view,.03,false,null,u=>u===ally?p:u)
      const [x,y]=projection.project(p.x-center.x,p.y-center.y)
      const label=JSON.stringify({w,h,webgl,alive,x,y})
      // Leave room for the portrait utility row (y=370 on 320×568)
      // and landscape respawn card (y=192 on 740×320).
      assert.ok(x>=w*.25&&x<=w*.75&&y>=h*.4&&y<=h*.58,label)
    }
  }
})

test('a centered teammate stays on the displayed point without player-only portrait or aim offsets',()=>{
  const rig=cameraRig(),hero={...player,hp:1},ally={hero:{},hp:100,x:46,y:54}
  const input={...shot,camera:ally,cameraOffset:{x:.7,y:-.6},freeCamera:{x:14,y:70}}
  assert.deepEqual(rig.frame(hero,input,portrait,1,true,null,()=>({x:46.5,y:54.5})),{x:46.5,y:54.5})
  assert.deepEqual(input.freeCamera,{x:14,y:70})
  assert.deepEqual(rig.frame(hero,{camera:{x:1,y:98}},portrait,1),{x:10,y:70})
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
  const view={width:1000,height:600,groundDelta:(x,y)=>({x:x/20,y:y/10})}
  const scroll=(pos,speed=.5)=>scrollCamera(input,held,pos,view,.1,speed)
  scroll([1000,300],null)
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
  scroll([500,600],1)
  assert.equal(input.freeCamera.y,50+step*1.65)
})

test('the APK free camera covers the same ground at every zoom, heading and frame rate',()=>{
  assert.equal(battleCamera.movementRate,20)
  assert.equal(battleCamera.edgeHoverOffset,10)
  const aspect=Math.sin(42*Math.PI/180)
  for(const pixels of [17,28,45])for(const fps of [15,30,60,120]){
    const view={width:1000,height:600,groundDelta:(x,y)=>({x:x/pixels,y:y/pixels/aspect})}
    for(const [keys,pointer,amount] of [
      [['arrowup'],null,1],[['arrowright'],null,1],[['arrowup','arrowright'],null,1],
      [[],[999,599],1],[[],[995,300],.5],[[],[500,10],0],[[],[500,1],.9]
    ]){
      const input={freeCamera:{x:0,y:0}},held=new Set(keys)
      for(let i=0;i<fps;i++)scrollCamera(input,held,pointer,view,1/fps,.5)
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
    const game={input:{},settings:{panSpeed:.5}}
    const drag=cameraDrag(el,game,{cameraSpan:projection,cameraCenter:()=>player,groundOffset:projection.offset})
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

function touchPan(settings={},touch){
  const input={camera:null},game={input,settings:{panSpeed:.5,...settings}}
  const el={classList:{add(){},remove(){}},setPointerCapture(){}}
  const groundDelta=(x,y)=>({x:x/10,y:y/5})
  const view={width:1000,cameraSpan:landscape,cameraCenter:()=>player,groundOffset:groundDelta,groundDelta}
  const drag=cameraDrag(el,game,view,touch)
  const event=(x,y=0,timeStamp=0)=>({clientX:x,clientY:y,timeStamp,pointerId:1,pointerType:'touch',button:0,preventDefault(){}})
  drag.start(event(500))
  return {input,drag,event}
}

test('swipe reverses immediately after the map clamps a long pan on both axes',()=>{
  const {input,drag,event}=touchPan()
  const rig=cameraRig()
  drag.move(event(0,400))
  assert.deepEqual(rig.frame(player,input,landscape,.01),{x:77.5,y:17.5})
  drag.move(event(2,399))
  const {x,y}=rig.frame(player,input,landscape,.01)
  assert.ok(Math.hypot(x-77.3,y-17.7)<1e-10)
  const ally={x:52,y:48}
  input.camera=ally
  drag.update(.01)
  assert.equal(drag.move(event(6)),false)
  assert.equal(input.camera,ally)
})

test('a quick reversal at the map edge needs no intervening draw',()=>{
  const {input,drag,event}=touchPan()
  drag.move(event(0,400,5))
  drag.move(event(2,399,9))
  assert.ok(Math.hypot(input.camera.x-77.3,input.camera.y-17.7)<1e-10)
})

test('free camera samples the final mouse position only on release',()=>{
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    const input={freeCamera:{...player}},game={input,settings:{panSpeed:.5}}
    const el={classList:{add(){},remove(){}},setPointerCapture(){}}
    const view={cameraSpan:landscape,cameraCenter:()=>({...player}),groundOffset:(x,y)=>({x:x/10,y:y/10})}
    const drag=cameraDrag(el,game,view)
    const start={pointerId:5,pointerType:'mouse',button:1,clientX:300,clientY:20,preventDefault(){}}
    drag.start(start)
    drag.move({...start,clientX:280})
    drag.release({...start,type,clientX:270})
    assert.equal(input.camera,null)
    assert.equal(input.freeCamera.x,type==='pointerup'?53:52)
  }
})

test('dynamic sensitivity depends on finger speed and preserves uniform motion across sample rates',()=>{
  function swipe(count,duration,dynamicSensitivity){
    const {input,drag,event}=touchPan({dynamicSensitivity})
    for(let i=1;i<=count;i++)drag.move(event(500-i*100/count,0,i*duration/count))
    return input.camera.x
  }
  assert.equal(swipe(1,50,false),60)
  assert.equal(swipe(10,500,false),60)
  assert.ok(swipe(1,50,true)>swipe(1,500,true))
  assert.ok(Math.abs(swipe(1,120,true)-swipe(10,120,true))<1e-8)
})

test('camera shift follows movement, yields to the map and aim, and returns within bounds',()=>{
  const rig=cameraRig(),hero={...player,hp:100},input={cameraOffset:{x:-1,y:0}}
  const at=()=>rig.frame(hero,input,landscape,1,true).x
  const x=at()
  assert.ok(x>35&&x<40)
  hero.x+=1
  assert.ok(Math.abs(at()-x-1)<1e-5)
  Object.assign(input,shot)
  assert.ok(at()>51)
  input.preview=null
  input.camera={x:62,y:30}
  assert.equal(at(),62)
  input.camera=null
  assert.ok(Math.abs(at()-x-1)<1e-5)
  hero.x=6
  const edge=at()
  input.cameraOffset=null
  assert.equal(at(),edge)
})

test('only the camera controller owns its mutable position, even for a target with an origin',()=>{
  const rig=cameraRig()
  const camera=Object.freeze({x:-12,y:126,origin:{x:40,y:35}})
  assert.deepEqual(rig.frame(player,{camera},landscape,.05),{x:22.5,y:82.5})
  assert.equal(camera.x,-12)
})

test('Follow skill aim follows the manual cursor, not a snapped target, and recenters on cancellation',()=>{
  const rig=cameraRig()
  const input={preview:{x:0,y:1},shape:{kind:'self',reach:8},
    skillIndicator:{x:-1,y:0,range:16,distance:4,fan:false}}
  assert.deepEqual(rig.frame(player,input,portrait,1,true),{x:50,y:53})
  input.skillIndicator.distance=15
  assert.deepEqual(rig.frame(player,input,portrait,1,false),{x:50,y:53})
  const full=rig.frame(player,input,portrait,1,true)
  assert.ok(full.x<46&&full.x>45)
  assert.equal(full.y,53)
  input.cancel=true
  assert.deepEqual(rig.frame(player,input,portrait,1,true),{x:50,y:53})
})

test('the 12.1.1.10 sensitivity track scales camera motion continuously through the old presets',async()=>{
  const {cameraSensitivity:slider}=await import('../web/assets/joystick.js')
  assert.deepEqual(slider,{min:0,max:1,preset:1,dynamic:false,width:361.4,height:16,thumb:60,fillHeight:4,fillInset:5})
  assert.deepEqual([panScale(0),panScale(.5),panScale(1)],[.65,1,1.65])
  for(let i=1;i<=100;i++){
    const speed=i/100
    assert.ok(panScale(speed)>panScale(speed-.01))
    const {input,drag,event}=touchPan({panSpeed:speed})
    drag.move(event(400,0,200))
    assert.ok(Math.abs(input.camera.x-50-10*panScale(speed))<1e-8)
  }
  const {input,drag,event}=touchPan({cameraMovement:'off'})
  assert.equal(drag.move(event(400,0,200)),false)
  assert.equal(input.camera,null)
})

test('a second finger may rest on the field while the hero walks before a pan',()=>{
  for(const wheel of [false,true]){
    const game={settings:{panSpeed:.5,cameraMovement:wheel?'wheel':'swipe'},input:{}}
    const el={classList:{add(){},remove(){}},setPointerCapture(){}}
    const target={x:50,y:50}
    const view={cameraSpan:landscape,cameraCenter:()=>({...target}),groundOffset:(x,y)=>({x:x/10,y:y/10})}
    const touch={start:()=>true,turn:x=>x<-45?{x:-1,y:0}:null,hide(){}}
    const drag=cameraDrag(el,game,view,touch)
    const e=(x,t)=>({clientX:x,clientY:200,timeStamp:t,pointerId:1,pointerType:'touch',button:0,preventDefault(){}})
    drag.start(e(500,0))
    drag.move(e(499,60))
    target.x+=4
    drag.update(200)
    assert.equal(game.input.camera,undefined)
    drag.move(e(wheel?450:490,220))
    assert.equal(game.input.camera.x,wheel?54:55)
    assert.deepEqual(game.input.camera.origin,{x:54,y:50})
    assert.deepEqual(target,{x:54,y:50})
  }
})

test('camera wheel integrates dead zones, reversals and late frames at input time',()=>{
  for(const fps of [10,30,60,120]){
    const {drag,input,event}=touchPan({cameraMovement:'wheel'},{
      start:()=>true,turn:x=>Math.abs(x)>47?{x:Math.sign(x),y:0}:null,hide(){}
    })
    let frame=0
    const until=t=>{
      while((frame+1)*1000/fps<=t)drag.update(++frame*1000/fps)
    }
    until(190)
    drag.move(event(560,0,190))
    until(200)
    assert.ok(Math.abs(input.camera.x-50-.01*20/1.11)<1e-8)
    until(291)
    drag.move(event(440,0,291))
    until(300)
    assert.ok(Math.abs(input.camera.x-50-.092*20/1.11)<1e-8)
    until(331)
    drag.move(event(510,0,331))
    until(1000)
    assert.ok(Math.abs(input.camera.x-50-.061*20/1.11)<1e-8)
    drag.move(event(560,0,1020))
    const x=input.camera.x
    drag.update(1018)
    assert.equal(x,input.camera.x)
    drag.update(1030)
    assert.ok(Math.abs(input.camera.x-x-.01*20/1.11)<1e-8)
  }
})

test('field taps share the camera threshold and cancel on lost ownership, motion or interrupted contact',()=>{
  for(const cameraMovement of ['swipe','wheel','off']){
    const {input,drag,event}=touchPan({cameraMovement},{start:()=>true,turn:()=>null,hide(){},endShift(){}})
    drag.release()
    let count=0,visible=true
    const tap={valid:()=>visible,activate:()=>count++}
    const start=()=>drag.start(event(500),tap)
    const lift=(x=500,type='pointerup')=>drag.release({...event(x),type})
    start();lift(507)
    assert.equal(count,1)
    start();lift(508)
    start();drag.move(event(510));drag.move(event(500));lift()
    // A swipe that returns before the browser dispatches its first
    // move must not activate the enemy bar under the finger.
    start()
    drag.move({...event(500,0,35),type:'pointermove',
      getCoalescedEvents:()=>[event(510,0,10),event(500,0,35)]})
    lift()
    start();lift(500,'pointercancel')
    start();lift(500,'lostpointercapture')
    start();drag.cancelTap();lift()
    start();visible=false;drag.update(80);visible=true;lift()
    start();input.camera=player;lift()
    assert.equal(input.camera,player)
    assert.equal(count,1,cameraMovement)
  }
})

test('rounding a stationary lift does not change a field tap into a pan',()=>{
  for(const cameraMovement of ['swipe','wheel','off']){
    const {drag,event}=touchPan({cameraMovement},{start:()=>true,turn:()=>null,hide(){},endShift(){}})
    drag.release()
    let count=0
    const tap={valid:()=>true,activate:()=>count++}
    for(const [move,lift] of [[507.75,508],[507.75,509],[508,508]]){
      drag.start(event(500),tap)
      drag.move({...event(move),type:'pointermove'})
      drag.release({...event(lift),type:'pointerup'})
      assert.equal(count,1,cameraMovement)
    }
  }
})

test('skill follow frames the launch after a dash while preserving the hero and cancel position',()=>{
  const rig=cameraRig(),view={width:22,height:25,portrait:false}
  const skill={shape:{kind:'line',reach:6.9},preview:{x:1,y:0,fraction:1}}
  const frame=(input,mouse)=>rig.frame(player,input,view,1,true,mouse)
  assert.equal(frame(skill).x,50)
  skill.castOrigin={x:53.52,y:50}
  const end=frame(skill)
  assert.ok(end.x>52&&end.x<54)
  assert.ok(Math.abs(frame(skill,{x:10,y:0}).x-end.x)<1e-6)
  assert.ok(Math.abs(frame({...skill,cancel:true}).x-50)<.001)
  assert.equal(frame({...skill,preview:{x:-1,y:0}}).x,50)
})

test('touch follow frames the predicted leap while mouse aim and manual views keep their own framing',()=>{
  const input={shape:{kind:'area',reach:9},preview:{x:0,y:1,distance:2}}
  const focus={x:59,y:50}
  const frame=(changes,mouse,assist=true)=>cameraRig().frame(player,{...input,...changes},portrait,1,assist,mouse,undefined,focus)
  assert.ok(frame().x>52)
  assert.equal(frame().y,53)
  assert.equal(frame({cancel:true}).x,50)
  assert.equal(frame({},null,false).x,50)
  assert.ok(frame({},{x:-9,y:0}).x<50)
  assert.equal(frame({camera:{x:28,y:60}}).x,28)
})
