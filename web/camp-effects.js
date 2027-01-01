import * as T from './lib/three.module.min.js'
import {effectPool,impactSprites,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {campSwipes as art} from './assets/camp-swipes.js'
import {inSight} from './vision.js'

const up=new T.Vector3(0,1,0)

export function campPools(scene,camera,maps){
  const blade=art.blade
  const blades=maps.blade&&effectPool(scene,blade.mesh,maps.blade,{blending:T.AdditiveBlending})
  const sprites={}
  for(const key of ['streak','ring','star']){
    if(maps[key])sprites[key]=impactSprites(scene,'camp-'+key,maps[key],true)
  }
  const velocity=new T.Vector3()
  function edge(f,age){
    if(!blades||age*blade.rate>=blade.frames.length-1)return
    const [offset,r,g,b,opacity]=sample(blade,age)
    if(opacity<=0)return
    const mesh=blades.take(opacity),m=mesh.material
    // Independent UV clocks on the two sides of the river.
    if(m.map===maps.blade){
      m.map=m.map.clone()
      m.map.repeat.set(blade.uv[0],blade.uv[1])
      m.map.needsUpdate=true
    }
    m.map.offset.set(offset,blade.uv[2])
    m.color.setRGB(r,g,b,T.SRGBColorSpace).multiplyScalar(blade.gain)
    const [x,y,z]=blade.pos,[qx,qy,qz,qw]=blade.rotation
    mesh.position.set(f.p.x-x*f.dy+z*f.dx,y,f.p.y+x*f.dx+z*f.dy)
    mesh.quaternion.set(qx,-qy,-qz,qw).normalize()
    mesh.rotateOnWorldAxis(up,Math.atan2(f.dx,f.dy))
    mesh.scale.fromArray(blade.scale)
    mesh.scale.x*=-1
  }
  function particle(key,f,age){
    const pool=sprites[key]
    if(!pool)return
    const layer=art[key],elapsed=age-layer.delay,frame=particleFrame(layer,elapsed)
    if(!frame)return
    // The high-tier star burst has 30 coincident, stationary particles.
    // Use a single sprite to avoid an opaque white spot on the target.
    const sprite=pool.take(),m=sprite.material
    const p=layer.anchor==='self'?f.p:f.end
    const [x,y,z]=layer.pos
    sprite.position.set(p.x-x*f.dy+z*f.dx,y,p.y+x*f.dx+z*f.dy)
    const [r,g,b,a]=layer.tint,[red,green,blue]=frame.rgb
    m.color.setRGB(r*red,g*green,b*blue).multiplyScalar(layer.gain/255)
    m.opacity=frame.alpha*a
    m.depthTest=layer.depthTest
    if(!scene.isScene)m.alphaMap=m.map
    if(layer.stretch){
      // Stretch along the emitter's projected velocity, including camera tilt.
      const [qx,qy,qz,qw]=layer.rotation
      velocity.set(0,0,1).applyQuaternion(sprite.quaternion.set(qx,-qy,-qz,qw).normalize())
        .applyAxisAngle(up,Math.atan2(f.dx,f.dy))
      sprite.position.addScaledVector(velocity,elapsed*layer.speed)
      velocity.transformDirection(camera.matrixWorldInverse)
      m.rotation=Math.atan2(velocity.y,velocity.x)-elapsed*layer.spin
      sprite.scale.set(frame.height*layer.stretch,frame.width,1)
    }else sprite.scale.set(frame.width,frame.height,1)
  }
  return function draw(game,visible,reduced,hidden){
    for(const f of game.fx){
      if(f.kind!=='campSwipe'||!visible(f.p)||hidden.has(f.owner)||!inSight(game,f.p,game.player.team))continue
      const age=(game.time-f.start)/f.scale
      if(age<0||age>=f.duration/f.scale)continue
      if(f.buff==='spiketail'){
        if(!reduced)edge(f,age)
        continue
      }
      if(!reduced)particle('streak',f,age)
      if(!f.target||f.target.life!==f.life||hidden.has(f.target)||!inSight(game,f.end,game.player.team))continue
      particle('ring',f,age)
      if(!reduced)particle('star',f,age)
    }
    blades?.finish()
    for(const pool of Object.values(sprites))pool.finish()
  }
}

export async function campEffects(scene,game,camera){
  const maps={},loader=new T.TextureLoader()
  await Promise.all(Object.keys(art).map(async key=>{
    if(key==='star'&&game.settings.quality==='eco')return
    try{maps[key]=await loader.loadAsync('assets/camp-swipe-'+key+'.png')}
    catch(error){console.warn(error)}
  }))
  const draw=campPools(scene,camera,maps)
  return (visible,reduced,hidden)=>draw(game,visible,reduced,hidden)
}
