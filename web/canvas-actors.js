import {project,raster,outlineWidth,drawOutlines} from './canvas-raster.js'
import {poseShadow} from './battle-shadow.js'

// Archers and Xiao Qiao hide a weapon by shortening the indexed draw.
// Its bones can travel far past the body after release. Include only
// vertices still referenced by a triangle in both pose and shadow bounds.
const ranges=new WeakMap()
function visibleOffsets({index,drawRange:{start,count}}){
  if(!start&&count>=index.count)return
  const last=ranges.get(index)
  if(last&&last.start===start&&last.count===count&&last.version===index.version)return last.offsets
  const indices=index.array.subarray(start,start+count)
  const offsets=Uint32Array.from(new Set(indices),i=>i*3)
  ranges.set(index,{start,count,version:index.version,offsets})
  return offsets
}

export function canvasActors(quality,camera,shadows,arrivals){
  // putImageData copies a finished pose to its own canvas. Reuse the
  // color scratch space and keep each actor's local depth for effects.
  const low=quality==='eco',size=low?144:208
  let previousSlot,settleUntil=-Infinity,holdPhase=-1
  let density=low?18:30,player,slot,split,period=0,phase=0
  function setResolution(scale){
    // The first frame back at full resolution must refresh all due
    // poses before deciding whether the display can split them again.
    if(period&&scale===1)slot=undefined
    density=(low?18:30)*scale
    // Under load, remote heroes refresh at 20 Hz, then 15 Hz.
    const previous=period
    period=scale===1?0:low||scale<=.75?4:3
    // When the display was splitting work across two draws per tick,
    // carry recent poses through the first three 15 Hz intervals.
    settleUntil=split&&previous!==4&&period===4?slot+3*period:-Infinity
  }
  function beginFrame(time,local,busyDraw=false){
    player=local
    const next=Math.floor(time*60+1e-6)
    // A slow draw can make an entire wave due together. Alternate the
    // group we can hold so simultaneous hits can't synchronize later
    // draws. Resume the normal schedule after recovery or a long pause.
    const gap=next-slot
    holdPhase=busyDraw&&gap>=2&&gap<=5?(holdPhase+1)%2:-1
    split=!low&&slot!=null&&next>=slot&&next-slot<2
    previousSlot=slot
    if(next<slot)settleUntil=-Infinity
    slot=next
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
    let fabric,smoke,glow,padding=0
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    body.updateMatrixWorld(true)
    body.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.defeatLayer||!mesh.geometry.index||!mesh.geometry.attributes.uv)return
      if(!mesh.material.map?.image&&!(mesh.stormEffect&&mesh.material.alphaMap?.image))return
      const offsets=visibleOffsets(mesh.geometry)
      if(offsets?.length===0)return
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
      const count=offsets?offsets.length:points.length/3
      for(let n=0;n<count;n++){
        const i=offsets?offsets[n]:3*n
        left=Math.min(left,points[i]);right=Math.max(right,points[i])
        top=Math.min(top,points[i+1]);bottom=Math.max(bottom,points[i+1])
      }
      const part=[mesh,points,heights,offsets]
      if(mesh.stormEffect){
        if(mesh.material.map)smoke=part
        else glow=part
      }else if(mesh.fabric)fabric=part
      else parts.push(part)
    })
    if(!parts.length||!Number.isFinite(left+top+right+bottom))return false
    left-=padding;right+=padding;top-=padding;bottom+=padding
    // Preserve cached static structures. Moving poses adopt a new density
    // on their next scheduled repaint, without invalidating the whole wave.
    const scale=Math.min(density,(size-2)/Math.max(right-left,bottom-top))
    const width=Math.min(size,Math.ceil((right-left)*scale)+2)
    const height=Math.min(size,Math.ceil((bottom-top)*scale)+2)
    // A scaled drawImage can filter pixels just outside the source rect.
    // Erase the previous footprint in the same upload when a pose shrinks.
    const uploadWidth=Math.max(width,frame.width||0),uploadHeight=Math.max(height,frame.height||0)
    Object.assign(frame,{width,height,left:left-1/scale,top:top-1/scale,scale,hurt:body.hurt})
    reserve(frame,width,height)
    const {depth,image}=frame,stride=image.width
    depth.fill(-Infinity,0,stride*height)
    image.data.fill(0,0,4*stride*uploadHeight)
    if(frame.glow)frame.glow.image.data.fill(0,0,4*stride*uploadHeight)
    // Blend loose fabric over the solid body, testing against its depth.
    for(const [mesh,points,heights] of parts)raster(mesh,points,frame,depth,stride,heights)
    drawOutlines(frame,depth,stride)
    if(fabric)raster(fabric[0],fabric[1],frame,depth,stride)
    if(shadows){
      if(fabric)parts.push(fabric)
      frame.shadow=poseShadow(frame,parts)
    }
    // The dragon's two skinned effects test the completed body depth.
    // Neither contributes to the shadow or occludes later spell effects.
    if(smoke)raster(smoke[0],smoke[1],frame,depth,stride)
    if(glow)raster(glow[0],glow[1],frame,depth,stride)
    frame.context.putImageData(frame.image,0,0,0,0,uploadWidth,uploadHeight)
    if(frame.glow)frame.glow.context.putImageData(frame.glow.image,0,0,0,0,uploadWidth,uploadHeight)
    return true
  }
  // Spread remote poses across display frames. Keep the phase stable
  // across hits and action changes.
  // Both cameras and the shadow pass use the same display clock.
  function due(f,unit,t){
    // The match clock rounds each tick to n/30. A deadline computed
    // by adding 1/30 can otherwise miss the very next tick.
    const remote=unit!==player&&(unit?.hero||unit?.skin)
    // Only routine animation can wait, and only if painted last frame.
    // prepare() still handles contact, weapon and material changes now.
    if(remote&&holdPhase===f.phase%2&&f.slot===previousSlot&&t-f.sampled<=2/30+1e-8)return false
    if(!period||slot==null||!remote){
      if(t+1e-8<f.next)return false
      // At full quality the interpolated display clock starts one tick
      // behind simulation. Reserve more of the first half for the local
      // player, simulation and hits. Only defer a pose due this tick.
      if(split&&remote&&f.phase%3!==0&&slot===Math.round(t*60)-2&&t<=f.next+1e-8)return false
      return true
    }
    if(f.slot==null)return true
    if(f.next===Infinity)return false
    const stride=unit.hero?period:4
    if(t===f.sampled){
      // A hit or weapon change can paint the scheduled pose a half tick
      // early at either reduced rate. Count the second half only when
      // it actually arrives, so a 30 Hz display loses no updates.
      if(slot===f.slot+1&&slot%2===1)f.slot=slot
      return false
    }
    // On a late frame, avoid repainting a remote pose drawn last frame
    // just one tick ago. Never defer a two-tick gap or a visible change
    // such as contact, a hit flash or weapon release (checked in prepare).
    if(!split&&slot<=settleUntil&&f.slot===previousSlot&&t-f.sampled<2/30-1e-8)return false
    // At 20 Hz each group of three heroes has one scheduled per slot.
    // Leave every third group on its original phase. On a simulation
    // frame defer the other groups by one display slot, unless already
    // late. Contact, weapon and material changes still bypass due().
    if(stride===3&&split&&slot===Math.round(t*60)-2&&
       (slot+f.phase)%3===0&&Math.floor(f.phase/3)%3!==0&&slot-f.slot<=3)return false
    // At 15 Hz an even phase always competes with the simulation tick.
    // Move two out of three such poses one display slot later. Compare
    // both slots with the same offset so a skipped refresh catches up.
    // Low has no interpolation.
    const early=stride===4&&!low&&f.phase%2===0
    const offset=early&&f.phase%3!==0?f.phase-1:f.phase
    return Math.floor((slot+offset)/stride)!==Math.floor((f.slot+offset)/stride)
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
      const context=canvas.getContext('2d',{willReadFrequently:true})
      f={canvas,context,next:-1,phase:phase++,filterStructures:!low,viewMatrix:camera?.matrixWorldInverse.elements}
      if(body.doubleMaterial||body.stormGlow){
        const glow=document.createElement('canvas')
        glow.width=glow.height=size
        f.glow={canvas:glow,context:glow.getContext('2d',{willReadFrequently:true})}
      }
      if(!low)f.outlines=[]
      frames.set(body,f)
    }
    // Invalidate static towers as well as moving poses on both edges of a hit.
    const amount=body.control?.amount.value||0
    const surface=amount?body.control.surface.value.image:null
    const armor=body.suit?.visible?body.suit.dissolve?.armorProgress.value??1:null
    const drawing=unit?.skin&&(unit.drawingArrow??!!unit.windup)
    // A returning fan or arrow can change the visible geometry without
    // changing the animation. Never wait for the next scheduled pose.
    const weaponCount=body.weaponRange?.count
    // Paint contact immediately even if the previous pose was already
    // this swing. Release the attached arrow when its projectile leaves.
    // A replay seek can move behind the cached pose, even for the same
    // animation. Its pixels, joints and shadow must all rewind together.
    if(t<f.sampled||due(f,unit,t)||weaponCount!==f.weaponCount||t===contact&&f.contact!==contact||drawing!==f.drawing||
       !!body.hurt!==!!f.hurt||!!body.moonMaterials!==!!f.moon||f.last!==body.last||f.form!==body.activeForm||
       body.doubleMaterial&&f.opacity!==body.doubleMaterial.opacity||
       f.structure!==structure||f.core!==core||f.surface!==surface||f.amount!==amount||f.armor!==armor||f.faded!==(body.fadeOpacity<1)){
      f.core=core
      f.moon=!!body.moonMaterials
      f.faded=body.fadeOpacity<1
      if(body.doubleMaterial)f.opacity=body.doubleMaterial.opacity
      f.armor=armor
      f.contact=contact
      f.drawing=drawing
      f.weaponCount=weaponCount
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
  const queue=[]
  let queueLen=0
  function pushQueue(unit,body){
    let entry=queue[queueLen]
    if(!entry)entry=queue[queueLen]={unit:null,body:null}
    entry.unit=unit;entry.body=body
    queueLen++
  }
  const byZ=(a,b)=>a.body.position.z-b.body.position.z
  function paint(ctx,models,screen,s,t){
    camera?.updateMatrixWorld()
    drawn.clear()
    painted.length=0
    queueLen=0
    for(const [unit,body] of models){
      if(body.visible)pushQueue(unit,body)
      if(body.double?.visible)pushQueue(null,body.double)
    }
    if(arrivals?.size)for(const [unit,body] of arrivals){
      if(body.visible)pushQueue(unit,body)
      if(body.double?.visible)pushQueue(null,body.double)
    }
    queue.length=queueLen
    queue.sort(byZ)
    for(let i=0;i<queueLen;i++){
      const {unit,body}=queue[i]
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
  let columns=new Int32Array(0)
  function writeDepth({width,height,matrix:m},buffer){
    const sx=m[0]*width/2,sy=Math.hypot(m[5],m[9])*height/2
    const dz=Math.hypot(m[6],m[10])
    if(columns.length<width)columns=new Int32Array(width)
    for(const body of painted){
      const f=frames.get(body),{x,y,z}=body.position
      const left=(1+m[0]*x+m[12])*width/2+f.left*sx
      const top=(1-m[5]*y-m[9]*z-m[13])*height/2+f.top*sy
      const base=-(m[6]*y+m[10]*z+m[14])
      const dx=f.scale/sx,dy=f.scale/sy
      const x0=Math.max(0,Math.ceil(left-.5)),y0=Math.max(0,Math.ceil(top-.5))
      const x1=Math.min(width,Math.ceil(left+f.width/dx-.5))
      const y1=Math.min(height,Math.ceil(top+f.height/dy-.5))
      if(x0>=x1||y0>=y1)continue
      // A projected column samples the same local X in every row. Keep
      // the pixel-center rounding exact across camera and quality changes.
      for(let i=x0;i<x1;i++)columns[i]=Math.floor((i+.5-left)*dx)
      const source=f.depth
      for(let j=y0;j<y1;j++){
        const row=Math.floor((j+.5-top)*dy)*f.image.width
        let dest=j*width+x0
        for(let i=x0;i<x1;i++,dest++){
          const d=base+dz*source[row+columns[i]]
          if(d>buffer[dest])buffer[dest]=d
        }
      }
    }
  }
  return {paint,drawn,writeDepth,setResolution,beginFrame,shade:shadows?shade:null}
}
