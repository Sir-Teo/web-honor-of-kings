import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gestureFrame} from '../web/gesture-guide.js'
import {pointerDrag,wheelDrag} from '../web/skill-wheel.js'

const clips=JSON.parse(readFileSync('web/assets/gesture.json'))
const sources=JSON.parse(readFileSync('web/assets/sources.json'))

test('all three gesture lessons use the APK frame counts, anchor offsets and source sprites',()=>{
  for(const [name,length,key] of [['first',276,'a01e3830328b2999'],['second',272,'a30489b791948739'],['cancel',245,'82c1f92bd05a1678']]){
    assert.equal(sources['gesture/'+name+'/motion'].key,key)
    assert.equal(clips[name].frames.length,length)
    assert.equal(clips[name].rate,60)
    assert.ok(clips[name].frames.every(row=>row.length===9&&row.every(Number.isFinite)))
    assert.equal(gestureFrame(clips[name],6,105).alpha,0)
  }
  assert.equal(sources['wheel-hand.png'].sprite,'TranslationalControl_0')
  assert.deepEqual(sources['wheel-quarter.png'].rect,[675,4,752,81])
  assert.deepEqual(sources['cancel-quarter.png'].rect,[604,4,667,67])
  const first=gestureFrame(clips.first,1,105),second=gestureFrame(clips.second,1,105)
  assert.equal(first.scale,.8)
  assert.equal(first.x,53.14)
  assert.equal(first.y,-74.45)
  assert.equal(second.x,42.44)
  assert.equal(second.y,-80.05)
  assert.deepEqual(clips.second.frames[0].slice(5,7),[89,-73])
})

test('only a visible cancel target needs a layout read and the hit test retains fractional pixels',()=>{
  let reads=0
  const target={getBoundingClientRect(){
    reads++
    return {left:10,top:20,width:40.4,height:40.4}
  }}
  const e={clientX:56.4,clientY:40.2}
  assert.equal(pointerDrag(e,136,0,100,true,target).cancel,true)
  assert.equal(pointerDrag(e,0,0,100,false,null).cancel,false)
  assert.equal(reads,0)
  assert.equal(pointerDrag(e,102,0,100,false,target).cancel,true)
  assert.equal(reads,1)
  e.clientX+=.1
  assert.equal(pointerDrag(e,102,0,100,false,target).cancel,false)
})

test('the cancel demo reaches the actual cancel region for both touch modes across wheel sizes',()=>{
  const target={x:110,y:-80,width:36}
  for(const radius of [28,55,95])for(const edge of [true,false]){
    const {handX,handY,cancel}=gestureFrame(clips.cancel,1.1,radius,target,edge)
    const drag=wheelDrag(handX,handY,radius,edge,Math.hypot(handX-target.x,handY-target.y),target.width)
    assert.equal(cancel,true)
    assert.equal(drag.cancel,true)
    assert.ok(Math.abs(Math.hypot(drag.x,drag.y)-radius)<1e-6)
  }
  assert.equal(wheelDrag(135,0,100,true,0,40).cancel,false)
  assert.equal(wheelDrag(135.1,0,100,true,0,40).cancel,true)
  assert.equal(wheelDrag(135.1,0,100,false,26.1,40).cancel,false)
  assert.equal(wheelDrag(135.1,0,100,false,26,40).cancel,true)
})

test('Cancel playback uses the live buffer and wheel displacement throughout both strokes',()=>{
  const target={x:110,y:-80,width:36}
  for(const radius of [28,55,95])for(const edge of [false,true])for(const buffer of [3,8]){
    for(let i=0;i<clips.cancel.frames.length;i++){
      const f=gestureFrame(clips.cancel,i/60,radius,target,edge,{buffer})
      const {handX,handY}=f
      const aiming=f.scale<1&&f.alpha>0&&Math.hypot(handX,handY)>2*buffer
      const d=wheelDrag(aiming?handX:0,aiming?handY:0,radius,edge,Math.hypot(handX-target.x,handY-target.y),target.width)
      assert.equal(f.x,d.x)
      assert.equal(f.y,d.y)
      assert.equal(f.cancel,aiming&&d.cancel)
    }
  }
})

test('seeking through Cancel playback respects both hold deadlines and clears on lift',()=>{
  const target={x:110,y:-80,width:36}
  for(const edge of [false,true])for(const delay of [99,200]){
    const at=t=>gestureFrame(clips.cancel,t,50,target,edge,{delay})
    // These samples cross the two different hit areas for this layout.
    for(const start of [110,0]){
      const entry=(start+(edge?48:50))/60
      assert.equal(at(entry+delay/1000).cancel,true)
      assert.equal(at(entry+(delay-.01)/1000).waiting,true)
      const halfway=at(entry+delay/2000)
      assert.ok(Math.abs(halfway.progress-.5)<1e-8)
      assert.equal(halfway.cancel,false)
      assert.equal(at(entry).waiting,true)
      assert.ok(!at(entry-.001).waiting)
      for(const frame of [87,90,110]){
        const f=at((start+frame)/60)
        assert.ok(!f.cancel&&!f.waiting)
      }
    }
  }
})

test('both ordinary lessons keep the fingertip on the APK wheel path and outside Cancel',()=>{
  for(const clip of [clips.first,clips.second])for(const radius of [28,95]){
    for(let i=0;i<clip.frames.length;i++){
      const f=gestureFrame(clip,i/clip.rate,radius,null,true,{buffer:8})
      const distance=Math.hypot(f.handX,f.handY)
      assert.ok(distance<=radius)
      assert.ok(!f.cancel&&!f.waiting)
      if(f.scale<1&&f.alpha>0&&distance>16){
        assert.equal(f.x,f.handX)
        assert.equal(f.y,f.handY)
      }else assert.equal(Math.hypot(f.x,f.y),0)
    }
  }
})
