import {glowSheet} from './glow-sheet.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {whirlFrame} from './whirl.js'

const loader=new T.TextureLoader()
const texture=name=>loader.loadAsync('assets/arthur-'+name+'.png')
const parts=()=>fetch('assets/arthur.json').then(r=>r.json())
const add={blending:T.AdditiveBlending}

function orbit(parent,data,shield,trail,whirl){
  const group=new T.Group()
  const layer=whirl||data.lowOrbit
  const pool=effectPool(group,layer.mesh||data.shield,shield)
  const shields=Array.from({length:layer.pivots?.length||1},()=>pool.take())
  const light=effectPool(group,data.trail,trail,add).take()
  group.pose=(age,reduced)=>{
    const frame=whirlFrame(layer,age,reduced)
    group.visible=!!frame
    if(!frame)return
    for(const [i,m] of shields.entries()){
      const {x,z,yaw,spin,size,opacity}=frame.shields[i]
      m.position.set(x,0,z)
      m.rotation.set(-Math.PI/2,yaw,spin,'YXZ')
      m.scale.setScalar(size)
      m.material.opacity=opacity
    }
    const glow=frame.trail
    light.visible=!!glow
    if(!glow)return
    light.position.y=glow.height
    light.rotation.set(-Math.PI/2,glow.yaw,0,'YXZ')
    light.scale.setScalar(glow.width)
    light.material.opacity=glow.alpha
    const [r,g,b]=glow.rgb
    light.material.color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace)
  }
  group.visible=false
  parent.add(group)
  return group
}

export async function arthurPools(scene,quality){
  const [data,whirl,shield,trail,flame,seal,charge]=await Promise.all([
    parts(),quality!=='eco'&&fetch('assets/arthur-whirl.json').then(r=>r.json()),
    ...['shield','trail','flame','seal','charge'].map(texture)
  ])
  const marks=effectPool(scene,data.mark,shield)
  const rush=effectPool(scene,data.charge,trail,add)
  const column=effectPool(scene,data.seal,flame,add)
  const rims=effectPool(scene,data.halo,trail,add)
  const rays=effectPool(scene,data.ray,charge,add)
  const seals=effectPool(scene,data.floor,seal,add)
  return {pools:{marks,rush,column,rims,rays,seals},data,shield,trail,whirl}
}

export async function arthurPreview(body,quality){
  const [{pools,data,shield,whirl},trail]=await Promise.all([arthurPools(body,quality),glowSheet('arthur-trail')])
  body.shields=orbit(body,data,shield,new T.CanvasTexture(trail),whirl)
  body.shields.position.y=1.1
  return pools
}

export async function arthurEffects(scene,game){
  const {pools:{marks,rush,column,rims,rays,seals},data,shield,trail,whirl}=await arthurPools(scene,game.settings.quality)
  const rings=new Map()
  for(const u of game.heroes)if(u.hero.id===166)rings.set(u,orbit(scene,data,shield,trail,whirl))
  function horizontal(pool,p,height,yaw,radius,depth,opacity){
    const mesh=pool.take(opacity)
    mesh.position.set(p.x,height,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.set(radius,radius,depth)
  }
  return (hidden,visible,displayPoint=u=>u,time=game.time,reduced=false)=>{
    const t=game.time
    for(const [u,group] of rings){
      group.visible=!!u.hp&&u.whirlUntil>t&&!hidden.has(u)&&visible(u)
      if(!group.visible)continue
      const {x,y}=displayPoint(u)
      // Both tiers reach about 3.1 prefab units at the outer edge.
      const scale=5/3.1
      group.position.set(x,(whirl||data.lowOrbit).height*scale,y)
      group.scale.setScalar(scale)
      group.pose(Math.max(0,time-(u.whirlUntil-5)),reduced)
    }
    for(const u of game.heroes){
      if(!u.hp||hidden.has(u)||!visible(u)||!(u.holyMark?.until>t))continue
      const mark=marks.take(Math.min(1,(u.holyMark.until-t)*4))
      const {x,y}=displayPoint(u)
      mark.position.set(x+1.15,2.75,y)
      mark.rotation.x=-.85
      mark.scale.setScalar(.7)
    }
    for(const f of game.fx){
      if(!f.arthur||!visible(f.end)||!inSight(game,f.end,game.player.team))continue
      const age=t-f.start,a=age/f.duration
      if(a<0||a>=1)continue
      if(f.arthur==='rush'){
        const dx=f.end.x-f.p.x,dz=f.end.y-f.p.y,d=Math.hypot(dx,dz)
        if(!d)continue
        const wave=rush.take(1-a)
        wave.position.set(f.end.x,1,f.end.y)
        wave.rotation.y=Math.atan2(-dx,-dz)
        wave.scale.set(2.4,2.4,d/.537)
      }else if(f.arthur==='impact'){
        horizontal(rims,f.p,.14,age*4,f.r/.58,1.7,1-a)
      }else{
        const fade=Math.min(1,(f.duration-age)*5)
        const pulse=Math.max(0,1-age%1*3)
        horizontal(seals,f.p,.12,-age*.5,28.4*f.r,1,fade*(.48+.35*pulse))
        horizontal(rims,f.p,.14,age*2,f.r/.58,.55+pulse,fade*.85)
        horizontal(column,f.p,.15,age*1.4,f.r/.874,.7+1.4*pulse,fade*(.23+.2*pulse))
        if(age<.5)horizontal(rays,f.p,.15,age*5,4,4.5,.75*(1-age*2))
      }
    }
    for(const pool of [marks,rush,column,rims,rays,seals])pool.finish()
  }
}

export async function arthurSprites(ctx,game){
  const [seal,charge,trail]=await Promise.all(['seal','charge','trail'].map(n=>glowSheet('arthur-'+n)))
  const shield=new Image()
  shield.src='assets/arthur-shield.png'
  await shield.decode()
  return (screen,s,aspect,hidden,reduced=false)=>{
    const t=game.time
    for(const u of game.heroes){
      if(!u.hp||!(u.whirlUntil>t)||hidden.has(u))continue
      ctx.save()
      ctx.translate(...screen(u,1))
      ctx.scale(s,s*aspect)
      if(!reduced)ctx.rotate((u.whirlUntil-t)*2*Math.PI)
      for(let i=0;i<3;i++){
        ctx.rotate(2*Math.PI/3)
        ctx.drawImage(shield,-1,-4.6,1.04,2.9)
        ctx.scale(-1,1)
        ctx.drawImage(shield,-1,-4.6,1.04,2.9)
        ctx.scale(-1,1)
      }
      ctx.restore()
    }
    for(const f of game.fx){
      if(!f.arthur||!inSight(game,f.end,game.player.team))continue
      if(f.arthur==='rush'&&f.p.x===f.end.x&&f.p.y===f.end.y)continue
      const age=t-f.start
      ctx.save()
      ctx.translate(...screen(f.p))
      ctx.scale(s,s*aspect)
      ctx.globalAlpha=Math.min(1,(f.duration-age)*6)
      if(f.arthur==='rush'){
        const dx=f.end.x-f.p.x,dz=f.end.y-f.p.y
        ctx.rotate(Math.atan2(dz,dx))
        ctx.drawImage(trail,0,-1.8,Math.hypot(dx,dz),3.6)
      }else{
        const r=f.r*1.42
        ctx.globalAlpha*=.65+.25*Math.cos(age*2*Math.PI)
        ctx.drawImage(f.arthur==='seal'?seal:charge,-r,-r,r*2,r*2)
      }
      ctx.restore()
    }
  }
}
