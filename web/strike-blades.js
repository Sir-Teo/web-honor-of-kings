import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

// The animator switches whole renderers off. Only interpolate between
// enabled frames so a seek never revives a cut after its last key.
export function bladeFrame(frames,frame){
  const i=Math.floor(frame),a=frames[i],b=frames[i+1]
  if(!a||!b)return a
  return a.map((v,j)=>v+(b[j]-v)*(frame-i))
}

export function strikeBlades(scene,data,texture,low){
  const {name,uv,index,rgba,gain,rate}=data
  const maxU=Math.max(...uv.filter((_,i)=>i%2===0))
  const layers=data.cuts.filter(c=>!low||c.low).map(cut=>{
    const mesh={name,uv,index,rgba,position:cut.position}
    const blending=cut.dark?T.NormalBlending:T.AdditiveBlending
    return {cut,pool:effectPool(scene,mesh,texture,{blending})}
  })
  function draw(age,x,z,yaw,length,scale=1){
    if(age<0||age>=.5)return
    // The tail extends 8.52 units behind the caster on a full 9-unit
    // dash. Shorten only its forward axis when the route hits terrain.
    const travel=Math.min(1,length/9)
    for(const {pool,cut} of layers){
      if(cut.trail&&!travel)continue
      const values=bladeFrame(cut.frames,age*rate)
      if(!values)continue
      const [sx,tx,r,g,b,a]=values
      if(a<=0||tx>=1||tx+maxU*sx<=0)continue
      const mesh=pool.take(a)
      const m=mesh.material
      if(m.map===texture)m.map=texture.clone()
      m.map.repeat.set(sx,1)
      m.map.offset.set(tx,0)
      m.color.setRGB(r*gain,g*gain,b*gain)
      mesh.renderOrder=cut.dark?-1:1
      mesh.position.set(x,0,z)
      mesh.rotation.y=yaw
      mesh.scale.set(scale,scale,scale*(cut.trail?travel:1))
    }
  }
  return {draw,finish(){for(const {pool} of layers)pool.finish()}}
}
