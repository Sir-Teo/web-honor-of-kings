import {golemBuffDuration} from './jungle.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

function crystalHighlight(scene,layer,textures){
  // Each buff has its own UV velocities, shared by all current holders.
  const [map,alphaMap]=textures.map(texture=>{
    const copy=texture.clone()
    copy.wrapS=copy.wrapT=T.RepeatWrapping
    return copy
  })
  const pool=effectPool(scene,layer,map,{
    alphaMap,blending:T.AdditiveBlending,opacity:.6,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
    color:new T.Color().fromArray(layer.tint).multiplyScalar(layer.gain),
    onBeforeCompile(shader){
      shader.uniforms.crystalFade={value:new T.Vector2(layer.threshold,layer.width*.5)}
      shader.fragmentShader='uniform vec2 crystalFade;\n'+shader.fragmentShader.replace(
        '#include <alphamap_fragment>',
        'diffuseColor.a *= smoothstep(crystalFade.x, crystalFade.x+crystalFade.y, texture2D(alphaMap,vAlphaMapUv).g);')
    }
  })
  map.colorSpace=T.NoColorSpace
  const [u,v,x,y]=layer.speed
  const fade={threshold:layer.threshold,width:layer.width*.5}
  return {
    draw(base,time){
      map.offset.set(u*time,v*time)
      alphaMap.offset.set(layer.offset[0]+x*time,layer.offset[1]+y*time)
      const mesh=pool.take()
      mesh.userData.crystalFade=fade
      mesh.position.copy(base.position)
      mesh.scale.copy(base.scale)
      mesh.quaternion.copy(base.quaternion)
    },
    finish:pool.finish
  }
}

export async function golemBuffs(scene,game,point=u=>u){
  const loader=new T.TextureLoader()
  const [parts,masks]=await Promise.all([
    fetch('assets/golem-buffs.json').then(r=>r.json()),
    game.settings.quality==='eco'?null:Promise.all(['noise','line'].map(name=>
      loader.loadAsync('assets/golem-'+name+'.png'))).catch(()=>null)
  ])
  const effects=await Promise.all(Object.entries(parts).map(async([key,part])=>{
    const [map,glow]=await Promise.all(['crystals','ground'].map(name=>loader.loadAsync('assets/'+key+'-'+name+'.png')))
    const ground=effectPool(scene,part.ground,glow,{blending:T.AdditiveBlending,opacity:.72})
    const size=new T.Vector3().fromArray(part.ground.scale).multiplyScalar(key==='azure'?2.1:2.25)
    const pool=effectPool(scene,part,map,{transparent:false,depthWrite:true})
    const rotation=new T.Quaternion().fromArray(part.rotation).normalize()
    const scale=new T.Vector3().fromArray(part.scale).multiplyScalar(key==='azure'?2:2.3)
    const highlight=masks&&part.highlight?crystalHighlight(scene,part.highlight,masks):null
    return {key,highlight,ground,size,part,pool,rotation,scale,rate:T.MathUtils.degToRad(part.degreesPerSecond)}
  }))
  return (hidden,visible,reduced)=>{
    const t=game.time
    for(const {key,highlight,ground,size,part,pool,rotation,scale,rate} of effects){
      for(const u of game.heroes){
        if(!(u[key]>t)||hidden.has(u)||!visible(u))continue
        const {x,y}=point(u)
        const halo=ground.take()
        halo.position.set(x,.09,y)
        halo.scale.copy(size)
        halo.quaternion.fromArray(part.ground.rotation)
        const mesh=pool.take()
        mesh.position.set(x,.1,y)
        mesh.scale.copy(scale)
        mesh.rotation.set(0,reduced?0:rate*(golemBuffDuration+t-u[key]),0)
        mesh.quaternion.multiply(rotation)
        highlight?.draw(mesh,reduced?0:t*.1)
      }
      highlight?.finish()
      ground.finish()
      pool.finish()
    }
  }
}
