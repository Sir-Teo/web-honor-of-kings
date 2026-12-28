import {actorIcon} from './objective-banners.js'
import {attacker} from './recap.js'

// These silhouettes must read at a radius of 10 CSS pixels. They draw
// immediately, even if neither the actor nor its portrait is available.
const shapes={
  base:'M0 -12L10 -2L7 7L0 11L-7 7L-10 -2Z M0 -8L-3 -2L0 7L3 -2Z',
  tower:'M-9 -9h4v4h3v-4h4v4h3v-4h4v7L6 1v6h2v2H-8V7h2V1L-9 -2Z M-2 9V4a2 2 0 0 1 4 0v5Z',
  boss:'M-11 -5L-5 -1L0 -9L5 -1L11 -5L8 4H-8Z M-8 6H8V9H-8Z',
  azure:'M0 -12C-2 -8 -8 -2 -8 2A8 8 0 0 0 8 2C8 -2 2 -8 0 -12Z M-5 0Q-4 5 2 6Q-6 9 -5 0Z',
  crimson:'M-1 -12Q7 -8 5 0L8 -4Q12 6 2 10Q5 5 0 1Q-4 5 -2 10Q-13 5 -5 -6L-4 -1Q1 -5 -1 -12Z',
  wild:'M-7 5Q0 -7 7 5Q9 11 0 8Q-9 11 -7 5Z M-11 -3a2.6 3.5 0 1 0 5.2 0a2.6 3.5 0 1 0 -5.2 0 M-3 -7a3 4 0 1 0 6 0a3 4 0 1 0 -6 0 M6 -3a2.6 3.5 0 1 0 5.2 0a2.6 3.5 0 1 0 -5.2 0',
  hero:'M-9 -7L0 -11L9 -7V0Q8 6 0 11Q-8 6 -9 0Z M0 -7V7Q6 3 6 -1V-5Z',
  minion:'M0 -10L10 1V7L0 -3L-10 7V1Z',
  siege:'M0 -11L10 -1L0 10L-10 -1Z M0 -5L-4 -1L0 4L4 -1Z'
}
const paths=new Map()
function symbol(ctx,u,x,y,r,color,building){
  const key=building?u.kind:u.boss?'boss':u.hero?'hero':u.buff==='azure'||u.buff==='crimson'?u.buff:
    u.buff?'wild':u.siege||u.vanguard?'siege':'minion'
  if(!paths.has(key))paths.set(key,new Path2D(shapes[key]))
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(r/16,r/16)
  ctx.fillStyle=color
  ctx.fill(paths.get(key),'evenodd')
  ctx.restore()
}

export const structureRadius=(u,s)=>Math.max(11,Math.min(28,s*(u.kind==='base'?1.35:1.05)))

// Optional portraits must not prevent entry when a file fails. Request
// only the missing actors' icons, and share each result across the wave.
export function actorMarker(onLoad){
  const icons=new Map()
  return function placeholder(ctx,u,x,y,s,color){
    const key=actorIcon(attacker(u),u.team)
    let img=icons.get(key)
    if(key&&!img){
      img=new Image()
      if(onLoad)img.onload=onLoad
      img.src='assets/'+key+'.png'
      icons.set(key,img)
    }
    const building=u.kind==='base'||u.kind==='tower'
    // Keep the structure icon compact to leave room for nearby
    // soldiers. Loading the portrait must not shift the visual target.
    const r=building?structureRadius(u,s):
      s*(u.boss?1.6:u.vanguard?1.25:u.siege||u.buff?1:.75)
    if(!building)y-=r*.55
    if(building&&img?.naturalWidth){
      ctx.drawImage(img,x-r,y-r,r*2,r*2)
      return
    }
    ctx.save()
    ctx.beginPath()
    ctx.arc(x,y,r,0,Math.PI*2)
    ctx.fillStyle='#07182c'
    ctx.fill()
    if(img?.naturalWidth){
      ctx.save()
      ctx.clip()
      ctx.drawImage(img,x-r,y-r,2*r,2*r)
      ctx.restore()
    }else symbol(ctx,u,x,y,r,color,building)
    ctx.strokeStyle=color
    ctx.lineWidth=Math.max(1,r*.12)
    ctx.stroke()
    ctx.restore()
  }
}
