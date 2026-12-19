import {hitSweep} from './swing-effects.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

export async function slamPools(scene){
  const loader=new T.TextureLoader()
  const [parts,fissure,crater,vortex,glow,streak]=await Promise.all([
    fetch('assets/lian-po.json').then(r=>r.json()),
    ...['ram-fissure','slam-crater','slam-vortex','ember','blaze'].map(n=>loader.loadAsync('assets/'+n+'.png'))
  ])
  const pools={}
  for(const [name,map] of Object.entries({punch:streak,ram:streak,trail:fissure,pull:vortex,magma:streak,ground:crater,ring:glow,finish:streak})){
    const additive=name!=='ground'&&name!=='trail'
    pools[name]=effectPool(scene,parts[name],map,additive?{blending:T.AdditiveBlending}:{})
  }
  return pools
}

export async function slamModels(scene,game){
  const pools=await slamPools(scene)
  function flat(name,p,size,yaw,alpha,y=.13){
    const mesh=pools[name].take(alpha)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible)=>{
    const t=game.time,team=game.player.team
    for(const u of game.heroes){
      if(!u.magma||hidden.has(u)||!visible(u.magma)||!inSight(game,u.magma,team))continue
      const left=Math.max(0,u.magma.end-t)
      flat('pull',u.magma,(2+4*left)/.427,-left*6,.95)
      flat('magma',u.magma,12,left*3,.4+.35*(1-left))
    }
    for(const f of game.fx){
      if(f.sweep&&pools[f.sweep.kind]){
        hitSweep(f,pools,game,visible)
        continue
      }
      if(!f.slam||!(visible(f.p)&&inSight(game,f.p,team)||visible(f.end)&&inSight(game,f.end,team)))continue
      const a=(t-f.start)/f.duration
      if(a<0||a>=1)continue
      const fade=Math.min(1,(1-a)*3)
      if(f.slam==='ram'){
        const dx=f.end.x-f.p.x,dz=f.end.y-f.p.y,d=Math.hypot(dx,dz)
        if(!d)continue
        // Local -Z runs from the dome back toward the origin of the dash.
        const ram=pools.ram.take((1-a)*.7)
        ram.position.set(f.end.x,1.05,f.end.y)
        ram.rotation.set(0,Math.atan2(dx,dz),a*3,'YXZ')
        ram.scale.set(2.35,1.8,d/3.12)
        const mid={x:f.p.x+dx/2,y:f.p.y+dz/2}
        flat('trail',mid,1,-Math.atan2(dz,dx),fade).scale.set(10*d,20*f.r,1)
        continue
      }
      const finish=f.slam==='finish',yaw=f.start*3
      const r=f.r*(.32+.68*Math.sqrt(a))
      flat('ground',f.p,f.r*.56,yaw,fade,.09)
      flat('ring',f.p,r,yaw,fade*(finish?.88:.55))
      if(finish||f.slam==='magma')flat('finish',f.p,2*r,yaw+a*3,fade,.24)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}

export async function slamSprites(ctx,game,modeled){
  const [dust,fissure,crater]=await Promise.all((modeled?['slam-dust']:['slam-dust','ram-fissure','slam-crater']).map(async key=>{
    const img=new Image()
    img.src='assets/'+key+'.png'
    await img.decode()
    return img
  }))
  return (screen,s,aspect,hasModels=modeled)=>{
    for(const f of game.fx){
      if(!f.slam||!(inSight(game,f.p,game.player.team)||inSight(game,f.end,game.player.team)))continue
      const a=(game.time-f.start)/f.duration
      if(a<0||a>=1)continue
      ctx.save()
      ctx.translate(...screen(f.p))
      ctx.scale(s,s*aspect)
      const dash=f.slam==='ram',dx=f.end.x-f.p.x,dz=f.end.y-f.p.y,d=Math.hypot(dx,dz)
      if(dash)ctx.rotate(Math.atan2(dz,dx))
      ctx.globalAlpha=Math.min(1,(1-a)*3)
      if(!hasModels){
        if(dash){
          ctx.rotate(-Math.PI/2)
          ctx.drawImage(fissure,-f.r,0,2*f.r,d)
          ctx.rotate(Math.PI/2)
        }else ctx.drawImage(crater,-f.r,-f.r,2*f.r,2*f.r)
      }
      ctx.globalAlpha*=.62
      const count=dash?8:f.slam==='finish'?11:7
      for(let i=0;i<count;i++){
        const phase=a-i%4*.035
        if(phase<0)continue
        const frame=Math.floor(phase*16),angle=i*2*Math.PI/count+f.start
        const r=f.r*(.25+.72*Math.sqrt(phase))*(.84+.08*(i%3))
        const x=dash?d*(i+.5)/count:r*Math.cos(angle)
        const y=dash?(i%2?1:-1)*r*.8:r*Math.sin(angle)
        const size=f.r*(.14+.044*(i%3))
        ctx.drawImage(dust,frame%4*32,Math.floor(frame/4)*32,32,32,x-size,y-size,2*size,2*size)
      }
      ctx.restore()
    }
  }
}
