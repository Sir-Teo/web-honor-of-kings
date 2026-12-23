import {direct,key,side,sky,ground} from './hero-light.js'
import {environment} from './hero-reflection.js'
import {outline} from './assets/hero-outline.js'

// Store the world position and the direct-light weight until the normal
// pass. Reuse the same buffer for the six interpolated shader values.
const vertices=new WeakMap()
export function reflectionBuffer(mesh){
  let data=vertices.get(mesh)
  if(!data)vertices.set(mesh,data=new Float32Array(mesh.geometry.attributes.position.count*6))
  return data
}

export function reflectVertex(data,i,a,b,c,m){
  const x=data[i],y=data[i+1],z=data[i+2]
  let vx=m[0]*x+m[4]*y+m[8]*z+m[12]
  let vy=m[1]*x+m[5]*y+m[9]*z+m[13]
  let vz=m[2]*x+m[6]*y+m[10]*z+m[14]
  const inv=1/Math.sqrt(Math.max(1e-8,vx*vx+vy*vy+vz*vz))
  vx*=inv;vy*=inv;vz*=inv
  const nx=m[0]*a+m[4]*b+m[8]*c
  const ny=m[1]*a+m[5]*b+m[9]*c
  const nz=m[2]*a+m[6]*b+m[10]*c
  const edge=1-Math.max(0,Math.min(1,-vx*nx-vy*ny-vz*nz))
  data[i]=.5+.5*(vx*nz-vz*nx)
  data[i+1]=.5+.5*(vy*nz-vz*ny)
  data[i+2]=edge*edge
  data[i+4]=data[i+3]*Math.max(0,direct[0]*a+direct[1]*b+direct[2]*c)
  data[i+5]=b*Math.abs(b)
}

// All light maps and all reflection levels are square powers of two.
// Filter before squaring. In particular, alpha is a separate highlight.
function sample(out,pixels,w,u,v){
  const x=u*w-.5,y=v*w-.5,ix=Math.floor(x),iy=Math.floor(y)
  const fx=x-ix,fy=y-iy,mask=w-1
  const a=(ix&mask)*4,b=((ix+1)&mask)*4
  const row=(iy&mask)*w*4,next=((iy+1)&mask)*w*4
  for(let j=0;j<4;j++){
    const top=pixels[row+a+j]*(1-fx)+pixels[row+b+j]*fx
    const bottom=pixels[next+a+j]*(1-fx)+pixels[next+b+j]*fx
    out[j]=(top*(1-fy)+bottom*fy)/255
  }
}
const linear=Float32Array.from({length:256},(_,i)=>i<11?i/255/12.92:((i/255+.055)/1.055)**2.4)
const display=Uint8Array.from({length:4097},(_,i)=>{
  const x=i/4096
  return Math.round(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055))
})
const white=new Float32Array([1,1,1,1]),surface=new Float32Array(4)
const low=new Float32Array(4),next=new Float32Array(4)
const vary=new Float32Array(6),rgb=new Float32Array(3)

export function reflectPixel(light,texture,data,i,j,k,r,u,v,tx,ty,R,G,B,mineral,amount){
  i*=6;j*=6;k*=6
  for(let n=0;n<6;n++)vary[n]=r*data[i+n]+u*data[j+n]+v*data[k+n]
  // Soldiers with a fixed reflection use a white mask and one mip.
  // Read both levels from that sample without copying it per pixel.
  const mask=texture?surface:white,high=texture?next:low
  if(texture)sample(mask,texture.rgba,texture.w,tx,ty)
  const weight=vary[3],rough=1+weight*(mask[0]*light.gloss-1)
  const metal=mask[1]*light.metalness
  const base=(1-metal)*.04+vary[2]*Math.max(0,.532-rough)
  const diffuse=1-Math.max(0,metal-.3)
  const lod=Math.max(0,rough*6),level=Math.floor(lod),blend=lod-level
  if(texture){
    const mips=light.cap.mipmaps
    sample(low,mips[level].data,mips[level].width,vary[0],vary[1])
    sample(high,mips[level+1].data,mips[level+1].width,vary[0],vary[1])
  }else{
    sample(low,light.cap.image.data,2,vary[0],vary[1])
  }
  const spec=50*weight*(low[0]+(high[0]-low[0])*blend)**2
  const vertical=vary[5]>0?sky:ground
  rgb[0]=R;rgb[1]=G;rgb[2]=B
  for(let n=0;n<3;n++){
    const albedo=linear[Math.min(255,Math.round(rgb[n]))]
    const sun=key[n]*vary[4]
    const ambient=side[n]+(vertical[n]-side[n])*Math.abs(vary[5])
    const env=low[n+1]+(high[n+1]-low[n+1])*blend
    const reflection=(metal*albedo+base)*(ambient*50*environment*env*env+sun*spec)
    const glow=n===0?light.glow.r:n===1?light.glow.g:light.glow.b
    const color=albedo*(diffuse*(sun+ambient)+mask[2]*glow)+reflection
    const skin=color*outline.cloud[n]
    const result=mineral?skin*(1-amount)+(sun+ambient)*mineral[n]*amount:skin
    rgb[n]=display[Math.min(4096,Math.round(result*4096))]
  }
  return rgb
}
