import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../web/lib/three.module.min.js'
import {drawStride,exitSlot,strideLimit} from '../web/stride-guide.js'
import {battleCamera} from '../web/assets/terrain/camera.js'
import {battleProjection,groundAspect,fitGroundLayer} from '../web/battle-projection.js'

const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' vs '+y)
for(const [w,h] of [[1280,720],[844,390],[390,844],[350,210]]){
  test('camera, overlay and picks agree at '+w+'×'+h,()=>{
    for(const scale of [w/45,w/23,w/16]){
      const p=battleProjection(w,h,scale)
      const camera=new PerspectiveCamera(battleCamera.fov,w/h,.1,400)
      camera.position.set(51,p.distance*groundAspect,47+p.distance*Math.sqrt(1-groundAspect**2))
      camera.lookAt(51,0,47)
      camera.updateMatrixWorld()
      const ctx={canvas:{style:{}},setTransform(...values){this.matrix=values}}
      fitGroundLayer(ctx,w,h,2,p)
      const {style}=ctx.canvas
      const [sx,,,sy,tx,ty]=ctx.matrix
      const [ox,oy]=style.transformOrigin.split(' ').map(parseFloat)
      const k=Number(style.transform.split(',')[7])
      for(const u of [0,.2,.5,.8,1])for(const v of [0,.1,.5,.75,1]){
        const {x,y}=p.offset(w*u,h*v)
        for(const z of [0,.08,1,3.5]){
          const point=new Vector3(x+51,z,y+47).project(camera)
          const [px,py]=p.project(x,y,z)
          near(px,(1+point.x)*w/2)
          near(py,(1-point.y)*h/2)
          if(!z){near(px,w*u);near(py,h*v)}
          const [a,b]=p.plane(x,y,z)
          const rx=(a*sx+tx)*parseFloat(style.width)/ctx.canvas.width-ox
          const ry=(b*sy+ty)*parseFloat(style.height)/ctx.canvas.height-oy
          near(px,parseFloat(style.left)+ox+rx/(1+k*ry))
          near(py,parseFloat(style.top)+oy+ry/(1+k*ry))
        }
      }
      assert.ok(p.bounds[1].x>p.width/2&&p.bounds[2].x<p.width/2)
    }
  })
}
test('Canvas retains linear ground distances and uses the same pitch',()=>{
  const p=battleProjection(1000,500,20,false)
  assert.deepEqual(p.project(5,6,3),p.plane(5,6,3))
  near(p.offset(600,250+120*groundAspect).y,6)
  near(p.offset(600,250+120*groundAspect).x,5)
  near(p.far,1)
  near(p.near,1)
})

test('an obscured movement tip backs out of overlapping controls and respects the safe area',()=>{
  const safe={left:25,right:740,top:5,bottom:320}
  const score={left:564,top:3,right:680,bottom:39}
  const cancel={left:632,top:58,right:685,bottom:112}
  const tower={left:535,top:42,right:626,bottom:60}
  const from=[469,160],to=[680,19]
  const view={safe,controls:[score,cancel],structures:[tower]}
  const t=strideLimit(from,to,12,view)
  const x=from[0]+t*(to[0]-from[0]),y=from[1]+t*(to[1]-from[1])
  assert.ok(t>0&&t<1&&x<cancel.left-12&&y>tower.bottom+12)
  assert.equal(strideLimit(from,[555,85],12,view),1)
  near(strideLimit(from,[-200,160],12,view),(469-37)/(469+200))
  near(strideLimit(from,[469,440],12,view),(308-160)/(440-160))
  const alert={left:525,top:41,right:651,bottom:79}
  const empty={safe,controls:[alert],spare:alert}
  assert.equal(strideLimit(from,[570,55],12,empty),1)
  assert.ok(strideLimit(from,[570,55],12,{safe,controls:[alert]})<1)
  assert.equal(strideLimit(from,to,12,{safe,controls:[safe]}),0)
})

test('a clipped guide follows the same projected ray on flat and perspective ground',()=>{
  for(const perspective of [false,true])for(const inside of [true,false]){
    const w=844,h=390,s=20,projection=battleProjection(w,h,s,perspective)
    const safe={left:0,right:w,top:0,bottom:h}
    const hudPoint=p=>projection.project(p.x,p.y),screen=p=>projection.plane(p.x,p.y)
    const u={hero:{},x:6,y:0},end={x:27,y:-26}
    const lines=[],tips=[]
    const ctx={save(){},restore(){},beginPath(){},closePath(){},moveTo(){},stroke(){},
      setLineDash(){},rotate(){},fillRect(){},fill(){},lineTo(x,y){lines.push([x,y])},
      translate(x,y){tips.push([x,y])}}
    const view={safe,controls:[],projection,hudPoint}
    drawStride(ctx,screen,s,u,end,inside,view)
    assert.equal(tips.length,1)
    assert.deepEqual(lines[0],tips[0])
    assert.equal(ctx.fillStyle,inside?'#9ffff7':'#ffab94')
    const [x,y]=tips[0],a=(x-w/2)/s,b=(y-h/2)/(s*groundAspect)
    const [px,py]=projection.project(a,b),[ox,oy]=hudPoint(u),[ex,ey]=hudPoint(end)
    assert.ok(px<w-12&&py>12)
    near((px-ox)/(ex-ox),(py-oy)/(ey-oy))
    const visible={x:8,y:-1}
    lines.length=0
    drawStride(ctx,screen,s,u,visible,inside,view)
    assert.equal(tips.length,1)
    assert.deepEqual(lines[0],screen(visible))
  }
})

const clears=(edge,obstacle)=>assert.ok(obstacle-edge>=2&&obstacle-edge<2.01)
test('dodge chevrons clear the head, HP strip and nearby hero without changing direction',()=>{
  const safe={left:10,top:5,right:730,bottom:315}
  const head={left:359,top:125,right:379,bottom:151}
  const hp={left:302,top:96,right:415,bottom:121}
  const hero={left:350,top:65,right:372,bottom:101}
  const slot=blocks=>exitSlot(370,160,-Math.PI/2,30,10,safe,blocks)
  assert.deepEqual(slot([]),{left:360,right:380,top:120,bottom:140})
  clears(slot([head]).bottom,head.top)
  clears(slot([head,hp]).bottom,hp.top)
  const above=slot([head,hp,hero])
  clears(above.bottom,hero.top)
  near(above.left,360)
  assert.deepEqual(above,slot([hero,hp,head]))
  assert.equal(slot([head,hp,hero,{...safe,bottom:65}]),undefined)
})

test('dodge arrows stay in the safe area and can tuck inside a covered endpoint',()=>{
  const safe={left:20,top:8,right:300,bottom:554}
  const skill={left:257,top:440,right:300,bottom:554}
  const slot=exitSlot(201,480,0,72,10,safe,[skill])
  clears(slot.right,skill.left)
  near(slot.top,470)
  near(exitSlot(201,480,0,102,10,safe,[]).right,safe.right-2)
  assert.equal(exitSlot(266,480,0,30,10,safe,[]),undefined)
  assert.equal(exitSlot(10,200,0,30,10,safe,[]),undefined)
  const shallow=exitSlot(21,160,Math.acos(.15),30,10,safe,[])
  near(shallow.left,safe.left+2)
  assert.ok(shallow.top>210)
  const diagonal=exitSlot(200,200,Math.PI*.75,45,10,safe,[{left:131,top:215,right:186,bottom:241}])
  near(diagonal.left+diagonal.top,380)
  assert.ok(diagonal.top>243&&diagonal.top<244)
})
