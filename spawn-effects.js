import * as T from './lib/three.module.min.js'
import {colorMask,effectPool,sample} from './effect-pool.js'
import {particleAngle,particleFrame} from './particle-frame.js'
import {inSight} from './vision.js'

const unit=1/1.11
const options={blending:T.AdditiveBlending,forceSinglePass:true}
function quad(name,beam){
  // The stretched ray runs left to right in the atlas, bottom to top in world space.
  return {name,position:[-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],index:[0,1,2,0,2,3],
    uv:beam?[0,0,0,1,1,1,1,0]:[0,0,1,0,1,1,0,1]}
}

// One repeatable burst per slot and life. Seeking a recording or reusing a
// pooled mesh must not re-roll particles or consume any combat randomness.
export function spawnBurst(layer,slot,at){
  let seed=Math.imul(slot+1,0x9e3779b1)^Math.imul(Math.round(at*1000),0x85ebca6b)^layer.count
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  const vary=([a,b])=>a+(b-a)*random()
  const slope=Math.tan(layer.coneAngle*Math.PI/180)
  return Array.from({length:layer.count},()=>{
    const z=layer.coneLength*random(),theta=random()*2*Math.PI
    const r=(layer.radius+slope*z)*Math.sqrt(1-random()*(1-(1-layer.thickness)**2))
    const [width,height=width,depth=width]=layer.sizes.map(vary)
    return {x:r*Math.cos(theta),y:r*Math.sin(theta),z,width,height,depth,angle:vary(layer.rotation)}
  })
}

function billboard(pool,layer,p,age,camera,reduced){
  const elapsed=age-layer.delay,f=particleFrame(layer,elapsed)
  if(!f)return
  const [r,g,b,a]=layer.tint
  const mesh=pool.take(f.alpha*a*(reduced?.45:1))
  mesh.material.color.setRGB(r*f.rgb[0]/255,g*f.rgb[1]/255,b*f.rgb[2]/255,T.SRGBColorSpace)
  const w=f.width*unit
  if(layer.stretch){
    const h=w*layer.stretch
    mesh.position.set(p.x,(layer.height+layer.speed*elapsed)*unit+h/2,p.y)
    mesh.scale.set(w,h,1)
    mesh.rotation.y=camera.isPerspectiveCamera?Math.atan2(camera.position.x-p.x,camera.position.z-p.y):0
  }else{
    const height=layer.height+(layer.speed||0)*elapsed+.5*(layer.gravity||0)*elapsed*elapsed
    mesh.position.set(p.x,height*unit,p.y)
    mesh.scale.set(w,w,1)
    mesh.rotation.x=-Math.PI/2
  }
}

function spiralPool(scene,data,trail,mask){
  const {glow,tint,layers,clip}=data
  mask.colorSpace=T.SRGBColorSpace
  mask.wrapS=mask.wrapT=T.RepeatWrapping
  mask.repeat.fromArray(glow.repeat)
  mask.offset.fromArray(glow.offset)
  const pool=effectPool(scene,data.spiral,trail,{...options,alphaMap:mask},Math.max(...layers.map(l=>l.count)))
  const instance=new T.Object3D()
  const bursts=[]
  function draw(u,slot,age,time){
    const p=u.spawn
    let burst=bursts[slot]
    if(burst?.at!==u.spawnedAt){
      burst=bursts[slot]={at:u.spawnedAt,groups:layers.map(l=>spawnBurst(l,slot,u.spawnedAt))}
    }
    const scroll=sample(clip,age)
    for(const [i,layer] of layers.entries()){
      const elapsed=age-layer.delay,f=particleFrame(layer,elapsed)
      if(!f)continue
      const mesh=pool.take(f.alpha*tint[3]),mat=mesh.material
      if(mat.map===trail){
        mat.map=trail.clone()
        mat.alphaMap=mask.clone()
        colorMask(mesh,glow.distort,glow.gain)
      }
      mat.color.setRGB(tint[0],tint[1],tint[2],T.SRGBColorSpace)
      mat.map.offset.x=scroll[i]
      // _Time.x is shared across the scene. Each animator starts at birth.
      mat.alphaMap.offset.x=glow.offset[0]+(time*glow.scroll)%1
      const [x,y,z]=layer.position,[qx,qy,qz,qw]=layer.quaternion
      mesh.position.set(p.x+x*unit,y*unit,p.y-z*unit)
      mesh.quaternion.set(-qx,-qy,qz,qw).normalize()
      mesh.scale.set(unit,unit,-unit)
      const lift=layer.lift?particleAngle(layer,elapsed,layer.lift):0
      const angle=particleAngle(layer,elapsed)
      mesh.count=layer.count
      for(const [j,b] of burst.groups[i].entries()){
        instance.position.set(b.x,b.y,b.z+lift)
        instance.rotation.z=b.angle+angle
        instance.scale.set(b.width*f.width,b.height*f.height,b.depth*(f.depth??f.width))
        instance.updateMatrix()
        mesh.setMatrixAt(j,instance.matrix)
      }
      mesh.instanceMatrix.needsUpdate=true
    }
  }
  return {draw,finish:pool.finish}
}

export async function spawnEffects(scene,game,camera){
  const loader=new T.TextureLoader(),low=game.settings.quality==='eco'
  const load=name=>loader.loadAsync('assets/spawn-'+name+'.png')
  const tracks=fetch('assets/spawn.json').then(r=>r.json())
  const mistMap=tracks.then(data=>loader.loadAsync('assets/'+data.revival.floor.texture+'.png'))
  const dropMap=tracks.then(data=>loader.loadAsync('assets/'+data.revival.fall.texture+'.png'))
  const [data,mist,light,beam,flash,trail,mask]=await Promise.all([
    tracks,mistMap,dropMap,load('beam'),load('flash'),
    !low&&load('trail'),!low&&load('glow')
  ])
  const {floor,wave,fall}=data.revival
  const ground=effectPool(scene,quad(floor.name),mist,options)
  const drops=effectPool(scene,quad(fall.name),light,options)
  const pillars=effectPool(scene,quad(data.pillar.name,true),beam,options)
  const flashes=effectPool(scene,quad(data.flash.name,false),flash,options)
  const ribbons=!low&&spiralPool(scene,data,trail,mask)
  const end=Math.max(...[data.pillar,data.flash,...data.layers].map(l=>l.delay+l.life))
  const reviveEnd=Math.max(floor.delay+floor.life,wave.delay+wave.life,fall.delay+(fall.count-1)*fall.interval+fall.life)
  return (hidden,visible,reduced,time=game.time)=>{
    for(const [slot,u] of game.heroes.entries()){
      const age=time-u.spawnedAt,p=u.spawn
      if(!u.hp||!(age>=0&&age<(u.spawnedAt>0?reviveEnd:end))||hidden.has(u)||!visible(p))continue
      if(u.team!==game.player.team&&!inSight(game,p,game.player.team))continue
      if(u.spawnedAt>0){
        // A fountain revive has its own action. Reduced motion keeps a
        // stationary patch of light in place of the falling pulses.
        if(!low||reduced)billboard(ground,floor,p,age,camera,reduced)
        if(!reduced){
          billboard(ground,wave,p,age,camera,false)
          for(let i=0;i<fall.count;i++)billboard(drops,fall,p,age-i*fall.interval,camera,false)
        }
        continue
      }
      billboard(pillars,data.pillar,p,age,camera,reduced)
      if(reduced)continue
      billboard(flashes,data.flash,p,age,camera,false)
      if(ribbons)ribbons.draw(u,slot,age,time)
    }
    ground.finish()
    drops.finish()
    pillars.finish()
    flashes.finish()
    if(ribbons)ribbons.finish()
  }
}
