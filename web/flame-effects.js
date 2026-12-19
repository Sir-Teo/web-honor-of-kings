import {inSight} from './vision.js'
import {shape} from './aim.js'

export function flameEffects(ctx){
  const [core,pulse,glow,beam]=['cinder','fire-pulse','ember','blaze'].map(name=>{
    const img=new Image()
    img.src='assets/'+name+'.png'
    return img
  })
  const sprite=(img,r)=>{
    if(img.naturalWidth)ctx.drawImage(img,-r,-r,2*r,2*r)
  }
  function flare(t,size){
    if(!pulse.naturalWidth)return
    const frame=Math.floor(t*19)%9
    ctx.drawImage(pulse,(frame%3)*42,Math.floor(frame/3)*42,42,42,-size,-size,2*size,2*size)
  }
  return (game,screen,s,aspect,hidden,modeled)=>{
    const t=game.time,team=game.player.team
    for(const c of game.cinders){
      if(!inSight(game,c,team))continue
      const elapsed=t-c.start
      ctx.save()
      ctx.translate(...screen(c))
      ctx.scale(s,s*aspect)
      ctx.rotate(elapsed*3.4)
      ctx.globalAlpha=Math.min(1,(3-elapsed)*4)
      if(modeled)ctx.globalAlpha*=.38
      sprite(core,3.45)
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha*=.74
      sprite(glow,3)
      for(let i=0;i<6;i++){
        ctx.rotate(Math.PI/3)
        ctx.save()
        ctx.translate(2.45,0)
        flare(elapsed+i*.12,1.27)
        ctx.restore()
      }
      ctx.restore()
    }
    for(const p of game.fireballs){
      if(t<p.release||!inSight(game,p,team))continue
      const elapsed=t-p.release,r=(p.slow?1.55:.79)*s
      ctx.save()
      ctx.translate(...screen(p,1.2))
      ctx.rotate(Math.atan2(p.v.y*aspect,p.v.x))
      ctx.globalCompositeOperation='lighter'
      if(beam.naturalWidth)ctx.drawImage(beam,-3*r,-r,3*r,2*r)
      if(modeled)ctx.globalAlpha=.55
      sprite(glow,r*1.3)
      flare(elapsed,r)
      if(p.slow&&!modeled){
        ctx.rotate(elapsed*7)
        sprite(core,r)
      }
      ctx.restore()
    }
    for(const u of game.heroes){
      if(!(u.beam>t)||hidden.has(u))continue
      const {reach,width}=shape(u.hero,2),elapsed=t-u.beamStart
      ctx.save()
      ctx.translate(...screen(u,1.25))
      ctx.scale(s,s*aspect)
      ctx.rotate(Math.atan2(u.face.y,u.face.x))
      ctx.translate(1,0)
      ctx.globalCompositeOperation='lighter'
      const w=width*(1+.08*Math.sin(elapsed*38))
      if(!modeled&&beam.naturalWidth){
        for(const r of [w,w*.38]){
          ctx.drawImage(beam,76,0,31,128,0,-r,reach-2,2*r)
          ctx.drawImage(beam,107,0,21,128,reach-2,-r,1,2*r)
        }
      }
      if(modeled)ctx.globalAlpha=.7
      sprite(glow,2.4)
      for(let j=0;j<6;j++){
        ctx.save()
        ctx.translate((elapsed*22+3*j)%(reach-1),.55*Math.sin(t*21+j*4))
        flare(elapsed+j*.13,1.3)
        ctx.restore()
      }
      ctx.translate(reach-1,0)
      sprite(glow,2)
      ctx.restore()
    }
  }
}
