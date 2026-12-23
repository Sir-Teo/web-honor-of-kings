import {groundAspect,shadowGrid,shadowTint} from './terrain.js'
import {sunOffset} from './hero-light.js'
import {shadowCutout} from './canvas-raster.js'

const {span,density,zero,precision}=shadowGrid
const edge=span*density,margin=(span-100)/2
const aspect=groundAspect,tilt=Math.sqrt(1-aspect*aspect)
const sx=sunOffset[0]/sunOffset[1],sz=sunOffset[2]/sunOffset[1]
const across=tilt/aspect-sz
const tint=shadowTint.map(value=>Math.round(255*value**(1/2.2)))
const clearPixel=new Uint32Array(Uint8Array.of(...tint,0).buffer)[0]

export async function shadowHeights(signal){
  const response=await fetch('./assets/terrain/heights.bin',{signal})
  if(!response.ok)throw Error('Missing terrain heights')
  const heights=new Uint8Array(await response.arrayBuffer())
  if(heights.length!==edge*edge)throw Error('Unexpected terrain height grid')
  return heights
}

// Rasterize the highest point blocking each ray from the sun. The map is
// local to the rig so a held pose can travel, jump or appear in the aiming
// inset without another skinning pass.
function cast(depth,width,height,points,mesh,left,top){
  const {geometry}=mesh
  const cutout=shadowCutout(mesh)
  const {start,count}=geometry.drawRange,indices=geometry.index.array
  const end=Math.min(start+count,indices.length)
  for(let n=start;n+2<end;n+=3){
    const a=3*indices[n],b=3*indices[n+1],c=3*indices[n+2]
    const x=points[a]-left,y=points[a+1]-top,h=points[a+2]
    const bx=points[b]-left,by=points[b+1]-top,cx=points[c]-left,cy=points[c+1]-top
    const x0=Math.max(0,Math.ceil(Math.min(x,bx,cx))),x1=Math.min(width-1,Math.floor(Math.max(x,bx,cx)))
    const y0=Math.max(0,Math.ceil(Math.min(y,by,cy))),y1=Math.min(height-1,Math.floor(Math.max(y,by,cy)))
    if(x0>x1||y0>y1)continue
    const det=(bx-x)*(cy-y)-(by-y)*(cx-x)
    if(Math.abs(det)<1e-5)continue
    const du=(cy-y)/det,dv=(y-by)/det
    const dh=points[b+2]-h,dk=points[c+2]-h
    for(let row=y0;row<=y1;row++){
      let u=(x0-x)*du-(row-y)*(cx-x)/det
      let v=(x0-x)*dv+(row-y)*(bx-x)/det
      for(let col=x0,i=row*width+x0;col<=x1;col++,i++,u+=du,v+=dv){
        if(u<0||v<0||u+v>1)continue
        if(cutout&&!cutout(indices[n],indices[n+1],indices[n+2],u,v))continue
        depth[i]=Math.max(depth[i],h+u*dh+v*dk)
      }
    }
  }
}

// Reuse the screen-space vertex arrays after the last color pass.
export function poseShadow(frame,parts){
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,high=-Infinity
  for(const [mesh,points,,offsets] of parts){
    if(!mesh.castShadow)continue
    // Project each shared vertex only once. This overwrites its position.
    const count=offsets?offsets.length:points.length/3
    for(let n=0;n<count;n++){
      const i=offsets?offsets[n]:3*n
      const h=points[i+2]*aspect-points[i+1]*tilt
      const z=points[i+1]*aspect+points[i+2]*tilt
      const u=(points[i]-sx*h)*density,v=(z-sz*h)*density
      points[i]=u;points[i+1]=v;points[i+2]=h
      left=Math.min(left,u);right=Math.max(right,u)
      top=Math.min(top,v);bottom=Math.max(bottom,v)
      high=Math.max(high,h)
    }
  }
  if(!Number.isFinite(left+top+right+bottom))return null
  const width=Math.ceil(right-left)+3,height=Math.ceil(bottom-top)+3
  left--;top--
  const size=width*height
  const depth=frame.shadow?.depth.length>=size?frame.shadow.depth:new Float32Array(size)
  depth.fill(-Infinity,0,size)
  for(const [mesh,points] of parts)if(mesh.castShadow)cast(depth,width,height,points,mesh,left,top)
  return {depth,width,height,left,top,high}
}

// Sample the visible terrain at fixed world coordinates, independent of
// screen DPI and zoom. A single layer prevents shadows stacking in a wave.
export function battleShadow(heights){
  // Most of a lane is level. Keep the receiver height range for each
  // 16 × 16 patch so a small shadow doesn't scan a cliff-sized area.
  const columns=Math.ceil(edge/16)
  const low=new Uint8Array(columns*columns).fill(255),highs=new Uint8Array(low.length)
  if(heights)for(let y=0;y<edge;y++){
    const row=(y>>4)*columns
    for(let x=0;x<edge;x++){
      const value=heights[y*edge+x]
      if(!value||value===255)continue
      const i=row+(x>>4)
      low[i]=Math.min(low[i],value)
      highs[i]=Math.max(highs[i],value)
    }
  }
  // The main camera and aiming inset have different dimensions. Retain
  // one surface per camera so switching doesn't resize either buffer.
  const layers=new WeakMap()
  let layer,x0,y0,w,h,active,xMin,xMax,yMin,yMax
  function begin(ctx,screen,scale,width,height){
    const [x,y]=screen({x:0,y:0},0)
    x0=Math.max(0,Math.floor((margin-x/scale)*density)-1)
    y0=Math.max(0,Math.floor((margin-y/(scale*aspect))*density)-1)
    w=Math.min(edge-x0,Math.ceil(width/scale*density)+3)
    h=Math.min(edge-y0,Math.ceil(height/(scale*aspect)*density)+3)
    active=false
    if(w<=0||h<=0)return
    xMin=w;yMin=h;xMax=yMax=0
    layer=layers.get(ctx)
    if(!layer||layer.canvas.width!==w||layer.canvas.height!==h){
      const canvas=layer?.canvas??document.createElement('canvas')
      canvas.dataset.actor='shadows'
      canvas.width=w;canvas.height=h
      const context=canvas.getContext('2d')
      const image=context.createImageData(w,h)
      const words=new Uint32Array(image.data.buffer).fill(clearPixel)
      // Each view owns its row stride and clipped footprints.
      layer={canvas,context,image,words,samples:new WeakMap(),left:w,right:0,top:h,bottom:0}
      layers.set(ctx,layer)
    }
  }
  function add(body,map){
    if(!map||w<=0||h<=0)return
    const pixels=layer.image.data
    const {depth,width,height,high}=map
    const {x,y,z}=body.position
    const opacity=255*(body.fadeOpacity??1)
    // A new pose can reuse the same depth array. Check the map returned
    // by poseShadow itself, plus the translation and fade applied here.
    let cached=layer.samples.get(body)
    if(cached&&cached.map===map&&cached.x===x&&cached.y===y&&cached.z===z&&cached.opacity===opacity){
      const {startX,endX,startY,endY,data,count}=cached
      const dx=cached.x0-x0,dy=cached.y0-y0
      // A camera pan changes the index by whole terrain cells. Reuse
      // only a complete footprint or an identical clipped view.
      if(!dx&&!dy||cached.whole&&startX+dx>=0&&startY+dy>=0&&endX+dx<=w&&endY+dy<=h){
        if(!count)return
        xMin=Math.min(xMin,startX+dx);xMax=Math.max(xMax,endX+dx)
        yMin=Math.min(yMin,startY+dy);yMax=Math.max(yMax,endY+dy)
        const offset=4*(dy*w+dx)+3
        for(let j=0;j<count;j++){
          const value=data[j],pixel=(value>>>8)*4+offset
          pixels[pixel]=Math.max(pixels[pixel],value&255)
        }
        active=true
        return
      }
    }
    const left=(x-sx*y+margin)*density+map.left-x0-.5
    const top=(z-sz*y+margin)*density+map.top-y0-.5
    // Taller surfaces can receive a shadow nearer the light. Reject
    // anything above the blocker or outside this pose's projected bounds.
    const upper=Math.min((255-zero)/precision,y+high)*density,lower=-zero/precision*density
    let startX=Math.max(0,Math.floor(left+sx*upper)),endX=Math.min(w,Math.ceil(left+width+sx*lower))
    let startY=Math.max(0,Math.floor(top-across*upper)),endY=Math.min(h,Math.ceil(top+height-across*lower))
    if(startX>=endX||startY>=endY)return
    // Check clipping before the terrain range narrows the search.
    const whole=startX>0&&startY>0&&endX<w&&endY<h
    let min=255,max=0
    if(heights){
      const first=(x0+startX)>>4,last=(x0+endX-1)>>4
      for(let row=(y0+startY)>>4;row<=((y0+endY-1)>>4);row++){
        for(let i=row*columns+first;i<=row*columns+last;i++){
          min=Math.min(min,low[i])
          max=Math.max(max,highs[i])
        }
      }
      if(!max)return
    }else min=max=zero-1
    const floor=(min-zero)/precision*density,ceiling=(max-zero)/precision*density
    startX=Math.max(startX,Math.floor(left+sx*ceiling))
    endX=Math.min(endX,Math.ceil(left+width+sx*floor))
    startY=Math.max(startY,Math.floor(top-across*ceiling))
    endY=Math.min(endY,Math.ceil(top+height-across*floor))
    if(startX>=endX||startY>=endY)return
    xMin=Math.min(xMin,startX);xMax=Math.max(xMax,endX)
    yMin=Math.min(yMin,startY);yMax=Math.max(yMax,endY)
    const size=(endX-startX)*(endY-startY)
    // Store the nonzero samples only. Keep a reusable upper bound on
    // capacity so a changing pose doesn't allocate on every draw.
    if(!cached)layer.samples.set(body,cached={})
    let data=cached.data
    if(!data||data.length<size)cached.data=data=new Uint32Array(Math.ceil(size/512)*512)
    cached.x=x;cached.y=y;cached.z=z;cached.opacity=opacity;cached.map=map
    cached.x0=x0;cached.y0=y0;cached.whole=whole
    cached.startX=startX;cached.startY=startY;cached.endX=endX;cached.endY=endY
    let count=0
    for(let row=startY;row<endY;row++){
      const index=(y0+row)*edge+x0
      for(let col=startX;col<endX;col++){
        const sample=heights?heights[index+col]:zero-1
        if(!sample||sample===255)continue
        const ground=(sample-zero)/precision
        const below=ground-y+.016
        if(below>=high)continue
        const u=col-left-sx*ground*density,v=row-top+across*ground*density
        if(u<0||v<0||u>=width-1||v>=height-1)continue
        const a=Math.floor(u),b=Math.floor(v),i=b*width+a
        const du=u-a,dv=v-b
        const near=(depth[i]>below?1-du:0)+(depth[i+1]>below?du:0)
        const far=(depth[i+width]>below?1-du:0)+(depth[i+width+1]>below?du:0)
        const amount=Math.round(opacity*(near+(far-near)*dv))
        if(!amount)continue
        const dst=row*w+col
        // The 1344 × 1344 terrain fits in 21 bits, leaving a byte
        // for this actor's opacity before merging overlapping shadows.
        data[count++]=(dst<<8)|amount
        const pixel=dst*4+3
        pixels[pixel]=Math.max(pixels[pixel],amount)
        active=true
      }
    }
    cached.count=count
  }
  function draw(ctx,screen,scale){
    if(!active)return
    // Erase the old footprint in the same upload, even after an empty
    // frame or a camera jump. Keep the full canvas for edge filtering.
    const {context,canvas,image,words}=layer
    const left=Math.min(layer.left,xMin),top=Math.min(layer.top,yMin)
    const right=Math.max(layer.right,xMax),bottom=Math.max(layer.bottom,yMax)
    context.putImageData(image,0,0,left,top,right-left,bottom-top)
    layer.left=xMin;layer.right=xMax;layer.top=yMin;layer.bottom=yMax
    words.fill(clearPixel,yMin*w,yMax*w)
    const [x,y]=screen({x:x0/density-margin,y:y0/density-margin},0)
    ctx.save()
    ctx.globalCompositeOperation='multiply'
    ctx.drawImage(canvas,x,y,w*scale/density,h*scale*aspect/density)
    ctx.restore()
  }
  return {begin,add,draw}
}
