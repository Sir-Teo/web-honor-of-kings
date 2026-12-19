// Unity size tracks have independent incoming and outgoing tangents.
// Color and opacity interpolate linearly on separate time axes.
function sample(keys,t,channel=1,cubic=false){
  if(t<=keys[0][0])return keys[0][channel]
  for(let i=1;i<keys.length;i++){
    const a=keys[i-1],b=keys[i]
    if(t>b[0])continue
    const span=b[0]-a[0],f=(t-a[0])/span
    if(!cubic)return a[channel]+(b[channel]-a[channel])*f
    const c=f*f*(3-2*f)
    return a[1]+(b[1]-a[1])*c+span*f*(1-f)*((1-f)*a[3]-f*b[2])
  }
  return keys.at(-1)[channel]
}

export function levelFrame(layer,age){
  if(!(age>=0&&age<layer.life))return
  const t=age/layer.life
  const alpha=sample(layer.opacity,t)
  if(!alpha)return
  const width=sample(layer.width,t,1,true)
  const height=layer.length?sample(layer.length,t,1,true):width
  const rgb=[1,2,3].map(channel=>Math.round(255*sample(layer.color,t,channel)))
  return {width,height,alpha,rgb}
}

// Both renderers share screen-facing particle layers. Tint the APK masks
// on a small scratch surface before compositing into the battle overlay.
export async function levelEffects(ctx,quality){
  const data=await fetch('assets/level-up.json').then(r=>r.json())
  const layers=await Promise.all((quality==='eco'?['guangshu']:['guangshu','glow_shan']).map(async name=>{
    const image=new Image()
    image.src='assets/level-'+name+'.png'
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=image.naturalWidth
    canvas.height=image.naturalHeight
    canvas.dataset.particle=name
    return {image,layer:data[name],canvas,mask:canvas.getContext('2d')}
  }))
  return (x,y,scale,age)=>{
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    for(const entry of layers){
      const {image,mask,canvas,layer}=entry
      const frame=levelFrame(layer,age)
      if(!frame)continue
      const tint='rgb('+frame.rgb.join(',')+')'
      if(entry.tint!==tint){
        mask.globalCompositeOperation='copy'
        mask.drawImage(image,0,0)
        mask.globalCompositeOperation='source-in'
        mask.fillStyle=entry.tint=tint
        mask.fillRect(0,0,canvas.width,canvas.height)
      }
      const w=frame.width*scale,h=frame.height*scale
      const anchor=layer.length?h:.5*h
      ctx.globalAlpha=frame.alpha
      ctx.drawImage(canvas,x-w/2,y+(layer.length?1:-1)*layer.height*scale-anchor,w,h)
    }
    ctx.restore()
  }
}
