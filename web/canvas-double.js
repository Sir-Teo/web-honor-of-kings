import {doubleSkin} from './assets/wukong-double.js'
import {groundAspect} from './battle-projection.js'

// The double's fragment shader uses the camera-to-vertex vector, including
// on the orthographic selection stage. The first three floats start as a
// skinned world position. Convert them to a view vector in the normal pass.
const buffers=new WeakMap()
export function doubleBuffer(mesh){
  let data=buffers.get(mesh)
  if(!data)buffers.set(mesh,data=new Float32Array(mesh.geometry.attributes.position.count*6))
  return data
}

export function doubleVertex(data,i,x,y,z,m){
  if(m){
    const a=data[i],b=data[i+1],c=data[i+2]
    for(let n=0;n<3;n++){
      data[i+n]=-(m[n]*a+m[n+4]*b+m[n+8]*c+m[n+12])
      data[i+3+n]=m[n]*x+m[n+4]*y+m[n+8]*z
    }
  }else{
    data[i]=0;data[i+1]=groundAspect;data[i+2]=Math.sqrt(1-groundAspect**2)
    data[i+3]=x;data[i+4]=y;data[i+5]=z
  }
}

const vary=new Float32Array(6)
export function doublePixel(data,i,j,k,r,u,v,material,color,src,pixels,d,glow){
  i*=6;j*=6;k*=6
  for(let n=0;n<6;n++)vary[n]=data[i+n]*r+data[j+n]*u+data[k+n]*v
  const x=vary[0],y=vary[1],z=vary[2],a=vary[3],b=vary[4],c=vary[5]
  const dot=(x*a+y*b+z*c)/Math.sqrt(Math.max(1e-12,(x*x+y*y+z*z)*(a*a+b*b+c*c)))
  const edge=255*Math.max(.001,1-Math.max(0,dot))**doubleSkin.power
  const {doubleRim:rim,opacity}=material,tint=material.color.r
  if(glow){
    // Cached battle poses are drawn over the terrain later. Preserve
    // the additive pass separately from the translucent color pass.
    for(let n=0;n<3;n++)pixels[d+n]=color[src+n]*tint
    pixels[d+3]=255*opacity
    glow[d]=edge*rim.x;glow[d+1]=edge*rim.y;glow[d+2]=edge*rim.z;glow[d+3]=255
    return
  }
  const below=pixels[d+3]/255*(1-opacity)
  const channel=(n,l)=>Math.min(255,color[src+n]*tint)*opacity+pixels[d+n]*below+edge*l
  const R=channel(0,rim.x),G=channel(1,rim.y),B=channel(2,rim.z)
  // A transparent Canvas preview stores straight RGBA, so give bright
  // additive pixels enough alpha to retain their premultiplied intensity.
  const alpha=Math.min(1,Math.max(opacity+below,Math.max(R,G,B)/255))
  if(!alpha)return
  pixels[d]=R/alpha;pixels[d+1]=G/alpha;pixels[d+2]=B/alpha;pixels[d+3]=255*alpha
}
