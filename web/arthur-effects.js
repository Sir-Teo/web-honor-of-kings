import {glowSheet} from './glow-sheet.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {whirl as shieldField} from './arthur-timing.js'
import {whirlFrame} from './whirl.js'
import {excaliburFrame} from './excalibur.js'
import {loadSwings} from './weapon-swings.js'
import {loadValiant} from './valiant-effects.js'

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

// Detached texture streams are visual matches. Both tiers use the ground
// circle's final radius (2.88 prefab units) as their common world scale.
const sheets={floor:'arthur-seal',rim:'arthur-trail',beam:'crystal-beam1',shaft:'crystal-beam0',
  burst:'level-glow_shan',column:'arthur-flame',circle:'contact-hammer'}
async function excaliburPool(scene,quality,preview){
  const data=await fetch('assets/excalibur'+(quality==='eco'?'-low':'')+'.json').then(r=>r.json())
  const layers=await Promise.all(Object.entries(data).map(async([key,layer])=>{
    const map=await loader.loadAsync('assets/'+sheets[key]+'.png')
    if(key==='floor'){
      // The ground mesh mirrors a quarter decal. Sample from the outer
      // glow to the centre of the APK ring, once per quadrant.
      map.repeat.set(.5,.5)
      map.offset.set(0,.5)
    }
    if(key==='beam'){
      // Wrap a streak across each pair of the twelve cylinder faces.
      map.wrapS=T.RepeatWrapping
      map.repeat.x=6
    }
    if(key==='rim'){
      map.wrapS=T.RepeatWrapping
      map.offset.y=.42
    }
    if(layer.scroll){
      map.wrapT=T.RepeatWrapping
      map.repeat.y=layer.scroll.repeat
    }
    return {key,layer,map,pool:effectPool(scene,layer.mesh,map,add)}
  }))
  return {
    draw(x,z,radius,age,reduced){
      const scale=radius/data.floor.width.at(-1)[1]
      for(const {key,layer,pool,map} of layers){
        const f=excaliburFrame(layer,age,reduced)
        if(!f)continue
        // The substitute beam sheet is opaque at its core. Leave the
        // struck hero readable where both additive passes overlap.
        const mesh=pool.take(f.alpha*(f.drop!=null?.55:1))
        const mat=mesh.material
        if(layer.scroll){
          // Each active cast has its own scrolling map, including on rewind.
          if(mat.map===map)mat.map=map.clone()
          mat.map.offset.y=f.offset
        }
        if(preview)mat.alphaMap=mat.map
        const [r,g,b]=f.rgb
        mat.color.setRGB(r/255,g/255,b/255,T.SRGBColorSpace)
        const width=f.width*scale
        const upright=key==='shaft'
        const ground=key==='floor'||key==='burst'||key==='circle'
        mesh.position.set(x,(preview?.12:.14)+(key==='burst'?.2*scale:0),z)
        mesh.rotation.x=upright?0:ground&&preview?-1.36:-Math.PI/2
        mesh.scale.set(width,width,(f.depth??f.width)*scale)
        if(f.drop!=null){
          // Shorten the exposed portion as the ray travels into the ground.
          // The menu camera has less headroom than the overhead match view.
          const height=upright?1.793:2.208
          const axis=upright?'y':'z'
          mesh.scale[axis]=(f.width+f.drop/height)*scale*(preview?.4:1)
        }
      }
    },
    finish(){for(const {pool} of layers)pool.finish()}
  }
}

export async function arthurPools(scene,quality,preview=false){
  const base=parts()
  const [data,whirl,shield,trail,seal,swings,valiant]=await Promise.all([
    base,quality!=='eco'&&fetch('assets/arthur-whirl.json').then(r=>r.json()),
    texture('shield'),texture('trail'),excaliburPool(scene,quality,preview),
    loadSwings(scene,166,quality,loader).catch(console.warn),
    base.then(data=>loadValiant(scene,data.valiant,quality,loader)).catch(console.warn)
  ])
  const marks=effectPool(scene,data.mark,shield)
  const rush=effectPool(scene,data.charge,trail,add)
  const rims=effectPool(scene,data.halo,trail,add)
  const pools={marks,rush,rims,seal}
  if(swings)pools.swings=swings
  if(valiant)pools.valiant=valiant
  return {pools,data,shield,trail,whirl}
}

export async function arthurPreview(body,quality){
  const [{pools,data,shield,whirl},trail]=await Promise.all([arthurPools(body,quality,true),glowSheet('arthur-trail')])
  body.seal=pools.seal
  body.shields=orbit(body,data,shield,new T.CanvasTexture(trail),whirl)
  body.shields.position.y=1.1
  return pools
}

export async function arthurEffects(scene,game){
  const {pools:{marks,rush,rims,seal,swings,valiant},data,shield,trail,whirl}=await arthurPools(scene,game.settings.quality)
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
      const seen=!!u.hp&&!hidden.has(u)&&visible(u)
      if(seen&&!reduced){
        const strike=u.swingMotion?.valiant&&valiant||swings
        strike?.battle(u,t,time,displayPoint(u))
      }
      group.visible=seen&&u.whirlUntil>t
      if(!group.visible)continue
      const {x,y}=displayPoint(u)
      // Both tiers reach about 3.1 prefab units at the outer edge.
      const scale=shieldField.radius/3.1
      group.position.set(x,(whirl||data.lowOrbit).height*scale,y)
      group.scale.setScalar(scale)
      group.pose(Math.max(0,time-(u.whirlUntil-shieldField.duration)),reduced)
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
      }else if(f.arthur==='seal'){
        seal.draw(f.p.x,f.p.y,f.r,time-f.start,reduced)
      }
    }
    for(const pool of [marks,rush,rims,seal])pool.finish()
    swings?.finish()
    valiant?.finish()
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
      const scale=s*shieldField.radius/5
      ctx.scale(scale,scale*aspect)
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
