import {project,raster,outlineWidth,drawOutlines} from './canvas-raster.js'
import {poseShadow} from './battle-shadow.js'

export function canvasActors(quality,camera,shadows,arrivals){
  // putImageData copies a finished pose to its own canvas. Reuse the
  // color scratch space and keep each actor's local depth for effects.
  const low=quality==='eco',size=low?144:208
  let density=low?18:30,player,slot,period=0,phase=0
  function setResolution(scale){
    density=(low?18:30)*scale
    // Under load, remote heroes refresh at 20 Hz, then 15 Hz.
    period=scale===1?0:low||scale<=.75?4:3
  }
  function beginFrame(time,local){
    player=local
    slot=Math.floor(time*60+1e-6)
  }
  const colors=new Uint8ClampedArray(4*size*size)
  const frames=new WeakMap(),vertices=new WeakMap(),elevations=new WeakMap()
  const drawn=new Set(),painted=[]
  // Keep unfinished actors out of the combat model lookup. They still
  // share the depth, shadow and back-to-front ordering of the full cast.
  function actors(models){
    return arrivals?.size?[...models,...arrivals]:models
  }
  // Grow the working buffers in blocks to absorb small stride changes.
  // Keep the destination canvas size fixed for consistent edge filtering.
  const capacity=n=>Math.min(size,Math.ceil(n/32)*32)
  function reserve(frame,width,height){
    const old=frame.image
    if(old&&width<=old.width&&height<=old.height)return
    const w=Math.max(old?.width||0,capacity(width))
    const h=Math.max(old?.height||0,capacity(height))
    frame.image=new ImageData(colors.subarray(0,4*w*h),w,h)
    frame.depth=new Float32Array(w*h)
    if(frame.glow)frame.glow.image=frame.glow.context.createImageData(w,h)
  }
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
    // Preserve cached static structures. Moving poses adopt a new density
    // on their next scheduled repaint, without invalidating the whole wave.
    const scale=Math.min(density,(size-2)/Math.max(right-left,bottom-top))
    const width=Math.min(size,Math.ceil((right-left)*scale)+2)
    const height=Math.min(size,Math.ceil((bottom-top)*scale)+2)
    Object.assign(frame,{width,height,left:left-1/scale,top:top-1/scale,scale,hurt:body.hurt})
    reserve(frame,width,height)
    const {depth,image}=frame,stride=image.width
    depth.fill(-Infinity,0,stride*height)
    image.data.fill(0,0,4*stride*height)
    if(frame.glow)frame.glow.image.data.fill(0,0,4*stride*height)
    // Blend loose fabric over the solid body, testing against its depth.
    for(const [mesh,points,heights] of parts)raster(mesh,points,frame,depth,stride,heights)
    drawOutlines(frame,depth,stride)
    if(fabric)raster(fabric[0],fabric[1],frame,depth,stride)
    if(shadows){
      if(fabric)parts.push(fabric)
      frame.shadow=poseShadow(frame,parts)
    }
    frame.context.putImageData(frame.image,0,0,0,0,width,height)
    if(frame.glow)frame.glow.context.putImageData(frame.glow.image,0,0,0,0,width,height)
    return true
  }
  // Spread remote poses across display frames when mobile rendering
  // falls behind. Keep a fixed phase across hits and action changes.
  // Both cameras and the shadow pass use the same display clock.
  function due(f,unit,t){
    // The match clock rounds each tick to n/30. A deadline computed
    // by adding 1/30 can otherwise miss the very next tick.
    if(!period||slot==null||unit===player||!(unit?.hero||unit?.skin))return t+1e-8>=f.next
    if(f.slot==null)return true
    if(t===f.sampled||f.next===Infinity)return false
    const stride=unit.hero?period:4
    return Math.floor((slot+f.phase)/stride)!==Math.floor((f.slot+f.phase)/stride)
  }
  function prepare(unit,body,t){
    const core=body.coreLight?.value
    const structure=unit?.kind==='base'?'base':unit?.kind==='tower'?
      unit.hp?(body.armor?.visible?null:'tower'):body.children[0].visible?null:'ruin':null
    const motion=unit?.swingMotion,contact=motion?.fired??motion?.landed
    let f=frames.get(body)
    if(!f){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      canvas.dataset.actor='battle'
      const context=canvas.getContext('2d')
      f={canvas,context,next:-1,phase:phase++,filterStructures:!low,viewMatrix:camera?.matrixWorldInverse.elements}
      if(body.doubleMaterial){
        const glow=document.createElement('canvas')
        glow.width=glow.height=size
        f.glow={canvas:glow,context:glow.getContext('2d')}
      }
      if(!low)f.outlines=[]
      frames.set(body,f)
    }
    // Invalidate static towers as well as moving poses on both edges of a hit.
    const amount=body.control?.amount.value||0
    const surface=amount?body.control.surface.value.image:null
    const armor=body.suit?.visible?body.suit.dissolve?.armorProgress.value??1:null
    const drawing=unit?.skin&&(unit.drawingArrow??!!unit.windup)
    // Paint contact immediately even if the previous pose was already
    // this swing. Release the attached arrow when its projectile leaves.
    // A replay seek can move behind the cached pose, even for the same
    // animation. Its pixels, joints and shadow must all rewind together.
    if(t<f.sampled||due(f,unit,t)||t===contact&&f.contact!==contact||drawing!==f.drawing||
       !!body.hurt!==!!f.hurt||f.last!==body.last||f.form!==body.activeForm||
       f.glow&&f.opacity!==body.doubleMaterial.opacity||
       f.structure!==structure||f.core!==core||f.surface!==surface||f.amount!==amount||f.armor!==armor||f.faded!==(body.fadeOpacity<1)){
      f.core=core
      f.faded=body.fadeOpacity<1
      if(f.glow)f.opacity=body.doubleMaterial.opacity
      f.armor=armor
      f.contact=contact
      f.drawing=drawing
      f.surface=surface
      f.amount=amount
      f.ready=pose(body,f)
      f.sampled=t
      f.slot=slot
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
    if(f.glow){
      const previous=ctx.globalCompositeOperation
      ctx.globalCompositeOperation='lighter'
      ctx.drawImage(f.glow.canvas,0,0,width,height,x+f.left*s,y+f.top*s,width*s/scale,height*s/scale)
      ctx.globalCompositeOperation=previous
    }
    ctx.globalAlpha=opacity
  }
  function shade(ctx,models,screen,s,t,w,h){
    camera?.updateMatrixWorld()
    shadows.begin(ctx,screen,s,w,h)
    for(const [unit,body] of actors(models)){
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
    painted.length=0
    const queue=[]
    for(const [unit,body] of actors(models)){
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
      if(!(body.fadeOpacity<1))painted.push(body)
    }
  }
  // Actor images and the effects layer use the same orthographic view,
  // but different pixel densities. Sample at effect pixel centers and
  // convert each pose's local depth to the camera's reversed clip depth.
  function writeDepth({width,height,matrix:m},buffer){
    const sx=m[0]*width/2,sy=Math.hypot(m[5],m[9])*height/2
    const dz=Math.hypot(m[6],m[10])
    for(const body of painted){
      const f=frames.get(body),{x,y,z}=body.position
      const left=(1+m[0]*x+m[12])*width/2+f.left*sx
      const top=(1-m[5]*y-m[9]*z-m[13])*height/2+f.top*sy
      const base=-(m[6]*y+m[10]*z+m[14])
      const dx=f.scale/sx,dy=f.scale/sy
      const x0=Math.max(0,Math.ceil(left-.5)),y0=Math.max(0,Math.ceil(top-.5))
      const x1=Math.min(width,Math.ceil(left+f.width/dx-.5))
      const y1=Math.min(height,Math.ceil(top+f.height/dy-.5))
      if(x0>=x1)continue
      for(let j=y0;j<y1;j++){
        const row=Math.floor((j+.5-top)*dy)*f.image.width
        let dest=j*width+x0
        for(let i=x0;i<x1;i++,dest++){
          const d=base+dz*f.depth[row+Math.floor((i+.5-left)*dx)]
          if(d>buffer[dest])buffer[dest]=d
        }
      }
    }
  }
  return {paint,drawn,writeDepth,setResolution,beginFrame,shade:shadows?shade:null}
}
