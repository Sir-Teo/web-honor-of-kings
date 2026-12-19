import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

export async function soulMaps(loader,{qiu_an,wind}){
  return Promise.all([...qiu_an.maps,...wind.maps].map(async layer=>{
    const map=await loader.loadAsync('assets/'+layer.texture)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.repeat.fromArray(layer.repeat)
    map.offset.fromArray(layer.offset)
    return map
  }))
}

// The roster admits one Lu Bu. The billboard and the rotating wind around
// it can stay allocated between casts, including while the hero is hidden.
export function soulShield(scene,{shield,souls},[orb,stream,mask]){
  const {wind,qiu_an:globe}=souls
  const preview=!scene.isScene
  orb.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map:orb,rotation:globe.angle,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
  sprite.name='qiu_an'
  sprite.visible=false
  scene.add(sprite)
  const shell=effectPool(scene,shield,stream,{alphaMap:mask,blending:T.AdditiveBlending})
  let used=false
  const origin=new T.Vector3()
  function draw(age,u,bone,reduced){
    const time=reduced?wind.life/2:age
    const a=particleFrame(globe,time),b=particleFrame(wind,time)
    if(!a&&!b)return
    if(bone){
      bone.getWorldPosition(origin)
      origin.y-=wind.position[1]
    }else origin.set(u?.x||0,0,u?.y||0)
    const scale=preview?.79:1
    const fade=preview?Math.min(1,Math.max(0,(34/30-age)*6)):1
    const strength=u?.soulSize ? .7+.3*u.shield/u.soulSize : 1
    if(a){
      used=sprite.visible=true
      sprite.position.fromArray(globe.position).multiplyScalar(scale).add(origin)
      sprite.scale.fromArray(globe.scale).multiplyScalar(a.width*scale)
      sprite.material.opacity=a.alpha*fade*strength
      sprite.material.color.setRGB(...a.rgb).multiplyScalar(globe.gain/255)
    }
    if(b){
      const mesh=shell.take(b.alpha*fade*strength)
      mesh.position.fromArray(wind.position).multiplyScalar(scale).add(origin)
      mesh.quaternion.fromArray(wind.rotation)
      mesh.scale.fromArray(wind.scale).multiplyScalar(b.width*scale)
      mesh.material.color.setRGB(...b.rgb).multiplyScalar(wind.gain/255)
      // The stream is white with detail in alpha, including the second
      // texture. Three's default alpha map reads the green channel.
      if(!mesh.userData.wind){
        mesh.material.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace('#include <alphamap_fragment>',
            'diffuseColor.a *= mix(0.38,1.0,texture2D(alphaMap,vAlphaMapUv).a);')
        }
        mesh.userData.wind=true
      }
      stream.offset.x=wind.maps[0].offset[0]+(reduced?0:age*wind.scroll)
    }
  }
  return {draw,finish(){
    if(!used)sprite.visible=false
    used=false
    shell.finish()
  }}
}
