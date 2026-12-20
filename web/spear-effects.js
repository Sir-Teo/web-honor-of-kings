import {sweepEnd} from './dash-sweep.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {starburnEffects} from './starburn-effects.js'

function visible(game,f){
  return f.kind==='spear'&&game.time<f.start+f.duration&&(!f.owner||f.life===f.owner.life)&&
    (inSight(game,f.p,game.player.team)||inSight(game,f.end,game.player.team))
}

export async function spearPools(scene){
  const loader=new T.TextureLoader()
  const [data,flurry,streak,light]=await Promise.all([
    fetch('assets/spears.json').then(r=>r.json()),
    fetch('assets/starburn.json').then(r=>r.json()),
    ...['blaze','ember'].map(key=>loader.loadAsync('assets/'+key+'.png'))
  ])
  const pools={}
  for(const [style,part] of Object.entries(data)){
    const texture=(style==='rush'?light:streak).clone()
    // Across the blade, the original UVs run from edge to edge on U.
    if(style==='cut'||style==='spin'){
      texture.center.set(.5,.5)
      texture.rotation=Math.PI/2
    }
    pools[style]=effectPool(scene,part,texture,{blending:T.AdditiveBlending})
  }
  pools.flurry=starburnEffects(scene,flurry,data,streak,light)
  return pools
}

export async function spearModels(scene,game){
  const pools=await spearPools(scene)
  return (displayPoint,clock=game.time,hidden,onScreen)=>{
    for(const u of game.heroes){
      if(!u.star?.preview||hidden?.has(u)||!onScreen(u)||!u.hp)continue
      const p=displayPoint(u),s=u.star
      pools.flurry.draw(clock-s.start,p.x,p.y,Math.atan2(s.dir.x,s.dir.y))
    }
    for(const f of game.fx){
      if(f.style==='stab'||!visible(game,f))continue
      const {p,r,style}=f,end=sweepEnd(f,displayPoint),age=clock-f.start,a=age/f.duration
      const dx=end.x-p.x,dz=end.y-p.y,length=Math.hypot(dx,dz)
      if(a>=1||style==='burn'&&length)continue
      const pool=style==='return'?pools.rush:pools[style]||pools.cut
      const mesh=pool.take(Math.min(1,(1-a)*3))
      // The particle planes are authored in XY with depth along Z.
      let yaw=-Math.atan2(dz,dx)
      mesh.position.set(p.x,.94,p.y)
      if(style==='burn'){
        mesh.position.y=.18
        yaw=age*2
        mesh.scale.setScalar(r/.6)
        mesh.material.opacity=Math.min(1,(3-age)*4)*.85
      }else if(style==='spin'){
        yaw=a*2*Math.PI
        mesh.scale.setScalar(r/3.88)
      }else if(style==='rush'||style==='return'){
        mesh.position.set(end.x,.22,end.y)
        mesh.scale.set(r/4.13,r/4.13,.78)
      }else{
        mesh.position.set(p.x+dx*.5,1,p.y+dz*.5)
        mesh.scale.set(length/6.27,r/3.14,3)
        yaw+=a*.65-.32
      }
      mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}

export const fireCell=(age,i)=>(Math.floor(age*19)+i*5)%9

// World units along and across the cast. A spin leaves one ring. A sweep
// leaves two rows along the edges of the lane. Both use the same APK sheet.
export function firePattern(length,r,draw){
  if(!length){
    for(let i=0;i<12;i++){
      const angle=i*Math.PI/6
      draw(i,.82*r*Math.cos(angle),.82*r*Math.sin(angle),r*.32)
    }
  }else for(let i=0;i<6;i++){
    const x=(i+.5)*length/6
    draw(i,x,-r*.58,1.45)
    draw(i+6,x,r*.58,1.45)
  }
}

export function spearEffects(ctx){
  const [sheet,beam,light]=['fire-pulse','blaze','ember'].map(name=>{
    const image=new Image()
    image.src='assets/'+name+'.png'
    return image
  })
  function flame(t,i,x,y,r){
    if(!sheet.naturalWidth)return
    const frame=fireCell(t,i)
    ctx.drawImage(sheet,frame%3*42,Math.floor(frame/3)*42,42,42,x-r,y-r,2*r,2*r)
  }
  return (game,screen,s,aspect,displayPoint,clock=game.time,layered=false)=>{
    for(const f of game.fx){
      if(layered&&f.style==='stab'||!visible(game,f))continue
      const {p,r,style}=f,end=sweepEnd(f,displayPoint),age=clock-f.start,a=age/f.duration
      const dx=end.x-p.x,dy=end.y-p.y,length=Math.hypot(dx,dy)
      if(a>=1||f.dasher&&!length)continue
      const burn=style==='burn'
      ctx.save()
      ctx.translate(...screen(p,burn?.08:.94))
      ctx.scale(s,s*aspect)
      ctx.rotate(Math.atan2(dy,dx))
      ctx.globalAlpha=burn?.78*Math.min(1,(3-age)*4):1-a
      if(burn){
        firePattern(length,r,(i,x,y,size)=>{
          if(length&&i<6&&light.naturalWidth){
            ctx.globalAlpha*=.38
            ctx.drawImage(light,x-r,-r,r*2,r*2)
            ctx.globalAlpha/=.38
          }
          flame(age,i,x,y,size)
        })
      }else if(!length){
        for(let i=0;i<5;i++){
          const angle=a*Math.PI*2-i*.48
          flame(age,i,.82*r*Math.cos(angle),.82*r*Math.sin(angle),r*.43)
        }
      }else{
        const width=r*(style==='thrust'?.55:1.25)
        ctx.globalAlpha*=.5
        if(beam.naturalWidth)ctx.drawImage(beam,0,-width,length,2*width)
        flame(age,0,length*.9,0,r*.9)
      }
      ctx.restore()
    }
  }
}
