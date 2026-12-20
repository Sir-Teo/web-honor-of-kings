import {rangedHeight,rangedRise} from './ranged.js'
import {afterglow} from './aim.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {animate,bodyFactory,motion} from './models.js'
import {inSight} from './vision.js'
import {sunSpeed,phoenixPoint} from './hou-yi.js'
import {bowImpacts} from './bow-impacts.js'

export async function bowPools(scene,low=false){
  const loader=new T.TextureLoader()
  const [data,arrowMap,flareMap,lightMap,makeBird,clip,impacts]=await Promise.all([
    fetch('assets/bow.json').then(r=>r.json()),
    loader.loadAsync('assets/bow-arrow.png'),loader.loadAsync('assets/bow-flare.png'),
    loader.loadAsync('assets/bow-light.png'),bodyFactory('phoenix'),motion('phoenix','fly'),
    bowImpacts(scene,low).catch(console.warn)
  ])
  const arrows=effectPool(scene,data.arrow,arrowMap,{color:0xffda64})
  const flares=effectPool(scene,data.flare,flareMap,{blending:T.AdditiveBlending})
  const rings=effectPool(scene,data.ring,lightMap,{blending:T.AdditiveBlending})
  const beams=effectPool(scene,data.beam,lightMap,{blending:T.AdditiveBlending})
  lightMap.wrapS=T.RepeatWrapping
  function spawn(){
    const bird=makeBird()
    const tips=Object.values(bird.bones).filter(b=>b.name==='tuowei')
    bird.name='Burning Sun Arrow'
    bird.visible=false
    const wings=bird.children.find(m=>m.isSkinnedMesh)
    wings.material.color.multiplyScalar(1.4)
    scene.add(bird)
    return {bird,tips}
  }
  return {pools:{arrows,flares,rings,beams},...spawn(),clip,spawn,impacts}
}

export async function bowEffects(scene,game){
  const {pools:{arrows,flares,rings,beams},bird,clip,tips,spawn,impacts}=await bowPools(scene,game.settings.quality==='eco')
  const birds=[{bird,tips}]
  // The flare quad starts at its leading edge and extends along local -X.
  function trail(x,y,z,yaw,length,width,slope=0){
    const light=flares.take()
    light.position.set(x,y,z)
    light.rotation.set(-Math.PI/2,yaw,slope,'YZX')
    light.scale.set(length/.7,width/.1,1)
  }
  const tip=new T.Vector3()
  return (visible,flight=game,reduced=false)=>{
    const team=game.player.team
    for(const shot of flight.shots){
      if(shot.launch||!shot.bow||!visible(shot)||!inSight(game,shot,team))continue
      const dx=shot.v.x-shot.x,dy=shot.v.y-shot.y,d=Math.hypot(dx,dy)||1
      const yaw=Math.atan2(dx,dy),size=shot.secondary?.76:1
      const count=shot.enhanced?1:0
      const slope=Math.atan2(rangedRise(shot),d)
      const lead=.87*size*Math.cos(slope),lift=.87*size*Math.sin(slope)
      for(let i=-count;i<=count;i++){
        const spread=i*Math.min(.62*size,d*.24,shot.travel*.42)
        const x=shot.x-dy/d*spread,z=shot.y+dx/d*spread,y=rangedHeight(shot)+spread*.32
        const arrow=arrows.take()
        arrow.position.set(x,y,z)
        arrow.rotation.set(-slope,yaw,0,'YXZ')
        arrow.scale.setScalar(2.4*size)
        trail(x+dx/d*lead,y+lift,z+dy/d*lead,yaw-Math.PI/2,(shot.volley?3.5:2.6)*size,(shot.volley?.88:.58)*size,slope)
      }
    }
    // Practice can refresh the skill while an earlier arrow is still flying.
    let used=0
    for(const sun of flight.sunArrows){
      if(!visible(sun)||sun.u.team!==team&&!inSight(game,sun,team))continue
      if(used===birds.length)birds.push(spawn())
      const {bird,tips}=birds[used++]
      const yaw=Math.atan2(sun.dx,sun.dy)
      bird.visible=true
      const {x,y,height}=phoenixPoint(sun)
      bird.position.set(x,height,y)
      bird.rotation.y=yaw
      animate(bird,clip,sun.travel/sunSpeed)
      bird.updateMatrixWorld(true)
      for(const bone of tips){
        tip.setFromMatrixPosition(bone.matrixWorld)
        trail(tip.x,tip.y,tip.z,yaw-Math.PI/2,3.9,.85)
      }
      trail(x+sun.dx*.5,height+.05,y+sun.dy*.5,yaw-Math.PI/2,5.5,2.2)
    }
    for(let i=used;i<birds.length;i++)birds[i].bird.visible=false
    for(const f of game.fx){
      if(!f.solar||!visible(f.p)||!inSight(game,f.p,team))continue
      const age=game.time-f.start
      if(f.kind==='bowHit'||f.solar==='sun'&&impacts){
        impacts?.draw(f,age,reduced)
        continue
      }
      const a=age/f.duration
      const {x,y}=f.p
      function circle(radius,height){
        const ring=rings.take()
        ring.rotation.x=-Math.PI/2
        ring.position.set(x,.08,y)
        ring.scale.set(radius/.816,radius/.816,height/.227)
      }
      if(f.solar==='aim'){
        circle(f.r,.45)
        circle(afterglow.inner,.28+.5*a)
      }else circle(f.r*(.38+.62*a),2.2*(1-a))
      if(f.solar==='sun')continue
      const beam=beams.take()
      const fade=f.solar==='aim'?a*a:1-a
      beam.position.set(x,f.solar==='aim'?10*(1-a*a):0,y)
      beam.scale.set(36*fade,32*fade,54*fade)
      beam.rotation.y=game.time*3
    }
    impacts?.finish()
    rings.finish()
    beams.finish()
    arrows.finish()
    flares.finish()
  }
}
