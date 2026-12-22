import {actorIcon} from './objective-banners.js'
import {attacker} from './recap.js'

// Optional portraits must not prevent entry when a file fails. Request
// only the missing actors' icons, and share each result across the wave.
export function actorMarker(){
  const icons=new Map()
  return function placeholder(ctx,u,x,y,s,color){
    const key=actorIcon(attacker(u),u.team)
    let img=icons.get(key)
    if(key&&!img){
      img=new Image()
      img.src='assets/'+key+'.png'
      icons.set(key,img)
    }
    const building=u.kind==='base'||u.kind==='tower'
    const r=s*(building?(u.kind==='base'?2.8:2):u.boss?1.6:u.vanguard?1.25:u.siege||u.buff?1:.75)
    if(building&&img?.naturalWidth){
      ctx.drawImage(img,x-r,y-r*1.3,r*2,r*2)
      return
    }
    ctx.save()
    ctx.beginPath()
    ctx.arc(x,y-r*.55,r,0,Math.PI*2)
    ctx.fillStyle='#07182c'
    ctx.fill()
    if(img?.naturalWidth){
      ctx.save()
      ctx.clip()
      ctx.drawImage(img,x-r,y-1.55*r,2*r,2*r)
      ctx.restore()
    }
    ctx.strokeStyle=color
    ctx.lineWidth=Math.max(1,r*.12)
    ctx.stroke()
    ctx.restore()
  }
}
