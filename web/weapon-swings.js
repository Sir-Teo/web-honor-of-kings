import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {fieldLift,meleeMoment} from './attack-motion.js'
import {strikes} from './assets/strike-origins.js'

// The prefab has emitter delays, but the game event that starts it is
// missing. Match the bright center of each arc to the forward weapon pose.
// Wuyan's third swing lands on the floor one frame after first contact.
function lead(id,index,low){
  if(id===167)return index===2?.04:index===0?(low?.095:.085):(low?.073:.064)
  return index===2?-1/30:index===0?.12:.085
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

export function weaponSwings(scene,id,data,maps,low){
  const preview=!scene.isScene,root=new T.Object3D(),local=new T.Object3D()
  const plane=new T.PlaneGeometry()
  const quad={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:plane.index}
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
      blending:T.AdditiveBlending,alphaMap:preview&&layer.opaque?tex:null
    })
    const pivot=mount(layer.chain)
    const [frame,side,,forward]=strikes[id][index]
    if(id===117&&index===2){
      pivot.position.x+=side
      pivot.position.z+=forward
    }
    const start=frame/30-lead(id,index,low)+layer.delay-layers[0].delay
    return {pool,pivot,layer,start}
  }))
  function draw(index,elapsed,point,yaw=0,fade=1){
    if(!attacks[index])return
    if(!preview){
      root.position.set(point.x,fieldLift,point.y)
      root.scale.x=-1
      root.rotation.y=yaw
      root.updateMatrix()
    }
    for(const {pool,pivot,layer,start} of attacks[index]){
      const age=elapsed-start,frame=particleFrame(layer,age)
      if(!frame)continue
      const [r,g,b,a]=layer.tint
      const opacity=Math.min(1,a*layer.gain)*frame.alpha*fade
      for(let i=0;i<layer.count;i++){
        const mesh=pool.take(opacity)
        mesh.name='swing-'+layer.name
        mesh.material.color.setRGB(r*frame.rgb[0],g*frame.rgb[1],b*frame.rgb[2]).multiplyScalar(layer.gain/255)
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
        if(preview){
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
      if(!m||m.index>2)return
      const intervals=id===167?46:m.index===2?41:39
      draw(m.index,m.progress*intervals/30,point,m.yaw,m.fade)
    },
    finish(){for(const layers of attacks)for(const {pool} of layers)pool.finish()}
  }
}

export async function loadSwings(scene,id,quality,loader){
  const low=quality==='eco'
  const data=await fetch(`assets/${id}-swings-${low?4:3}.json`).then(r=>r.json())
  const files=new Set(data.layers.flat().map(layer=>layer.file))
  const maps=new Map(await Promise.all([...files].map(async file=>[file,await loader.loadAsync('assets/'+file)])))
  return weaponSwings(scene,id,data,maps,low)
}
