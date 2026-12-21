import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from '../web/lib/three.module.min.js'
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
