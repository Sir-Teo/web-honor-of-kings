import {glowSheet} from './glow-sheet.js'
import {particleFrame} from './particle-frame.js'

// The APK bursts once and emits at 10/s until the end of the short clip.
// Choose opposite ends of its random ranges so pauses and replays agree.
export function towerSparks(layer){
  const particles=[]
  for(let i=0;i/layer.rate<layer.duration;i++){
    const life=i?layer.minLife:layer.life
    const width=[[0,i?layer.minSize:layer.size]]
    particles.push({...layer,life,width,delay:i/layer.rate,rotation:i*Math.PI})
  }
  return particles
}

export function sparkFrame(particle,age){
  const elapsed=age-particle.delay
  const frame=particleFrame(particle,elapsed)
  if(frame)frame.tile=Math.floor(elapsed/particle.life*particle.tiles**2)
  return frame
}

// Both renderers share the same transparent battle overlay. Tint one tile at
// a time on a reusable surface so black additive pixels remain transparent.
function stamp(ctx,image,key,layer){
  const size=image.width/(layer.tiles||1)
  const tile=document.createElement('canvas')
  tile.dataset.particle='tower-hit-'+key
  tile.width=tile.height=size
  const mask=tile.getContext('2d')
  const [r,g,b,alpha]=layer.tint
  const gain=Math.max(r,g,b)
  return (frame,scale,angle)=>{
    if(!frame?.width)return
    const index=frame.tile||0,cols=layer.tiles||1
    mask.globalCompositeOperation='copy'
    mask.drawImage(image,index%cols*size,Math.floor(index/cols)*size,size,size,0,0,size,size)
    mask.globalCompositeOperation='source-in'
    const rgb=frame.rgb.map((v,i)=>Math.round(v*layer.tint[i]/gain))
    mask.fillStyle='rgb('+rgb.join(',')+')'
    mask.fillRect(0,0,size,size)
    const width=scale*frame.width
    ctx.save()
    ctx.globalAlpha=Math.min(1,alpha*gain*frame.alpha)
    ctx.rotate(angle)
    ctx.drawImage(tile,-width/2,-width/2,width,width)
    ctx.restore()
  }
}

export async function towerHits(ctx,quality){
  const light=new Image()
  light.src='assets/tower-hit-glow.png'
  const [data,sheet]=await Promise.all([
    fetch('assets/tower-hit.json').then(r=>r.json()),
    quality!=='eco'&&glowSheet('tower-hit-lightning').catch(()=>null),
    light.decode()
  ])
  const glow=stamp(ctx,light,'glow',data.glow)
  const spark=sheet&&stamp(ctx,sheet,'lightning',data.lightning)
  const particles=sheet?towerSparks(data.lightning):[]
  return (x,y,scale,age,angle)=>{
    ctx.save()
    ctx.translate(x,y)
    ctx.globalCompositeOperation='lighter'
    glow(particleFrame(data.glow,age),scale,angle)
    for(const p of particles)spark(sparkFrame(p,age),scale,angle+p.rotation)
    ctx.restore()
  }
}
