import {attackScene} from './attack-landing.js'
import {daybreakBonus} from './daybreak.js'
import {daybreakLayer} from './daybreak-art.js'
import {bake,rangeLayer,paintLayer} from './range-layer.js'

// The forward half points along local +Y in the APK mesh. Rotate it on
// the ground before the camera foreshortens the circle.
export function rangePose(game,timing){
  const {player,input:i,time:t}=game
  const u=game.replay||game.botPlayer?i.spectator??player:player
  if(!u.hp||game.winner!=null||i.preview||i.aiming||u.moonUntil>t)return
  // Keep the circle with a threatened hero tap after the finger lifts.
  // The timing cue has already checked visibility and reservation life.
  const warning=timing?.risk&&i.bufferedAttack?.target?.hero
  if(u!==player||!warning&&!i.attack&&!i.movePreview&&(!i.precision||i.precision.pending)){
    if(daybreakBonus(u,t)&&!(u.recall>t))
      return {radius:game.attackReach(u),angle:0,daybreak:true,owner:u}
    return
  }
  const scene=i.movePreview?game:attackScene(game)
  const radius=i.movePreview?.range??scene.attackReach()
  const pose={radius,angle:Math.atan2(u.face.x,-u.face.y)}
  if(scene!==game)pose.origin={x:scene.player.x,y:scene.player.y}
  return pose
}

export async function attackIndicator(scene,tex,assets){
  const [[art,full],front]=await Promise.all([assets,tex('attack-range-front')])
  const layers=[full,front].map((map,i)=>{
    const name=i?'front':'full'
    const data=art[name]
    const layer=rangeLayer(scene,'Attack range '+name,data.mesh,map,data.color,data.material)
    // Both prefab emitters have a diameter of 20.2 for a ten-unit reach.
    layer.scale=data.size/10
    return layer
  })
  const gold=daybreakLayer(scene,front)
  if(!scene){
    await bake(layers)
    await bake([gold],384)
  }
  layers.push(gold)
  return (pose,point,ctx,screen,s,aspect)=>{
    if(scene){
      for(const {mesh,scale,daybreak} of layers){
        mesh.visible=!!pose&&daybreak===pose.daybreak
        if(!mesh.visible)continue
        mesh.position.set(point.x,.05,point.y)
        mesh.rotation.set(-Math.PI/2,0,-pose.angle)
        mesh.scale.setScalar(pose.radius*scale)
      }
    }else if(pose){
      ctx.save()
      ctx.translate(...screen(point,.05))
      ctx.scale(s,s*aspect)
      ctx.rotate(pose.angle)
      for(const layer of layers)if(layer.daybreak===pose.daybreak)paintLayer(ctx,layer,pose.radius*layer.scale)
      ctx.restore()
    }
  }
}
