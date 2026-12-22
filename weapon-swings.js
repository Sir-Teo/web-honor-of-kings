import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleFrame,particleAngle} from './particle-frame.js'
import {fieldLift,meleeMoment} from './attack-motion.js'
import {contactFraction} from './melee.js'
import {maxRageReach} from './dian-wei.js'
import {strikes} from './assets/strike-origins.js'

// The prefab has emitter delays, but the game event that starts it is
// missing. Match the bright center of each arc to the forward weapon pose.
// Wuyan's third swing lands on the floor one frame after first contact.
function lead(id,index,low){
  if(id===129)return .05
  if(id===153)return [.15,.1,.055][index]
  if(id===167)return index===2?.04:index===0?(low?.095:.085):(low?.073:.064)
  return index===2?-1/30:index===0?.12:.085
}

// Sample the emitter once so seeking in previews and replaying the same
// attack at a different frame rate retain the same spread and lifetimes.
function streaks(part){
  const {layer,pivot,start}=part
  if(!layer.rate)return [part]
  const interpolate=([min,max],fraction)=>min+(max-min)*fraction
  return Array.from({length:Math.ceil(layer.duration*layer.rate)},(_,i)=>{
    const angle=i*2.39996323,r=layer.radius*Math.sqrt((.13+i*.57)%1)
    const size=interpolate(layer.size,(.3+i*.71)%1)
    const origin=pivot.clone()
    origin.translateX(r*Math.cos(angle)).translateY(r*Math.sin(angle))
    return {...part,pivot:origin,start:start+i/layer.rate,layer:{...layer,count:1,
      life:interpolate(layer.life,(.45+i*.37)%1),width:[[0,size]]}}
  })
}

function mount(chain){
  const parent=new T.Object3D(),node=new T.Object3D()
  for(const part of chain){
    node.position.fromArray(part.position)
    node.quaternion.fromArray(part.rotation).normalize()
    node.scale.fromArray(part.scale)
    node.updateMatrix()
    parent.matrix.multiply(node.matrix)
  }
  parent.matrix.decompose(parent.position,parent.quaternion,parent.scale)
  return parent
}

// The APK supplies the hierarchy but omits the cast event's attachment.
// Put the outer, fully opaque rim vertex on the skinned axe at contact.
// Rotate in the emitter plane so the remaining arc trails behind the blade.
function axeMount(data,index,age,extended){
  const blade=data.layers[index].find(l=>l.name==='axe-blade')
  const layer=extended?{...blade,...blade.extended}:blade
  const pivot=mount(layer.chain).matrix
  const tip=new T.Vector3().fromArray(strikes[129][index],1)
  if(extended)tip.z+=maxRageReach
  const target=tip.clone().applyMatrix4(pivot.clone().invert())
  const rim=new T.Vector3().fromArray(data.geometry[layer.mesh].position,98*3)
  rim.multiplyScalar(particleFrame(layer,age).width)
  rim.applyAxisAngle(new T.Vector3(0,0,1),particleAngle(layer,age,layer.angularVelocity))
  const angle=Math.atan2(target.y,target.x)-Math.atan2(rim.y,rim.x)
  const rotation=new T.Matrix4().makeRotationZ(angle)
  const offset=target.sub(rim.applyMatrix4(rotation))
  return pivot.clone().multiply(rotation.setPosition(offset)).multiply(pivot.clone().invert())
}

export function weaponSwings(scene,id,data,maps,low){
  const preview=!scene.isScene,root=new T.Object3D(),local=new T.Object3D()
  const plane=new T.PlaneGeometry()
  const quad={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:plane.index}
  const axes=id===129&&data.layers.map((_,i)=>{
    const age=lead(id,i,low)
    return {base:axeMount(data,i,age,false),long:axeMount(data,i,age,true)}
  })
  const pools=[]
  const attacks=data.layers.map((layers,index)=>layers.map(layer=>{
    const tex=maps.get(layer.file)
    const [sx,sy,x,y]=layer.uv
    if(layer.repeat)tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.repeat.set(sx,sy/(layer.rows||1))
    tex.offset.set(x,y+(layer.rows?1-(layer.row+1)/layer.rows:0))
    const geometry=layer.mesh?data.geometry[layer.mesh]:quad
    // On a transparent menu surface the black pixels in an additive
    // texture must also leave the page's background alpha untouched.
    const pool=effectPool(scene,geometry,tex,{
      blending:layer.normal?T.NormalBlending:T.AdditiveBlending,alphaMap:preview&&layer.opaque?tex:null
    })
    pools.push(pool)
    const pivot=mount(layer.chain)
    const [frame,side,,forward]=strikes[id][index]
    const start=id===166?layer.delay:frame/30-lead(id,index,low)+layer.delay-layers[0].delay
    if(id===166){
      // Keep the serialized start delay, rotation and spin. The attachment
      // point is missing, so anchor the texture's highlight at the sword tip.
      const age=frame/30-start
      const peak=new T.Vector3().fromArray(data.glint)
        .multiplyScalar(particleFrame(layer,age).width)
        .applyAxisAngle(new T.Vector3(0,0,1),layer.angle+layer.spin*age)
        .applyQuaternion(pivot.quaternion)
      pivot.position.fromArray(strikes[id][index],1).sub(peak)
    }
    let extended
    if(axes){
      pivot.matrix.premultiply(axes[index].base)
      const long={...layer,...layer.extended}
      const mountPoint=mount(long.chain)
      mountPoint.matrix.premultiply(axes[index].long)
      extended={layer:long,pivot:mountPoint}
    }
    if(id===117&&index===2){
      pivot.position.x+=side
      pivot.position.z+=forward
    }
    // The translucent arc has no mobile dissolve shader. Keep the weapon
    // visible through it, especially with a front-facing draft camera.
    const strength=layer.normal?.68:preview&&layer.name==='axe-halo'?.52:1
    return {pool,pivot,layer,start,strength,extended}
  }).flatMap(streaks))
  function draw(index,elapsed,point,yaw=0,fade=1,extra=0){
    // The ordinary fourth hammer clip shares the second swing's reach.
    if(id===117&&index===3)index=1
    if(!attacks[index])return
    if(!preview){
      root.position.set(point.x,fieldLift,point.y)
      root.scale.x=-1
      if(id===166)root.scale.set(-1.25,1.25,1.25)
      if(axes){
        const z=strikes[id][index][3]
        root.scale.z=extra?(z+extra)/(z+maxRageReach):1
      }
      root.rotation.y=yaw
      root.updateMatrix()
    }
    for(const part of attacks[index]){
      const {pool,start,strength}=part
      const {pivot,layer}=extra&&part.extended||part
      const age=elapsed-start,frame=particleFrame(layer,age)
      if(!frame)continue
      const [r,g,b,a]=layer.tint
      const opacity=Math.min(1,a*layer.gain)*frame.alpha*fade*strength
      const count=Math.min(layer.count,layer.limit??Infinity)
      for(let i=0;i<count;i++){
        const mesh=pool.take(opacity)
        mesh.name='swing-'+layer.name
        mesh.material.color.setRGB(r*frame.rgb[0],g*frame.rgb[1],b*frame.rgb[2]).multiplyScalar(layer.gain/255)
        if(layer.hierarchy){
          // Hierarchy mode retains the mirrored Z axis and parent scales.
          // Multiplying matrices avoids decomposing a reflected rotation.
          const angle=layer.angularVelocity?particleAngle(layer,age,layer.angularVelocity):
            layer.angle+(layer.spin||0)*age
          local.matrix.makeRotationZ(angle)
          local.scale.set(frame.width,frame.height,frame.depth??frame.width)
          local.matrix.scale(local.scale)
          mesh.matrixAutoUpdate=false
          mesh.matrix.multiplyMatrices(root.matrix,pivot.matrix).multiply(local.matrix)
          mesh.matrixWorldNeedsUpdate=true
          continue
        }
        local.position.copy(pivot.position)
        local.quaternion.copy(pivot.quaternion)
        local.scale.setScalar(frame.width)
        if(layer.spin)local.rotateZ(layer.angle+layer.spin*age)
        else if(layer.stretch){
          // Unity's stretched billboard follows the direction of travel.
          // Use a fixed plane along the thrust for both browser renderers.
          const length=layer.stretch*frame.width
          local.translateZ(layer.speed*age+length/2)
          local.rotateX(-Math.PI/2)
          local.rotateZ(Math.PI/2)
          local.scale.x=length
        }else if(layer.speed)local.translateZ(layer.speed*age)
        else if(layer.randomAngle)local.rotateZ(i*Math.PI*2/layer.count)
        if(preview&&id!==166){
          local.position.z*=.8
          if(layer.spin)local.scale.multiplyScalar(.8)
          else if(!layer.mesh&&!layer.stretch)local.scale.multiplyScalar(.45)
        }
        local.updateMatrix()
        mesh.matrixAutoUpdate=false
        mesh.matrix.multiplyMatrices(root.matrix,local.matrix)
        mesh.matrixWorldNeedsUpdate=true
      }
    }
  }
  return {
    draw,
    battle(u,t,now,point){
      const m=meleeMoment(u,t,now)
      if(!m||m.index>2&&!(id===117&&m.index===3))return
      const {index}=m
      const intervals=strikes[id][index][0]/contactFraction(id,index)
      draw(index,m.progress*intervals/30,point,m.yaw,m.fade,u.swingMotion.axeExtension)
    },
    finish(){for(const pool of pools)pool.finish()}
  }
}

export async function loadSwings(scene,id,quality,loader){
  const low=quality==='eco'
  const data=await fetch(`assets/${id}-swings-${low?4:3}.json`).then(r=>r.json())
  const files=new Set(data.layers.flat().map(layer=>layer.file))
  const maps=new Map(await Promise.all([...files].map(async file=>[file,await loader.loadAsync('assets/'+file)])))
  return weaponSwings(scene,id,data,maps,low)
}
