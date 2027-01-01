import * as T from './lib/three.module.min.js'
import {colorMask,dissolve,effectPool} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {particleAngle,particleFrame,particleVariation} from './particle-frame.js'
import {doubleDuration} from './double-motion.js'
import {doubleSkin} from './assets/wukong-double.js'

const up=new T.Vector3(0,1,0)
const sample=([a,b],m)=>a+(b-a)*m
const rate=(doubleSkin.execute.length-1)/doubleSkin.rate/doubleDuration

// Integrate the deceleration from birth, independent of display cadence.
// Sample whole 60 Hz steps and a fractional tail for replay seeks.
function travel(layer,speed,limit,t){
  if(!layer.limit)return speed*t
  const sign=Math.sign(speed)
  let distance=0,v=Math.abs(speed)
  for(let n=t*60;n>0;n--){
    distance+=v*Math.min(n,1)/60
    v=Math.max(0,v-(v>limit?(v-limit)*layer.dampen:0)-v*layer.drag/60)
  }
  return sign*distance
}

function burst(layer){
  return Array.from({length:layer.count},(_,i)=>{
    const random=j=>particleVariation(i+1,j)
    const life=sample(layer.lifeRange,random(1))
    const speed=sample(layer.speed,random(2))
    const limit=layer.limit&&sample(layer.limit,random(3))
    const size=layer.size.map((s,k)=>sample(s,random(k+4)))
    const angle=layer.rotationRange?sample(layer.rotationRange,random(7)):0
    const phi=2*Math.PI*(i+.5)/layer.count
    const r=layer.cone?1-random(8)*layer.thickness:0
    const theta=Math.atan(r*Math.tan((layer.cone||0)*Math.PI/180))
    const offset=new T.Vector3(Math.cos(phi),Math.sin(phi),0)
    const dir=offset.clone().multiplyScalar(Math.sin(theta))
    dir.z=Math.cos(theta)
    offset.multiplyScalar(r*(layer.radius||0))
    return {life,speed,limit,size,angle,dir,offset}
  })
}

async function texture(slot,loader){
  if(!slot)return null
  const map=await loader.loadAsync('assets/'+slot.file)
  map.repeat.fromArray(slot.repeat)
  map.offset.fromArray(slot.offset)
  if(slot.wrap)map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}

async function emitter(scene,layer,name,loader){
  const [map,alphaMap]=await Promise.all([layer.map,layer.mask].map(s=>texture(s,loader)))
  const depthTest=layer.depthTest
  const label='Furious Advance finish '+name
  const pool=layer.mesh?effectPool(scene,{...layer.mesh,name:label},map,{depthTest,alphaMap,forceSinglePass:true}):
    particleBatch(scene,label,map,{depthTest,additive:name!=='trail1',capacity:layer.count})
  return {layer,pool,particles:burst(layer),rotation:new T.Quaternion().fromArray(layer.rotation)}
}

// The downward glow is the parent emitter. Its four children inherit
// its *transform*, never the motion of its moving particle.
export async function vaultFinish(scene,data,loader){
  const names=['ci','trail1','lizi1','wind_03','xianxian03']
  const layers=await Promise.all(names.map(n=>emitter(scene,data[n],n,loader)))
  const mount=new T.Object3D(),root=new T.Matrix4(),local=new T.Matrix4()
  const pos=new T.Vector3(),velocity=new T.Vector3(),scale=new T.Vector3()
  const face=new T.Quaternion(),inv=new T.Quaternion(),rot=new T.Quaternion()
  const dir=new T.Vector3()
  function draw(age,x,y,z,yaw,size,camera,reduced){
    if(age<0||age>=doubleDuration)return
    const clock=age*rate-data.start
    if(clock<0)return
    mount.position.set(x,y,z)
    mount.quaternion.setFromAxisAngle(up,yaw)
    mount.scale.setScalar(size)
    mount.updateMatrix()
    root.compose(pos.fromArray(data.ci.position),layers[0].rotation,scale.fromArray(data.ci.scale))
    root.premultiply(mount.matrix)
    face.copy(camera.quaternion)
    inv.copy(face).invert()
    for(const {layer:l,pool,particles,rotation} of layers){
      const t=clock*l.rate-l.delay
      if(t<0||reduced&&l!==data.trail1)continue
      if(l===data.ci)local.copy(root)
      else local.compose(pos.fromArray(l.position),rotation,scale.fromArray(l.scale)).premultiply(root)
      local.decompose(pos,rot,scale)
      const [r,g,b,a]=l.tint
      for(const part of particles){
        const age=t/part.life*l.life
        const f=particleFrame(l,age)
        if(!f)continue
        const [w,h,d]=part.size
        const alpha=Math.min(1,a*l.gain)*f.alpha
        const rgb=[r*f.rgb[0]*l.gain,g*f.rgb[1]*l.gain,b*f.rgb[2]*l.gain]
        const distance=travel(l,part.speed,part.limit,t)
        pos.copy(part.offset).addScaledVector(part.dir,distance).applyMatrix4(local)
        if(!l.mesh){
          // Stretched billboard U follows the projected emission vector.
          // Unity stores the signed pivot as a fraction of the full length.
          velocity.copy(part.dir).applyQuaternion(rot)
          dir.copy(velocity).applyQuaternion(inv)
          const angle=Math.atan2(dir.y,dir.x)
          let length=Math.abs(l.stretch)*h*scale.y*f.height
          if(velocity.y<0&&l.pivot<0){
            // The descending strike terminates on the ground. Limit the
            // projection to that point even at a grazing camera angle.
            const reach=Math.max(0,(pos.y-y)/-velocity.y)
            length=Math.min(length,reach/(.5-l.pivot))
          }
          pos.addScaledVector(velocity,-l.pivot*length)
          pool.add(pos,face,length,w*f.width*scale.x,angle,rgb,alpha*(reduced?.42:1))
          continue
        }
        const mesh=pool.take(l.fade?Math.min(1,alpha+l.fade):alpha)
        const mat=mesh.material
        mat.color.setRGB(...rgb).multiplyScalar(1/255)
        mesh.position.copy(pos)
        mesh.quaternion.copy(rot)
        mesh.scale.set(w*f.width,h*f.height,d*(f.depth??f.width)).multiply(scale)
        if(l.scroll){
          if(!mesh.userData.colorMask){
            mat.map=mat.map.clone()
            mat.alphaMap=mat.alphaMap.clone()
            colorMask(mesh)
          }
          mat.map.offset.x=l.map.offset[0]+t*l.scroll[0]
          mat.alphaMap.offset.x=l.mask.offset[0]+t*l.scroll[1]
          mesh.rotateX(t*l.roll)
        }else{
          mesh.rotateZ(part.angle+particleAngle(l,age))
          dissolve(mesh,l,1-(1-l.threshold)*f.alpha)
        }
      }
    }
  }
  return {draw,finish(){for(const {pool} of layers)pool.finish()}}
}
