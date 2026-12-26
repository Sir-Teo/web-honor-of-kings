import {test} from 'node:test'
import assert from 'node:assert/strict'
import {joystickModes,joystickSlider,joystickSources,movementWheel} from '../web/assets/joystick.js'
import {stickDrag} from '../web/joystick.js'

const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y)
const point=(clientX,clientY,type='pointermove')=>({clientX,clientY,type})

test('joystick exports the movement panel and English slider stops',()=>{
  assert.deepEqual(joystickModes,{follow:'Not Fixed',visual:'Fix Visual Only',fixed:'Fully Fixed'})
  assert.equal(joystickSlider.width,360)
  assert.equal(joystickSlider.thumb,118)
  assert.equal(joystickSlider.trackHeight,40)
  assert.deepEqual(movementWheel.reference,[1136,640])
  assert.deepEqual(movementWheel.indicator,[90,190])
  assert.deepEqual(movementWheel.indicatorOffset,[116,0])
  assert.equal(movementWheel.deadZone,0)
  assert.equal(movementWheel.idle,.6)
  for(const hash of Object.values(joystickSources))assert.match(hash,/^[0-9a-f]{64}$/)
})

test('fixed means instant steering away from center, with no rounding dead zone after contact',()=>{
  const rect={left:30,top:10,width:240,height:240}
  const press=point(150.5,129.5,'pointerdown')
  const drag=stickDrag(rect,press,'fixed')
  assert.equal(drag(press).active,false)
  assert.equal(drag(point(150.5,129.5)).active,true)
  assert.equal(drag(point(150,130)).active,false)
  assert.deepEqual(drag(point(225,230,'pointerdown')),{active:true,x:48,y:64,left:0,top:0})
  assert.equal(drag(point(149,130)).x,-1)
})

test('a missing final move is sampled once on lift in all modes',()=>{
  const rect={left:0,top:0,width:120,height:120}
  for(const mode of Object.keys(joystickModes)){
    const down=point(60,60,'pointerdown')
    const drag=stickDrag(rect,down,mode)
    assert.equal(drag(down).active,false)
    assert.equal(drag(point(60.5,60.5,'pointerup')),null)
    assert.equal(drag(point(80,60,'pointerup')).x,20)
    assert.equal(drag(point(80,60,'pointerup')),null)
  }
})

test('floating modes have identical virtual travel, including after overshoot and immediate reversal',()=>{
  for(const width of [96,151.25,240,360]){
    const rect={left:8,top:38,width,height:width}
    const p=point(260,310,'pointerdown')
    const follow=stickDrag(rect,p,'follow'),visual=stickDrag(rect,p,'visual')
    const travel=width/3
    for(const [e,expectedX,expectedY] of [[p,0,0],[point(260+width,310),travel,0],
      [point(260+width-travel-1,310),-1,0],[point(260+width-travel,310-width),0,-travel]]){
      const a=follow(e),b=visual(e)
      close(a.x,expectedX)
      close(a.y,expectedY)
      close(a.left+8+width/2+a.x,e.clientX)
      close(a.top+38+width/2+a.y,e.clientY)
      assert.equal(b.left,0)
      assert.equal(b.top,0)
      assert.deepEqual([a.x,a.y,a.active],[b.x,b.y,b.active])
    }
  }
})

test('camera wheel uses the smaller thumb and independent near-rim response threshold',async()=>{
  const {cameraWheel:wheel,cameraShift:eye}=await import('../web/assets/joystick.js')
  const {wheelVector}=await import('../web/camera-touch.js')
  assert.deepEqual(wheel.size,[349,260])
  assert.deepEqual(wheel.inset,[64,70])
  assert.deepEqual([wheel.thumb,wheel.diameter,wheel.travel,wheel.deadZone],[49,145,50,47])
  assert.deepEqual([eye.size,eye.diameter,eye.idle,eye.background],[48,180,80,50])
  for(const s of [.55,1,1.4]){
    assert.equal(wheelVector(46.9*s,0,145*s).heading,null)
    const v=wheelVector(60*s,80*s,145*s)
    close(v.heading.x,.6);close(v.heading.y,.8)
    close(v.left,30*s);close(v.top,40*s)
  }
})

test('the optional dead zone is radial and scales with actual thumb travel',()=>{
  for(const width of [96,151.25,240,360]){
    const box={left:8,top:22,width,height:width}
    const x=8+width/2,y=22+width/2,r=width/3*.3
    for(const mode of Object.keys(joystickModes)){
      const down=point(x,y,'pointerdown')
      const drag=stickDrag(box,down,mode,30)
      assert.equal(drag(down).active,false)
      assert.equal(drag(point(x+.7*r,y+.7*r)).active,false)
      assert.equal(drag(point(x+.72*r,y+.72*r)).active,true)
      assert.equal(drag(point(x-r-1,y)).active,true)
      const stopped=drag(point(x-r+1,y))
      assert.deepEqual([stopped.active,stopped.x,stopped.y],[false,0,0])
      assert.equal(drag(point(x,y+r-1,'pointerup')).active,false)
    }
  }
})

test('a floating dead zone follows a displaced origin and accepts flicks beyond it',()=>{
  const rect={left:0,top:0,width:120,height:120}
  for(const mode of ['follow','visual']){
    const down=point(15,60,'pointerdown')
    const drag=stickDrag(rect,down,mode,25)
    assert.equal(drag(down).active,false)
    assert.equal(drag(point(95,60)).x,40)
    assert.equal(drag(point(45,60)).active,false)
    assert.equal(drag(point(44,60)).x,-11)
    assert.equal(drag(point(55,60)).active,false)
    assert.equal(drag(point(66,60,'pointerup')).x,11)
  }
})

test('dead zone protects Recall against drift until a deliberate turn',async()=>{
  const {Match}=await import('../web/game.js')
  const {heroes}=await import('../web/heroes.js')
  for(const mode of Object.keys(joystickModes)){
    const g=new Match(heroes[0]),p=g.player
    g.bot=g.defend=()=>{};g.wave=Infinity
    Object.assign(p,{x:50,y:50})
    const down=point(60,60,'pointerdown')
    const drag=stickDrag({left:0,top:0,width:120,height:120},down,mode,20)
    drag(down)
    const turn=x=>{
      const d=drag(point(60+x,60))
      g.input.move={x:Math.sign(d.x),y:0}
      g.tick(1/30)
    }
    assert.ok(g.toggleRecall(p))
    for(const x of [1,-2,5,8])turn(x)
    assert.ok(p.recall>g.time)
    assert.equal(p.x,50)
    turn(9)
    assert.ok(!p.recall)
    assert.ok(p.x>50)
  }
})
