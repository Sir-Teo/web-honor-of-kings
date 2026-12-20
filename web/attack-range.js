import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

// The forward half points along local +Y in the APK mesh. Rotate it on
// the ground before the camera foreshortens the circle.
export function rangePose(game){
  const {player:u,input:i}=game
  if(!u.hp||game.winner!=null||i.preview||i.aiming||u.moonUntil>game.time)return
  if(!i.attack&&!i.movePreview&&(!i.precision||i.precision.pending))return
  const radius=i.movePreview?.range??game.attackReach()
  return {radius,angle:Math.atan2(u.face.x,-u.face.y)}
}

async function bake(layers){
  // Draw the actual triangles once. Only rotation and scale change in play.
  const {canvasStage}=await import('./canvas-stage.js')
  const camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.1,2)
  camera.position.z=1
  for(const layer of layers){
    const {mesh}=layer
    // WebKit may defer a canvas-to-canvas copy until the source has
    // already drawn the next layer. Keep each original surface instead.
    const stage=canvasStage('standard')
    stage.setSize(256,256)
    stage.render(mesh,camera)
    layer.image=stage.domElement
    mesh.material.map.dispose()
    mesh.material.dispose()
    mesh.geometry.dispose()
    mesh.removeFromParent()
  }
}

export async function attackIndicator(scene,tex){
  const [art,full,front]=await Promise.all([
    fetch('assets/attack-range.json').then(r=>r.json()),tex('attack-range-full'),tex('attack-range-front')
  ])
  const parent=scene||new T.Group()
  const layers=[full,front].map((map,i)=>{
    const name=i?'front':'full'
    const data=art[name]
    map.wrapS=T.RepeatWrapping
    const mesh=effectPool(parent,data.mesh,map,{blending:T.AdditiveBlending,opacity:data.alpha}).take()
    mesh.name='Attack range '+name
    mesh.material.color.fromArray(data.color)
    // Both prefab emitters have a diameter of 20.2 for a ten-unit reach.
    return {mesh,scale:data.size/10}
  })
  if(!scene)await bake(layers)
  return (pose,point,ctx,screen,s,aspect)=>{
    if(scene){
      for(const {mesh,scale} of layers){
        mesh.visible=!!pose
        if(!pose)continue
        mesh.position.set(point.x,.05,point.y)
        mesh.rotation.set(-Math.PI/2,0,-pose.angle)
        mesh.scale.setScalar(pose.radius*scale)
      }
    }else if(pose){
      ctx.save()
      ctx.translate(...screen(point,.05))
      ctx.scale(s,s*aspect)
      ctx.rotate(pose.angle)
      ctx.globalCompositeOperation='lighter'
      for(const {image,scale} of layers){
        const size=pose.radius*scale
        ctx.drawImage(image,-size/2,-size/2,size,size)
      }
      ctx.restore()
    }
  }
}
