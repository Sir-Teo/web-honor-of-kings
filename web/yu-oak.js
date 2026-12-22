import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleBatch} from './particle-batch.js'
import {curveValue,particleFrame} from './particle-frame.js'
import {oakRelease} from './yu-timing.js'

// The core loops a burst every 100 ms, faster than its particles expire.
// Resolve the cap once per profile, including rate emissions on burst ticks.
function schedule(layer){
  const times=[]
  for(let i=0;i*layer.period<oakRelease;i++){
    for(let j=0;j<layer.burst;j++)times.push(i*layer.period)
  }
  for(let i=1;i<layer.rate*oakRelease;i++)times.push(i/layer.rate)
  const births=[]
  for(const time of times.sort((a,b)=>a-b)){
    if(births.length>=layer.cap&&births.at(-layer.cap)+layer.life>time+1e-7)continue
    births.push(time)
  }
  return births
}

export async function drawLayers(scene,data,tracks,low,loader){
  const layers=low?tracks.draw.eco:tracks.draw.standard
  const pools={},poses={},times={},images=new Map()
  await Promise.all(Object.entries(layers).map(async ([key,layer])=>{
    const {map:name}=layer
    if(!images.has(name))images.set(name,loader.loadAsync('assets/'+name+'.png'))
    const map=await images.get(name)
    times[key]=schedule(layer)
    if(layer.tile){
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.repeat.fromArray(layer.tile)
    }
    if(layer.rotation){
      const q=poses[key]=new T.Quaternion().fromArray(layer.rotation)
      if(layer.parent)q.premultiply(new T.Quaternion().fromArray(layer.parent))
      // Both wrists cross directly in front of the charge in the menu.
      // Keep the light visible through the bow, but depth-test floor smoke.
      pools[key]=effectPool(scene,key==='wake'?data.wake:data.glow,map,{
        depthTest:!!scene.isScene||key==='wake',blending:T.AdditiveBlending,forceSinglePass:true,alphaMap:scene.isScene?null:map
      })
    }else{
      pools[key]=particleBatch(scene,'YuJi/'+key,map,{additive:true,depthTest:!!scene.isScene,capacity:layer.cap})
    }
  }))
  const center=new T.Vector3()
  function draw(key,age,x,y,z,yaw,camera,scale,reduced){
    const layer=layers[key],births=times[key]
    if(!layer||age<0||age>=births.at(-1)+layer.life)return
    const {spin,angles,tint,gain}=layer
    for(let i=0;i<births.length;i++){
      const t=age-births[i],frame=particleFrame(layer,t)
      if(!frame)continue
      // Unity picks a random phase per particle. Repeatable phases preserve
      // the same orientation across camera switches and backward seeks.
      const phase=((i+1)*.618034)%1
      const angle=angles[0]+phase*(angles[1]-angles[0])+(reduced?0:t*(spin[0]+phase*(spin[1]-spin[0])))
      const size=scale*frame.width*(layer.initial?curveValue(layer.initial,births[i]/layer.period):1)
      const alpha=frame.alpha*tint[3]*(key==='ring'?gain:1)
      const rgb=frame.rgb.map((v,j)=>v*tint[j]*gain)
      if(layer.rotation){
        const m=pools[key].take(alpha)
        m.position.set(x,y,z)
        m.rotation.set(0,yaw,0)
        m.quaternion.multiply(poses[key])
        if(angle)m.rotateZ(angle)
        m.scale.setScalar(size)
        m.material.color.fromArray(rgb).multiplyScalar(1/255)
      }else{
        pools[key].add(center.set(x,y,z),camera,size,size,angle,rgb,alpha)
      }
    }
  }
  function charge(age,p,yaw,camera,scale,reduced){
    draw('charge',age,p.x,p.height,p.y,yaw,camera,scale,reduced)
    if(!reduced)draw('ring',age,p.x,p.height,p.y,yaw,camera,scale,false)
  }
  function release(age,p,origin,yaw,camera,scale,reduced){
    draw('release',age,p.x,p.height,p.y,yaw,camera,scale,reduced)
    if(reduced)return
    draw('star',age,p.x,p.height,p.y,yaw,camera,scale,false)
    draw('wake',age,origin.x,.07*scale,origin.y,yaw,camera,scale,false)
  }
  const all=Object.values(pools)
  return {charge,release,finish(){for(const pool of all)pool.finish()}}
}
