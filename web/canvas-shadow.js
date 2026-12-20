import {sunOffset,stageShadow} from './hero-light.js'
import {shadowCutout} from './canvas-raster.js'

// The preview floor is flat and the camera is orthographic. Move the
// projected vertices along the sun ray to y=0, reusing the skinned pose.
// A shared mask keeps overlapping triangles from darkening the floor twice.
export function canvasShadow(){
  const sx=sunOffset[0]/sunOffset[1],sz=sunOffset[2]/sunOffset[1]
  let mask,projected,w,h,left,right,top,bottom,dx,dy
  function begin(frame){
    w=frame.width;h=frame.height
    left=w;right=-1;top=h;bottom=-1
    if(!mask||mask.length<w*h)mask=new Uint8Array(w*h)
    else mask.fill(0,0,w*h)
    const m=frame.matrix
    dx=-(sx*m[0]+m[4]+sz*m[8])*w*.5
    dy=(sx*m[1]+m[5]+sz*m[9])*h*.5
  }
  function cast(mesh,points,heights){
    const {geometry}=mesh
    const cutout=shadowCutout(mesh)
    const count=points.length/3
    if(!projected||projected.length<count*2)projected=new Float32Array(count*2)
    for(let i=0;i<count;i++){
      projected[2*i]=points[3*i]+heights[i]*dx
      projected[2*i+1]=points[3*i+1]+heights[i]*dy
    }
    const indices=geometry.index.array,{start,count:length}=geometry.drawRange
    const end=Math.min(start+length,indices.length)
    for(let n=start;n+2<end;n+=3){
      let a=indices[n]*2,b=indices[n+1]*2,c=indices[n+2]*2
      if(heights[a/2]<=0&&heights[b/2]<=0&&heights[c/2]<=0)continue
      // Sort by screen Y. Each horizontal span goes from the long edge
      // to either the upper or the lower short edge.
      if(projected[a+1]>projected[b+1]){const t=a;a=b;b=t}
      if(projected[b+1]>projected[c+1]){const t=b;b=c;c=t}
      if(projected[a+1]>projected[b+1]){const t=a;a=b;b=t}
      const ay=projected[a+1],by=projected[b+1],cy=projected[c+1]
      const y0=Math.max(0,Math.ceil(ay-.5)),y1=Math.min(h,Math.ceil(cy-.5))
      if(y0>=y1)continue
      const ax=projected[a],bx=projected[b],cx=projected[c]
      const slope=(cx-ax)/(cy-ay)
      for(let y=y0;y<y1;y++){
        const mid=y+.5
        const p=ax+(mid-ay)*slope
        const q=mid<by?ax+(mid-ay)*(bx-ax)/(by-ay):bx+(mid-by)*(cx-bx)/(cy-by)
        const x0=Math.max(0,Math.ceil(Math.min(p,q)-.5)),x1=Math.min(w,Math.ceil(Math.max(p,q)-.5))
        if(x0>=x1)continue
        if(cutout){
          const det=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
          for(let x=x0;x<x1;x++){
            const u=((x+.5-ax)*(cy-ay)-(mid-ay)*(cx-ax))/det
            const v=((mid-ay)*(bx-ax)-(x+.5-ax)*(by-ay))/det
            if(cutout(a/2,b/2,c/2,u,v))mask[y*w+x]=1
          }
        }else mask.fill(1,y*w+x0,y*w+x1)
        left=Math.min(left,x0);right=Math.max(right,x1-1)
        top=Math.min(top,y);bottom=Math.max(bottom,y)
      }
    }
  }
  function composite(pixels){
    if(right<0)return
    const {color,opacity}=stageShadow
    const x0=Math.max(0,left-1),x1=Math.min(w-1,right+1)
    for(let y=Math.max(0,top-1);y<=Math.min(h-1,bottom+1);y++){
      for(let x=x0;x<=x1;x++){
        const i=y*w+x,d=i*4,alpha=pixels[d+3]/255
        if(alpha===1)continue
        // Feather only the edge and composite behind the existing pose.
        const cover=4*mask[i]+(x?mask[i-1]:0)+(x<w-1?mask[i+1]:0)+
          (y?mask[i-w]:0)+(y<h-1?mask[i+w]:0)
        if(!cover)continue
        const behind=(1-alpha)*opacity*cover/8
        const out=alpha+behind
        for(let k=0;k<3;k++)pixels[d+k]=(pixels[d+k]*alpha+color[k]*behind)/out
        pixels[d+3]=255*out
      }
    }
  }
  return {begin,cast,composite}
}
