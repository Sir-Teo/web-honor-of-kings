import {bake,rangeLayer} from './range-layer.js'

// The forward half points along local +Y in the APK mesh. Rotate it on
// the ground before the camera foreshortens the circle.
export function rangePose(game){
  const {player:u,input:i}=game
  if(!u.hp||game.winner!=null||i.preview||i.aiming||u.moonUntil>game.time)return
  if(!i.attack&&!i.movePreview&&(!i.precision||i.precision.pending))return
  const radius=i.movePreview?.range??game.attackReach()
  return {radius,angle:Math.atan2(u.face.x,-u.face.y)}
}

export async function attackIndicator(scene,tex,assets){
  const [[art,full],front]=await Promise.all([assets,tex('attack-range-front')])
  const layers=[full,front].map((map,i)=>{
    const name=i?'front':'full'
    const data=art[name]
    const layer=rangeLayer(scene,'Attack range '+name,data.mesh,map,data.color,data.alpha)
    // Both prefab emitters have a diameter of 20.2 for a ten-unit reach.
    layer.scale=data.size/10
    return layer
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
