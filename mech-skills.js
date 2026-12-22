import * as T from './lib/three.module.min.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {colorMask,transform} from './mech-spin.js'
import {fieldLift} from './attack-motion.js'
import {clawContact,clawStart,shieldDuration,slamContact} from './liu-shan.js'

// The two forward sweeps share a texture, but each has its own UV tracks.
// Give every simultaneous cast its own transform on the same source image.
function prepare(m,track){
  const mat=m.material
  mat.map=mat.map.clone()
  m.userData.mechTrack=track.map
  if(track.cutoff){
    m.userData.sampleCutoff=track.cutoff
    mat.customProgramCacheKey=()=>'mech-cutoff-'+track.cutoff
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>
         if(sampledDiffuseColor.a < ${track.cutoff}) discard;`)
    }
  }else if(track.mask){
    if(track.drift)mat.alphaMap=mat.alphaMap.clone()
    colorMask(m,track.distort)
  }
  m.matrixAutoUpdate=false
}

async function animatedLayers(scene,data,low,texture){
  const root=transform(data.root)
  const layers=await Promise.all(Object.values(data.layers).filter(l=>!low||l.low).map(async track=>{
    const [map,alphaMap]=await Promise.all([texture(track.map),texture(track.mask)])
    if(alphaMap)alphaMap.offset.fromArray(track.maskOffset)
    if(track.map==='mech-gust')map.wrapS=map.wrapT=T.RepeatWrapping
    const pool=effectPool(scene,track.shape,map,{alphaMap,blending:T.AdditiveBlending})
    return {pool,clip:{frames:track.frames,rate:data.rate},track,local:root.clone().multiply(transform(track))}
  }))
  return {
    draw(age,base,fade){
      for(const {pool,clip,track,local} of layers){
        if(age<0||age*clip.rate>=clip.frames.length-1)continue
        const [u,v,x,y,r,g,b,a]=sample(clip,age)
        if(!a)continue
        const mesh=pool.take(a*fade)
        if(!mesh.userData.mechTrack)prepare(mesh,track)
        const mat=mesh.material
        mat.map.repeat.set(u,v)
        mat.map.offset.set(x,y)
        mat.color.setRGB(r,g,b)
        // Keep the nonuniform scaling above the tilted double-arm sweep.
        mesh.matrix.multiplyMatrices(base,local)
        mesh.matrixWorldNeedsUpdate=true
      }
    },
    finish(){for(const {pool} of layers)pool.finish()}
  }
}

async function landing(scene,data,low,texture){
  const layers=await Promise.all(Object.values(data).filter(l=>!low||l.low).map(async track=>{
    const [map,alphaMap]=await Promise.all([texture(track.map),texture(track.mask)])
    // Each mesh maps a whole UV square to one quadrant. Sample the
    // corresponding quarter of each full circular APK texture.
    map.repeat.set(.5,.5)
    map.offset.set(...track.quadrant)
    if(alphaMap)alphaMap.wrapS=alphaMap.wrapT=T.RepeatWrapping
    return {track,local:transform(track),pool:effectPool(scene,track.shape,map,{alphaMap,blending:T.AdditiveBlending})}
  }))
  return {
    draw(age,p,reduced){
      if(age<0||age>=slamContact)return
      const phase=reduced?.5:age/slamContact
      for(const {track:l,local,pool} of layers){
        const f=particleFrame(l,phase*l.life)
        if(!f)continue
        const m=pool.take(Math.min(1,f.alpha*l.gain)*(reduced?.55:1))
        if(!m.userData.mechTrack)prepare(m,l)
        m.material.color.fromArray(f.rgb).multiplyScalar(l.gain/255)
        if(l.drift)m.material.alphaMap.offset.fromArray(l.drift).multiplyScalar(phase*l.life)
        m.matrix.makeTranslation(p?.x??0,fieldLift,p?.y??1.45).multiply(local)
        const size=f.width*(p?1:.48)
        m.matrix.scale(m.scale.setScalar(size))
        m.matrixWorldNeedsUpdate=true
      }
    },
    finish(){for(const {pool} of layers)pool.finish()}
  }
}

export async function loadMechSkills(scene,data,quality,loader){
  const low=quality==='eco',maps=new Map()
  function texture(key){
    if(!key)return null
    if(!maps.has(key))maps.set(key,loader.loadAsync('assets/'+key+'.png'))
    return maps.get(key)
  }
  const [claw,shield,map,warning]=await Promise.all([
    animatedLayers(scene,data.claw,low,texture),
    animatedLayers(scene,data.charge,low,texture),
    texture('mech-halo'),landing(scene,data.warning,low,texture)
  ])
  const plane=new T.PlaneGeometry()
  const halo=effectPool(scene,{name:'mech-halo',position:plane.attributes.position.array,
    uv:plane.attributes.uv.array,index:plane.index},map,{blending:T.AdditiveBlending})
  const base=new T.Object3D()
  function anchor(p,face,lift){
    const scale=p?1.25:1
    base.position.set(p?.x??0,(p?fieldLift:0)+scale*lift,p?.y??0)
    base.scale.set(p?-scale:scale,scale,scale)
    base.rotation.y=face?Math.atan2(face.x,face.y):0
    base.updateMatrix()
    return base.matrix
  }
  function smash(elapsed,p,face,reduced){
    const age=elapsed-clawStart
    if(age<0)return
    if(reduced){
      if(elapsed>=clawContact&&elapsed<clawContact+.18)
        claw.draw(clawContact-clawStart,anchor(p,face,.65),.5)
    }else claw.draw(age,anchor(p,face,.65),1)
  }
  const joint=new T.Vector3()
  function charge(age,p,camera,reduced,head){
    if(age<0||age>=shieldDuration)return
    const layer=data.charge.halo
    const f=particleFrame(layer,reduced?0:age)
    const fade=reduced?.58:1
    const matrix=anchor(p,null,0)
    // The gameplay center stays put while Spell1_atk lifts the rig.
    // Raise both the shell and billboard by the same amount.
    if(head){
      const lift=head.getWorldPosition(joint).y-data.charge.root.position[1]*base.scale.y
      matrix.elements[13]=Math.max(matrix.elements[13],lift)
    }
    if(!reduced)shield.draw(age,matrix,1)
    const [r,g,b,a]=layer.tint
    const mesh=halo.take(fade*f.alpha*Math.min(1,a*layer.gain))
    mesh.material.color.setRGB(r*f.rgb[0],g*f.rgb[1],b*f.rgb[2]).multiplyScalar(layer.gain/255)
    mesh.position.fromArray(data.charge.root.position).applyMatrix4(matrix)
    if(p)mesh.quaternion.copy(camera.quaternion)
    else scene.getWorldQuaternion(mesh.quaternion).invert().multiply(camera.quaternion)
    mesh.rotateZ(layer.angle+(reduced?0:age*layer.spin))
    mesh.scale.setScalar(f.width*base.scale.y)
  }
  return {charge,smash,warning:warning.draw,finish(){claw.finish();shield.finish();halo.finish();warning.finish()}}
}
