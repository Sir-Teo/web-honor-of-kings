import {flameHits} from './assets/flame-hits.js'
import {cinderPoint,cinderPath} from './angela-path.js'
import {beamActive} from './beam.js'
import {inSight} from './vision.js'
import {shape} from './aim.js'
import {burningArt as art} from './assets/burning.js'

// Keep the mark on its target's side of the health bar. The ground
// plane is drawn below beams and heroes, so reserve its screen rectangle
// on the HUD before placing damage numbers.
export function burningSlot(x,y,r,bar,occupied,controls,w,h){
  const blocked=b=>b.left<right&&b.right>left&&b.top<bottom&&b.bottom>top
  let left,right,top,bottom
  function fit(cx,cy){
    left=cx-r;right=cx+r;top=cy-r;bottom=cy+r
    if(left<1||right>w-1||top<1||bottom>h-1||occupied.some(blocked)||controls.some(blocked))return
    return {left,right,top,bottom}
  }
  const d=art.x*r*2
  const below=Math.max(y,bar.bottom+r+1)
  const above=bar.top-r-1
  return fit(x+d,y)||fit(x+d,below)||fit(x-d,below)||
    fit(x+d,above)||fit(x-d,above)||fit(bar.right+r+1,y)||fit(bar.left-r-1,y)
}

export function flameEffects(ctx,elevation){
  const [core,pulse,glow,beam,sheet,mask,rim]=['cinder','fire-pulse','ember','blaze','burning','level-glow_shan','burning-rim'].map(name=>{
    const img=new Image()
    img.src='assets/'+name+'.png'
    return img
  })
  let halo
  function burning(ctx,u,t,screen,s,bar,occupied,controls,width,height){
    const frame=art.frames[u.burning-1]
    if(frame==null||!sheet.naturalWidth)return
    const w=sheet.naturalWidth/art.cols,h=sheet.naturalHeight/art.rows
    const [x,y]=screen(u,art.height+elevation(u,t))
    const scale=Math.max(24,Math.min(36,s)),r=art.size*scale/2
    const box=burningSlot(x,y,r,bar,occupied,controls,width,height)
    if(!box)return
    occupied.push(box)
    ctx.save()
    ctx.translate(box.left+r,box.top+r)
    if(u.burning===art.frames.length&&mask.naturalWidth){
      if(!halo){
        halo=document.createElement('canvas')
        halo.width=mask.naturalWidth
        halo.height=mask.naturalHeight
        const c=halo.getContext('2d')
        c.drawImage(mask,0,0)
        c.globalCompositeOperation='source-in'
        c.fillStyle='rgb('+art.glow.rgb.join(',')+')'
        c.fillRect(0,0,halo.width,halo.height)
      }
      const d=art.glow.size*scale
      ctx.save()
      ctx.globalAlpha=art.glow.opacity
      ctx.globalCompositeOperation='lighter'
      ctx.drawImage(halo,-d/2,-d/2,d,d)
      ctx.restore()
    }
    if(u.burning===art.frames.length&&rim.naturalWidth){
      const d=flameHits.rim.size*scale
      ctx.save()
      ctx.globalAlpha=flameHits.rim.alpha
      ctx.globalCompositeOperation='lighter'
      ctx.drawImage(rim,-d/2,-d/2,d,d)
      ctx.restore()
    }
    // Separate the orange mark from the beam on bright terrain.
    ctx.shadowColor='#38131b'
    ctx.shadowBlur=3
    ctx.shadowOffsetY=1
    ctx.drawImage(sheet,frame%art.cols*w,Math.floor(frame/art.cols)*h,w,h,-r,-r,2*r,2*r)
    ctx.restore()
  }
  const sprite=(img,r)=>{
    if(img.naturalWidth)ctx.drawImage(img,-r,-r,2*r,2*r)
  }
  function flare(t,size){
    if(!pulse.naturalWidth)return
    const frame=Math.floor(t*19)%9
    ctx.drawImage(pulse,(frame%3)*42,Math.floor(frame/3)*42,42,42,-size,-size,2*size,2*size)
  }
  function draw(game,screen,s,aspect,hidden,modeled,flight,reduced){
    const t=game.time,team=game.player.team
    for(const c of game.cinders){
      if(!inSight(game,c,team))continue
      const elapsed=flight.time-c.start
      ctx.save()
      ctx.translate(...screen(cinderPoint(c,flight.time)))
      ctx.scale(s*c.radius/3,s*aspect*c.radius/3)
      if(!reduced)ctx.rotate(elapsed*3.4)
      ctx.globalAlpha=Math.max(0,Math.min(1,(cinderPath.duration-elapsed)*4))
      if(modeled)ctx.globalAlpha*=.38
      sprite(core,3.45)
      if(modeled){ctx.restore();continue}
      ctx.globalCompositeOperation='lighter'
      ctx.globalAlpha*=.74
      sprite(glow,3)
      if(!reduced)for(let i=0;i<6;i++){
        ctx.rotate(Math.PI/3)
        ctx.save()
        ctx.translate(2.45,0)
        flare(elapsed+i*.12,1.27)
        ctx.restore()
      }
      ctx.restore()
    }
    if(!modeled)for(const p of flight.fireballs){
      const elapsed=p.age,r=(p.slot?1.55:.79)*s
      ctx.save()
      ctx.translate(...screen(p,p.height))
      ctx.rotate(Math.atan2(p.v.y*aspect,p.v.x))
      ctx.globalCompositeOperation='lighter'
      sprite(glow,r*1.3)
      flare(elapsed,r)
      if(p.slot){
        if(!reduced)ctx.rotate(elapsed*7)
        sprite(core,r)
      }
      ctx.restore()
    }
    for(const u of game.heroes){
      if(!beamActive(u,t)||hidden.has(u))continue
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
  return {draw,burning}
}
