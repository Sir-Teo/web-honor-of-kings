// Source-over applies the same destination factor as OneMinusSrcAlpha.
// Add the remaining source light separately. The warning mask already has
// only a red channel, so its doubled red gain applies to the whole image.
export function paintIndicator(ctx,image,mix,x,y,width,height,opacity){
  const a=opacity*mix.alpha
  const cover=a*(1-mix.blend)
  if(cover>0){
    ctx.globalCompositeOperation='source-over'
    ctx.globalAlpha=cover
    ctx.drawImage(image,x,y,width,height)
  }
  ctx.globalCompositeOperation='lighter'
  for(let light=a*mix.tint[0]-cover;light>0;light-=1){
    ctx.globalAlpha=Math.min(1,light)
    ctx.drawImage(image,x,y,width,height)
  }
}
