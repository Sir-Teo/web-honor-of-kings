import * as T from './lib/three.module.min.js'
import {effectPool,impactSprites,sample} from './effect-pool.js'

// Unity's ms and fazhen parents have different scales. Keep the two groups
// independent so the opening feather animation never shrinks the warning.
export async function formationLayers(scene,data,feathers,low,teams){
  const {meshes,poses,clips,blessing}=data.formation
  const loader=new T.TextureLoader(),pools={}
  const load=name=>loader.loadAsync('assets/garuda-'+name+'.png')
  const names=['remnant','blessing']
  if(teams.has('ally'))names.push('crest')
  if(!low)names.push('ground')
  if(teams.has('enemy')){
    names.push('hostile')
    if(!low)names.push('rim')
  }
  const [aura,gold]=await Promise.all([load('aura'),feathers,...names.map(async name=>{
    const map=await load(name)
    pools[name]=effectPool(scene,meshes[name==='hostile'?'crest':name],map,{})
  })])
  const glow=impactSprites(scene,'anguang',aura,true)
  for(const name of ['dart','blades']){
    pools[name]=effectPool(scene,data[name],gold,{color:new T.Color(1.65,3.2,1.15)})
  }

  const rotation=new T.Quaternion()
  function layer(name,node,base,x,z,scale,alpha,y=node.p[1]){
    const mesh=pools[name].take(alpha)
    rotation.fromArray(base.q)
    mesh.position.fromArray(node.p)
    mesh.position.y=y
    mesh.position.applyQuaternion(rotation)
    mesh.position.x=x+scale*mesh.position.x
    mesh.position.y=scale*(mesh.position.y+base.p[1])+.05
    mesh.position.z=z+scale*mesh.position.z
    mesh.quaternion.fromArray(node.q).premultiply(rotation)
    mesh.scale.fromArray(node.s).multiplyScalar(scale)
    return mesh
  }
  function draw(x,z,t,r,enemy,reduced){
    const side=enemy?'enemy':'ally'
    const pose=poses[side+(low?4:3)],clip=clips[side]
    if(t<0||t*clip.rate>=clip.frames.length-1)return
    // Sample by absolute age even on backwards seeks. Activation is a
    // discrete GameObject switch, unlike the interpolated material tracks.
    const [height,size,dart,blades,crest,ground,rim,fade,red,green,blue]=sample(clip,t)
    const frame=clip.frames[Math.floor(t*clip.rate)]
    const scale=r/3.32,floor=scale*pose.floor.s[0]
    if(frame[13]&&pose.ground&&ground>0)layer('ground',pose.ground,pose.base,x,z,floor,ground).renderOrder=-3
    if(frame[14]&&pose.rim&&rim>0){
      const edge=layer('rim',pose.rim,pose.base,x,z,floor,rim)
      edge.material.color.setRGB(.85,.4,.2,T.SRGBColorSpace)
      edge.renderOrder=-2
    }
    if(frame[12]&&crest>0)layer(enemy?'hostile':'crest',pose.crest,pose.base,x,z,floor,crest).renderOrder=-1
    if(frame[11]){
      const k=reduced?scale:scale*size
      const central=layer('dart',pose.dart,pose.base,x,z,k,dart,reduced?pose.dart.p[1]:height)
      central.material.color.setRGB(1.65,3.2,1.15)
      const wings=layer('blades',pose.blades,pose.base,x,z,k,blades)
      if(!reduced){
        central.rotateZ(t*pose.dart.spin*Math.PI/180)
        wings.rotateZ(t*pose.blades.spin*Math.PI/180)
      }
    }
    if(frame[15]&&fade>0){
      const end=layer('remnant',pose.remnant,pose.base,x,z,floor,fade)
      end.material.color.setRGB(red,green,blue,T.SRGBColorSpace)
    }
  }
  function burst(x,z,t,r){
    const {clip,base,burst}=blessing
    if(t<0||!clip.frames[Math.floor(t*clip.rate)]?.[1])return
    // Approximate the dissolving shader with the exported cutoff curve.
    const [cutoff]=sample(clip,t)
    layer('blessing',burst,base,x,z,r/4.45,Math.min(1,1-cutoff))
  }
  const tint=new T.Color().setRGB(...blessing.rgb.map(v=>v/255),T.SRGBColorSpace)
  function shield(x,z,t){
    if(t<0||t>=3)return
    const sprite=glow.take()
    sprite.position.set(x,blessing.height,z)
    sprite.scale.setScalar(blessing.size)
    sprite.material.color.copy(tint)
    sprite.material.opacity=.8
  }
  // The menu uses the same piercing feather as battle. Share the
  // formation's pool so switching between previews retires the old dart.
  function previewDart(x,y,z,alpha){
    const mesh=pools.dart.take(alpha)
    mesh.position.set(x,y,z)
    mesh.rotation.set(0,0,0)
    mesh.scale.set(.44,.44,.57)
    mesh.material.color.setRGB(1.65,2.25,1.15)
  }
  function finish(){
    for(const pool of Object.values(pools))pool.finish()
    glow.finish()
  }
  return {draw,burst,shield,previewDart,finish}
}
