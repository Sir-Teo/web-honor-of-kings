import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {slashPose} from './lu-bu.js'
import {particleAngle,particleFrame} from './particle-frame.js'

// Both Unity angular velocity keys have zero tangent. Integrate that cubic
// on the cast clock so skipped frames and camera cuts preserve the angle.
function spin(layer,age){
  const [a,b]=layer.spin,t=age/layer.life
  return age*(a+(b-a)*t*t*(1-t/2))
}

const up=new T.Vector3(0,1,0)

export function halberdTrails(scene,{swing,trails,sweep},maps,ultimate=false){
  const settings=ultimate?sweep:trails
  const preview=!scene.isScene
  const group=new T.Group()
  // The hero viewer already mirrors the entire skeleton on X.
  group.scale.set(preview?.48:-1,1,preview?.48:1)
  scene.add(group)
  const root=new T.Quaternion().fromArray(settings.rotation)
  const parent=root.clone()
  const offset=new T.Vector3()
  if(ultimate)offset.fromArray(settings.scale)
  const mesh={...swing,rgba:trails.rgba}
  const emitters=settings.layers.map((layer,i)=>{
    const map=maps[i]
    const pool=effectPool(group,mesh,map,{
      blending:layer.additive===false?T.NormalBlending:T.AdditiveBlending,depthTest:!ultimate
    })
    return {layer,map,pool}
  })
  function draw(time,p,dir,reduced){
    if(reduced)return
    const elapsed=ultimate?time:slashPose(time)
    let scale=1
    if(ultimate){
      const [degrees,size]=sample(settings.transform,elapsed)
      parent.setFromAxisAngle(up,degrees*Math.PI/180).premultiply(root)
      scale=size
      group.rotation.y=dir
    }
    if(!preview){
      group.position.set(p.x,0,p.y)
      if(!ultimate)group.rotation.y=Math.atan2(dir.x,dir.y)
    }
    for(const {layer,map,pool} of emitters){
      const age=elapsed-layer.delay
      const frame=particleFrame(layer,age)
      if(!frame)continue
      const [sx,sy,x,y,r,g,b,alpha]=sample(layer.material,elapsed)
      if(alpha<=0)continue
      const ribbon=pool.take(frame.alpha*alpha)
      ribbon.name=layer.name
      ribbon.position.fromArray(layer.position)
      // Local particle scaling leaves width independent of parent scale.
      if(ultimate)ribbon.position.multiply(offset).multiplyScalar(scale)
      ribbon.position.applyQuaternion(parent)
      ribbon.quaternion.fromArray(layer.rotation).premultiply(parent)
      ribbon.rotateZ(ultimate?particleAngle(layer,age):spin(layer,age))
      ribbon.scale.fromArray(layer.scale).multiplyScalar(frame.width)
      map.repeat.set(sx,sy)
      map.offset.set(x,y)
      const gain=layer.gain/255
      ribbon.material.color.setRGB(frame.rgb[0]*r*gain,frame.rgb[1]*g*gain,frame.rgb[2]*b*gain)
      if(preview&&layer.additive!==false)ribbon.material.alphaMap=map
    }
  }
  return {draw,finish(){for(const {pool} of emitters)pool.finish()}}
}
