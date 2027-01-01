import * as T from './lib/three.module.min.js'
import {firstlightBurst,firstlightDuration} from './firstlight.js'
import {firstlightArt as art} from './assets/firstlight.js'
import {effectPool,sample} from './effect-pool.js'

export async function firstlightEffects(scene,model,band){
  const loader=new T.TextureLoader()
  const [rays,noise]=await Promise.all(['cudgel-ray','rescue-mask'].map(k=>loader.loadAsync('assets/'+k+'.png')))
  return firstlightPool(scene,model,band,rays,noise)
}

export function firstlightPool(scene,model,band,rays,noise){
  // The material references survive, but the detached pixels aren't mapped.
  // Use the existing light band, noise and ray textures on the mobile tracks.
  const options={blending:T.AdditiveBlending}
  const shell={...model.mesh,name:'Firstlight'}
  const rim=effectPool(scene,shell,band,options)
  const filaments=effectPool(scene,shell,band,{...options,alphaMap:noise})
  const rgba=art.mesh.alpha.flatMap(a=>[1,1,1,a])
  const burst=effectPool(scene,{...art.mesh,rgba},rays,{...options,alphaMap:band})
  const [lift,sx,sy,sz]=art.pose

  function place(pool,tint,fade,p,height){
    const [r,g,b,a,gain]=tint
    const mesh=pool.take(a*fade)
    mesh.material.color.setRGB(r*gain,g*gain,b*gain,T.SRGBColorSpace)
    mesh.position.set(p.x,height,p.y)
    return mesh
  }
  function dome(pool,layer,p,height,age,reduced){
    const fade=reduced?1:Math.min(1,Math.max(.2,age/layer.fade))
    const mesh=place(pool,layer.tint,fade,p,height+1-.72)
    mesh.quaternion.fromArray(model.rotation)
    mesh.scale.set(1.1,1,1)
    const mat=mesh.material
    if(mat.map===band){
      mat.map=band.clone()
      if(mat.alphaMap){
        mat.alphaMap=noise.clone()
        mat.alphaMap.wrapS=T.RepeatWrapping
        mat.alphaMap.repeat.x=4
      }
    }
    mat.map.offset.y=pool===rim?.37:.13
    if(mat.alphaMap)mat.alphaMap.offset.x=reduced?0:age*.24
  }
  function draw(p,height,age,reduced){
    if(age<0||age>=firstlightDuration)return
    dome(rim,art.dun02,p,height,age,reduced)
    dome(filaments,art.dun03,p,height,age,reduced)
    if(reduced||age>=firstlightBurst)return
    const frame=sample(art.clip,age)
    for(let i=0;i<2;i++){
      const mesh=place(burst,art.ray,1,p,height+lift)
      mesh.scale.set(1.1*sx,sy,sz)
      mesh.rotation.set(-Math.PI/2,0,frame[i]*Math.PI/180,'YXZ')
      const m=mesh.material
      if(m.alphaMap===band){
        m.alphaMap=band.clone()
        m.alphaMap.wrapT=T.ClampToEdgeWrapping
        m.alphaMap.repeat.y=art.clip.repeat
      }
      m.alphaMap.offset.y=frame[2+i]
    }
  }
  function finish(){
    rim.finish()
    filaments.finish()
    burst.finish()
  }
  return {draw,finish}
}
