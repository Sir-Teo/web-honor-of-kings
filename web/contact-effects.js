import * as T from './lib/three.module.min.js'
import {effectPool,impactSprites} from './effect-pool.js'
import {boarQuill} from './assets/boar-quill.js'
import {boarSurface} from './models.js'
import {contactLayers,contactFrame} from './contact.js'
import {inSight} from './vision.js'

const translucent=new Set(['contact-feather','contact-dagger-base','contact-punch-ring'])

export async function contactPools(scene,keys,quality){
  const loader=new T.TextureLoader(),groups=contactLayers(quality)
  const maps=new Set(),pools=new Map()
  for(const key of keys)for(const layer of groups[key]||[])maps.add(layer.map)
  await Promise.all([...maps].map(async name=>{
    try{
      const map=await loader.loadAsync('assets/'+name+'.png')
      const pool=impactSprites(scene,'hit-'+name,map,!translucent.has(name))
      pools.set(name,pool)
    }catch(error){console.warn(error)}
  }))
  // If one stream is missing, keep the other layers and the other heroes.
  const ready=new Set(keys.filter(key=>groups[key]?.some(l=>pools.has(l.map))))
  function draw(key,age,x,y,z,seed,reduced,scale=1){
    if(!ready.has(key))return
    for(const layer of groups[key]){
      const pool=pools.get(layer.map)
      if(!pool)continue
      for(let i=0;i<layer.count;i++){
        const frame=contactFrame(layer,age,seed,i,reduced)
        if(!frame)continue
        const sprite=pool.take(),m=sprite.material
        sprite.position.set(x,y,z)
        sprite.scale.set(frame.width*scale,frame.height*scale,1)
        m.rotation=frame.rotation
        const [r,g,b]=layer.tint
        m.color.setRGB(r*frame.rgb[0],g*frame.rgb[1],b*frame.rgb[2]).multiplyScalar(layer.gain/255)
        m.opacity=frame.alpha
        if(!scene.isScene&&m.blending===T.AdditiveBlending)m.alphaMap=m.map
      }
    }
  }
  return {ready,draw,finish(){for(const pool of pools.values())pool.finish()}}
}

function quillPool(scene,surface){
  const pool=effectPool(scene,boarQuill,surface,{transparent:false,depthWrite:true})
  const forward=new T.Vector3(0,0,1),direction=new T.Vector3()
  return {finish:pool.finish,draw(s){
    const {scale,tint}=boarQuill[s.u.buff]
    const mesh=pool.take(1)
    mesh.scale.fromArray(scale)
    mesh.material.color.setRGB(...tint)
    direction.set(s.v.x-s.x,1.25-s.height,s.v.y-s.y).normalize()
    mesh.quaternion.setFromUnitVectors(forward,direction)
    mesh.rotateZ(Math.PI/2)
    // The long axis ends at the point that will make contact.
    mesh.position.set(s.x,s.height,s.y).addScaledVector(direction,-scale[2]*boarQuill.tip)
  }}
}

export async function battleContacts(scene,game){
  const ids=game.heroes.map(u=>u.hero.id)
  if(ids.includes(166))ids.push('valiant')
  const [pools,surface]=await Promise.all([
    contactPools(scene,[...ids,'lane2','lane3','lizard','boar','piglet','venom'],game.settings.quality),
    boarSurface().catch(()=>null)
  ])
  const quills=surface&&quillPool(scene,surface)
  if(quills)pools.ready.add('quill')
  return {ready:pools.ready,draw(visible,reduced,flight){
    for(const f of game.fx){
      if(f.kind!=='contact'||!visible(f.p)||!inSight(game,f.p,game.player.team))continue
      const {x,y}=f.p
      pools.draw(f.contact,game.time-f.start,x,f.height,y,f.start*97+x*13+y*17,reduced)
    }
    // The flight list is already culled for camera and team vision.
    for(const s of flight.shots){
      if(s.venom)pools.draw('venom',flight.time-s.release,s.x,s.height,s.y,s.release,reduced)
      if(s.quill)quills?.draw(s)
    }
    quills?.finish()
    pools.finish()
  }}
}
