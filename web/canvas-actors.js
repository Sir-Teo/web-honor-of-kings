import {groundAspect} from './terrain.js'
import {RepeatWrapping} from './lib/three.module.min.js'

const tilt=Math.sqrt(1-groundAspect**2)
const textures=new WeakMap()
function diffuse(image){
  if(textures.has(image))return textures.get(image)
  const canvas=document.createElement('canvas')
  const w=canvas.width=image.width,h=canvas.height=image.height
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,w,h)
  const texture={w,h,rgba:pixels.data}
  textures.set(image,texture)
  return texture
}

// Our APK meshes bind in identity space. Each palette entry maps the
// original vertex directly to the animated skeleton in world coordinates.
function project(mesh,origin,screen){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const p=position.array,indices=skinIndex?.array,weights=skinWeight?.array
  mesh.skeleton?.update()
  const matrix=mesh.skeleton?.boneMatrices||mesh.matrixWorld.elements
  for(let i=0,j=0;i<p.length;i+=3,j+=4){
    const x=p[i],y=p[i+1],z=p[i+2]
    let a=0,b=0,c=0
    for(let k=0;k<(weights?4:1);k++){
      const w=weights?weights[j+k]:1
      if(!w)continue
      const m=indices?indices[j+k]*16:0
      a+=w*(matrix[m]*x+matrix[m+4]*y+matrix[m+8]*z+matrix[m+12])
      b+=w*(matrix[m+1]*x+matrix[m+5]*y+matrix[m+9]*z+matrix[m+13])
      c+=w*(matrix[m+2]*x+matrix[m+6]*y+matrix[m+10]*z+matrix[m+14])
    }
    a-=origin.x;b-=origin.y;c-=origin.z
    screen[i]=a
    screen[i+1]=groundAspect*c-tilt*b
    screen[i+2]=groundAspect*b+tilt*c
  }
}

// Orthographic projection keeps UVs and depth linear across each triangle.
// Both sides are visible, as on the WebGL battle materials.
function raster(mesh,points,frame,depth,stride){
  const {geometry,material}=mesh
  const {w,h,rgba}=diffuse(material.map.image)
  const repeat=material.map.wrapS===RepeatWrapping
  const uv=geometry.attributes.uv.array,indices=geometry.index.array
  const pixels=frame.image.data
  const {scale,left,top,width,height}=frame
  for(let n=0;n<indices.length;n+=3){
    const i=indices[n],j=indices[n+1],k=indices[n+2]
    const ax=(points[i*3]-left)*scale,ay=(points[i*3+1]-top)*scale
    const bx=(points[j*3]-left)*scale,by=(points[j*3+1]-top)*scale
    const cx=(points[k*3]-left)*scale,cy=(points[k*3+1]-top)*scale
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(Math.abs(det)<.0001)continue
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5))
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5))
    const du=(cy-ay)/det,dv=(ay-by)/det
    for(let y=y0;y<=y1;y++){
      let u=(x0+.5-ax)*du-(y+.5-ay)*(cx-ax)/det
      let v=(x0+.5-ax)*dv+(y+.5-ay)*(bx-ax)/det
      for(let x=x0;x<=x1;x++,u+=du,v+=dv){
        const r=1-u-v
        if(u<0||v<0||r<0)continue
        const dst=y*stride+x
        const z=r*points[3*i+2]+u*points[3*j+2]+v*points[3*k+2]
        if(z<=depth[dst])continue
        depth[dst]=z
        let tx=r*uv[i*2]+u*uv[j*2]+v*uv[k*2]
        let ty=1-(r*uv[i*2+1]+u*uv[j*2+1]+v*uv[k*2+1])
        if(repeat){tx-=Math.floor(tx);ty-=Math.floor(ty)}
        const src=4*(Math.min(h-1,Math.max(0,Math.floor(ty*h)))*w+Math.min(w-1,Math.max(0,Math.floor(tx*w))))
        pixels[dst*4]=rgba[src]
        pixels[dst*4+1]=rgba[src+1]
        pixels[dst*4+2]=rgba[src+2]
        pixels[dst*4+3]=255
      }
    }
  }
}

export function canvasActors(quality){
  // Reuse one depth buffer. Refresh poses at a bounded rate while drawing
  // the cached image at the current world position on every display frame.
  const low=quality==='eco',size=low?144:208
  const depth=new Float32Array(size*size)
  const frames=new WeakMap(),vertices=new WeakMap()
  const drawn=new Set()
  function pose(body,frame){
    const parts=[]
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
      project(mesh,body.position,points)
      for(let i=0;i<points.length;i+=3){
        left=Math.min(left,points[i]);right=Math.max(right,points[i])
        top=Math.min(top,points[i+1]);bottom=Math.max(bottom,points[i+1])
      }
      parts.push([mesh,points])
    })
    if(!parts.length||!Number.isFinite(left+top+right+bottom))return false
    const scale=Math.min(low?18:30,(size-2)/Math.max(right-left,bottom-top))
    const width=Math.min(size,Math.ceil((right-left)*scale)+2)
    const height=Math.min(size,Math.ceil((bottom-top)*scale)+2)
    Object.assign(frame,{width,height,left:left-1/scale,top:top-1/scale,scale})
    depth.fill(-Infinity,0,size*height)
    frame.image.data.fill(0,0,4*size*height)
    for(const [mesh,points] of parts)raster(mesh,points,frame,depth,size)
    frame.context.putImageData(frame.image,0,0,0,0,width,height)
    return true
  }
  function draw(ctx,body,x,y,s,t,structure){
    let f=frames.get(body)
    if(!f){
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      canvas.dataset.actor='battle'
      const context=canvas.getContext('2d')
      f={canvas,context,image:context.createImageData(size,size),next:-1}
      frames.set(body,f)
    }
    if(t>=f.next||f.last!==body.last||f.form!==body.activeForm||f.structure!==structure){
      f.ready=pose(body,f)
      f.structure=structure
      f.next=structure?Infinity:t+1/(low?15:30)
      f.last=body.last
      f.form=body.activeForm
    }
    if(!f.ready)return false
    const {width,height,scale}=f
    const opacity=ctx.globalAlpha
    ctx.globalAlpha=opacity*(body.fadeOpacity??1)
    ctx.drawImage(f.canvas,0,0,width,height,x+f.left*s,y+f.top*s,width*s/scale,height*s/scale)
    ctx.globalAlpha=opacity
    return true
  }
  function paint(ctx,models,screen,s,t){
    drawn.clear()
    const queue=[]
    for(const [unit,body] of models){
      if(body.visible)queue.push([unit,body])
      if(body.double?.visible)queue.push([null,body.double])
    }
    queue.sort((a,b)=>a[1].position.z-b[1].position.z)
    for(const [unit,body] of queue){
      const {x,y,z}=body.position
      // Cache the stationary poses. Animate every step of a tower's fall.
      const structure=unit?.kind==='base'?'base':unit?.kind==='tower'?
        unit.hp?'tower':body.children[0].visible?null:'ruin':null
      if(draw(ctx,body,...screen({x,y:z},y),s,t,structure))drawn.add(unit)
    }
  }
  return {paint,drawn}
}
