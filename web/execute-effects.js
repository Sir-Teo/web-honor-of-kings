import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {linearValue,particleAngle} from './particle-frame.js'
import {commonSkills} from './common.js'

export function executeMaps(loader){
  return Promise.all([
    fetch('assets/execute.json').then(r=>r.json()),
    loader.loadAsync('assets/execute-sweep.png'),
    loader.loadAsync('assets/execute-slash.png')
  ])
}

const up=new T.Vector3(0,1,0)

export function executeBlades(scene,game,models,clip,data,sweep,slash){
  sweep.wrapS=sweep.wrapT=T.RepeatWrapping
  const options={blending:T.AdditiveBlending}
  // Taper the ends of the open fan so its detached strip has no hard seam.
  const rgba=[]
  for(let i=0;i<models.sweep.uv.length;i+=2){
    const u=models.sweep.uv[i]
    rgba.push(1,1,1,Math.min(1,Math.max(0,(u-.013)*6),Math.max(0,(.996-u)*3)))
  }
  const fan=effectPool(scene,{...models.sweep,rgba},sweep,{...options,depthTest:false})
  const blades=effectPool(scene,models.slash,slash,options)
  function draw(p,r,age,reduced){
    const time=reduced ? .075 : age
    const [yaw,a,b]=sample(clip,time)
    const scale=r/commonSkills.execute.radius
    function layer(pool,spec,angle,offset){
      if(age>=spec.life)return
      const t=age/spec.life
      const mesh=pool.take(linearValue(spec.opacity,t)*(pool===fan ? .76 : 1))
      mesh.position.fromArray(spec.position).multiplyScalar(scale)
      mesh.position.x+=p.x
      mesh.position.z+=p.y
      // The original sweep straddles the ground. Raise it above the lane.
      if(pool===fan)mesh.position.y+=.28*scale
      mesh.scale.setScalar(spec.size*scale)
      mesh.quaternion.fromArray(spec.rotation)
      mesh.rotateZ(particleAngle(spec,time)+angle)
      mesh.rotateOnWorldAxis(up,yaw*Math.PI/180)
      const material=mesh.material
      material.color.setRGB(linearValue(spec.color,t),linearValue(spec.color,t,2),
        linearValue(spec.color,t,3),pool===fan?T.SRGBColorSpace:T.LinearSRGBColorSpace).multiplyScalar(spec.gain)
      if(offset!=null){
        // Each arm and each simultaneous cast has an independent V track.
        if(material.map===slash){
          material.map=slash.clone()
          // Fit the detached streak within both animated UV windows.
          material.map.repeat.y=1.4
        }
        material.map.offset.y=offset
      }
    }
    layer(fan,data.sweep,0)
    if(game.settings.quality!=='eco')layer(blades,data.slash,0,a)
    layer(blades,data.slash,data.second,b)
  }
  return {draw,finish(){fan.finish();blades.finish()}}
}
