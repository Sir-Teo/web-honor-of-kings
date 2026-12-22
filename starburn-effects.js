import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

function node(tr){
  const item=new T.Object3D()
  item.position.fromArray(tr.position)
  item.quaternion.fromArray(tr.rotation)
  item.scale.fromArray(tr.scale)
  return item
}

// The three sweep meshes share a clip but have independent start frames,
// axes and UV offsets. The last child emits a flash instead of a sweep.
export function starburnEffects(scene,data,parts,streak,light){
  const root=node(data.root),origin=root.position.clone()
  const clip={rate:data.bladeRate,frames:data.frames}
  function layer(track,part,map){
    const parent=track.parent?node(track.parent):root
    if(parent!==root)root.add(parent)
    const child=node(track.child)
    parent.add(child)
    const pool=effectPool(scene,part,map,{blending:T.AdditiveBlending,alphaMap:scene.isScene?null:map})
    return {track,parent,child,pool}
  }
  const blades=data.blades.map(b=>layer(b,parts[b.style],streak))
  const flashes=data.pulses.map(p=>layer(p,data.flash,light))
  const layers=[...blades,...flashes]
  function attach({child,pool},opacity){
    const mesh=pool.take(opacity)
    child.updateWorldMatrix(true,false)
    child.matrixWorld.decompose(mesh.position,mesh.quaternion,mesh.scale)
    return mesh
  }
  function draw(age,x,z,yaw,scale=1){
    root.position.set(x,0,z)
    root.rotation.set(0,yaw,0)
    root.scale.setScalar(scale)
    root.position.addScaledVector(origin,scale)
    for(const b of blades){
      const time=age-b.track.frame/data.rate
      if(time<0||time*data.bladeRate>=data.frames.length-1)continue
      const [size,r,g,blue,alpha,v,offset]=sample(clip,time)
      if(alpha<=0)continue
      b.parent.scale.setScalar(size)
      const mesh=attach(b,alpha)
      const material=mesh.material
      // Give overlapping casts distinct UV matrices. The substitute APK
      // streak runs along U, so the clip's scrolling V axis turns 90°.
      if(material.map===streak){
        material.map=streak.clone()
        material.map.rotation=Math.PI/2
        material.map.wrapS=T.RepeatWrapping
        material.map.needsUpdate=true
        if(material.alphaMap)material.alphaMap=material.map
      }
      material.map.repeat.set(v,1)
      material.map.offset.set(offset,1)
      material.color.setRGB(r,g,blue).multiplyScalar(data.gain)
    }
    for(const f of flashes){
      const {track:p}=f,time=age-p.frame/data.rate
      const frame=particleFrame(p,time-p.delay)
      if(!frame)continue
      if(p.parent)f.parent.scale.setScalar(sample(clip,time)[0])
      const mesh=attach(f,frame.alpha)
      mesh.scale.multiplyScalar(frame.width)
      mesh.material.color.setRGB(...frame.rgb).multiplyScalar(1/255)
    }
  }
  return {draw,finish:()=>layers.forEach(l=>l.pool.finish())}
}
