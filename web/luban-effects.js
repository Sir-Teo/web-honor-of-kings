import {supportScan,bombImpact,bombWarning} from './air-support.js'
import {airSupport} from './projectiles.js'
import {cannonPools,cannonFlight,cannonImpact,strafeLane,strafeFlash} from './shark-cannon.js'
import * as T from './lib/three.module.min.js'
import {bombFlight,rocketPoint} from './luban.js'
import {inSight} from './vision.js'

export async function lubanEffects(scene,game,camera){
  const loader=new T.TextureLoader()
  const [models,grenade,air,glow]=await Promise.all([
    fetch('assets/luban-projectiles.json').then(r=>r.json()),
    loader.loadAsync('assets/luban-grenade.png'),loader.loadAsync('assets/luban-air.png'),
    loader.loadAsync('assets/luban-glow.png')
  ])
  const cannon=await cannonPools(scene,models)
  function place(key,x,y,z,size,opacity,pitch,yaw=0){
    const mesh=cannon[key].take(opacity)
    mesh.position.set(x,y,z)
    mesh.rotation.set(pitch,yaw,0,'YXZ')
    mesh.scale.setScalar(size)
    return mesh
  }
  const pools={}
  const plane=new T.PlaneGeometry(1,1)
  const fades=Array.from({length:7},(_,i)=>new T.MeshBasicMaterial({
    map:glow,transparent:true,opacity:.85*(1-i/7),depthWrite:false,blending:T.AdditiveBlending
  }))
  for(const [kind,map] of Object.entries({grenade,air})){
    const data=models[kind],geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
    geometry.setIndex(data.index)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
    const meshes=[]
    function add(){
      const mesh=new T.Mesh(geometry,material)
      mesh.name=data.name
      mesh.castShadow=true
      mesh.visible=false
      mesh.scale.setScalar(kind==='grenade'?2.1:3)
      mesh.trail=fades.map(material=>{
        const light=new T.Mesh(plane,material)
        light.visible=false
        scene.add(light)
        return light
      })
      scene.add(mesh)
      meshes.push(mesh)
      return mesh
    }
    add()
    pools[kind]={meshes,add,used:0}
  }
  const down=new T.Vector3(0,-1,0),direction=new T.Vector3()
  return (visible,flight=game,reduced=false)=>{
    for(const pool of Object.values(pools))pool.used=0
    const team=game.player.team
    for(const r of flight.rockets){
      if(!visible(r)||r.u.team!==team&&!inSight(game,r,team))continue
      const scale=Math.min(1,.25+(flight.time-r.release)*10)
      const {x,y,height}=rocketPoint(r)
      cannonFlight(place,x,height,y,Math.atan2(r.dx,r.dy),scale,1)
    }
    for(const ship of game.airships){
      if(!visible(ship)||ship.team!==team&&!inSight(game,ship,team))continue
      const left=ship.until-game.time
      supportScan(place,ship.x,ship.y,Math.atan2(ship.dx,ship.dy),ship.range,airSupport.duration-left,Math.min(1,left*4),ship.team!==team,reduced)
    }
    for(const f of game.fx){
      if(f.ordnance&&visible(f.p)&&inSight(game,f.p,team)){
        const draw=f.kind==='seal'?bombWarning:bombImpact
        draw(place,f.p.x,f.p.y,f.r,(game.time-f.start)/f.duration)
      }
      if((f.kind==='strafeLane'||f.strafe)&&visible(f.p)&&inSight(game,f.p,team)){
        const dx=f.end.x-f.p.x,dz=f.end.y-f.p.y,length=Math.hypot(dx,dz)
        const yaw=Math.atan2(dx,dz),left=f.duration-(game.time-f.start)
        if(f.strafe){
          const {x,y,height}=f.strafe
          if(left>.06&&inSight(game,f.strafe,team))strafeFlash(place,x,height,y,yaw,2.8,(left-.06)/.12)
        }else strafeLane(place,f.p.x,f.p.y,yaw,length,f.r,.82*Math.min(1,left*7))
      }
      if(f.cannon&&visible(f.p)&&inSight(game,f.p,team)){
        cannonImpact(place,f.p.x,f.p.y,f.r,(game.time-f.start)/f.duration)
      }
    }
    for(const pool of Object.values(cannon))pool.finish()
    for(const b of game.bombs){
      if(game.time<b.release)continue
      const p=bombFlight(b,game.time)
      if(!visible(p)||b.u.team!==game.player.team&&!inSight(game,p,game.player.team))continue
      const pool=pools[b.kind],mesh=pool.meshes[pool.used++]||pool.add()
      mesh.visible=true
      mesh.position.set(p.x,p.z,p.y)
      // Sample the same arc at fixed time offsets, independent of frame rate.
      mesh.trail.forEach((light,i)=>{
        const t=game.time-(i+1)*.013,q=bombFlight(b,t)
        light.visible=t>=b.release&&(b.u.team===game.player.team||inSight(game,q,game.player.team))
        light.position.set(q.x,q.z,q.y)
        light.quaternion.copy(camera.quaternion)
        light.scale.setScalar(2.2-i*.2)
      })
      if(b.kind==='grenade'){
        mesh.rotation.set(-Math.PI/2+p.f*2*Math.PI,Math.atan2(b.dx,b.dy),p.f*1.8,'YXZ')
      }else{
        // The fins are at positive local Y. Align the nose to the flight tangent.
        direction.set(p.dx,p.dz,p.dy).normalize()
        mesh.quaternion.setFromUnitVectors(down,direction)
      }
    }
    for(const pool of Object.values(pools)){
      for(let i=pool.used;i<pool.meshes.length;i++){
        const mesh=pool.meshes[i]
        if(!mesh.visible)continue
        mesh.visible=false
        for(const light of mesh.trail)light.visible=false
      }
    }
  }
}
