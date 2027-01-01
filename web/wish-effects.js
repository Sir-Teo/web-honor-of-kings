import * as T from './lib/three.module.min.js'
import {devaraActions} from './assets/devara-actions.js'
import {wishArt} from './assets/wish.js'
import {particleBatch} from './particle-batch.js'
import {curveValue,linearValue,particleFrame} from './particle-frame.js'

// A1B5 and A1B6 place their effects relative to a stationary helper.
// Only the contact box moves. Sample each impact from the release clock
// so a rewind or skipped frame always returns the same formation.
export function wishStrikes(form,elapsed,x,y,dx,dy,scale,visit){
  const strikes=devaraActions.waves[form].strikes
  for(let i=0;i<strikes.length;i++){
    const [at,side,forward]=strikes[i],age=elapsed-at/1000
    if(age< -1e-8||age>=1)continue
    visit(x+(dx*forward+dy*side)*scale/1000,y+(dy*forward-dx*side)*scale/1000,
      Math.max(0,age),wishArt.variants[i%wishArt.variants.length])
  }
}

export async function loadWish(scene){
  const loader=new T.TextureLoader()
  const [flash,crack]=await Promise.all(['flash','crack'].map(id=>loader.loadAsync('assets/wish-'+id+'.png')))
  return wishLayers(scene,flash,crack)
}

export function wishLayers(scene,flashMap,crackMap){
  const lights=particleBatch(scene,'Wish lightning',flashMap,{additive:true,depthTest:false})
  const floor=particleBatch(scene,'Wish cracks',crackMap,{depthTest:false})
  const flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
  const point=new T.Vector3()
  function draw(form,elapsed,x,z,dx,dz,weapon,eye,reduced,visible,scale=1){
    const yaw=Math.atan2(dx,dz)
    wishStrikes(form,elapsed,x,z,dx,dz,scale,(x,z,age,variant)=>{
      if(visible&&!visible({x,y:z}))return
      const {flash,crack}=wishArt
      const ground=particleFrame(crack,age-crack.delay)
      if(ground&&age<variant.groundEnd){
        const width=scale*(reduced?crack.width.at(-1)[1]:ground.width)
        floor.add(point.set(x,.11*scale,z),flat,width,width,yaw,ground.rgb,ground.alpha*.8)
      }
      const light=particleFrame(flash,age)
      if(light&&!reduced){
        const tile=Math.floor(curveValue(flash.frames,age/flash.life))
        const height=light.height*scale
        lights.add(point.set(x,flash.height*scale,z),eye,light.width*scale,height,0,
          light.rgb,light.alpha,tile,flash.columns)
      }
      if(age>=variant.life)return
      const alpha=linearValue(variant.opacity,age/variant.life)
      if(alpha<=0)return
      const {poses,rate,angle,size}=variant
      const f=reduced?2:Math.min(2,age*rate),i=Math.min(1,Math.floor(f))
      const sample=k=>poses[i][k]+(poses[i+1][k]-poses[i][k])*(f-i)
      // The APK's billboard is represented by Devara's existing weapon
      // mesh, with the original falling path and variant tilt.
      const mesh=weapon.take(alpha)
      const side=sample(0)*scale,forward=sample(2)*scale
      mesh.position.set(x+dx*forward+dz*side,scale*(.1+sample(1)),z+dz*forward-dx*side)
      mesh.rotation.set(-Math.PI/2-angle,yaw,0,'YXZ')
      mesh.scale.setScalar(size*scale*1.8)
    })
  }
  return {draw,finish(){floor.finish();lights.finish()}}
}
