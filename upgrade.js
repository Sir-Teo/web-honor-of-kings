import {particleFrame} from './particle-frame.js'

// Emission is per unit traveled. Recover the birth time inside each
// animation step so a skipped render doesn't leave gaps in the trail.
export function trailSchedule({rate,layers:[,tail]}){
  const births=[]
  const {start,positions,density}=tail
  let remaining=1
  for(let i=start+1;i<positions.length;i++){
    const delta=positions[i]-positions[i-1],count=Math.abs(delta)*density
    while(remaining<=count){
      const f=remaining/count
      births.push({time:(i-1+f)/rate,y:positions[i-1]+delta*f})
      remaining++
    }
    remaining-=count
  }
  return births
}

export function skillFrame(clip,births,age){
  const [head,tail]=clip.layers
  const t=age*clip.rate
  if(!(t>=head.start))return []
  const parts=[]
  for(const b of births){
    if(b.time>age)break
    const dt=age-b.time,p=particleFrame(tail,dt)
    if(!p)continue
    const width=p.width*tail.scale
    parts.push({which:1,y:b.y+tail.speed*dt*tail.scale,width,height:width/2,alpha:p.alpha,rgb:p.rgb})
  }
  const p=particleFrame(head,age-head.start/clip.rate)
  if(p)parts.push({...p,which:0,y:head.positions[Math.min(head.positions.length-1,Math.floor(t))]})
  return parts
}

async function load(){
  const images=['arrow','tail'].map(name=>{
    const image=new Image()
    image.src='assets/upgrade-'+name+'.png'
    return image
  })
  const [data]=await Promise.all([fetch('assets/upgrade.json').then(r=>r.json()),...images.map(i=>i.decode())])
  return {...data,images,births:trailSchedule(data.skill)}
}

let assets
export function upgradeAssets(){
  return assets??=load().catch(error=>{assets=null;throw error})
}

export function drawDial(ctx,{dial,images},age,x,y,k){
  const index=Math.floor(age*dial.rate)
  if(!(index>=0&&index<dial.layers[0].frames.length))return
  ctx.save()
  ctx.translate(x,y)
  // Keep the arrow between the experience dial and the text badge.
  const scale=Math.min(.64*k,.5)
  ctx.scale(-scale,scale)
  for(let i=dial.layers.length-1;i>=0;i--){
    const {frames,width,height}=dial.layers[i]
    const [rise,alpha]=frames[index]
    if(!alpha)continue
    ctx.globalAlpha=alpha
    ctx.drawImage(images[i?1:0],-width/2,-rise-height/2,width,height)
  }
  ctx.restore()
}

// Keep the button's hit area, key binding and cooldown ring independent
// of the animation. Each slot has its own clock for quick multi-rank buys.
export async function skillUpgrades(buttons){
  const {images,skill,births}=await upgradeAssets()
  const duration=Math.max(births.at(-1).time+skill.layers[1].life,skill.layers[0].start/skill.rate+skill.layers[0].life)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const slots=buttons.map(()=>({}))
  const masks=images.map(image=>{
    const canvas=document.createElement('canvas')
    canvas.width=image.width
    canvas.height=image.height
    return canvas.getContext('2d')
  })
  function tint(i,rgb){
    if(rgb.every(c=>c===255))return images[i]
    const ctx=masks[i],canvas=ctx.canvas
    ctx.globalCompositeOperation='copy'
    ctx.fillStyle='rgb('+rgb.join(',')+')'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.globalCompositeOperation='multiply'
    ctx.drawImage(images[i],0,0)
    ctx.globalCompositeOperation='destination-in'
    ctx.drawImage(images[i],0,0)
    return canvas
  }
  return (index,rank,time)=>{
    const slot=slots[index]
    if(rank>slot.rank&&!reduced.matches)slot.start=time
    if(rank<slot.rank||reduced.matches)slot.start=undefined
    slot.rank=rank
    if(slot.start===undefined&&!slot.ctx)return
    const age=time-slot.start
    if(!(age>=0&&age<duration)){
      if(slot.ctx){
        slot.ctx.canvas.remove()
        slot.ctx=null
      }
      slot.start=undefined
      return
    }
    const parts=skillFrame(skill,births,age)
    if(!slot.ctx){
      if(!parts.length)return
      const canvas=document.createElement('canvas')
      canvas.width=234
      canvas.height=312
      canvas.className='skillUpgrade'
      canvas.setAttribute('aria-hidden','true')
      const button=buttons[index]
      button.insertBefore(canvas,button.lastElementChild)
      slot.ctx=canvas.getContext('2d')
      slot.ctx.scale(2,2)
    }
    const ctx=slot.ctx
    ctx.clearRect(0,0,117,156)
    for(const {which,y,width,height,alpha,rgb} of parts){
      ctx.globalAlpha=alpha
      ctx.drawImage(tint(which,rgb),58.5-width/2,97.5-y-height/2,width,height)
    }
  }
}
