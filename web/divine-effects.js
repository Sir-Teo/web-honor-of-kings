import * as T from './lib/three.module.min.js'
import {thunderFist} from './devara.js'
import {inSight} from './vision.js'

// One model per hero. Both effects finish before the next swing can start.
export async function divineEffects(scene,game){
  const loader=new T.TextureLoader()
  const data=await fetch('assets/divine.json').then(r=>r.json())
  async function model(key,texture){
    const part=data[key],map=await loader.loadAsync('assets/'+texture+'.png')
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(part.position,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2))
    geometry.setIndex(part.index)
    geometry.computeVertexNormals()
    map.colorSpace=T.SRGBColorSpace
    const settings={map,transparent:true,depthWrite:false,side:T.DoubleSide}
    const material=key==='fist'?new T.MeshMatcapMaterial({...settings,color:0x66dfff}):
      new T.MeshBasicMaterial({...settings,blending:T.AdditiveBlending})
    if(key==='fist'){
      // The source stream stores a low-contrast mask in alpha. Preserve
      // its texture while keeping the knuckles opaque at initial contact.
      material.depthWrite=true
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
          '#include <map_fragment>\ndiffuseColor.a = opacity * min(1.0, sampledDiffuseColor.a * 3.0);')
      }
    }
    const mesh=new T.Mesh(geometry,material)
    mesh.name=part.name
    mesh.visible=false
    scene.add(mesh)
    return mesh
  }
  const [fist,ring]=await Promise.all([
    game.heroes.some(u=>u.hero.id===537)&&model('fist','divine-fist'),
    game.heroes.some(u=>u.hero.id===110)&&model('ring','feather-ring')
  ])
  const up=new T.Vector3(0,1,0),dir=new T.Vector3()
  return (visible,now=game.time,wish=false)=>{
    if(fist)fist.visible=false
    if(ring)ring.visible=false
    for(const f of game.fx){
      if(f.kind!=='fist'&&f.kind!=='featherRelease')continue
      if(wish&&f.waveForm!=null)continue
      const point=f.kind==='fist'?thunderFist(f,now):f.p
      if(!point||!visible(point)||!inSight(game,point,game.player.team))continue
      const a=(game.time-f.start)/f.duration
      if(f.kind==='fist'&&fist){
        // The knuckles sit one unit above the wrist on local Y.
        dir.set(point.x-f.p.x,-.35,point.y-f.p.y).normalize()
        fist.visible=true
        fist.quaternion.setFromUnitVectors(up,dir)
        const length=f.r*(1-.32*a)
        fist.scale.setScalar(length)
        fist.position.set(point.x,1.15,point.y).addScaledVector(dir,-length+.7*a)
        fist.material.opacity=Math.min(1,(1-a)*1.7)
      }else if(ring){
        ring.visible=true
        ring.position.set(point.x,f.height,point.y)
        ring.rotation.set(0,f.yaw,a*Math.PI,'YXZ')
        ring.scale.setScalar(.65+1.3*a)
        ring.material.opacity=.48*(1-a)
      }
    }
  }
}
