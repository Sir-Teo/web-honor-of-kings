import {groundAspect} from './battle-projection.js'
import {selectMip,sampleLinear,encode,linear} from './canvas-texture.js'
import {controlStyle} from './assets/control-style.js'
import {outline} from './assets/hero-outline.js'
import {direct,key,side,sky,ground,previewOutlineLimit} from './hero-light.js'
import {reflectionBuffer,reflectVertex,reflectPixel} from './canvas-reflection.js'
import {doubleBuffer,doubleVertex,doublePixel} from './canvas-double.js'
import {NearestFilter,RepeatWrapping,AdditiveBlending,FrontSide,SRGBColorSpace} from './lib/three.module.min.js'

const tilt=Math.sqrt(1-groundAspect**2)
const textures=new WeakMap()
const filtered=new Float32Array(3)
const mineralSample=new Float32Array(3)
const skinLights=new WeakMap()
// Reuse one visibility buffer across opaque battle meshes. A zero face
// means the pixel has not been touched by the current mesh. Keep the two
// barycentric weights at JS precision, including on UV texel boundaries.
let faces=new Uint32Array(0),covered=new Uint32Array(0),weights=new Float64Array(0)
const cloudTints=new Map()
function cloudTint(rgb){
  if(!cloudTints.has(rgb))cloudTints.set(rgb,rgb.map(Math.sqrt))
  return cloudTints.get(rgb)
}
function diffuse(image){
  if(textures.has(image))return textures.get(image)
  const canvas=document.createElement('canvas')
  const w=canvas.width=image.width,h=canvas.height=image.height
  // This temporary surface only feeds CPU texture samples. Avoid a
  // round trip to the GPU on the first frame of a new spell or actor.
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,w,h)
  const texture={w,h,rgba:pixels.data}
  textures.set(image,texture)
  return texture
}

// Our APK meshes bind in identity space. Each palette entry maps the
// original vertex directly to the animated skeleton in world coordinates.
export function project(mesh,origin,screen,view,heights,world=mesh.matrixWorld){
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const p=position.array,indices=skinIndex?.array,weights=skinWeight?.array
  mesh.skeleton?.update()
  const matrix=mesh.skeleton?.boneMatrices||world.elements
  // Store the direct-light weight in the first channel until the normal
  // pass fills all three. No second skinning pass for local positions.
  const mapped=mesh.material?.heroLight
  const double=mesh.material?.doubleRim&&doubleBuffer(mesh)
  const reflection=mapped&&reflectionBuffer(mesh)
  const local=(mapped||mesh.mobileSkin)&&mesh.bindMatrixInverse.elements
  const [slope,bias,floor]=mapped?.offset||mesh.material?.unitLight?.offset||outline.offset
  let light=mesh.mobileSkin&&skinLights.get(mesh)
  if(mesh.mobileSkin&&!light)skinLights.set(mesh,light=new Float32Array(p.length))
  // Particle pools grow to fit the largest volley. Each six-index quad
  // references four consecutive XYZ positions in the active prefix.
  const end=mesh.userData?.particleBatch?
    Math.min(p.length,2*(mesh.geometry.drawRange.start+mesh.geometry.drawRange.count)):p.length
  for(let i=0,j=0;i<end;i+=3,j+=4){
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
    if(local){
      const x=local[0]*a+local[4]*b+local[8]*c+local[12]
      const level=Math.max(0,Math.min(1,bias-slope*x))
      const weight=floor+(1-floor)*level*level
      if(reflection){
        reflection[2*i]=a;reflection[2*i+1]=b;reflection[2*i+2]=c
        reflection[2*i+3]=weight
      }else light[i]=weight
    }
    if(double){
      double[2*i]=a;double[2*i+1]=b;double[2*i+2]=c
    }
    if(heights)heights[i/3]=b
    if(view){
      // Preview cameras can tilt and zoom. Convert clip coordinates to
      // canvas pixels and reverse depth so the nearest fragment wins.
      const m=view.matrix
      screen[i]=(1+m[0]*a+m[4]*b+m[8]*c+m[12])*view.width/2
      screen[i+1]=(1-m[1]*a-m[5]*b-m[9]*c-m[13])*view.height/2
      screen[i+2]=-(m[2]*a+m[6]*b+m[10]*c+m[14])
      continue
    }
    a-=origin.x;b-=origin.y;c-=origin.z
    screen[i]=a
    screen[i+1]=groundAspect*c-tilt*b
    screen[i+2]=groundAspect*b+tilt*c
  }
}

// Share the animated normals between hit flashes and the hero material.
// The palette from project() maps directions without bone translation.
const edgeBuffers=new WeakMap()
const hullBuffers=new WeakMap()
const ink=outline.color.map(c=>255*c)

// The hero shaders expand the back faces by a fixed distance in object
// space. The APK rigs have uniform scale and may be mirrored along X.
export function outlineWidth(mesh){
  const m=mesh.matrixWorld.elements
  return outline.width*Math.hypot(m[0],m[1],m[2])
}
function expand(mesh,points,frame){
  let shell=hullBuffers.get(mesh)
  if(!shell){
    shell={mesh,expanded:new Float32Array(points.length)}
    hullBuffers.set(mesh,shell)
  }
  const m=frame.matrix
  shell.points=points
  shell.matrix=m
  shell.width=frame.width
  shell.height=frame.height
  shell.amount=outlineWidth(mesh)
  if(m)shell.amount=Math.min(shell.amount,previewOutlineLimit/Math.hypot(m[1],m[5],m[9]))
  frame.outlines.push(shell)
  return shell
}
function expandVertex(shell,i,x,y,z){
  const {matrix:m,points,expanded,amount}=shell
  expanded[i]=points[i]+amount*(m?(m[0]*x+m[4]*y+m[8]*z)*shell.width/2:x)
  expanded[i+1]=points[i+1]+amount*(m?-(m[1]*x+m[5]*y+m[9]*z)*shell.height/2:groundAspect*z-tilt*y)
  expanded[i+2]=points[i+2]+amount*(m?-(m[2]*x+m[6]*y+m[10]*z):groundAspect*y+tilt*z)
}
export function drawOutlines(frame,depth,stride){
  if(!frame.outlines)return
  for(const {mesh,expanded} of frame.outlines)raster(mesh,expanded,frame,depth,stride,null,true)
  frame.outlines.length=0
}

export function hurtWeights(mesh,power,light,reflection,viewMatrix,shell,double){
  const g=mesh.geometry
  if(!g.attributes.normal)g.computeVertexNormals()
  const {normal,skinWeight,skinIndex}=g.attributes
  const palette=mesh.skeleton?.boneMatrices||mesh.matrixWorld.elements
  let edges=power!=null&&edgeBuffers.get(mesh)
  if(power!=null&&!edges)edgeBuffers.set(mesh,edges=new Float32Array(normal.count))
  for(let i=0;i<normal.count;i++){
    const x=normal.getX(i),y=normal.getY(i),z=normal.getZ(i)
    let a=0,b=0,c=0
    for(let j=0;j<(skinWeight?4:1);j++){
      const w=skinWeight?skinWeight.array[4*i+j]:1
      if(!w)continue
      const m=skinIndex?skinIndex.array[4*i+j]*16:0
      a+=w*(palette[m]*x+palette[m+4]*y+palette[m+8]*z)
      b+=w*(palette[m+1]*x+palette[m+5]*y+palette[m+9]*z)
      c+=w*(palette[m+2]*x+palette[m+6]*y+palette[m+10]*z)
    }
    const inv=1/Math.sqrt(Math.max(.000001,a*a+b*b+c*c))
    if(shell)expandVertex(shell,3*i,a*inv,b*inv,c*inv)
    if(reflection)reflectVertex(reflection,6*i,a*inv,b*inv,c*inv,viewMatrix)
    if(double)doubleVertex(double,6*i,a*inv,b*inv,c*inv,viewMatrix)
    if(light){
      const dot=(direct[0]*a+direct[1]*b+direct[2]*c)*inv
      const sun=light[3*i]*Math.max(0,Math.min(1,dot))
      const vertical=b>0?sky:ground,weight=b*b*inv*inv
      for(let j=0;j<3;j++)light[3*i+j]=side[j]+(vertical[j]-side[j])*weight+key[j]*sun
    }
    if(edges){
      const facing=(groundAspect*b+tilt*c)*inv
      edges[i]=facing<=0?1:(1-Math.min(1,facing))**(2*(power+.001))
    }
  }
  return edges
}

// Linear filtering across the edges of a repeated 128 x 128 texture.
// The APK squares the filtered RGB. Blend in the same space as hit flashes.
function repeat128(s,x,y,channel){
  const a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b
  const x0=(a&127)*4+channel,x1=((a+1)&127)*4+channel
  const y0=(b&127)*512,y1=((b+1)&127)*512
  const top=s[y0+x0]*(1-fx)+s[y0+x1]*fx,bottom=s[y1+x0]*(1-fx)+s[y1+x1]*fx
  return top*(1-fy)+bottom*fy
}
function mineral(base,s,amount,x,y,channel){
  const color=repeat128(s,x,y,channel)
  return amount===1?color:Math.sqrt((1-amount)*base*base+amount*color*color)
}

function armorValue(plates,x,y,progress){
  return repeat128(plates,x,y,1)*(.9/255)+.05+progress*1.33
}

// Kaizer's custom depth material discards hidden plates at the same UV
// as the color pass, even when the shadow falls far from the body.
export function shadowCutout(mesh){
  const armor=mesh.dissolve,progress=armor?.armorProgress.value
  if(!armor||progress>=1)return null
  const uv=mesh.geometry.attributes.uv.array
  const plates=diffuse(armor.armorMask.value.image).rgba,offset=armor.armorOffset.value
  return (i,j,k,u,v)=>{
    const r=1-u-v
    const x=r*uv[2*i]+u*uv[2*j]+v*uv[2*k]
    const y=r*uv[2*i+1]+u*uv[2*j+1]+v*uv[2*k+1]
    return armorValue(plates,(x+offset.x)*128-.5,(1-y-offset.y)*128-.5,progress)>=1
  }
}

// Solid effects also use cropped sprites. Skip the per-pixel matrix
// multiply on ordinary skins and effects with unmodified UVs.
function textureTransform(map){
  if(!map)return
  if(map.matrixAutoUpdate){
    if(!map.rotation&&!map.offset.x&&!map.offset.y&&map.repeat.x===1&&map.repeat.y===1)return
    map.updateMatrix()
  }
  return map.matrix.elements
}

function maskPixel(value,size,wrap){
  if(wrap===RepeatWrapping)return Math.floor((value-Math.floor(value))*size)
  return Math.min(size-1,Math.max(0,Math.floor(value*size)))
}

function texel(x,y,w,h){
  return 4*(Math.min(h-1,Math.max(0,Math.floor(y*h)))*w+Math.min(w-1,Math.max(0,Math.floor(x*w))))
}

// Canvas stores display RGB. Approximate linear addition with gamma 2.
function flash(channel,energy,tint){
  return Math.sqrt(channel*channel+energy*tint*tint)
}

function blendPixel(pixels,d,R,G,B,alpha,additive){
  const below=pixels[d+3]/255*(additive?1:1-alpha)
  const out=Math.min(1,alpha+below)
  pixels[d]=(R*alpha+pixels[d]*below)/out
  pixels[d+1]=(G*alpha+pixels[d+1]*below)/out
  pixels[d+2]=(B*alpha+pixels[d+2]*below)/out
  pixels[d+3]=255*out
}

// Resolve UVs and depth once per span for sprites with a uniform tint.
function spriteRow(state,i,j,k,row,x,end,u,v,du,dv,red,green,blue,alphaScale,minV,minR){
  const {rgba,w,h,uv,pixels,alphaTest,opacity,depth,points,clip,
    additive,repeatX,repeatY,greenMask,particles,mat,sampleCutoff}=state
  const ax=uv[2*i],bx=uv[2*j],cx=uv[2*k]
  const ay=uv[2*i+1],by=uv[2*j+1],cy=uv[2*k+1]
  const az=points[3*i+2],bz=points[3*j+2],cz=points[3*k+2]
  const cutsGround=clip&&(clip[i]<0||clip[j]<0||clip[k]<0)
  // Glows cover the most pixels. Keep their inner loop free of the
  // extra texture and blend decisions needed for other sprites.
  if(state.glow){
    for(;x<=end;x++,u+=du,v+=dv){
      if(u<0||v<0)break
      const r=1-u-v
      if(r<0){if(du+dv>1e-12)break;continue}
      if(cutsGround&&r*clip[i]+u*clip[j]+v*clip[k]<0)continue
      const dst=row+x
      if(depth&&r*az+u*bz+v*cz<=depth[dst])continue
      const tx=Math.min(w-1,Math.max(0,Math.floor((r*ax+u*bx+v*cx)*w)))
      const ty=Math.min(h-1,Math.max(0,Math.floor((1-(r*ay+u*by+v*cy))*h)))
      const src=(ty*w+tx)*4
      const alpha=opacity*(rgba[src+3]/255)
      if(alpha<=0||alpha<alphaTest)continue
      blendPixel(pixels,4*dst,rgba[src]*red,rgba[src+1]*green,rgba[src+2]*blue,alpha,true)
    }
    return
  }
  for(;x<=end;x++,u+=du,v+=dv){
    if(u<0||v<minV)break
    const r=1-u-v
    if(r<minR){if(du+dv>1e-12)break;continue}
    if(cutsGround&&r*clip[i]+u*clip[j]+v*clip[k]<0)continue
    const dst=row+x
    if(depth&&r*az+u*bz+v*cz<=depth[dst])continue
    let tx=r*ax+u*bx+v*cx,ty=1-(r*ay+u*by+v*cy)
    if(mat){
      const s=mat[0]*tx+mat[3]*(1-ty)+mat[6]
      ty=1-(mat[1]*tx+mat[4]*(1-ty)+mat[7])
      tx=s
    }
    if(repeatX)tx-=Math.floor(tx)
    if(repeatY)ty-=Math.floor(ty)
    const src=texel(tx,ty,w,h)
    if(sampleCutoff&&rgba[src+3]<sampleCutoff*255)continue
    let alpha=opacity*(rgba[src+3]/255)
    if(greenMask)alpha*=rgba[src+1]/255
    if(particles)alpha=Math.min(1,alpha*alphaScale)
    if(alpha<=0||alpha<alphaTest)continue
    blendPixel(pixels,4*dst,rgba[src]*red,rgba[src+1]*green,rgba[src+2]*blue,alpha,additive)
  }
}

// Orthographic projection keeps UVs and depth linear across each triangle.
// Both sides are visible, as on the WebGL battle materials.
export function raster(mesh,points,frame,depth,stride,heights,hull=false){
  const {geometry,material}=mesh
  const {map}=material
  const base=map?diffuse(map.image):{}
  const {w,h,rgba}=base
  const repeatX=map?.wrapS===RepeatWrapping,repeatY=map?.wrapT===RepeatWrapping
  const uv=geometry.attributes.uv?.array,indices=geometry.index.array
  const preview=!!frame.matrix
  const effect=preview||mesh.stormEffect
  const fx=effect&&material.transparent||mesh.fabric
  const {depthTest,depthWrite,alphaTest}=material
  const opacity=effect?material.opacity:1
  const greenMask=map&&material.alphaMap===map
  const double=material.doubleRim&&doubleBuffer(mesh)
  const core=mesh.coreLight?.value
  const baked=core&&geometry.attributes.structureLight.array
  const filterSkin=frame.filterSkins&&(!fx||double)&&!hull&&mesh.isSkinnedMesh&&uv&&map?.colorSpace===SRGBColorSpace&&
    !(map.minFilter===NearestFilter&&map.magFilter===NearestFilter)&&!repeatX&&!repeatY
  const mip=filterSkin||core&&frame.filterStructures?{}:null
  const additive=fx&&material.blending===AdditiveBlending
  const tint=effect&&material.color
  const red=tint?Math.sqrt(tint.r):1,green=tint?Math.sqrt(tint.g):1,blue=tint?Math.sqrt(tint.b):1
  const vertex=fx&&material.vertexColors&&geometry.attributes.color
  const particles=vertex&&mesh.userData.particleBatch&&vertex.array
  // The dragon has normalized byte colors. Particle strips use floats.
  const colorScale=vertex?.normalized&&vertex.array instanceof Uint8Array?1/255:1
  const mask=fx&&material.alphaMap&&material.alphaMap!==map&&diffuse(material.alphaMap.image)
  const mat=textureTransform(map)
  const wind=mask&&mesh.userData.wind
  const crystal=mask&&mesh.userData.crystalFade
  const rotor=mask&&mesh.userData.rotor
  const colorMask=mask&&mesh.userData.colorMask
  const gain=colorMask&&mesh.userData.maskGain
  const distortion=colorMask&&mesh.userData.maskDistortion
  const dissolve=mask&&mesh.userData.dissolve
  const sampleCutoff=fx&&mesh.userData.sampleCutoff
  if(mask&&material.alphaMap.matrixAutoUpdate)material.alphaMap.updateMatrix()
  const cutout=mask&&material.alphaMap.matrix.elements
  const pixels=mesh.stormEffect&&additive&&frame.glow?frame.glow.image.data:frame.image.data
  const surface=!mesh.stormEffect&&frame.surface&&mesh.isSkinnedMesh&&diffuse(frame.surface).rgba
  const armor=mesh.dissolve,progress=armor?.armorProgress.value
  if(progress===0)return
  const plates=progress<1&&diffuse(armor.armorMask.value.image).rgba
  const offset=plates&&armor.armorOffset.value,edge=plates&&armor.armorEdge.value
  const hurt=!hull&&!mesh.stormEffect&&frame.hurt&&!mesh.clipGround&&frame.hurt
  const light=!hull&&mesh.mobileSkin&&skinLights.get(mesh)
  const shell=!hull&&mesh.canvasOutline&&frame.outlines&&!material.transparent&&material.opacity===1&&expand(mesh,points,frame)
  const mapped=!hull&&frame.viewMatrix&&material.heroLight
  const reflection=mapped&&reflectionBuffer(mesh)
  const texture=mapped?.map&&diffuse(mapped.map.image)
  const edges=(hurt||light||reflection||double)&&hurtWeights(mesh,hurt?.[3],light,reflection,frame.viewMatrix,shell,double)
  const tintRGB=material.unitLight?.cloud||outline.cloud
  const litTint=mip&&light&&!surface&&!plates&&!reflection&&!edges&&[
    tint.r*tintRGB[0],tint.g*tintRGB[1],tint.b*tintRGB[2]
  ]
  const cloud=light&&!litTint&&cloudTint(tintRGB)
  const spritePass=fx&&map&&uv&&!depthWrite&&!mask&&(!vertex||particles)&&
    !mip&&!baked&&!double&&!light&&!surface&&!plates&&!reflection&&!edges&&!hull?
    {rgba,w,h,uv,pixels,alphaTest,opacity,depth:depthTest&&depth,points,clip:heights,
      additive,repeatX,repeatY,greenMask,particles,mat,sampleCutoff,
      glow:additive&&!mat&&!repeatX&&!repeatY&&!greenMask&&!particles&&!sampleCutoff}:null
  const {scale,left,top,width,height}=frame
  const first=geometry.drawRange.start,end=Math.min(first+geometry.drawRange.count,indices.length)
  // Resolve depth before paying for a reflection or a lit hit flash.
  // Plain diffuse pixels are cheaper to shade in place. Masks, fabric
  // and preview filters also need the immediate pass.
  const deferred=(reflection?!light:light&&edges)&&!preview&&!fx&&depthTest&&map&&uv&&
    !mat&&!repeatX&&!repeatY&&!mip&&!plates&&!double&&!baked&&!surface
  let used=0
  if(deferred&&depth.length>faces.length){
    faces=new Uint32Array(depth.length)
    covered=new Uint32Array(depth.length)
    weights=new Float64Array(2*depth.length)
  }
  // Three draws the back of Garuda's translucent fabric first. The
  // mirrored actor reverses winding, as does the downward canvas Y axis.
  const front=mesh.fabric?(mesh.matrixWorld.determinant()<0?1:-1):0
  const facing=hull||double?(mesh.matrixWorld.determinant()<0?1:-1):0
  for(let pass=front?-1:1;pass<=1;pass+=2)for(let n=first;n+2<end;n+=3){
    const i=indices[n],j=indices[n+1],k=indices[n+2]
    if(heights&&Math.max(heights[i],heights[j],heights[k])<0)continue
    const ax=(points[i*3]-left)*scale,ay=(points[i*3+1]-top)*scale
    const bx=(points[j*3]-left)*scale,by=(points[j*3+1]-top)*scale
    const cx=(points[k*3]-left)*scale,cy=(points[k*3+1]-top)*scale
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(hull&&det*facing>=0)continue
    if(double&&det*facing<=0)continue
    if(front&&pass*front*det<0)continue
    // The untextured Thunderblaze silhouettes only show outward-facing
    // triangles. The Y axis flips when projected into the Canvas.
    if(Math.abs(det)<.0001||!map&&material.side===FrontSide&&det>0)continue
    const x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),x1=Math.min(width-1,Math.floor(Math.max(ax,bx,cx)-.5))
    const y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),y1=Math.min(height-1,Math.floor(Math.max(ay,by,cy)-.5))
    if(x1<x0||y1<y0)continue
    const bounds=frame.bounds
    if(bounds){
      bounds.left=Math.min(bounds.left,x0);bounds.top=Math.min(bounds.top,y0)
      bounds.right=Math.max(bounds.right,x1);bounds.bottom=Math.max(bounds.bottom,y1)
    }
    const du=(cy-ay)/det,dv=(ay-by)/det
    // Particle quads use (0,1,2) and (2,1,3). Assign their shared
    // diagonal to the first face, allowing for scanline roundoff.
    // Both normal and additive blends would otherwise draw it twice.
    const minR=particles&&n%6===0?-1e-10:0
    const minV=particles&&n%6===3?1e-10:0
    let cr=red,cg=green,cb=blue,ca=1,gradient=false
    if(particles){
      // Both triangles begin with an index from each end of the strip.
      const a=i*4,b=j*4
      gradient=particles[a]!==particles[b]||particles[a+1]!==particles[b+1]||
        particles[a+2]!==particles[b+2]||particles[a+3]!==particles[b+3]
      if(!gradient){
        cr=Math.sqrt(particles[a]);cg=Math.sqrt(particles[a+1]);cb=Math.sqrt(particles[a+2])
        ca=particles[a+3]
      }
    }
    if(mip)selectMip(base,uv,i,j,k,du,dv,(ax-cx)/det,(bx-ax)/det,mip)
    for(let y=y0;y<=y1;y++){
      let u=(x0+.5-ax)*du-(y+.5-ay)*(cx-ax)/det
      let v=(x0+.5-ax)*dv+(y+.5-ay)*(bx-ax)/det
      // Enter the triangle one half-plane at a time. Long diagonal
      // trails can have hundreds of empty pixels at the start of a row.
      // Increment rather than multiply to keep shared-edge rounding.
      let x=x0
      if(u<0){
        if(du<=0)continue
        do{x++;u+=du;v+=dv}while(u<0&&x<=x1)
      }
      if(v<minV){
        if(dv<=0)continue
        do{x++;u+=du;v+=dv}while(v<minV&&x<=x1)
      }
      if(1-u-v<minR){
        if(du+dv>1e-12)continue
        do{x++;u+=du;v+=dv}while(1-u-v<minR&&x<=x1)
      }
      if(spritePass&&!gradient){
        if(x<=x1)spriteRow(spritePass,i,j,k,y*stride,x,x1,u,v,du,dv,cr,cg,cb,ca,minV,minR)
        continue
      }
      for(;x<=x1;x++,u+=du,v+=dv){
        if(u<0||v<minV)break
        const r=1-u-v
        if(r<minR){if(du+dv>1e-12)break;continue}
        // Canvas has a painted floor with no terrain depth buffer. Clip the
        // submerged part of a triangle even when it straddles the ground.
        if(heights&&r*heights[i]+u*heights[j]+v*heights[k]<0)continue
        const dst=y*stride+x
        const z=r*points[3*i+2]+u*points[3*j+2]+v*points[3*k+2]
        if(depthTest&&z<=depth[dst])continue
        if(deferred){
          if(!faces[dst])covered[used++]=dst
          faces[dst]=n+1
          weights[2*dst]=u;weights[2*dst+1]=v
          depth[dst]=z
          continue
        }
        if(hull){
          // Transparent back faces test the completed opaque depth buffer
          // without writing depth, including across overlapping skins.
          const d=4*dst,below=pixels[d+3]/255*(1-outline.alpha)
          const out=outline.alpha+below
          for(let n=0;n<3;n++)pixels[d+n]=(ink[n]*outline.alpha+pixels[d+n]*below)/out
          pixels[d+3]=255*out
          continue
        }
        let tx=uv?r*uv[i*2]+u*uv[j*2]+v*uv[k*2]:0
        let ty=uv?1-(r*uv[i*2+1]+u*uv[j*2+1]+v*uv[k*2+1]):0
        // Each mask starts at the mesh UVs, even when the color map scrolls.
        const maskX=tx,maskY=ty
        if(mat){
          const s=mat[0]*tx+mat[3]*(1-ty)+mat[6]
          ty=1-(mat[1]*tx+mat[4]*(1-ty)+mat[7])
          tx=s
        }
        if(repeatX)tx-=Math.floor(tx)
        if(repeatY)ty-=Math.floor(ty)
        const src=map&&!mip?texel(tx,ty,w,h):0
        // Transparent parts of a sprite never contribute color or depth.
        if(fx&&map&&!double&&!rgba[src+3])continue
        const d=dst*4
        if(mip)sampleLinear(mip,tx,ty,filtered)
        if(baked){
          const power=r*baked[4*i+3]+u*baked[4*j+3]+v*baked[4*k+3]
          for(let n=0;n<3;n++){
            const offset=r*baked[4*i+n]+u*baked[4*j+n]+v*baked[4*k+n]
            const albedo=mip?filtered[n]:linear[rgba[src+n]]
            pixels[d+n]=encode(Math.max(0,albedo+(offset+power*core[n])/32767)+
              (edges?(r*edges[i]+u*edges[j]+v*edges[k])*hurt[n]**2:0))
          }
          pixels[d+3]=255
          depth[dst]=z
          continue
        }
        if(mip){
          if(litTint){
            // Apply cloud, material tint and the interpolated lighting
            // before the single conversion back to the display space.
            for(let n=0;n<3;n++){
              const irradiance=r*light[3*i+n]+u*light[3*j+n]+v*light[3*k+n]
              pixels[d+n]=encode(filtered[n]*litTint[n]*irradiance)
            }
            pixels[d+3]=255
            depth[dst]=z
            continue
          }
          for(let n=0;n<3;n++)filtered[n]=encode(filtered[n])
        }
        const color=mip?filtered:rgba
        if(double){
          doublePixel(double,i,j,k,r,u,v,material,color,src,pixels,d,frame.glow?.image.data)
          depth[dst]=z
          continue
        }
        let R=(map?color[src]:255)*cr,G=(map?color[src+1]:255)*cg,B=(map?color[src+2]:255)*cb
        if(plates){
          // Match the shader before writing depth. The base body must
          // remain visible through gaps opened by the scrolling mask.
          const sx=(maskX+offset.x)*128-.5,sy=(maskY-offset.y)*128-.5
          const value=armorValue(plates,sx,sy,progress)
          if(value<1)continue
          const glow=255*255*(value<1+armor.armorWidth.value?1:
            (1-repeat128(plates,sx,sy,2)/255)*(1-progress))
          R=Math.sqrt(R*R+glow*edge.r)
          G=Math.sqrt(G*G+glow*edge.g)
          B=Math.sqrt(B*B+glow*edge.b)
        }
        if(light){
          R*=cloud[0];G*=cloud[1];B*=cloud[2]
        }
        if(surface){
          const sx=maskX*controlStyle.tiles*128-.5,sy=maskY*controlStyle.tiles*128-.5
          if(reflection){
            for(let n=0;n<3;n++)mineralSample[n]=(repeat128(surface,sx,sy,n)/255)**2
          }else{
            R=mineral(R,surface,frame.amount,sx,sy,0)
            G=mineral(G,surface,frame.amount,sx,sy,1)
            B=mineral(B,surface,frame.amount,sx,sy,2)
          }
        }
        if(reflection){
          const rgb=reflectPixel(mapped,texture,reflection,i,j,k,r,u,v,maskX,maskY,R,G,B,
            surface&&mineralSample,frame.amount)
          R=rgb[0];G=rgb[1];B=rgb[2]
        }
        if(light){
          R*=Math.sqrt(r*light[3*i]+u*light[3*j]+v*light[3*k])
          G*=Math.sqrt(r*light[3*i+1]+u*light[3*j+1]+v*light[3*k+1])
          B*=Math.sqrt(r*light[3*i+2]+u*light[3*j+2]+v*light[3*k+2])
        }
        if(edges){
          const e=(r*edges[i]+u*edges[j]+v*edges[k])*255*255
          R=flash(R,e,hurt[0])
          G=flash(G,e,hurt[1])
          B=flash(B,e,hurt[2])
        }
        if(fx){
          if(sampleCutoff&&rgba[src+3]<sampleCutoff*255)continue
          let alpha=opacity*(map?rgba[src+3]/255:1)
          if(greenMask)alpha*=rgba[src+1]/255
          else if(mask){
            // The rim and spawn shaders shift both mask coordinates by the red channel.
            const shift=distortion?distortion*rgba[src]/255:0
            const s=cutout[0]*maskX+cutout[3]*(1-maskY)+cutout[6]+shift
            const t=1-(cutout[1]*maskX+cutout[4]*(1-maskY)+cutout[7]+shift)
            const mx=maskPixel(s,mask.w,material.alphaMap.wrapS)
            const my=maskPixel(t,mask.h,material.alphaMap.wrapT)
            const index=(my*mask.w+mx)*4
            if(colorMask){
              R*=mask.rgba[index]/255
              G*=mask.rgba[index+1]/255
              B*=mask.rgba[index+2]/255
              alpha*=mask.rgba[index+3]/255
            }else if(rotor||dissolve){
              const threshold=rotor?rotor.threshold:dissolve.x
              const range=rotor?rotor.range:dissolve.y
              const amount=Math.min(1,Math.max(0,(mask.rgba[index]/255-threshold)/range))
              if(rotor&&rgba[src+3]/255*amount<rotor.cutoff)continue
              alpha*=amount
            }else if(crystal){
              // Match the golem highlight shader's smoothstep on the moving green mask.
              const f=Math.min(1,Math.max(0,(mask.rgba[index+1]/255-crystal.threshold)/crystal.width))
              alpha*=f*f*(3-2*f)
            }else alpha*=wind ? .38+.62*mask.rgba[index+3]/255 : mask.rgba[index+1]/255
          }
          if(particles&&!gradient)alpha=Math.min(1,alpha*ca)
          else if(vertex){
            const vtx=vertex.array,l=vertex.itemSize
            const vr=(r*vtx[i*l]+u*vtx[j*l]+v*vtx[k*l])*colorScale
            const vg=(r*vtx[i*l+1]+u*vtx[j*l+1]+v*vtx[k*l+1])*colorScale
            const vb=(r*vtx[i*l+2]+u*vtx[j*l+2]+v*vtx[k*l+2])*colorScale
            if(l===4)alpha*=(r*vtx[i*l+3]+u*vtx[j*l+3]+v*vtx[k*l+3])*colorScale
            // Strip colors are linear. Interpolate before converting to display RGB.
            if(gradient){
              R*=Math.sqrt(vr);G*=Math.sqrt(vg);B*=Math.sqrt(vb)
              alpha=Math.min(1,alpha)
            }else{
              R*=vr;G*=vg;B*=vb
            }
          }
          if(gain){
            R=Math.min(255,R*gain[0])
            G=Math.min(255,G*gain[0])
            B=Math.min(255,B*gain[0])
            alpha=Math.min(1,alpha*gain[2])
          }
          if(alpha<=0||alpha<alphaTest)continue
          if(depthWrite)depth[dst]=z
          blendPixel(pixels,d,R,G,B,alpha,additive)
        }else{
          depth[dst]=z
          pixels[d]=R;pixels[d+1]=G;pixels[d+2]=B;pixels[d+3]=255
        }
      }
    }
  }
  for(let a=0;a<used;a++){
    const dst=covered[a],n=faces[dst]-1
    faces[dst]=0
    const i=indices[n],j=indices[n+1],k=indices[n+2]
    const u=weights[2*dst],v=weights[2*dst+1],r=1-u-v
    const tx=r*uv[i*2]+u*uv[j*2]+v*uv[k*2]
    const ty=1-(r*uv[i*2+1]+u*uv[j*2+1]+v*uv[k*2+1])
    const src=texel(tx,ty,w,h)
    const d=dst*4
    const e=edges?(r*edges[i]+u*edges[j]+v*edges[k])*255*255:0
    if(light){
      for(let c=0;c<3;c++){
        const irradiance=r*light[3*i+c]+u*light[3*j+c]+v*light[3*k+c]
        pixels[d+c]=flash(rgba[src+c]*cloud[c]*Math.sqrt(irradiance),e,hurt[c])
      }
    }else{
      const rgb=reflectPixel(mapped,texture,reflection,i,j,k,r,u,v,tx,ty,rgba[src],rgba[src+1],rgba[src+2])
      if(edges){
        for(let c=0;c<3;c++)pixels[d+c]=flash(rgb[c],e,hurt[c])
      }else{
        pixels[d]=rgb[0];pixels[d+1]=rgb[1];pixels[d+2]=rgb[2]
      }
    }
    pixels[d+3]=255
  }
}
