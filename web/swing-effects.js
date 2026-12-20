import {Matrix4,Vector3,MathUtils} from './lib/three.module.min.js'
import {particleFrame} from './particle-frame.js'
import {fieldLift,attackClock} from './attack-motion.js'
import {swordFrame} from './kaizer-motion.js'
import {inSight} from './vision.js'

const root=new Matrix4(),scale=new Vector3()

// Line up the bright part of the first emitter with sword contact. The
// prefab contains relative delays, but no binding to a character clip.
export function swordPose(pools,index,suit,secondsFromHit,point,yaw=0){
  const layers=pools.cut.swings[index+(suit?4:0)]
  const age=secondsFromHit+layers[0].delay+(suit&&index!==3?.05:.1)
  if(point){
    root.makeRotationY(yaw).scale(scale.set(-1.25,1.25,1.25))
    root.setPosition(point.x,fieldLift,point.y)
  }
  for(const layer of layers){
    const t=age-layer.delay
    const frame=particleFrame(layer,t)
    if(!frame)continue
    const pos=t/layer.life*(layer.spin.length-1),i=Math.floor(pos)
    const spin=MathUtils.lerp(layer.spin[i],layer.spin[i+1]??layer.spin[i],pos-i)
    const mesh=pools[layer.role==='arc'?'swordArc':layer.role].take(frame.alpha*layer.tint[3])
    mesh.position.fromArray(layer.position)
    mesh.quaternion.fromArray(layer.rotation)
    mesh.translateZ(t*layer.speed)
    mesh.rotateZ(-spin)
    // The draft has team portraits on either side of the character.
    // Fit the wide combat telegraphs to the showcase sword's reach.
    mesh.scale.setScalar(frame.width*(point?1:.62))
    const [r,g,b]=frame.rgb.map((v,j)=>v*layer.tint[j]/255)
    mesh.material.color.setRGB(r,g,b)
    if(point)mesh.applyMatrix4(root)
    else mesh.material.alphaMap=mesh.material.map
  }
}

export function windupSweep(pools,game,hidden,visible,displayPoint,now){
  for(const shot of game.shots){
    const s=shot.sweep
    if(!s||shot.done||s.kind==='punch')continue
    const u=shot.u,m=u.swingMotion
    if(!m||m.contact!==shot.meleeAt||hidden.has(u)||!visible(u)||!inSight(game,u,game.player.team))continue
    const suit=s.kind==='armored'
    const progress=(attackClock(u,game.time,now)-m.start)/(m.contact-m.start)
    swordPose(pools,s.index,suit,(progress-1)*swordFrame(s.index,suit)/30,displayPoint(u),s.yaw)
  }
}

export function hitSweep(f,pools,game,visible,now){
  if(!visible(f.end)||!inSight(game,f.end,game.player.team))return
  const {index,kind,yaw}=f.sweep
  swordPose(pools,index,kind==='armored',game.time===f.start?0:now-f.start,f.end,yaw)
}
