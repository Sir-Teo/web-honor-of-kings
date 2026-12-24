import {rangedPoint,rangedHeight,rangedRise} from './ranged.js'
import {drawAfterglow} from './afterglow.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {animate,bodyFactory,motion} from './models.js'
import {inSight,teamEffectVisible} from './vision.js'
import {sunSpeed,phoenixPoint} from './hou-yi.js'
import {bowImpacts} from './bow-impacts.js'

export async function bowPools(scene,low=false){
  const loader=new T.TextureLoader()
  const [data,arrowMap,flareMap,zoneMap,ringMap,lightMap,makeBird,clip,impacts]=await Promise.all([
    fetch('assets/bow.json').then(r=>r.json()),
    loader.loadAsync('assets/bow-arrow.png'),loader.loadAsync('assets/bow-flare.png'),
    loader.loadAsync('assets/bow-zone.png'),loader.loadAsync('assets/bow-ring.png'),
    loader.loadAsync('assets/bow-light.png'),bodyFactory('phoenix'),motion('phoenix','fly'),
    bowImpacts(scene,low).catch(console.warn)
  ])
  const arrows=effectPool(scene,data.arrow,arrowMap,{color:0xffda64})
  const flares=effectPool(scene,data.flare,flareMap,{blending:T.AdditiveBlending})
  // Alpha compositing preserves the enemy red over pale river stones.
  const zones=effectPool(scene,data.zone,zoneMap)
  const rings=effectPool(scene,data.ring,ringMap,{blending:T.AdditiveBlending})
  ringMap.wrapS=T.RepeatWrapping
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
  return {pools:{arrows,flares,zones,rings,beams},layers:low?data.afterglow4:data.afterglow3,...spawn(),clip,spawn,impacts}
}

export async function bowEffects(scene,game){
  const {pools,bird,clip,tips,spawn,impacts,layers}=await bowPools(scene,game.settings.quality==='eco')
  const {arrows,flares,rings}=pools
  function place(key,x,y,z,size,alpha,pitch){
    const mesh=pools[key].take(alpha)
    mesh.position.set(x,y,z)
    mesh.scale.setScalar(size)
    mesh.rotation.x=pitch
    return mesh
  }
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
      const point=rangedPoint(shot)
      const dx=shot.v.x-point.x,dy=shot.v.y-point.y,d=Math.hypot(dx,dy)||1
      const yaw=Math.atan2(dx,dy),size=shot.secondary?.76:1
      const count=shot.enhanced?1:0
      const slope=Math.atan2(rangedRise(shot),d)
      const lead=.87*size*Math.cos(slope),lift=.87*size*Math.sin(slope)
      for(let i=-count;i<=count;i++){
        const spread=i*Math.min(.62*size,d*.24,shot.travel*.42)
        const x=point.x-dy/d*spread,z=point.y+dx/d*spread,y=rangedHeight(shot)+spread*.32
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
      if(!visible(sun)||!teamEffectVisible(game,sun.u.team,sun))continue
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
      const {x,y}=f.p
      if(f.solar==='sun'){
        const a=age/f.duration
        const rim=place('rings',x,.08,y,f.r*(.38+.62*a)/.816,1-a,-Math.PI/2)
        rim.material.color.set(0xffb948)
        rim.scale.z=2.2*(1-a)/.227
      }else drawAfterglow(place,layers,x,y,f.r,f.solar,age,f.team!=null&&f.team!==team,reduced)
    }
    impacts?.finish()
    rings.finish()
    pools.zones.finish()
    pools.beams.finish()
    arrows.finish()
    flares.finish()
  }
}
