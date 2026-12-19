import * as T from './lib/three.module.min.js'
import {inSight} from './vision.js'
import {formationInterval} from './garuda.js'

function geometry(data){
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  mesh.setIndex(data.index)
  return mesh
}

export async function garudaEffects(scene,game){
  const [data,map]=await Promise.all([
    fetch('assets/feathers.json').then(r=>r.json()),
    new T.TextureLoader().loadAsync('assets/feathers.png')
  ])
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  material.color.setRGB(1.65,2.25,1.15)
  const dart=geometry(data.dart)
  // Reserve a full radial recast plus the regular attacks and formation.
  // Grow if the simulation ever has more simultaneous arrows.
  function batch(capacity){
    const mesh=new T.InstancedMesh(dart,material,capacity)
    mesh.name=data.dart.name
    mesh.frustumCulled=false
    mesh.count=0
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return mesh
  }
  let arrows=batch(128)
  const blades=new T.Mesh(geometry(data.blades),material)
  blades.name=data.blades.name
  blades.visible=false
  scene.add(blades)
  const hero=game.heroes.find(u=>u.hero.id===110)
  const transform=new T.Object3D()
  function place(x,height,z,pitch,yaw,width,length){
    transform.position.set(x,height,z)
    transform.rotation.set(pitch,yaw,0,'YXZ')
    transform.scale.set(width,width,length)
    transform.updateMatrix()
    arrows.setMatrixAt(arrows.count++,transform.matrix)
  }
  return (hidden,visible)=>{
    const t=game.time,team=game.player.team
    const required=game.feathers.length+game.fx.reduce((n,f)=>n+(f.kind==='formation'?10:0),0)
    if(required>arrows.instanceMatrix.count){
      scene.remove(arrows)
      arrows.dispose()
      arrows=batch(required*2)
    }
    arrows.count=0
    for(const p of game.feathers){
      if(t<p.release||!visible(p)||!inSight(game,p,team))continue
      const yaw=Math.atan2(p.v.x,p.v.y)
      const f=p.left/11,side=(p.side||0)*f
      const height=p.height?1.2+(p.height-1.2)*f:1.5
      place(p.x+side*p.v.y,height,p.y-side*p.v.x,p.height?.08:0,yaw,p.seen?1.2:.72,p.seen?1.55:1.06)
    }
    for(const f of game.fx){
      if(f.kind!=='formation'||!visible(f.p)||!inSight(game,f.p,team))continue
      const cycle=(t-f.start)/formationInterval
      for(let k=0;k<10;k++){
        const phase=cycle+k*.035,angle=k*2.4+Math.floor(phase)
        const r=f.r*Math.sqrt(k/10),fall=phase%1
        const height=6*(1-fall*fall)
        place(f.p.x+r*Math.cos(angle),height,f.p.y+r*Math.sin(angle),Math.PI/2,angle,.75,.96)
      }
    }
    arrows.visible=arrows.count>0
    if(arrows.visible)arrows.instanceMatrix.needsUpdate=true
    blades.visible=hero.wingSpeed>t&&hero.shield>0&&!hidden.has(hero)&&visible(hero)
    if(blades.visible){
      const elapsed=3-(hero.wingSpeed-t)
      const size=Math.min(1,elapsed*6,(hero.wingSpeed-t)*5)
      blades.position.set(hero.x,.32,hero.y)
      blades.rotation.set(-Math.PI/2,elapsed*4,0,'YXZ')
      blades.scale.setScalar(size)
    }
  }
}
