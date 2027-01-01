import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {inSight,visibleDouble} from './vision.js'
import {vaultParticles} from './vault-particles.js'
import {sweepEnd} from './dash-sweep.js'
import {loadSwings} from './weapon-swings.js'

const ground=new T.Plane(new T.Vector3(0,1,0),0)

// Both the draft and the battlefield run the same emitter clock. The
// prefab's -90° X rotation sends local Z up and local Y backwards.
function impact(data,pools,age,x,z,size,yaw,reduced){
  const {scale}=data
  const height=data.floor.offset[1]
  function emit(name,frame,px,py,pz,spin=0){
    const mesh=pools[name].take(frame.alpha)
    mesh.material.color.setRGB(...frame.rgb.map(v=>v/255),T.SRGBColorSpace)
    mesh.position.set(x+px*size,py*size,z+pz*size)
    mesh.rotation.set(-Math.PI/2,yaw+spin,0,'YXZ')
    mesh.scale.set(frame.width*size,frame.height*size,(frame.depth??frame.width)*size)
    return mesh
  }
  const staff=particleFrame(data.staff,age-data.staff.delay)
  if(staff){
    const [dx,dy,dz]=reduced?data.frames.at(-1):sample(data,age)
    const reach=-dy*scale
    const mesh=emit('staff',staff,dx+Math.sin(yaw)*reach,(height+dz)*scale,Math.cos(yaw)*reach)
    // The transparent hero preview has no depth-writing floor.
    mesh.clipGround=true
    mesh.material.clippingPlanes??=[ground]
  }
  const floor=particleFrame(data.floor,age-data.floor.delay)
  if(floor&&floor.rgb.some(v=>v))emit('floor',floor,0,height*scale,0)
  if(reduced)return
  const wave=particleFrame(data.wave,age-data.wave.delay)
  if(wave){
    const [dx,dy,dz]=data.wave.offset
    for(let i=0;i<data.wave.count;i++){
      const mesh=emit('wave',wave,dx*scale,(height+dz)*scale,-dy*scale,i*Math.PI)
      mesh.material.opacity*=.5
    }
  }
  const blast=particleFrame(data.blast,age-data.blast.delay)
  if(blast){
    // Five sparks in the authored cone. A fixed spread keeps replays
    // stable even if a frame is skipped between emission and impact.
    const {count,radius,angle,sizeRatio}=data.blast
    for(let i=0;i<count;i++){
      const spin=2*Math.PI*i/count
      const mesh=emit('blast',blast,radius*Math.sin(yaw+spin),height*scale,
        radius*Math.cos(yaw+spin),spin)
      mesh.rotateX(angle*Math.PI/180)
      mesh.scale.multiplyScalar(1+(sizeRatio-1)*i/(count-1))
    }
  }
}

export async function wukongPools(scene,quality){
  const textures=new Map(),images=new T.TextureLoader()
  const loader={loadAsync(file){
    if(!textures.has(file))textures.set(file,images.loadAsync(file))
    return textures.get(file)
  }}
  const params=fetch('assets/wukong.json').then(r=>r.json())
  const [swings,data,vault,staff,trail,spin,power,floor,wave,blast]=await Promise.all([
    loadSwings(scene,167,quality,loader).catch(console.warn),
    params,params.then(data=>vaultParticles(scene,data,loader)),
    ...['cudgel','arthur-trail','slam-vortex','cudgel-glow',
      'cudgel-floor','cudgel-wave','cudgel-ray'].map(k=>loader.loadAsync('assets/'+k+'.png'))
  ])
  // The length of the crossed planes follows U. Spread the bright center
  // over the grip so it remains visible outside the solid staff.
  power.center.set(.5,.5)
  power.rotation=Math.PI/2
  power.repeat.x=.32
  const pools=swings?{swings,vault}:{vault}
  const plane=new T.PlaneGeometry()
  data.floor={name:'dimian_baoguang',position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  for(const [name,map] of Object.entries({power,staff,guard:trail,block:trail,blast,wave,floor,swing:spin})){
    pools[name]=effectPool(scene,data[name],map,name==='staff'?{}:{blending:T.AdditiveBlending})
  }
  pools.staff.impact=(...args)=>impact(data.slam,pools,...args)
  const {position,rotation,scale}=data.power.mount
  const mount=new T.Matrix4().compose(new T.Vector3(...position),new T.Quaternion(...rotation),new T.Vector3(...scale).multiply(new T.Vector3(1.9,1,1.9)))
  const ends=[mount,new T.Matrix4().makeRotationY(Math.PI).multiply(mount)]
  const local=new T.Matrix4()
  pools.power.attach=(weapon,time)=>{
    if(!weapon)return
    weapon.updateWorldMatrix(true,false)
    local.copy(scene.matrixWorld).invert().multiply(weapon.matrixWorld)
    for(const end of ends){
      const mesh=pools.power.take(.88+.12*Math.sin(9*time))
      if(!scene.isScene)mesh.material.alphaMap=power
      mesh.matrixAutoUpdate=false
      mesh.matrix.multiplyMatrices(local,end)
      mesh.matrixWorldNeedsUpdate=true
    }
  }
  return pools
}

export async function wukongEffects(scene,game,camera){
  const pools=await wukongPools(scene,game.settings?.quality)
  function place(name,p,y,yaw,size,height,opacity){
    const mesh=pools[name].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    mesh.scale.set(size,size,height)
    return mesh
  }
  return (hidden,visible,models,reduced,displayPoint=u=>u,now=game.time)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==167||!u.hp)continue
      const d=u.double
      if(d&&visibleDouble(game,u,game.player.team)&&visible(d)){
        const strike=d.execute?pools.vault.execute:pools.vault.impact
        strike(now-d.start,d.x,.08,d.y,Math.atan2(d.v.x,d.v.y),1.25,camera,reduced)
      }
      if(hidden.has(u)||!visible(u))continue
      if(!reduced)pools.swings?.battle(u,t,now,displayPoint(u))
      if(u.empowered>t)pools.power.attach(models.get(u)?.staff,t)
      if(u.shroud>t){
        const left=u.shroud-t
        place('guard',displayPoint(u),.18,4*t,3.8,3.4,Math.min(1,left*5))
      }
    }
    for(const f of game.fx){
      if(!f.monkey||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const age=t-f.start,a=age/f.duration,fade=Math.min(1,(1-a)*3)
      if(a<0||a>=1)continue
      if(f.monkey==='slam'){
        const yaw=Math.atan2(f.end.x-f.p.x,f.end.y-f.p.y)
        pools.staff.impact(age,f.end.x,f.end.y,1,yaw,reduced)
      }else if(f.monkey==='block'){
        place('block',f.p,.12,age*7,.5+.45*a,1.6,fade)
      }else{
        const end=sweepEnd(f,displayPoint)
        if(f.monkey==='vault'){
          pools.vault.smokeTrail(now-f.start,f.p,end,camera,reduced)
        }else if(!reduced&&(f.empowered||!pools.swings)){
          const yaw=-Math.atan2(end.y-f.p.y,end.x-f.p.x)
          place('swing',f.p,1.1,yaw+a*3,10*f.r,1,fade)
        }
      }
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
