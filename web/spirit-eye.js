import * as T from './lib/three.module.min.js'
import {canvasStage} from './canvas-stage.js'
import {effectPool,sample} from './effect-pool.js'

// Project the small floating effect once at the source frame rate. Both
// battlefield renderers can then show it above the occluding brush.
export async function spiritEye(tex){
  const [{parts,rotation,rise,loop},mask,glow]=await Promise.all([
    fetch('assets/spirit-eye.json').then(r=>r.json()),tex('tower-mask'),tex('crystal-glow')
  ])
  const stage=canvasStage('eco'),group=new T.Group()
  const camera=new T.OrthographicCamera(-1.125,1.125,.75,-.75,.1,10)
  camera.position.z=4
  stage.setSize(96,64)
  group.quaternion.fromArray(rotation)
  // The original detached texture streams are unidentified. Keep the
  // prefab's vertex opacity and use the APK's tower mask and crystal glow.
  const maps=[mask,glow,glow.clone()]
  for(const [i,data] of parts.entries()){
    const map=maps[i],crop=[.27,.28,.81][i]
    map.repeat.setScalar(crop)
    map.offset.setScalar((1-crop)/2)
    const color=new T.Color().fromArray(data.color).multiplyScalar([.24,1,3][i])
    const mesh=effectPool(group,data,map,{color,depthTest:false,
      blending:i?T.AdditiveBlending:T.NormalBlending}).take()
    mesh.position.fromArray(data.pose.position)
    mesh.quaternion.fromArray(data.pose.rotation)
    mesh.scale.fromArray(data.pose.scale)
    mesh.renderOrder=i
  }
  const end=rise.frames.at(-1)
  let last,dy
  return (ctx,x,y,size,elapsed,reduced)=>{
    const frame=reduced?rise.frames.length-1:Math.floor(elapsed*rise.rate)
    if(last!==frame){
      last=frame
      const pose=sample(rise,frame/rise.rate)
      const t=Math.max(0,frame-rise.frames.length+1)/rise.rate
      const hover=sample(loop,t%((loop.frames.length-1)/loop.rate))
      group.scale.fromArray(pose,3)
      dy=end[1]-pose[1]-hover[1]
      maps[2].offset.x=(1-maps[2].repeat.x)/2+hover[3]
      stage.render(group,camera)
    }
    const width=2*size,height=width*2/3
    ctx.drawImage(stage.domElement,x-width/2,y-height/2+dy*size*.63,width,height)
  }
}
