import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {particleFrame} from './particle-frame.js'
import {windsDuration} from './traits.js'

export async function windLayers(scene,data,low,loader){
  const tracks=data.protection
  const [glow,ray]=await Promise.all([tracks.halo,tracks.gust].map(l=>loader.loadAsync('assets/'+l.map+'.png')))
  const floor=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2)
  const center=new T.Vector3()
  const halo=particleBatch(scene,'YuJi/glow',glow,{additive:true,capacity:2})
  const rings=[]
  for(const key of low?['gust']:['winds','gust']){
    const layer=tracks[key]
    const map=key==='gust'?ray:ray.clone()
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.fromArray(layer.tile)
    map.needsUpdate=true
    const pool=effectPool(scene,data[key],map,{
      blending:T.AdditiveBlending,forceSinglePass:true
    })
    rings.push({pool,source:map,layer:low?{...layer,opacity:layer.lowOpacity}:layer})
  }
  const base=low?{...tracks.halo,opacity:tracks.halo.lowOpacity}:tracks.halo
  function draw(age,x,z,scale,reduced){
    if(!(age>=0&&age<windsDuration))return
    const y=base.height*scale
    const {width,rgb,alpha}=particleFrame(base,age)
    for(let i=0;i<3;i++)rgb[i]*=base.tint[i]*base.gain
    halo.add(center.set(x,y,z),floor,width*scale,width*scale,0,rgb,alpha*base.tint[3]*base.gain)
    for(const {pool,layer,source} of rings){
      // Each starts with a burst. Only WIND01 continues to emit. Sample
      // by birth index so a replay seek can restore both overlapping curls.
      const end=Math.floor(age*layer.rate)
      const count=layer.rate?Math.ceil(layer.life*layer.rate):1
      for(let i=Math.max(0,end-count+1);i<=end;i++){
        const t=age-(layer.rate?i/layer.rate:0)
        const frame=particleFrame(layer,t)
        if(!frame)continue
        const mesh=pool.take(frame.alpha*layer.tint[3]*layer.gain)
        mesh.position.set(x,y+layer.height*scale,z)
        mesh.scale.setScalar(frame.width*scale)
        // Replace the prefab's random initial turn with repeatable phases.
        const [a,b]=layer.angles
        const phase=((i+1)*.618034)%1
        mesh.quaternion.copy(floor)
        mesh.rotateZ(a+(b-a)*phase+(reduced?0:layer.spin*t))
        const {map,color}=mesh.material
        color.setRGB(...frame.rgb.map((v,j)=>v*layer.tint[j]*layer.gain/255))
        if(map===source){
          mesh.material.map=map.clone()
          mesh.material.map.needsUpdate=true
        }
        mesh.material.map.offset.fromArray(layer.scroll).multiplyScalar(reduced?0:age)
      }
    }
  }
  function finish(){
    halo.finish()
    for(const ring of rings)ring.pool.finish()
  }
  return {draw,finish}
}
