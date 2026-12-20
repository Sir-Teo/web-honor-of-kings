import {project,raster,outlineWidth,drawOutlines} from './canvas-raster.js'
import {poseShadow} from './battle-shadow.js'

export function canvasActors(quality,camera,shadows){
  // Reuse one depth buffer. Refresh poses at a bounded rate while drawing
  // the cached image at the current world position on every display frame.
  const low=quality==='eco',size=low?144:208
  const depth=new Float32Array(size*size)
  const frames=new WeakMap(),vertices=new WeakMap(),elevations=new WeakMap()
  const drawn=new Set()
  function pose(body,frame){
    const parts=[]
    let fabric,padding=0
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    body.updateMatrixWorld(true)
    body.traverseVisible(mesh=>{
      if(!mesh.isMesh||!mesh.material.map?.image||!mesh.geometry.index||!mesh.geometry.attributes.uv)return
      if(mesh.defeatLayer||mesh.stormEffect)return
      let points=vertices.get(mesh)
      if(!points){
        points=new Float32Array(mesh.geometry.attributes.position.array.length)
        vertices.set(mesh,points)
      }
      // Towers sink beneath the platform as the ruined mesh appears.
      const sinking=mesh.position.y<0&&(mesh.name==='tower0'||mesh.name==='tower1')
      // Falling panels can have different poses and vertex counts. Keep
      // their heights separate until all the parts are rasterized.
      let heights
      if(sinking||mesh.clipGround){
        heights=elevations.get(mesh)
        if(!heights)elevations.set(mesh,heights=new Float32Array(points.length/3))
      }
      project(mesh,body.position,points,null,heights)
      if(mesh.canvasOutline)padding=Math.max(padding,outlineWidth(mesh))
      for(let i=0;i<points.length;i+=3){
        left=Math.min(left,points[i]);right=Math.max(right,points[i])
        top=Math.min(top,points[i+1]);bottom=Math.max(bottom,points[i+1])
      }
      if(mesh.fabric)fabric=[mesh,points]
      else parts.push([mesh,points,heights])
    })
    if(!parts.length||!Number.isFinite(left+top+right+bottom))return false
    left-=padding;right+=padding;top-=padding;bottom+=padding
    const scale=Math.min(low?18:30,(size-2)/Math.max(right-left,bottom-top))
    const width=Math.min(size,Math.ceil((right-left)*scale)+2)
    const height=Math.min(size,Math.ceil((bottom-top)*scale)+2)
    Object.assign(frame,{width,height,left:left-1/scale,top:top-1/scale,scale,hurt:body.hurt})
    depth.fill(-Infinity,0,size*height)
    frame.image.data.fill(0,0,4*size*height)
    // Blend loose fabric over the solid body, testing against its depth.
    for(const [mesh,points,heights] of parts)raster(mesh,points,frame,depth,size,heights)
    drawOutlines(frame,depth,size)
    if(fabric)raster(fabric[0],fabric[1],frame,depth,size)
    if(shadows){
      if(fabric)parts.push(fabric)
      frame.shadow=poseShadow(frame,parts)
    }
    frame.context.putImageData(frame.image,0,0,0,0,width,height)
    return true
  }
  function prepare(unit,body,t){
    const structure=unit?.kind==='base'?'base':unit?.kind==='tower'?
      unit.hp?(body.armor?.visible?null:'tower'):body.children[0].visible?null:'ruin':null
    const motion=unit?.swingMotion,contact=motion?.fired??motion?.landed
    let f=frames.get(body)
    if(!f){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      canvas.dataset.actor='battle'
      const context=canvas.getContext('2d')
      f={canvas,context,image:context.createImageData(size,size),next:-1,viewMatrix:camera?.matrixWorldInverse.elements}
      if(!low)f.outlines=[]
      frames.set(body,f)
    }
    // Invalidate static towers as well as moving poses on both edges of a hit.
    const amount=body.control?.amount.value||0
    const surface=amount?body.control.surface.value.image:null
    const armor=body.suit?.visible?body.suit.dissolve?.armorProgress.value??1:null
    // Low can hold a pose for two combat ticks. Paint the contact frame
    // immediately even when the previous frame was already this swing.
    if(t>=f.next||t===contact&&f.contact!==contact||!!body.hurt!==!!f.hurt||f.last!==body.last||f.form!==body.activeForm||
       f.structure!==structure||f.surface!==surface||f.amount!==amount||f.armor!==armor||f.faded!==(body.fadeOpacity<1)){
      f.faded=body.fadeOpacity<1
      f.armor=armor
      f.contact=contact
      f.surface=surface
      f.amount=amount
      f.ready=pose(body,f)
      f.structure=structure
      // Keep drawing the held pose at its current position. A material
      // change, hit flash or cleanse immediately invalidates the pixels.
      f.next=body.hurt?t+1/30:structure||surface?Infinity:t+1/(low?15:30)
      f.last=body.last
      f.form=body.activeForm
    }
    return f
  }
  function draw(ctx,body,f,x,y,s){
    const {width,height,scale}=f
    const opacity=ctx.globalAlpha
    ctx.globalAlpha=opacity*(body.fadeOpacity??1)
    ctx.drawImage(f.canvas,0,0,width,height,x+f.left*s,y+f.top*s,width*s/scale,height*s/scale)
    ctx.globalAlpha=opacity
  }
  function shade(ctx,models,screen,s,t,w,h){
    camera?.updateMatrixWorld()
    shadows.begin(ctx,screen,s,w,h)
    for(const [unit,body] of models){
      if(body.visible){
        const f=prepare(unit,body,t)
        if(f.ready)shadows.add(body,f.shadow)
      }
      if(body.double?.visible){
        const f=prepare(null,body.double,t)
        if(f.ready)shadows.add(body.double,f.shadow)
      }
    }
    shadows.draw(ctx,screen,s)
  }
  function paint(ctx,models,screen,s,t){
    camera?.updateMatrixWorld()
    drawn.clear()
    const queue=[]
    for(const [unit,body] of models){
      if(body.visible)queue.push([unit,body])
      if(body.double?.visible)queue.push([null,body.double])
    }
    queue.sort((a,b)=>a[1].position.z-b[1].position.z)
    for(const [unit,body] of queue){
      const {x,y,z}=body.position
      const f=prepare(unit,body,t)
      if(!f.ready)continue
      draw(ctx,body,f,...screen({x,y:z},y),s)
      drawn.add(unit)
    }
  }
  return {paint,drawn,shade:shadows?shade:null}
}
