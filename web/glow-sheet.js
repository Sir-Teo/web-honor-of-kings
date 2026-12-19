// ETC2 effect sheets store additive light on black. The HUD is transparent
// over WebGL, so recover coverage before compositing onto that separate layer.
export async function glowSheet(key){
  const img=new Image()
  img.src='./assets/'+key+'.png'
  await img.decode()
  const sheet=document.createElement('canvas')
  sheet.width=img.width;sheet.height=img.height
  const ctx=sheet.getContext('2d')
  ctx.drawImage(img,0,0)
  const pixels=ctx.getImageData(0,0,img.width,img.height),p=pixels.data
  for(let i=0;i<p.length;i+=4){
    const alpha=Math.max(p[i],p[i+1],p[i+2])
    p[i+3]=alpha
    if(alpha)for(let j=i;j<i+3;j++)p[j]=p[j]*255/alpha
  }
  ctx.putImageData(pixels,0,0)
  return sheet
}
