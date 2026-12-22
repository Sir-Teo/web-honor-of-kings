export function particleTravel({limit,damp,radius},speed,age,rate){
  // Integrate the velocity limit over the reference frames. Keeping the
  // displacement analytic also handles a stalled frame without a loop.
  const travel=limit*age+(speed-limit)*
    (1-(1-damp)**(age*rate))/(rate*damp)
  return radius+travel
}

// Tint one mask at a time, then composite the layers into one small
// non-interactive canvas per visible cue. A second slot can use the
// same scratch context without changing the first slot's painted pixels.
export function stamp(image,crops){
  const scratch=document.createElement('canvas')
  scratch.width=scratch.height=128
  const paint=scratch.getContext('2d')
  return (ctx,part)=>{
    const {cell,width,angle,x,y,alpha,rgb,count}=part
    const [sx,sy,crop]=crops[cell]
    paint.globalCompositeOperation='copy'
    paint.drawImage(image,sx,sy,crop,crop,0,0,crop,crop)
    paint.globalCompositeOperation='source-in'
    paint.fillStyle='rgb('+rgb.join(',')+')'
    paint.fillRect(0,0,crop,crop)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.globalAlpha=alpha
    for(let i=0;i<count;i++)ctx.drawImage(scratch,0,0,crop,crop,-width/2,-width/2,width,width)
    ctx.restore()
  }
}
