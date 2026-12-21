import {inSight} from './vision.js'
import {judgmentRadius} from './judgment.js'
import {judgmentPoint} from './devara.js'

export function thunderEffects(ctx){
  const [core,ring,flash]=['core','ring','flash'].map(name=>{
    const img=new Image()
    img.src='assets/thunder-'+name+'.png'
    return img
  })
  const sprite=(img,r)=>{
    if(img.naturalWidth)ctx.drawImage(img,-r,-r,2*r,2*r)
  }
  return (g,screen,s,aspect,hidden,layered,flight)=>{
    const t=g.time,team=g.player.team
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    if(!layered)for(const p of flight.judgments){
      ctx.save()
      if(p.detonate){
        ctx.translate(...screen(p.center??p))
        ctx.scale(s,s*aspect)
        ctx.rotate(t*5)
        ctx.globalAlpha=.82
        sprite(ring,judgmentRadius*1.3)
        ctx.globalAlpha=.38
        sprite(core,.7+4*(p.detonate-t))
      }else{
        const point=judgmentPoint(p,1.79)
        ctx.translate(...screen(point,point.height))
        ctx.scale(s,s)
        ctx.rotate(Math.atan2(p.v.y*aspect,p.v.x))
        if(flash.naturalWidth)ctx.drawImage(flash,-3,-1.2,4.8,2.4)
        sprite(core,1.35)
        ctx.rotate(t*14)
        sprite(ring,1.5)
      }
      ctx.restore()
    }
    for(const u of g.heroes){
      if(u.hero.id!==537||hidden.has(u))continue
      ctx.save()
      ctx.translate(...screen(u))
      ctx.scale(s,s*aspect)
      if(u.lightningDash){
        const {start}=u.lightningDash
        ctx.save()
        ctx.rotate(Math.atan2(u.y-start.y,u.x-start.x))
        if(layered)ctx.globalAlpha=.32
        if(flash.naturalWidth)ctx.drawImage(flash,-Math.hypot(u.x-start.x,u.y-start.y)-1,-2,7,4)
        ctx.restore()
      }
      if(!layered&&(u.rising>t||u.legacyUntil>t)){
        ctx.rotate(t*3)
        ctx.globalAlpha=u.rising>t?.85:.48
        sprite(ring,u.rising>t?2+(u.rising-t)*2:1.95)
      }
      ctx.restore()
    }
    for(const f of g.fx){
      if(f.kind!=='thunder'||f.judgment&&layered||!inSight(g,f.p,team))continue
      const a=(t-f.start)/(f.judgment?.36:f.duration)
      if(a>=1)continue
      ctx.save()
      ctx.translate(...screen(f.p))
      ctx.scale(s,s*aspect)
      ctx.globalAlpha=(f.echo&&layered?.4:1)*(1-a)
      sprite(flash,f.r)
      ctx.rotate(5*a)
      sprite(ring,f.r*(.6+.65*a))
      ctx.restore()
    }
    ctx.restore()
  }
}
