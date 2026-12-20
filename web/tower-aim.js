import * as T from './lib/three.module.min.js'
import {towerAim} from './assets/tower-aim.js'
import {curveValue,particleFrame} from './particle-frame.js'
import {warningMargin} from './structures.js'
import {dist} from './kits.js'

// The package supplies the curve but not the input used by the native client.
export function rangeOpacity(d,player){
  const proximity=1-(dist(d,player)-d.range)/warningMargin
  return Math.max(0,Math.min(1,curveValue(towerAim.range,proximity)))
}

const {acquire,lock,hatred}=towerAim
export function reticleFrame(d,t,reduced){
  const age=t-Math.max(d.focusAt??0,d.stun||0)
  if(age<0)return
  if(reduced)return particleFrame(lock,lock.life*lock.width.at(-1)[0])
  if(age<acquire.duration){
    const frame=particleFrame(acquire,age)
    if(frame)frame.acquire=true
    return frame
  }
  // Run both clocks from acquisition. Loop between matching endpoints so
  // a sustained lock never fades back to zero or restarts on a new shot.
  const start=lock.width[0][0]*lock.life,end=lock.width.at(-1)[0]*lock.life
  const frame=particleFrame(lock,age<end?age:start+(age-start)%(end-start))
  if(age>=end)frame.alpha=1
  return frame
}

// Hold the fully visible pose until the threat ends. A lingering exit
// animation could suggest that a cancelled attack is still committed.
export function threatPoses(){
  const seen=new WeakMap()
  const full=hatred.rows.findIndex(row=>row[2]===1)
  const [x,y]=hatred.rows[full]
  return (u,active,t,reduced)=>{
    if(!active){seen.delete(u);return}
    let current=seen.get(u)
    if(!current||current.life!==u.life||current.start>t){
      current={life:u.life,start:t}
      seen.set(u,current)
    }
    const index=reduced?full:Math.min(full,Math.floor((t-(u.replayThreat?.start??current.start))*hatred.rate+1e-6))
    const [left,top,scale]=hatred.rows[index]
    return {dx:left-x,dy:y-top,scale}
  }
}

// The APK uses horizontal billboards. Put them in the depth-tested world
// or under the Canvas actors so the middle of the sprite stays at their feet.
export async function groundReticles(scene,tex){
  const maps=await Promise.all(['defense-lock','defense-acquire'].map(tex))
  const layers=[lock,acquire]
  const size=frame=>6.4*frame.width
  if(scene){
    const meshes=maps.map((map,i)=>{
      const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
      material.color.fromArray(layers[i].color[0],1)
      const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material)
      mesh.name=i?'Defense acquire':'Defense lock'
      mesh.rotation.x=-Math.PI/2
      mesh.visible=false
      scene.add(mesh)
      return mesh
    })
    return {place(frame,p){
      meshes[0].visible=meshes[1].visible=false
      if(!frame)return
      const mesh=meshes[frame.acquire?1:0]
      mesh.visible=true
      mesh.material.opacity=frame.alpha
      mesh.position.set(p.x,.14,p.y)
      mesh.scale.setScalar(size(frame))
    }}
  }

  const sprite=document.createElement('canvas')
  sprite.dataset.particle='defense-acquire'
  sprite.width=sprite.height=maps[1].image.width
  const mask=sprite.getContext('2d')
  mask.drawImage(maps[1].image,0,0)
  const pixels=mask.getImageData(0,0,sprite.width,sprite.height)
  const tint=acquire.color[0]
  for(let i=0;i<pixels.data.length;i+=4){
    for(let j=0;j<3;j++)pixels.data[i+j]*=tint[j+1]
  }
  mask.putImageData(pixels,0,0)
  return {paint(frame,ctx,[x,y],scale,aspect){
    const r=scale*size(frame)/2
    ctx.save()
    ctx.globalAlpha*=frame.alpha
    ctx.drawImage(frame.acquire?sprite:maps[0].image,x-r,y-r*aspect,2*r,2*r*aspect)
    ctx.restore()
  }}
}
