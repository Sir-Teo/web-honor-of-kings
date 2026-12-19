import {AdditiveBlending,Matrix4} from './lib/three.module.min.js'
import {project,raster} from './canvas-raster.js'

// Hero Selection and Heroes use the same orthographic camera, posed scene
// and preview clock on both rendering paths.
export function canvasStage(quality){
  const domElement=document.createElement('canvas')
  const context=domElement.getContext('2d')
  const matrix=new Matrix4(),vertices=new WeakMap()
  const frame={scale:1,left:0,top:0,matrix:matrix.elements}
  const low=quality==='eco'
  let depth,request,heights
  function setSize(w,h){
    if(!(w>0&&h>0))return
    const scale=Math.min(low?1:2,Math.sqrt((low?170000:480000)/(w*h)))
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    if(width===frame.width&&height===frame.height)return
    domElement.width=frame.width=width
    domElement.height=frame.height=height
    frame.image=context.createImageData(width,height)
    depth=new Float32Array(width*height)
  }
  function render(scene,camera,composite){
    if(!depth)return
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    frame.image.data.fill(0)
    depth.fill(-Infinity)
    const overlays=[]
    function draw(mesh){
      let points=vertices.get(mesh)
      if(!points){
        points=new Float32Array(mesh.geometry.attributes.position.count*3)
        vertices.set(mesh,points)
      }
      const clip=mesh.clipGround||composite&&mesh.material.depthTest
      if(clip&&(!heights||heights.length<points.length/3))heights=new Float32Array(points.length/3)
      project(mesh,null,points,frame,clip&&heights)
      raster(mesh,points,frame,depth,frame.width,clip&&heights)
    }
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh||!mesh.geometry.index||!mesh.geometry.attributes.uv||
         !mesh.material.map?.image||!mesh.material.visible||!mesh.material.opacity)return
      if(mesh.material.transparent)overlays.push(mesh)
      else draw(mesh)
    })
    overlays.sort((a,b)=>a.renderOrder-b.renderOrder)
    // On a painted battlefield, light must add to the terrain as well as
    // the model. Keep the original depth buffer across color passes.
    let additive=false
    function flush(){
      context.putImageData(frame.image,0,0)
      composite?.(domElement,additive)
    }
    for(const mesh of overlays){
      const light=mesh.material.blending===AdditiveBlending
      if(composite&&light!==additive){
        flush()
        frame.image.data.fill(0)
        additive=light
      }
      draw(mesh)
    }
    flush()
  }
  function setAnimationLoop(draw){
    cancelAnimationFrame(request)
    if(!draw)return
    let previous=-Infinity
    const interval=1000/(low?20:30)
    function update(now){
      request=requestAnimationFrame(update)
      if(now-previous<interval-.5)return
      previous=now
      draw(now)
    }
    request=requestAnimationFrame(update)
  }
  function dispose(){
    setAnimationLoop(null)
    heights=depth=frame.image=null
    domElement.width=domElement.height=0
  }
  return {domElement,setSize,render,setAnimationLoop,dispose}
}
