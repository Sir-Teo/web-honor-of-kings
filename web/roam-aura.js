import * as T from './lib/three.module.min.js'
import {effectPool,impactSprites,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

export async function roamAura(scene,g){
  const loader=new T.TextureLoader()
  const [{guardian,agility},glow,line,smoke]=await Promise.all([
    fetch('assets/roam-aura.json').then(r=>r.json()),
    ...['glow','line','smoke'].map(key=>loader.loadAsync('assets/roam-'+key+'.png'))
  ])
  const lights=impactSprites(scene,'GuWuZhiDun',glow,true)
  smoke.wrapS=smoke.wrapT=T.RepeatWrapping
  smoke.repeat.fromArray(agility.repeat)
  const rings=effectPool(scene,agility.part,line,{alphaMap:smoke})
  function guard(x,y,age){
    const frame=particleFrame(guardian,age)
    if(!frame)return
    const light=lights.take()
    light.position.set(x,guardian.height,y)
    light.scale.set(frame.width,frame.height,1)
    light.material.color.fromArray(guardian.tint).multiplyScalar(guardian.level)
    light.material.opacity=frame.alpha*guardian.tint[3]
  }
  function shadow(x,y,age,reduced){
    if(age*agility.rate>=agility.frames.length-1)return
    const keys=sample(agility,age)
    if(keys[7]<=0)return
    const mesh=rings.take(keys[7]),m=mesh.material
    mesh.quaternion.fromArray(agility.rotation)
    mesh.scale.fromArray(agility.scale)
    const [dx,height,dz]=agility.position
    mesh.position.set(x+dx,height,y+dz)
    if(m.map===line){
      m.map=line.clone()
      m.alphaMap=smoke.clone()
    }
    // Each ally can enter at a different time, including on a replay seek.
    m.color.setRGB(keys[4],keys[5],keys[6],T.SRGBColorSpace)
    const uv=reduced?agility.frames[30]:keys
    m.map.repeat.fromArray(uv)
    m.map.offset.fromArray(uv,2)
    m.alphaMap.offset.fromArray(agility.scroll).multiplyScalar(reduced?0:age)
  }
  return (hidden,visible,point,reduced)=>{
    for(const u of g.heroes){
      if(u.sharedAuraAt==null||!u.hp)continue
      const age=g.time-u.sharedAuraAt
      if(age<0||age>Math.max(guardian.life,agility.frames.length/agility.rate)||hidden.has(u)||!visible(u))continue
      const {x,y}=point(u)
      if(u.sharedAura==='Guardian')guard(x,y,age)
      if(u.sharedAura==='Agility')shadow(x,y,age,reduced)
    }
    lights.finish()
    rings.finish()
  }
}
