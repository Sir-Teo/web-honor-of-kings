import {AdditiveBlending,Matrix4,PlaneGeometry,Vector3} from './lib/three.module.min.js'
import {project,raster,drawOutlines} from './canvas-raster.js'
import {canvasShadow} from './canvas-shadow.js'

// Hero Selection and Heroes use the same orthographic camera, posed scene
// and preview clock on both rendering paths.
export function canvasStage(quality,shadows=false,staticLayers){
  const domElement=document.createElement('canvas')
  const context=domElement.getContext('2d')
  const matrix=new Matrix4(),vertices=new WeakMap()
  const world=new Matrix4(),rotation=new Matrix4(),scale=new Vector3(),center=new Vector3()
  const billboard={geometry:new PlaneGeometry()}
  const frame={scale:1,left:0,top:0,matrix:matrix.elements}
  const low=quality==='eco'
  const outlines=[]
  let shadow=!low&&shadows&&canvasShadow()
  let depth,request,heights,lightContext,cachedPixels,clean=false
  // Preview renderers pass Three's updateStyle flag as the third argument.
  function setSize(w,h,_updateStyle,resolution=1){
    if(!(w>0&&h>0))return
    const scale=resolution*Math.min(low?1:2,Math.sqrt((low?170000:480000)/(w*h)))
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    if(width===frame.width&&height===frame.height)return
    domElement.width=frame.width=width
    domElement.height=frame.height=height
    frame.image=context.createImageData(width,height)
    cachedPixels=null
    depth=new Float32Array(width*height)
  }
  function render(scene,camera,composite,crop=false,output=context,writeDepth){
    if(!depth)return
    scene.updateMatrixWorld()
    camera.updateMatrixWorld()
    frame.viewMatrix=camera.matrixWorldInverse.elements
    // Lineup cards use a native-size buffer. Keep the material of the
    // loaded actor, including outlines on Standard and High hero skins.
    const detailed=!low||camera.userData?.lineup
    frame.outlines=detailed?outlines:null
    frame.filterSkins=!composite&&detailed
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const floor=!composite&&camera.matrixWorld.elements[9]>.001?shadow:null
    if(floor)floor.begin(frame)
    // Cropped effect passes clear their own pixels in flush(). A full
    // preview or ending can leave color anywhere in the buffer.
    if(!clean)frame.image.data.fill(0)
    clean=false
    let depthReady=false
    const bounds=frame.bounds=crop?{left:frame.width,top:frame.height,right:-1,bottom:-1}:null
    const overlays=[]
    function draw(mesh){
      // Screen overlays with depth testing and writing disabled need
      // neither the full depth clear nor a copy of every actor's depth.
      const material=mesh.material
      if(!depthReady&&(material.depthTest||material.depthWrite||!material.transparent)){
        depth.fill(-Infinity)
        writeDepth?.(frame,depth)
        depthReady=true
      }
      // The glow and soul orb are centered sprites. Their scale follows
      // the parent, while the artwork faces the battle camera.
      if(mesh.isSprite){
        center.setFromMatrixPosition(mesh.matrixWorld)
        scale.setFromMatrixScale(mesh.matrixWorld)
        world.copy(camera.matrixWorld).setPosition(center)
        world.multiply(rotation.makeRotationZ(mesh.material.rotation)).scale(scale)
        billboard.matrixWorld=world
        billboard.material=mesh.material
        billboard.userData=mesh.userData
        mesh=billboard
      }
      let points=vertices.get(mesh)
      if(!points||points.length<mesh.geometry.attributes.position.count*3){
        points=new Float32Array(mesh.geometry.attributes.position.count*3)
        vertices.set(mesh,points)
      }
      const clip=mesh.clipGround||composite&&mesh.material.depthTest
      const casts=floor&&mesh.castShadow&&mesh.isSkinnedMesh
      if((clip||casts)&&(!heights||heights.length<points.length/3))heights=new Float32Array(points.length/3)
      const count=mesh.isInstancedMesh?mesh.count:1
      for(let i=0;i<count;i++){
        if(mesh.isInstancedMesh){
          mesh.getMatrixAt(i,world)
          world.premultiply(mesh.matrixWorld)
        }
        project(mesh,null,points,frame,(clip||casts)&&heights,mesh.isInstancedMesh?world:mesh.matrixWorld)
        if(casts)floor.cast(mesh,points,heights)
        raster(mesh,points,frame,depth,frame.width,clip&&heights)
      }
    }
    scene.traverseVisible(mesh=>{
      if(!mesh.isMesh&&!mesh.isSprite||!mesh.geometry.index||!mesh.material.visible||!mesh.material.opacity)return
      // Recall's column is tinted by an alpha mask alone. It still needs
      // UVs even though the material has no diffuse map.
      const {map,alphaMap}=mesh.material
      if(!!(map||alphaMap)!==!!mesh.geometry.attributes.uv)return
      if(map&&!map.image||alphaMap&&!alphaMap.image)return
      if(mesh.material.transparent)overlays.push(mesh)
      else draw(mesh)
    })
    drawOutlines(frame,depth,frame.width)
    overlays.sort((a,b)=>a.renderOrder-b.renderOrder)
    // On a painted battlefield, light must add to the terrain as well as
    // the model. Keep the original depth buffer across color passes.
    let additive=false
    function flush(){
      if(bounds){
        if(bounds.right<0)return
        const {left,top,right,bottom}=bounds
        const w=right-left+1,h=bottom-top+1
        // WebKit can defer the source-over copy until after the next
        // putImageData. Never let an opaque black additive mask overwrite
        // the source for a normal pass that has yet to reach the terrain.
        if(additive&&!lightContext)lightContext=document.createElement('canvas').getContext('2d')
        const target=additive?lightContext:context
        if(target.canvas.width!==frame.width)target.canvas.width=frame.width
        if(target.canvas.height!==frame.height)target.canvas.height=frame.height
        // Scaling can blend a neighboring texel into a cropped effect.
        // Include one transparent pixel from the cleared buffer on every
        // side to keep the previous spell out of the new edge.
        target.putImageData(frame.image,0,0,left-1,top-1,w+2,h+2)
        composite(target.canvas,additive,left,top,w,h)
        // Clear only the previous layer. Preserve depth for the next one.
        const pixels=frame.image.data,stride=frame.width*4
        for(let y=top;y<=bottom;y++)pixels.fill(0,y*stride+left*4,y*stride+(right+1)*4)
        bounds.left=frame.width;bounds.top=frame.height
        bounds.right=bounds.bottom=-1
        return
      }
      output.putImageData(frame.image,0,0)
      composite?.(domElement,additive)
    }
    // A fixed-camera stamp can reuse its first transparent layers. Keep
    // the original RGBA bytes so later light adds with identical rounding.
    // These layers never write depth. Other scenes can share the canvas.
    const fixed=staticLayers&&!composite&&!floor&&!depthReady&&
      staticLayers.every((mesh,i)=>mesh===overlays[i]&&!mesh.material.depthWrite)?staticLayers.length:0
    if(fixed&&cachedPixels)frame.image.data.set(cachedPixels)
    else if(fixed){
      for(let i=0;i<fixed;i++)draw(overlays[i])
      cachedPixels=frame.image.data.slice()
    }
    for(let i=fixed;i<overlays.length;i++){
      const mesh=overlays[i]
      const light=mesh.material.blending===AdditiveBlending
      if(composite&&light!==additive){
        flush()
        if(!crop)frame.image.data.fill(0)
        additive=light
      }
      draw(mesh)
    }
    if(floor)floor.composite(frame.image.data)
    flush()
    clean=crop&&!floor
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
    billboard.geometry.dispose()
    billboard.material=null
    shadow=heights=depth=frame.image=cachedPixels=null
    if(lightContext)lightContext.canvas.width=lightContext.canvas.height=0
    lightContext=null
    domElement.width=domElement.height=0
  }
  const renderCard=(scene,camera,ctx)=>render(scene,camera,null,false,ctx)
  return {domElement,setSize,render,renderCard,setAnimationLoop,dispose}
}
