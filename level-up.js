import {particleFrame as levelFrame} from './particle-frame.js'
export {levelFrame}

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
