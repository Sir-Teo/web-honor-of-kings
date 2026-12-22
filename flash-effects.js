// The mobile prefabs play separately at the start and end of the blink.
// Keep the two anchors independent so fog can hide either one.
export async function flashEffects(ctx){
  const [{frames,rate,origin,arrival},star,glow]=await Promise.all([
    fetch('assets/flash.json').then(r=>r.json()),
    ...['star','glow'].map(async key=>{
      const image=new Image()
      image.src='assets/flash-'+key+'.png'
      await image.decode()
      return image
    })
  ])
  return (fx,age,screen,scale,reduced)=>{
    const time=Math.min(frames.length-1,Math.max(0,age*rate))
    const i=Math.floor(time),a=frames[i],b=frames[i+1]||a
    const sample=k=>a[k]+(b[k]-a[k])*(time-i)
    const alpha=sample(1)/frames[0][1]
    if(!alpha)return
    const anchor=fx.arrival?arrival:origin
    const radius=scale*anchor.scale*(fx.arrival?2.6:2.1)
    const turn=reduced?0:(sample(0)-frames[0][0])*Math.PI/180
    ctx.save()
    ctx.translate(...screen(fx.p,anchor.height))
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=alpha*(reduced?.45:.85)
    ctx.drawImage(glow,-radius,-radius,radius*2,radius*2)
    ctx.rotate(turn)
    ctx.globalAlpha=alpha*(reduced?.5:1)
    ctx.drawImage(star,-radius,-radius,radius*2,radius*2)
    ctx.restore()
  }
}
