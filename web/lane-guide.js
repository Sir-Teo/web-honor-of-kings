import * as T from './lib/three.module.min.js'
import {laneGuides} from './assets/lane-guides.js'
import {effectPool} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'
import {openingActive} from './lanes.js'

// Walk the same sub-unit samples as the minimap, by distance. The first
// bends have different lengths for each role, especially the two partners.
export function guidePath({points}){
  const distance=[0]
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    distance.push(distance[i-1]+Math.hypot(b.x-a.x,b.y-a.y))
  }
  return d=>{
    let i=1
    while(i<distance.length&&distance[i]<=d)i++
    if(i===distance.length)return
    const a=points[i-1],b=points[i],f=(d-distance[i-1])/(distance[i]-distance[i-1])
    return {x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y),angle:Math.atan2(b.x-a.x,a.y-b.y)}
  }
}

export function openingFrames(arrow,time,reduced){
  const frames=[]
  // One burst at zero followed by continuous emission. Once the trail is
  // full, reuse its steady phase when motion is disabled.
  const t=reduced?arrow.life-.5/arrow.rate:time
  for(let i=Math.floor(t*arrow.rate);i>=0&&i>(t-arrow.life)*arrow.rate;i--){
    const age=t-i/arrow.rate,frame=particleFrame(arrow,age)
    if(frame)frames.push({...frame,distance:arrow.offset+age*arrow.speed})
  }
  return frames
}

export async function laneGuide(scene,game,guide,tex){
  const group=new T.Group()
  group.name='Opening lane guide'
  group.visible=false
  scene.add(group)
  const {key}=guide
  const source=laneGuides[key]||laneGuides.farm
  const [icon,light,arc,chevron]=await Promise.all([
    tex((laneGuides[key]?'lane-':'branch-')+key),
    tex('meteor-impact'),tex('lane-ring'),source.arrow.mesh.uv?tex('lane-arrow'):null
  ])
  const at=guidePath(guide)
  // The mid route passes through the crystal. Put its emblem beyond the
  // structure and keep each side marker clear of the crystal's footprint.
  const start={clash:7,jungle:7,mid:14,roam:11,farm:11}[key],center=at(start)
  function disc(name,map,order){
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,
      blending:map===icon?T.NormalBlending:T.AdditiveBlending})
    const mesh=new T.Mesh(new T.PlaneGeometry(),material)
    mesh.name='Opening '+name
    mesh.renderOrder=order
    mesh.position.set(center.x,.12,center.y)
    mesh.rotation.x=-Math.PI/2
    group.add(mesh)
    return mesh
  }
  const glow=disc('glow',light,1),badge=disc(key,icon,2)
  const rings=[disc('ring',arc,3),disc('ring',arc,3)]
  const arrows=effectPool(group,source.arrow.mesh,chevron,{blending:T.AdditiveBlending})
  function paint(mesh,frame,width,opacity){
    mesh.scale.setScalar(width)
    mesh.material.color.setRGB(...frame.rgb.map(x=>x/255),T.SRGBColorSpace)
    mesh.material.opacity=frame.alpha*opacity
  }
  function update(reduced,ending){
    const {player,time:t}=game
    const remaining=guide.until-t
    const active=ending==null&&game.winner==null&&openingActive(game,guide)
    group.visible=active&&Math.hypot(player.x-center.x,player.y-center.y)<17
    if(!group.visible)return
    const time=reduced?0:t,opacity=reduced?1:Math.min(1,remaining)
    const symbol=particleFrame(source.emblem,time)
    const bloom=particleFrame(source.glow,time)
    const rim=particleFrame(source.ring,time)
    paint(glow,bloom,bloom.width,opacity)
    paint(badge,symbol,symbol.width,opacity)
    for(const [i,ring] of rings.entries()){
      ring.rotation.z=time*source.ring.spin+i*Math.PI
      paint(ring,rim,Math.max(symbol.width*1.27,rim.width),opacity)
    }
    for(const frame of openingFrames(source.arrow,t,reduced)){
      const point=at(start+frame.distance)
      if(!point)continue
      const mesh=arrows.take(frame.alpha)
      mesh.position.set(point.x,.14,point.y)
      mesh.rotation.set(-Math.PI/2,0,-point.angle)
      paint(mesh,frame,frame.width,opacity)
    }
    arrows.finish()
  }
  return {group,update}
}
