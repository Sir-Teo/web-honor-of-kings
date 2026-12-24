import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'
import {warningClips} from './assets/wuyan-warning.js'
import {warningLayers} from './wuyan-warning.js'
import {particleFrame} from './particle-frame.js'
import {loadSwings} from './weapon-swings.js'
import {shockAndAwe,hurricaneHammer,spinAngle} from './wuyan.js'

function tint(material,frame,layer){
  const [r,g,b]=frame.rgb,[x,y,z,a]=layer.tint
  material.color.setRGB(r*x,g*y,b*z).multiplyScalar(layer.gain/255)
  material.opacity=frame.alpha*a
}

function dashTrail(scene,data,map){
  const pool=effectPool(scene,data,map,{blending:T.AdditiveBlending,alphaMap:scene.isScene?null:map})
  const layer=data.layer,rotation=new T.Quaternion().fromArray(layer.rotation).normalize()
  // Stretch the single APK burst to the dash clock during Hurricane Hammer.
  pool.draw=(progress,x,y,z,yaw,scale=1)=>{
    const frame=particleFrame(layer,Math.max(0,progress)*layer.life)
    if(!frame)return
    const m=pool.take(frame.alpha)
    m.position.set(x,y,z)
    m.rotation.set(0,yaw,0)
    m.quaternion.multiply(rotation)
    m.scale.setScalar(frame.width*scale)
    tint(m.material,frame,layer)
  }
  return pool
}

// The moving hammer has two children in the APK effect. Keep both on the
// weapon itself, including when two Wuyans cast from opposite teams.
function hammerCharge(scene,data,streak,halo){
  const {chuizi,glow_1:light}=data
  const center=new T.Vector3(...data.center)
  const glowOffset=new T.Vector3(...light.position).sub(new T.Vector3(...chuizi.position)).add(center)
  halo.colorSpace=T.SRGBColorSpace
  const shells=effectPool(scene,data,streak,{blending:T.AdditiveBlending})
  const lights=new Map()
  function attach(weapon,age,reduced){
    if(!weapon||age<0||age>=shockAndAwe.delay)return
    const time=reduced?.15:age
    const shell=particleFrame(chuizi,time-chuizi.delay)
    if(!shell)return
    const mesh=shells.take(shell.alpha)
    if(!lights.has(mesh)){
      const glow=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
      glow.name='glow_1'
      glow.position.copy(glowOffset)
      lights.set(mesh,glow)
      mesh.position.copy(center)
      mesh.quaternion.fromArray(chuizi.rotation)
      if(!scene.isScene)mesh.material.alphaMap=streak
    }
    const glow=lights.get(mesh)
    if(mesh.parent!==weapon)weapon.add(mesh,glow)
    mesh.scale.fromArray(chuizi.scale).multiplyScalar(shell.width)
    tint(mesh.material,shell,chuizi)
    const frame=particleFrame(light,time-light.delay)
    glow.visible=!!frame
    if(frame){
      glow.scale.set(frame.width*light.scale[0],frame.height*light.scale[1],1)
      tint(glow.material,frame,light)
    }
  }
  return {attach,finish(){
    shells.finish()
    for(const [mesh,glow] of lights)if(!mesh.visible)glow.visible=false
  }}
}

export async function wuyanPools(scene,quality){
  const loader=new T.TextureLoader()
  const [swings,data,trail,charge,glow,halo,ally,enemy]=await Promise.all([
    loadSwings(scene,117,quality,loader).catch(console.warn),
    fetch('assets/wuyan.json').then(r=>r.json()),
    ...['arthur-trail','arthur-charge','ember','level-glow_shan'].map(k=>loader.loadAsync('assets/'+k+'.png')),
    ...[warningClips.ally,warningClips.enemy].map(clip=>loader.loadAsync('assets/'+clip.file))
  ])
  const pools={
    dash:dashTrail(scene,data.dash,charge),
    hammerCharge:hammerCharge(scene,data.charge,charge,halo),
    rim:effectPool(scene,data.rim,ally),
    enemyRim:effectPool(scene,{...data.rim,name:data.rim.name+'_E'},enemy)
  }
  if(swings)pools.swings=swings
  for(const [key,map] of Object.entries({warning:trail,shock:trail,ground:glow,sweep:trail,head:charge})){
    pools[key]=effectPool(scene,data[key],map,{blending:T.AdditiveBlending})
  }
  return pools
}

// Spell3's hammer passes forward once every twelve frames at 30 fps.
export function spinLayers(place,phase,alpha){
  place('ground',.12,3.96,.42*alpha,phase)
  place('sweep',.32,4.95,.8*alpha,phase)
  place('head',1.1,8,.85*alpha,phase+Math.PI/2)
}

export async function wuyanEffects(scene,game,camera,canvas=false){
  const pools=await wuyanPools(scene,game.settings?.quality)
  // Canvas caches the body separately from translucent skill effects.
  // Follow the animated bone in the effect scene without baking its glow
  // into the next cached pose.
  const mounts=new Map()
  function mount(weapon){
    if(!canvas||!weapon)return weapon
    if(!mounts.has(weapon)){
      const holder=new T.Group()
      holder.name=weapon.name
      holder.matrixAutoUpdate=false
      scene.add(holder)
      mounts.set(weapon,holder)
    }
    const holder=mounts.get(weapon)
    weapon.updateWorldMatrix(true,false)
    holder.matrix.copy(weapon.matrixWorld)
    holder.matrixWorldNeedsUpdate=true
    return holder
  }
  function place(p,key,y,size,opacity,yaw=0,pitch=-Math.PI/2){
    const mesh=pools[key].take(opacity)
    mesh.position.set(p.x,y,p.y)
    mesh.rotation.set(pitch,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  return (hidden,visible,reduced,models,displayPoint=u=>u,clock=game.time)=>{
    const t=game.time
    for(const u of game.heroes){
      if(u.hero.id!==117||!u.hp)continue
      const {hammerDash:dash,quake,hurricane:spin}=u
      if(quake&&visible(quake.center)&&inSight(game,quake.center,game.player.team))
        warningLayers(place.bind(null,quake.center),u.team!==game.player.team,t-quake.start)
      if(hidden.has(u)||!visible(u))continue
      if(!reduced)pools.swings?.battle(u,t,clock,displayPoint(u))
      if(quake)pools.hammerCharge.attach(mount(models.get(u)?.hammer),clock-quake.start,reduced)
      if(dash){
        const p=displayPoint(u)
        pools.dash.draw(1-(dash.end-clock)/dash.duration,p.x,1.1,p.y,Math.atan2(dash.dir.x,dash.dir.y))
      }
      if(spin){
        const phase=Math.atan2(spin.face.x,spin.face.y)+(reduced?0:spinAngle(clock-spin.start))
        const center=displayPoint(u)
        spinLayers((key,y,size,alpha,yaw)=>place(center,key,y,size*hurricaneHammer.reach/5,alpha,yaw),phase,1)
      }
    }
    for(const f of game.fx){
      if(f.kind!=='hammer'||f.mech||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const a=(t-f.start)/f.duration
      place(f.p,'shock',.22,2*f.r*(reduced?1:.2+.8*Math.sqrt(a)),1-a)
    }
    for(const pool of Object.values(pools))pool.finish()
  }
}
