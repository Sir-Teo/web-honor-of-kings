import * as T from './lib/three.module.min.js'
import {effectPool,sample,dissolve} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {slamDuration} from './liu-shan.js'

function tile(map,[u,v,x,y]){
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.offset.set(x,y)
  map.repeat.set(u,v)
  return map
}

export async function loadImpact(scene,data,quality,loader){
  const plane=new T.PlaneGeometry()
  const flash={name:'mech-slam-light',position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:plane.index}
  const texture=k=>k&&loader.loadAsync('assets/'+k+'.png')
  const layers=await Promise.all(Object.values(data.layers).filter(l=>quality!=='eco'||l.low).map(async l=>{
    const [map,mask]=await Promise.all([texture(l.map),texture(l.mask)])
    const alphaMap=mask?tile(mask,l.maskUV):null
    const pool=effectPool(scene,l.shape||flash,tile(map,l.uv),{alphaMap,
      blending:mask?T.NormalBlending:T.AdditiveBlending})
    return {l,pool,clip:{rate:data.rate,frames:l.frames}}
  }))
  function draw(age,p,reduced){
    if(age<0||age>=slamDuration)return
    const t=reduced?.18:age,scale=p?1:.48
    for(const {l,pool,clip} of layers){
      if(t*clip.rate>=clip.frames.length-1||reduced&&!l.shape)continue
      const [size,r,g,b,a,threshold]=sample(clip,t)
      const particle=l.life?particleFrame(l,t):null
      if(!size||!a||l.life&&!particle)continue
      const mesh=pool.take(Math.min(1,a*l.gain*(particle?.alpha??1))*(reduced?.45:1))
      if(l.mask)dissolve(mesh,l,threshold)
      const tint=mesh.material.color.setRGB(r,g,b).multiplyScalar(l.gain)
      if(particle){
        tint.r*=particle.rgb[0]/255
        tint.g*=particle.rgb[1]/255
        tint.b*=particle.rgb[2]/255
      }
      mesh.position.fromArray(l.position)
      mesh.position.y+=data.height
      mesh.position.multiplyScalar(scale)
      mesh.position.x+=p?.x??0
      mesh.position.z+=p?.y??1.45
      mesh.scale.setScalar(scale*(particle?.width??size))
      // glow_b uses Unity's horizontal billboard mode on the ground.
      if(l.shape)mesh.quaternion.fromArray(l.rotation)
      else mesh.rotation.set(-Math.PI/2,0,0)
    }
  }
  return {draw,finish(){for(const {pool} of layers)pool.finish()}}
}
