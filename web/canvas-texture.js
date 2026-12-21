// Match the WebGL hero viewer's sRGB sampler. The source maps are opaque
// and clamp to the edge. Keep mip levels in bytes and decode before mixing.
const linear=Float32Array.from({length:256},(_,i)=>{
  const x=i/255
  return x<=.04045?x/12.92:((x+.055)/1.055)**2.4
})
const display=Uint8ClampedArray.from({length:16385},(_,i)=>{
  const x=i/16384
  return 255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055)
})
const encode=value=>display[Math.min(16384,Math.round(value*16384))]

function smaller(level){
  if(level.next)return level.next
  const {w,h,rgba}=level
  const width=Math.max(1,w>>1),height=Math.max(1,h>>1)
  const bytes=new Uint8Array(width*height*4)
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const a=8*(y*w+x),b=w>1?a+4:a,c=h>1?a+w*4:a,d=c+b-a
    const dest=4*(y*width+x)
    for(let j=0;j<3;j++)bytes[dest+j]=encode((linear[rgba[a+j]]+linear[rgba[b+j]]+
      linear[rgba[c+j]]+linear[rgba[d+j]])*.25)
    bytes[dest+3]=255
  }
  return level.next={w:width,h:height,rgba:bytes}
}

// In orthographic projection the UV derivatives stay constant across a
// triangle. Select levels once and only create smaller ones when needed.
export function selectMip(map,uv,i,j,k,du,dv,eu,ev,out){
  const s=(uv[2*j]-uv[2*i])*map.w,t=(uv[2*j+1]-uv[2*i+1])*map.h
  const a=(uv[2*k]-uv[2*i])*map.w,b=(uv[2*k+1]-uv[2*i+1])*map.h
  const area=Math.max((s*du+a*dv)**2+(t*du+b*dv)**2,(s*eu+a*ev)**2+(t*eu+b*ev)**2)
  let level=map
  let lod=area>1?.5*Math.log2(area):0
  while(lod>=1&&(level.w>1||level.h>1)){
    level=smaller(level)
    lod--
  }
  out.level=level
  out.mix=level.w>1||level.h>1?lod:0
  if(out.mix)smaller(level)
}

function bilinear(level,u,v,out){
  const {w,h,rgba}=level
  const x=Math.min(w-1,Math.max(0,u*w-.5)),y=Math.min(h-1,Math.max(0,v*h-.5))
  const i=Math.floor(x),j=Math.floor(y)
  const a=4*(j*w+i),b=i+1<w?a+4:a,c=j+1<h?a+w*4:a,d=c+b-a
  const dx=x-i,dy=y-j
  const p=(1-dx)*(1-dy),q=dx*(1-dy),r=(1-dx)*dy,s=dx*dy
  for(let n=0;n<3;n++)out[n]=p*linear[rgba[a+n]]+q*linear[rgba[b+n]]+r*linear[rgba[c+n]]+s*linear[rgba[d+n]]
}

const second=new Float32Array(3)
export function sampleSkin({level,mix:f},u,v,out){
  bilinear(level,u,v,out)
  if(f){
    bilinear(level.next,u,v,second)
    for(let n=0;n<3;n++)out[n]+=f*(second[n]-out[n])
  }
  for(let n=0;n<3;n++)out[n]=encode(out[n])
}
