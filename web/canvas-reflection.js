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
  const fx=x-ix,fy=y-iy,ifx=1-fx,ify=1-fy,mask=w-1
  const a=(ix&mask)<<2,b=((ix+1)&mask)<<2
  const row=(iy&mask)*(w<<2),next=((iy+1)&mask)*(w<<2)
  const ra=row+a,rb=row+b,na=next+a,nb=next+b
  const w00=ifx*ify/255,w10=fx*ify/255,w01=ifx*fy/255,w11=fx*fy/255
  out[0]=pixels[ra]*w00+pixels[rb]*w10+pixels[na]*w01+pixels[nb]*w11
  out[1]=pixels[ra+1]*w00+pixels[rb+1]*w10+pixels[na+1]*w01+pixels[nb+1]*w11
  out[2]=pixels[ra+2]*w00+pixels[rb+2]*w10+pixels[na+2]*w01+pixels[nb+2]*w11
  out[3]=pixels[ra+3]*w00+pixels[rb+3]*w10+pixels[na+3]*w01+pixels[nb+3]*w11
}
const linear=Float32Array.from({length:256},(_,i)=>i<11?i/255/12.92:((i/255+.055)/1.055)**2.4)
const display=Uint8Array.from({length:4097},(_,i)=>{
  const x=i/4096
  return Math.round(255*(x<.0031308?12.92*x:1.055*x**(1/2.4)-.055))
})
const white=new Float32Array([1,1,1,1]),surface=new Float32Array(4)
const low=new Float32Array(4),next=new Float32Array(4)
const rgb=new Float32Array(3)
const cloud0=outline.cloud[0],cloud1=outline.cloud[1],cloud2=outline.cloud[2]

export function reflectPixel(light,texture,data,i,j,k,r,u,v,tx,ty,R,G,B,mineral,amount){
  i*=6;j*=6;k*=6
  const v0=r*data[i]+u*data[j]+v*data[k]
  const v1=r*data[i+1]+u*data[j+1]+v*data[k+1]
  const v2=r*data[i+2]+u*data[j+2]+v*data[k+2]
  const weight=r*data[i+3]+u*data[j+3]+v*data[k+3]
  const v4=r*data[i+4]+u*data[j+4]+v*data[k+4]
  const v5=r*data[i+5]+u*data[j+5]+v*data[k+5]
  // Soldiers with a fixed reflection use a white mask and one mip.
  // Read both levels from that sample without copying it per pixel.
  const mask=texture?surface:white,high=texture?next:low
  if(texture)sample(mask,texture.rgba,texture.w,tx,ty)
  const rough=1+weight*(mask[0]*light.gloss-1)
  const metal=mask[1]*light.metalness
  const rim=rough<.532?.532-rough:0
  const base=(1-metal)*.04+v2*rim
  const diffuse=metal>.3?1.3-metal:1
  const lod=rough>0?rough*6:0,level=lod|0,blend=lod-level
  if(texture){
    const mips=light.cap.mipmaps
    sample(low,mips[level].data,mips[level].width,v0,v1)
    sample(high,mips[level+1].data,mips[level+1].width,v0,v1)
  }else{
    sample(low,light.cap.image.data,2,v0,v1)
  }
  const specTap=low[0]+(high[0]-low[0])*blend
  const spec=50*weight*specTap*specTap
  const vertical=v5>0?sky:ground,av5=v5<0?-v5:v5
  const m2=mask[2],glow=light.glow,envScale=50*environment
  const iR=R>=255?255:(R+.5)|0,iG=G>=255?255:(G+.5)|0,iB=B>=255?255:(B+.5)|0
  const a0=linear[iR],sun0=key[0]*v4,amb0=side[0]+(vertical[0]-side[0])*av5
  const e0=low[1]+(high[1]-low[1])*blend
  let res0=(a0*(diffuse*(sun0+amb0)+m2*glow.r)+(metal*a0+base)*(amb0*envScale*e0*e0+sun0*spec))*cloud0
  if(mineral)res0=res0*(1-amount)+(sun0+amb0)*mineral[0]*amount
  const d0=(res0*4096+.5)|0
  rgb[0]=display[d0>4096?4096:d0<0?0:d0]

  const a1=linear[iG],sun1=key[1]*v4,amb1=side[1]+(vertical[1]-side[1])*av5
  const e1=low[2]+(high[2]-low[2])*blend
  let res1=(a1*(diffuse*(sun1+amb1)+m2*glow.g)+(metal*a1+base)*(amb1*envScale*e1*e1+sun1*spec))*cloud1
  if(mineral)res1=res1*(1-amount)+(sun1+amb1)*mineral[1]*amount
  const d1=(res1*4096+.5)|0
  rgb[1]=display[d1>4096?4096:d1<0?0:d1]

  const a2=linear[iB],sun2=key[2]*v4,amb2=side[2]+(vertical[2]-side[2])*av5
  const e2=low[3]+(high[3]-low[3])*blend
  let res2=(a2*(diffuse*(sun2+amb2)+m2*glow.b)+(metal*a2+base)*(amb2*envScale*e2*e2+sun2*spec))*cloud2
  if(mineral)res2=res2*(1-amount)+(sun2+amb2)*mineral[2]*amount
  const d2=(res2*4096+.5)|0
  rgb[2]=display[d2>4096?4096:d2<0?0:d2]
  return rgb
}
