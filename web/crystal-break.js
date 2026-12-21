import * as T from './lib/three.module.min.js'
import {crystalCameras} from './assets/terrain/crystal-camera.js'
import {effectPool,sample} from './effect-pool.js'
import {particleFrame} from './particle-frame.js'

// Station DM fractures on frame 150 of the 30 Hz clip. The effect
// animation runs at twice that rate against the same timeline.
export const crystalStart=4.05
const fractureTime=5-crystalStart

export function crystalCamera(){
  const camera=new T.PerspectiveCamera()
  return (base,w,h,elapsed)=>{
    const {offset:[x,y,z],pitch,fov,near,far}=crystalCameras[base.team]
    if(camera.aspect!==w/h||camera.fov!==fov||camera.near!==near||camera.far!==far){
      Object.assign(camera,{aspect:w/h,fov,near,far})
      camera.updateProjectionMatrix()
    }
    // Settle at the prefab pose by frame 150. Preserve a square of action
    // around the base when the shorter screen dimension is horizontal.
    const approach=Math.max(0,1-elapsed/fractureTime)**3
    const angle=pitch*Math.PI/180
    const depth=y*Math.sin(angle)+z*Math.cos(angle)
    const retreat=depth*(Math.max(1,h/w)*(1+.45*approach)-1)
    camera.position.set(base.x+x,y,base.y+z)
    camera.rotation.set(-angle,0,0)
    camera.translateZ(retreat)
    return camera
  }
}

function emitter(mesh,transform,size){
  mesh.quaternion.fromArray(transform.rotation)
  mesh.position.fromArray(transform.position)
  mesh.scale.fromArray(transform.scale).multiplyScalar(size)
}

function shade(mesh,frame,strength){
  const [r,g,b]=frame.rgb
  mesh.material.color.setRGB(r/255,g/255,b/255)
  mesh.material.opacity=frame.alpha*strength
}

// Use one tile of the APK's 2x2 fragment sheet per particle. Distribute
// launch directions deterministically within the prefab's emission cone.
function fragments(group,sheet,source){
  const {speed,angle,size,count,gravity}=source
  const pieces=[]
  for(let i=0;i<count;i++){
    const map=sheet.clone()
    map.repeat.set(.5,.5)
    map.offset.set((i%2)*.5,Math.floor(i/2)*.5)
    const material=new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
    const mesh=new T.Mesh(new T.PlaneGeometry(),material)
    mesh.renderOrder=96
    mesh.name='Suipian_a_0002'
    const pitch=(.47+.49*((i*3)%count)/count)*angle*Math.PI/180
    const yaw=i*2*Math.PI/count+.45
    const v=T.MathUtils.lerp(...speed,(i+.5)/count)
    const velocity=new T.Vector3(Math.sin(pitch)*Math.cos(yaw),Math.cos(pitch),Math.sin(pitch)*Math.sin(yaw))
    velocity.multiplyScalar(v*.8)
    mesh.scale.setScalar(T.MathUtils.lerp(...size,1-i/count))
    group.add(mesh)
    pieces.push({mesh,velocity})
  }
  return (age,camera)=>{
    const frame=particleFrame(source,age)
    for(const {mesh,velocity} of pieces){
      mesh.visible=!!frame
      if(!frame)continue
      shade(mesh,frame,1)
      mesh.position.copy(velocity).multiplyScalar(age)
      mesh.position.y+=1.25-.5*9.81*gravity*age*age
      mesh.quaternion.copy(camera.quaternion)
      mesh.rotateZ(4*age+velocity.x)
    }
  }
}

export async function crystalBreak(scene,tex){
  const [data,impact,tiles,glow,...maps]=await Promise.all([
    fetch('assets/crystal-break.json').then(r=>r.json()),
    tex('crystal-impact'),tex('crystal-fragments'),tex('crystal-glow'),
    ...[0,1].flatMap(i=>[tex('crystal-ring'+i),tex('crystal-beam'+i)])
  ])
  const group=new T.Group()
  group.name='jidibaozha'
  group.visible=false
  scene.add(group)
  const additive={blending:T.AdditiveBlending}
  const ground=effectPool(group,data.ground,impact,{}).take()
  ground.renderOrder=90
  const flash=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    ...additive,map:glow,transparent:true,depthWrite:false,depthTest:false
  }))
  flash.name='glow_CPdr_lqy_004'
  flash.renderOrder=100
  group.add(flash)
  const rings=[],beams=[]
  for(let i=0;i<2;i++){
    const ring=effectPool(group,data.ring,maps[i*2],additive).take()
    const beam=effectPool(group,data.beam,maps[i*2+1],additive).take()
    ring.renderOrder=92
    beam.renderOrder=94
    ring.visible=beam.visible=false
    rings.push(ring)
    beams.push(beam)
  }
  const scatter=fragments(group,tiles,data.fragments)
  return (base,camera,elapsed)=>{
    const {team}=base,track=data.teams[team]
    group.visible=true
    group.position.set(base.x,0,base.y)
    const row=sample({rate:data.rate,frames:track.frames},elapsed)
    const age=elapsed-fractureTime
    ground.visible=age>0
    ground.position.fromArray(row)
    ground.scale.fromArray(row,3)
    ground.quaternion.fromArray(track.rotation)
    ground.material.color.fromArray(row,6).multiplyScalar(2)
    ground.material.opacity=row[9]
    ground.material.alphaTest=row[10]*row[9]
    const ring=rings[team],beam=beams[team]
    ring.visible=row[15]>0
    if(ring.visible){
      // Widen the ring with the ground mesh as the platform opens.
      emitter(ring,track.ring,track.ring.size*row[3]/85)
      ring.material.color.fromArray(row,11).multiplyScalar(row[15])
      ring.material.opacity=row[14]*.44
    }
    const column=particleFrame(track.beam,crystalStart+elapsed)
    beam.visible=!!column
    if(column){
      emitter(beam,track.beam,column.width)
      // The source keeps its vertical scale while the beam narrows.
      beam.scale.z=track.beam.scale[2]*track.beam.depth
      beam.position.y-=.65
      shade(beam,column,.62)
    }
    scatter(age,camera)
    // Draw the flash facing the camera. Carry the beam color up to the
    // delayed burst, then follow the source particle's size and gradient.
    const burst=particleFrame(track.flash,elapsed+crystalStart-track.flash.delay)
    flash.visible=!!burst||!!column
    if(flash.visible){
      flash.position.set(0,track.flash.height,0)
      flash.quaternion.copy(camera.quaternion)
      flash.scale.setScalar(burst?burst.width*.14:5+9*elapsed)
      shade(flash,burst||column,burst?.86:1.4*elapsed**3)
    }
  }
}
