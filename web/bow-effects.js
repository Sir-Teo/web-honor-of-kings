import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {animate,loadBody,motion} from './models.js'
import {inSight} from './vision.js'
import {sunSpeed} from './hou-yi.js'

export async function bowEffects(scene,game){
  const loader=new T.TextureLoader()
  const [data,arrowMap,flareMap,bird,clip]=await Promise.all([
    fetch('assets/bow.json').then(r=>r.json()),
    loader.loadAsync('assets/bow-arrow.png'),loader.loadAsync('assets/bow-flare.png'),
    loadBody('phoenix'),motion('phoenix','fly')
  ])
  const arrows=effectPool(scene,data.arrow,arrowMap,{color:0xffda64})
  const flares=effectPool(scene,data.flare,flareMap,{blending:T.AdditiveBlending})
  const tips=Object.values(bird.bones).filter(b=>b.name==='tuowei')
  bird.name='Burning Sun Arrow'
  bird.visible=false
  const wings=bird.children.find(m=>m.isSkinnedMesh)
  wings.material.color.multiplyScalar(1.4)
  scene.add(bird)
  // The flare quad starts at its leading edge and extends along local -X.
  function trail(x,y,z,yaw,length,width){
    const light=flares.take()
    light.position.set(x,y,z)
    light.rotation.set(-Math.PI/2,yaw,0,'YXZ')
    light.scale.set(length/.7,width/.1,1)
  }
  const tip=new T.Vector3()
  return visible=>{
    const team=game.player.team
    for(const shot of game.shots){
      if(!shot.bow||!visible(shot)||!inSight(game,shot,team))continue
      const dx=shot.v.x-shot.x,dy=shot.v.y-shot.y,d=Math.hypot(dx,dy)||1
      const yaw=Math.atan2(dx,dy),size=shot.secondary?.76:1
      const count=shot.enhanced?1:0
      for(let i=-count;i<=count;i++){
        const spread=i*Math.min(.62*size,d*.24)
        const x=shot.x-dy/d*spread,z=shot.y+dx/d*spread,y=1.4+spread*.32
        const arrow=arrows.take()
        arrow.position.set(x,y,z)
        arrow.rotation.y=yaw
        arrow.scale.setScalar(2.4*size)
        trail(x+dx/d*.87*size,y,z+dy/d*.87*size,yaw-Math.PI/2,(shot.volley?3.5:2.6)*size,(shot.volley?.88:.58)*size)
      }
    }
    // One Hou Yi per match. His ultimate crosses the entire map before its
    // cooldown expires. Sample the APK flight loop from distance traveled.
    bird.visible=false
    for(const sun of game.sunArrows){
      if(!visible(sun)||sun.u.team!==team&&!inSight(game,sun,team))continue
      const yaw=Math.atan2(sun.dx,sun.dy)
      bird.visible=true
      bird.position.set(sun.x,1.8,sun.y)
      bird.rotation.y=yaw
      animate(bird,clip,sun.travel/sunSpeed)
      bird.updateMatrixWorld(true)
      for(const bone of tips){
        tip.setFromMatrixPosition(bone.matrixWorld)
        trail(tip.x,tip.y,tip.z,yaw-Math.PI/2,3.9,.85)
      }
      trail(sun.x+sun.dx*.5,1.85,sun.y+sun.dy*.5,yaw-Math.PI/2,5.5,2.2)
    }
    arrows.finish()
    flares.finish()
  }
}
