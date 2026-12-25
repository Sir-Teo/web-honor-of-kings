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
  const vm=view?.matrix,hw=view?view.width*.5:0,hh=view?view.height*.5:0
  const ox=origin?origin.x:0,oy=origin?origin.y:0,oz=origin?origin.z:0
  if(weights){
    for(let i=0,j=0,v=0;i<end;i+=3,j+=4,v++){
      const x=p[i],y=p[i+1],z=p[i+2]
      let a=0,b=0,c=0
      const w0=weights[j]
      if(w0){const m=indices[j]*16;a+=w0*(matrix[m]*x+matrix[m+4]*y+matrix[m+8]*z+matrix[m+12]);b+=w0*(matrix[m+1]*x+matrix[m+5]*y+matrix[m+9]*z+matrix[m+13]);c+=w0*(matrix[m+2]*x+matrix[m+6]*y+matrix[m+10]*z+matrix[m+14])}
      const w1=weights[j+1]
      if(w1){const m=indices[j+1]*16;a+=w1*(matrix[m]*x+matrix[m+4]*y+matrix[m+8]*z+matrix[m+12]);b+=w1*(matrix[m+1]*x+matrix[m+5]*y+matrix[m+9]*z+matrix[m+13]);c+=w1*(matrix[m+2]*x+matrix[m+6]*y+matrix[m+10]*z+matrix[m+14])}
      const w2=weights[j+2]
      if(w2){const m=indices[j+2]*16;a+=w2*(matrix[m]*x+matrix[m+4]*y+matrix[m+8]*z+matrix[m+12]);b+=w2*(matrix[m+1]*x+matrix[m+5]*y+matrix[m+9]*z+matrix[m+13]);c+=w2*(matrix[m+2]*x+matrix[m+6]*y+matrix[m+10]*z+matrix[m+14])}
      const w3=weights[j+3]
      if(w3){const m=indices[j+3]*16;a+=w3*(matrix[m]*x+matrix[m+4]*y+matrix[m+8]*z+matrix[m+12]);b+=w3*(matrix[m+1]*x+matrix[m+5]*y+matrix[m+9]*z+matrix[m+13]);c+=w3*(matrix[m+2]*x+matrix[m+6]*y+matrix[m+10]*z+matrix[m+14])}
      if(local){
        const lx=local[0]*a+local[4]*b+local[8]*c+local[12]
        let level=bias-slope*lx
        if(level<0)level=0;else if(level>1)level=1
        const weight=floor+(1-floor)*level*level
        if(reflection){
          const i2=2*i
          reflection[i2]=a;reflection[i2+1]=b;reflection[i2+2]=c;reflection[i2+3]=weight
        }else light[i]=weight
      }
      if(double){const i2=2*i;double[i2]=a;double[i2+1]=b;double[i2+2]=c}
      if(heights)heights[v]=b
      if(vm){
        screen[i]=(1+vm[0]*a+vm[4]*b+vm[8]*c+vm[12])*hw
        screen[i+1]=(1-vm[1]*a-vm[5]*b-vm[9]*c-vm[13])*hh
        screen[i+2]=-(vm[2]*a+vm[6]*b+vm[10]*c+vm[14])
      }else{
        const da=a-ox,db=b-oy,dc=c-oz
        screen[i]=da
        screen[i+1]=groundAspect*dc-tilt*db
        screen[i+2]=groundAspect*db+tilt*dc
      }
    }
  }else{
    const m0=matrix[0],m1=matrix[1],m2=matrix[2],m4=matrix[4],m5=matrix[5],m6=matrix[6]
    const m8=matrix[8],m9=matrix[9],m10=matrix[10],m12=matrix[12],m13=matrix[13],m14=matrix[14]
    for(let i=0,v=0;i<end;i+=3,v++){
      const x=p[i],y=p[i+1],z=p[i+2]
      const a=m0*x+m4*y+m8*z+m12,b=m1*x+m5*y+m9*z+m13,c=m2*x+m6*y+m10*z+m14
      if(local){
        const lx=local[0]*a+local[4]*b+local[8]*c+local[12]
        let level=bias-slope*lx
        if(level<0)level=0;else if(level>1)level=1
        const weight=floor+(1-floor)*level*level
        if(reflection){
          const i2=2*i
          reflection[i2]=a;reflection[i2+1]=b;reflection[i2+2]=c;reflection[i2+3]=weight
        }else light[i]=weight
      }
      if(double){const i2=2*i;double[i2]=a;double[i2+1]=b;double[i2+2]=c}
      if(heights)heights[v]=b
      if(vm){
        screen[i]=(1+vm[0]*a+vm[4]*b+vm[8]*c+vm[12])*hw
        screen[i+1]=(1-vm[1]*a-vm[5]*b-vm[9]*c-vm[13])*hh
        screen[i+2]=-(vm[2]*a+vm[6]*b+vm[10]*c+vm[14])
      }else{
        const da=a-ox,db=b-oy,dc=c-oz
        screen[i]=da
        screen[i+1]=groundAspect*dc-tilt*db
        screen[i+2]=groundAspect*db+tilt*dc
      }
    }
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
  const na=!normal.isInterleavedBufferAttribute?normal.array:null
  const signedByte=na instanceof Int8Array&&normal.normalized
  const sw=skinWeight?.array,si=skinIndex?.array
  const exp=edges?2*(power+.001):0
  const d0=direct[0],d1=direct[1],d2=direct[2]
  const k0=key[0],k1=key[1],k2=key[2]
  const s0=side[0],s1=side[1],s2=side[2]
  const count=normal.count
  for(let i=0,i3=0,i4=0;i<count;i++,i3+=3,i4+=4){
    let x,y,z
    if(na){
      x=na[i3];y=na[i3+1];z=na[i3+2]
      if(signedByte){
        x=x===-128?-1:x/127;y=y===-128?-1:y/127;z=z===-128?-1:z/127
      }
    }else{x=normal.getX(i);y=normal.getY(i);z=normal.getZ(i)}
    let a=0,b=0,c=0
    if(sw){
      const w0=sw[i4]
      if(w0){const m=si[i4]*16;a+=w0*(palette[m]*x+palette[m+4]*y+palette[m+8]*z);b+=w0*(palette[m+1]*x+palette[m+5]*y+palette[m+9]*z);c+=w0*(palette[m+2]*x+palette[m+6]*y+palette[m+10]*z)}
      const w1=sw[i4+1]
      if(w1){const m=si[i4+1]*16;a+=w1*(palette[m]*x+palette[m+4]*y+palette[m+8]*z);b+=w1*(palette[m+1]*x+palette[m+5]*y+palette[m+9]*z);c+=w1*(palette[m+2]*x+palette[m+6]*y+palette[m+10]*z)}
      const w2=sw[i4+2]
      if(w2){const m=si[i4+2]*16;a+=w2*(palette[m]*x+palette[m+4]*y+palette[m+8]*z);b+=w2*(palette[m+1]*x+palette[m+5]*y+palette[m+9]*z);c+=w2*(palette[m+2]*x+palette[m+6]*y+palette[m+10]*z)}
      const w3=sw[i4+3]
      if(w3){const m=si[i4+3]*16;a+=w3*(palette[m]*x+palette[m+4]*y+palette[m+8]*z);b+=w3*(palette[m+1]*x+palette[m+5]*y+palette[m+9]*z);c+=w3*(palette[m+2]*x+palette[m+6]*y+palette[m+10]*z)}
    }else{
      a=palette[0]*x+palette[4]*y+palette[8]*z
      b=palette[1]*x+palette[5]*y+palette[9]*z
      c=palette[2]*x+palette[6]*y+palette[10]*z
    }
    const len2=a*a+b*b+c*c
    const inv=1/Math.sqrt(len2>.000001?len2:.000001)
    const nx=a*inv,ny=b*inv,nz=c*inv
    if(shell)expandVertex(shell,i3,nx,ny,nz)
    if(reflection)reflectVertex(reflection,i3*2,nx,ny,nz,viewMatrix)
    if(double)doubleVertex(double,i3*2,nx,ny,nz,viewMatrix)
    if(light){
      let dot=d0*nx+d1*ny+d2*nz
      if(dot<0)dot=0;else if(dot>1)dot=1
      const sun=light[i3]*dot
      const vertical=b>0?sky:ground,weight=ny*ny
      light[i3]=s0+(vertical[0]-s0)*weight+k0*sun
      light[i3+1]=s1+(vertical[1]-s1)*weight+k1*sun
      light[i3+2]=s2+(vertical[2]-s2)*weight+k2*sun
    }
    if(edges){
      const facing=groundAspect*ny+tilt*nz
      edges[i]=facing<=0?1:(1-(facing>1?1:facing))**exp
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
  const ax=uv[2*i],bx=uv[2*j]-ax,cx=uv[2*k]-ax
  const ay=uv[2*i+1],by=uv[2*j+1]-ay,cy=uv[2*k+1]-ay
  const az=points[3*i+2],bz=points[3*j+2]-az,cz=points[3*k+2]-az
  const cutsGround=clip&&(clip[i]<0||clip[j]<0||clip[k]<0)
  const hi=cutsGround?clip[i]:0,hj=cutsGround?clip[j]-hi:0,hk=cutsGround?clip[k]-hi:0
  const w1=w-1,h1=h-1,duv=du+dv,inv255=1/255
  // Glows cover the most pixels. Keep their inner loop free of the
  // extra texture and blend decisions needed for other sprites.
  if(state.glow){
    for(;x<=end;x++,u+=du,v+=dv){
      if(u<0||v<0)break
      const r=1-u-v
      if(r<0){if(duv>1e-12)break;continue}
      if(cutsGround&&hi+u*hj+v*hk<0)continue
      const dst=row+x
      if(depth&&az+u*bz+v*cz<=depth[dst])continue
      let tx=Math.floor((ax+u*bx+v*cx)*w)
      if(tx<0)tx=0;else if(tx>w1)tx=w1
      let ty=Math.floor((1-(ay+u*by+v*cy))*h)
      if(ty<0)ty=0;else if(ty>h1)ty=h1
      const src=(ty*w+tx)*4
      const alpha=opacity*(rgba[src+3]*inv255)
      if(alpha<=0||alpha<alphaTest)continue
      const d=4*dst,below=pixels[d+3]*inv255
      const sum=alpha+below,out=sum<1?sum:1,invOut=1/out
      pixels[d]=(rgba[src]*red*alpha+pixels[d]*below)*invOut
      pixels[d+1]=(rgba[src+1]*green*alpha+pixels[d+1]*below)*invOut
      pixels[d+2]=(rgba[src+2]*blue*alpha+pixels[d+2]*below)*invOut
      pixels[d+3]=255*out
    }
    return
  }
  const cutoff255=sampleCutoff?sampleCutoff*255:0
  for(;x<=end;x++,u+=du,v+=dv){
    if(u<0||v<minV)break
    const r=1-u-v
    if(r<minR){if(duv>1e-12)break;continue}
    if(cutsGround&&hi+u*hj+v*hk<0)continue
    const dst=row+x
    if(depth&&az+u*bz+v*cz<=depth[dst])continue
    let tx=ax+u*bx+v*cx,ty=1-(ay+u*by+v*cy)
    if(mat){
      const s=mat[0]*tx+mat[3]*(1-ty)+mat[6]
      ty=1-(mat[1]*tx+mat[4]*(1-ty)+mat[7])
      tx=s
    }
    if(repeatX)tx-=Math.floor(tx)
    if(repeatY)ty-=Math.floor(ty)
    let ix=Math.floor(tx*w);if(ix<0)ix=0;else if(ix>w1)ix=w1
    let iy=Math.floor(ty*h);if(iy<0)iy=0;else if(iy>h1)iy=h1
    const src=(iy*w+ix)*4
    if(cutoff255&&rgba[src+3]<cutoff255)continue
    let alpha=opacity*(rgba[src+3]*inv255)
    if(greenMask)alpha*=rgba[src+1]*inv255
    if(particles){alpha*=alphaScale;if(alpha>1)alpha=1}
    if(alpha<=0||alpha<alphaTest)continue
    const d=4*dst,below=pixels[d+3]*inv255*(additive?1:1-alpha)
    const sum=alpha+below,out=sum<1?sum:1,invOut=1/out
    pixels[d]=(rgba[src]*red*alpha+pixels[d]*below)*invOut
    pixels[d+1]=(rgba[src+1]*green*alpha+pixels[d+1]*below)*invOut
    pixels[d+2]=(rgba[src+2]*blue*alpha+pixels[d+2]*below)*invOut
    pixels[d+3]=255*out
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
  const tinted=!!material.color&&(material.color.r!==1||material.color.g!==1||material.color.b!==1)
  const tint=(effect||tinted)&&material.color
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
    (tint?tint.r:1)*tintRGB[0],(tint?tint.g:1)*tintRGB[1],(tint?tint.b:1)*tintRGB[2]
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
  const deferred=(reflection?!light:light&&edges)&&!preview&&!fx&&!tinted&&depthTest&&map&&uv&&
    !mat&&!repeatX&&!repeatY&&!mip&&!plates&&!double&&!baked&&!surface
  const plainOpaque=!fx&&!hull&&!deferred&&depthTest&&map&&uv&&!mat&&!repeatX&&!repeatY&&
    !mip&&!baked&&!double&&!plates&&!surface&&!reflection&&!edges&&!heights
  const hullFast=hull&&depthTest&&!heights
  const deferredFast=deferred&&!heights
  const oa=outline.alpha,invOa=(1-oa)/255,ink0=ink[0]*oa,ink1=ink[1]*oa,ink2=ink[2]*oa
  const w1=w-1,h1=h-1
  const markTiles=frame.markTiles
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
    const i3=i*3,j3=j*3,k3=k*3
    const ax=(points[i3]-left)*scale,ay=(points[i3+1]-top)*scale
    const bx=(points[j3]-left)*scale,by=(points[j3+1]-top)*scale
    const cx=(points[k3]-left)*scale,cy=(points[k3+1]-top)*scale
    const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(hull&&det*facing>=0)continue
    if(double&&det*facing<=0)continue
    if(front&&pass*front*det<0)continue
    // The untextured Thunderblaze silhouettes only show outward-facing
    // triangles. The Y axis flips when projected into the Canvas.
    if(det>-.0001&&det<.0001||!map&&material.side===FrontSide&&det>0)continue
    const minX=ax<bx?(ax<cx?ax:cx):(bx<cx?bx:cx)
    const maxX=ax>bx?(ax>cx?ax:cx):(bx>cx?bx:cx)
    const minY=ay<by?(ay<cy?ay:cy):(by<cy?by:cy)
    const maxY=ay>by?(ay>cy?ay:cy):(by>cy?by:cy)
    const x0=minX>.5?Math.ceil(minX-.5):0,x1=maxX<width-.5?Math.floor(maxX-.5):width-1
    const y0=minY>.5?Math.ceil(minY-.5):0,y1=maxY<height-.5?Math.floor(maxY-.5):height-1
    if(x1<x0||y1<y0)continue
    const bounds=frame.bounds
    if(bounds){
      if(x0<bounds.left)bounds.left=x0
      if(y0<bounds.top)bounds.top=y0
      if(x1>bounds.right)bounds.right=x1
      if(y1>bounds.bottom)bounds.bottom=y1
      if(markTiles)markTiles(x0,y0,x1,y1)
    }
    const du=(cy-ay)/det,dv=(ay-by)/det
    const cax=cx-ax,bax=bx-ax,duv=du+dv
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
    if(mip)selectMip(base,uv,i,j,k,du,dv,(ax-cx)/det,bax/det,mip)
    const az=points[i3+2],bz=points[j3+2],cz=points[k3+2]
    const u0=uv?uv[i*2]:0,du1=uv?uv[j*2]-u0:0,du2=uv?uv[k*2]-u0:0
    const v0=uv?uv[i*2+1]:0,dv1=uv?uv[j*2+1]-v0:0,dv2=uv?uv[k*2+1]-v0:0
    const uBase=(x0+.5-ax)*du,vBase=(x0+.5-ax)*dv
    if(hullFast){
      for(let y=y0;y<=y1;y++){
        const dy=y+.5-ay
        let u=uBase-dy*cax/det,v=vBase+dy*bax/det,x=x0
        if(u<0){if(du<=0)continue;do{x++;u+=du;v+=dv}while(u<0&&x<=x1)}
        if(v<0){if(dv<=0)continue;do{x++;u+=du;v+=dv}while(v<0&&x<=x1)}
        if(1-u-v<0){if(duv>1e-12)continue;do{x++;u+=du;v+=dv}while(1-u-v<0&&x<=x1)}
        const row=y*stride
        for(;x<=x1;x++,u+=du,v+=dv){
          if(u<0||v<0)break
          const r=1-u-v
          if(r<0){if(duv>1e-12)break;continue}
          const dst=row+x
          if(r*az+u*bz+v*cz<=depth[dst])continue
          const d=dst<<2,below=pixels[d+3]*invOa,out=oa+below,invOut=1/out
          pixels[d]=(ink0+pixels[d]*below)*invOut
          pixels[d+1]=(ink1+pixels[d+1]*below)*invOut
          pixels[d+2]=(ink2+pixels[d+2]*below)*invOut
          pixels[d+3]=255*out
        }
      }
      continue
    }
    if(deferredFast){
      const faceId=n+1
      for(let y=y0;y<=y1;y++){
        const dy=y+.5-ay
        let u=uBase-dy*cax/det,v=vBase+dy*bax/det,x=x0
        if(u<0){if(du<=0)continue;do{x++;u+=du;v+=dv}while(u<0&&x<=x1)}
        if(v<0){if(dv<=0)continue;do{x++;u+=du;v+=dv}while(v<0&&x<=x1)}
        if(1-u-v<0){if(duv>1e-12)continue;do{x++;u+=du;v+=dv}while(1-u-v<0&&x<=x1)}
        const row=y*stride
        for(;x<=x1;x++,u+=du,v+=dv){
          if(u<0||v<0)break
          const r=1-u-v
          if(r<0){if(duv>1e-12)break;continue}
          const dst=row+x,z=r*az+u*bz+v*cz
          if(z<=depth[dst])continue
          if(!faces[dst])covered[used++]=dst
          faces[dst]=faceId
          weights[dst<<1]=u;weights[(dst<<1)|1]=v
          depth[dst]=z
        }
      }
      continue
    }
    if(plainOpaque){
      if(light){
        const l0r=light[i3],dl1r=light[j3]-l0r,dl2r=light[k3]-l0r
        const l0g=light[i3+1],dl1g=light[j3+1]-l0g,dl2g=light[k3+1]-l0g
        const l0b=light[i3+2],dl1b=light[j3+2]-l0b,dl2b=light[k3+2]-l0b
        const mr=cr*cloud[0],mg=cg*cloud[1],mb=cb*cloud[2]
        for(let y=y0;y<=y1;y++){
          const dy=y+.5-ay
          let u=uBase-dy*cax/det,v=vBase+dy*bax/det,x=x0
          if(u<0){if(du<=0)continue;do{x++;u+=du;v+=dv}while(u<0&&x<=x1)}
          if(v<0){if(dv<=0)continue;do{x++;u+=du;v+=dv}while(v<0&&x<=x1)}
          if(1-u-v<0){if(duv>1e-12)continue;do{x++;u+=du;v+=dv}while(1-u-v<0&&x<=x1)}
          const row=y*stride
          for(;x<=x1;x++,u+=du,v+=dv){
            if(u<0||v<0)break
            const r=1-u-v
            if(r<0){if(duv>1e-12)break;continue}
            const dst=row+x,z=r*az+u*bz+v*cz
            if(z<=depth[dst])continue
            let ix=Math.floor((u0+u*du1+v*du2)*w);if(ix<0)ix=0;else if(ix>w1)ix=w1
            let iy=Math.floor((1-(v0+u*dv1+v*dv2))*h);if(iy<0)iy=0;else if(iy>h1)iy=h1
            const src=(iy*w+ix)<<2,d=dst<<2
            depth[dst]=z
            pixels[d]=rgba[src]*mr*Math.sqrt(l0r+u*dl1r+v*dl2r)
            pixels[d+1]=rgba[src+1]*mg*Math.sqrt(l0g+u*dl1g+v*dl2g)
            pixels[d+2]=rgba[src+2]*mb*Math.sqrt(l0b+u*dl1b+v*dl2b)
            pixels[d+3]=255
          }
        }
      }else{
        const tinted=cr!==1||cg!==1||cb!==1
        for(let y=y0;y<=y1;y++){
          const dy=y+.5-ay
          let u=uBase-dy*cax/det,v=vBase+dy*bax/det,x=x0
          if(u<0){if(du<=0)continue;do{x++;u+=du;v+=dv}while(u<0&&x<=x1)}
          if(v<0){if(dv<=0)continue;do{x++;u+=du;v+=dv}while(v<0&&x<=x1)}
          if(1-u-v<0){if(duv>1e-12)continue;do{x++;u+=du;v+=dv}while(1-u-v<0&&x<=x1)}
          const row=y*stride
          for(;x<=x1;x++,u+=du,v+=dv){
            if(u<0||v<0)break
            const r=1-u-v
            if(r<0){if(duv>1e-12)break;continue}
            const dst=row+x,z=r*az+u*bz+v*cz
            if(z<=depth[dst])continue
            let ix=Math.floor((u0+u*du1+v*du2)*w);if(ix<0)ix=0;else if(ix>w1)ix=w1
            let iy=Math.floor((1-(v0+u*dv1+v*dv2))*h);if(iy<0)iy=0;else if(iy>h1)iy=h1
            const src=(iy*w+ix)<<2,d=dst<<2
            depth[dst]=z
            if(tinted){
              pixels[d]=rgba[src]*cr;pixels[d+1]=rgba[src+1]*cg;pixels[d+2]=rgba[src+2]*cb
            }else{
              pixels[d]=rgba[src];pixels[d+1]=rgba[src+1];pixels[d+2]=rgba[src+2]
            }
            pixels[d+3]=255
          }
        }
      }
      continue
    }
    for(let y=y0;y<=y1;y++){
      const dy=y+.5-ay
      let u=uBase-dy*cax/det
      let v=vBase+dy*bax/det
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
        if(duv>1e-12)continue
        do{x++;u+=du;v+=dv}while(1-u-v<minR&&x<=x1)
      }
      if(spritePass&&!gradient){
        if(x<=x1)spriteRow(spritePass,i,j,k,y*stride,x,x1,u,v,du,dv,cr,cg,cb,ca,minV,minR)
        continue
      }
      const row=y*stride
      for(;x<=x1;x++,u+=du,v+=dv){
        if(u<0||v<minV)break
        const r=1-u-v
        if(r<minR){if(duv>1e-12)break;continue}
        // Canvas has a painted floor with no terrain depth buffer. Clip the
        // submerged part of a triangle even when it straddles the ground.
        if(heights&&r*heights[i]+u*heights[j]+v*heights[k]<0)continue
        const dst=row+x
        const z=r*az+u*bz+v*cz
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
        let tx=uv?u0+u*du1+v*du2:0
        let ty=uv?1-(v0+u*dv1+v*dv2):0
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
