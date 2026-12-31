import {effectPool} from './effect-pool.js'
import * as T from './lib/three.module.min.js'
import {inSight} from './vision.js'
import {formationLayers} from './garuda-formation.js'
import {barrageLayers} from './garuda-flight.js'
import {readyTime,volleyTime,forwardArrow} from './garuda-motion.js'

function geometry(data){
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  mesh.setIndex(data.index)
  return mesh
}

export async function judgmentPools(scene,data,quality,map,teams=new Set(['ally'])){
  const loader=new T.TextureLoader(),pools={}
  const load=async key=>{
    const map=await loader.loadAsync('assets/garuda-'+key+'.png')
    pools[key]=effectPool(scene,data[key],map,{blending:T.AdditiveBlending,color:0xffcb60})
  }
  const [barrage,formation]=await Promise.all([
    barrageLayers(scene,data.barrage,quality==='eco'),
    formationLayers(scene,data,map||loader.loadAsync('assets/feathers.png'),quality==='eco',teams),
    load('pinwheel'),load('scatter')
  ])
  pools.barrage=barrage
  pools.formation=formation
  return pools
}

// The feather spiral faces along the volley. The release expands on the ground.
export function judgment(place,t,scatter,radius,reduced=false){
  if(scatter){
    if(t<0||t>=.6)return
    const a=t/.6,spread=reduced?1:1-(1-a)**3
    place('scatter',.15,radius*(.18+.82*spread)/.335,1-a,-Math.PI/2,0)
  }else if(t>=readyTime&&t<volleyTime){
    const k=Math.min(1,(t-readyTime)*4,(volleyTime-t)*5)
    const wheel=place('pinwheel',1.75,radius*(reduced?1:.7+.3*k),.78*k,0,0)
    if(!reduced)wheel.rotateZ(-t*2.8)
  }
}

export async function garudaEffects(scene,game,camera){
  const [data,map]=await Promise.all([
    fetch('assets/feathers.json').then(r=>r.json()),
    new T.TextureLoader().loadAsync('assets/feathers.png')
  ])
  const casters=game.heroes.filter(u=>u.hero.id===110)
  const teams=new Set(casters.map(u=>u.team===game.player.team?'ally':'enemy'))
  const layers=await judgmentPools(scene,data,game.settings?.quality,map,teams)
  const sight=p=>inSight(game,p,game.player.team)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  material.color.setRGB(1.65,2.25,1.15)
  const dart=geometry(data.dart)
  // The instanced mesh is only used for piercing basic attacks.
  function batch(capacity){
    const mesh=new T.InstancedMesh(dart,material,capacity)
    mesh.name=data.dart.name
    mesh.frustumCulled=false
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  let arrows=batch(8)
  const transform=new T.Object3D()
  function place(x,height,z,pitch,yaw,width,length){
    transform.position.set(x,height,z)
    transform.rotation.set(pitch,yaw,0,'YXZ')
    transform.scale.set(width,width,length)
    transform.updateMatrix()
    arrows.setMatrixAt(arrows.count++,transform.matrix)
  }
  function drawAt(p,yaw){
    return (key,y,size,opacity,pitch)=>{
      const mesh=layers[key].take(opacity)
      mesh.position.set(p.x,y,p.y)
      mesh.scale.setScalar(size)
      // Tilt the field spiral towards the ground so side shots never turn it edge-on.
      mesh.rotation.set(key==='pinwheel'?-1.16:pitch,yaw,0,'YXZ')
      return mesh
    }
  }
  return (hidden,visible,reduced,displayPoint=u=>u,flight)=>{
    const t=game.time,team=game.player.team
    let required=flight.feathers.length
    if(required>arrows.instanceMatrix.count){
      required=0
      for(const p of flight.feathers)if(p.flight)required++
    }
    if(required>arrows.instanceMatrix.count){
      scene.remove(arrows)
      arrows.dispose()
      arrows=batch(required*2)
    }
    arrows.count=0
    for(const p of flight.feathers){
      const yaw=Math.atan2(p.v.x,p.v.y),f=p.flight
      if(f)place(f.x,f.height,f.y,Math.atan2(f.drop,Math.hypot(1,f.lateral)),yaw-Math.atan(f.lateral),1.2,1.55)
      else{
        const {x,y,v}=p
        layers.barrage.head(x,1.5,y,v.x,v.y,flight.time-p.release,p.scatter)
        if(!p.scatter&&!reduced)layers.barrage.tail(x,1.5,y,v.x,v.y,forwardArrow.distance-p.left,0,1,sight)
      }
    }
    for(const f of game.fx){
      if(f.kind==='barrageEnd'){
        if(reduced||!visible(f.p)||!sight(f.p))continue
        const age=flight.time-f.start
        if(f.contact)layers.barrage.impact(f.p,age,camera,f.start)
        if(!f.scatterShot){
          const dx=f.p.x-f.end.x,dz=f.p.y-f.end.y,length=Math.hypot(dx,dz)
          if(length>0)layers.barrage.tail(f.p.x,1.5,f.p.y,dx/length,dz/length,length,age,1,sight)
        }
        continue
      }
      if(f.scatter&&visible(f.p)&&inSight(game,f.p,team))judgment(drawAt(f.p,0),t-f.start,true,f.r,reduced)
      if((f.kind!=='formation'&&!f.blessing)||!visible(f.p)||!sight(f.p))continue
      const age=flight.time-f.start
      if(f.blessing)layers.formation.burst(f.p.x,f.p.y,age,f.r)
      else layers.formation.draw(f.p.x,f.p.y,age,f.r,(f.team??casters[0]?.team)!==team,reduced)
    }
    arrows.visible=arrows.count>0
    if(arrows.visible)arrows.instanceMatrix.needsUpdate=true
    for(const hero of casters){
      const shown=hero.hp&&!hidden.has(hero)&&visible(hero)
      const volley=hero.volley
      if(volley&&shown){
        const yaw=Math.atan2(volley.direction.x,volley.direction.y)
        judgment(drawAt(displayPoint(hero),yaw),flight.time-volley.start,false,2.14,reduced)
      }
      if(!shown||!(hero.wingSpeed>t&&hero.shield>0))continue
      const {x,y}=displayPoint(hero)
      layers.formation.shield(x,y,3-(hero.wingSpeed-t))
    }
    layers.pinwheel.finish()
    layers.scatter.finish()
    layers.barrage.finish()
    layers.formation.finish()
  }
}
