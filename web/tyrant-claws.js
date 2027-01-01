import * as T from './lib/three.module.min.js'
import {colorMask,effectPool,sample,sampleCutoff} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {tyrantClaws as art} from './assets/tyrant-claws.js'
import {riverSwingAge} from './monster-motion.js'

// The AGE action places the effect relative to the attack box. Like the
// monster rig, reflect local X before turning the prefab toward the enemy.
function place(mesh,b,forward,layer,size){
  const [x,y,z]=layer.pos,[qx,qy,qz,qw]=layer.rotation
  const {x:dx,y:dz}=b.face
  mesh.position.set(b.x-x*dz+(forward+z)*dx,y,b.y+x*dx+(forward+z)*dz)
  mesh.quaternion.set(qx,-qy,-qz,qw).normalize()
  mesh.rotateOnWorldAxis(up,Math.atan2(dx,dz))
  if(size!=null)mesh.scale.setScalar(size)
  else mesh.scale.fromArray(layer.scale)
  mesh.scale.x*=-1
}

const up=new T.Vector3(0,1,0)
const gain=[art.gain,art.gain,art.gain]

export function clawEffects(scene,edge,mask,trail,shade){
  edge.wrapS=edge.wrapT=T.RepeatWrapping
  edge.offset.x=art.offset
  const blade=effectPool(scene,art.mesh,edge,{alphaMap:mask,blending:T.AdditiveBlending})
  const under=trail&&effectPool(scene,art.mesh,trail)
  function draw(b,t){
    if(!b.hp||b.buff!=='tyrant'||!b.action?.startsWith('Atk')||b.attackAt==null||t<b.attackAt||t>=b.next)return
    const age=riverSwingAge(b,t),swing=art.swings[b.swing%2]
    if(age>=swing.shade.delay+swing.shade.life)return
    if(under){
      const layer=swing.shade,flash=particleFrame(layer,age-layer.delay)
      if(flash){
        const mesh=shade.take(flash.alpha*art.shadeTint[3])
        const [r,g,blue]=flash.rgb
        mesh.material.color.setRGB(r*art.shadeTint[0],g*art.shadeTint[1],blue*art.shadeTint[2])
          .multiplyScalar(art.shadeGain/255)
        place(mesh,b,swing.forward,layer,flash.width)
        mesh.renderOrder=1
      }
    }
    if(age*swing.edge.rate>=swing.edge.frames.length-1)return
    function strip(layer,pool,primary){
      const [offset,r,g,blue,opacity]=sample(layer,age)
      if(opacity<=0)return
      const mesh=pool.take(opacity),mat=mesh.material
      if(primary){
        if(!mesh.userData.colorMask)colorMask(mesh,0,gain)
        mat.alphaMap.offset.x=offset
      }else{
        if(!mesh.userData.sampleCutoff)sampleCutoff(mesh,art.cutoff)
        mat.map.offset.x=offset
        mat.opacity*=art.trailGain
      }
      const scale=primary?1:art.trailGain
      mat.color.setRGB(Math.max(0,r*scale),Math.max(0,g*scale),Math.max(0,blue*scale),T.SRGBColorSpace)
      place(mesh,b,swing.forward,layer)
      mesh.renderOrder=primary?3:2
    }
    if(under)strip(swing.trail,under,false)
    strip(swing.edge,blade,true)
  }
  function finish(){
    blade.finish()
    under?.finish()
    shade?.finish()
  }
  return {draw,finish}
}
