import * as T from './lib/three.module.min.js'
import {battlefieldActions} from './assets/battlefield-actions.js'
import {effectPool} from './effect-pool.js'
import {inSight} from './vision.js'

// Release elevation, arc at mid-flight and projectile length in map units.
const profiles={
  archer:[.65,.12,1.5],ballista:[battlefieldActions.ballistaBolt.height/1000,.3,2.05],
  wizard:[.73,.38,1.6],cannon:[battlefieldActions.shell.height/1000,1.35,2.25],
  siege:[.88,1.1,2.45],vanguard:[battlefieldActions.fireball.height/1000,0,2.7]
}

export async function laneShots(scene,game){
  const loader=new T.TextureLoader()
  const [data,arrow,blue,red,fire]=await Promise.all([
    fetch('assets/lane-shots.json').then(r=>r.json()),
    ...['lane-bolt','lane-blue','lane-red','phoenix-body'].map(n=>loader.loadAsync('assets/'+n+'.png'))
  ])
  const bolts=effectPool(scene,data.bolt,arrow,{alphaTest:.08})
  const shells=effectPool(scene,data.shell,fire,{transparent:false,depthWrite:true})
  const trails=[blue,red].map(map=>effectPool(scene,data.trail,map,{blending:T.AdditiveBlending}))
  const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0),tangent=new T.Vector3()
  return (visible,flight=game)=>{
    for(const shot of flight.shots){
      const {laneType:type,u,v,flightDistance}=shot
      if(!flightDistance||!visible(shot)||!inSight(game,shot,game.player.team))continue
      const [height,arc,length]=profiles[type]
      const dx=v.x-shot.x,dz=v.y-shot.y,d=Math.hypot(dx,dz)
      if(!d)continue
      // Home horizontally with the simulation. Elevation returns to the
      // target even when it has moved since launch.
      const end=v.hero||v.kind==='tower'||v.kind==='base'?1.25:.72
      const front=Math.min(d,shot.hitRadius||0)
      const x=shot.x+dx*front/d,z=shot.y+dz*front/d
      const f=Math.max(0,1-(d-front)/flightDistance)
      const y=height+(end-height)*f+4*arc*f*(1-f)
      tangent.set(dx/d,(end-height+4*arc*(1-2*f))/flightDistance,dz/d).normalize()
      if(type==='archer'||type==='ballista'){
        const bolt=bolts.take()
        // Draw all arrow shafts before the additive trails. Alternating
        // them would require two Canvas uploads for every flying arrow.
        bolt.renderOrder=-1
        bolt.position.set(x,y,z)
        bolt.quaternion.setFromUnitVectors(up,tangent)
        bolt.scale.set(length*2,length,length*2)
      }else if(type==='cannon'||type==='siege'){
        const shell=shells.take()
        shell.position.set(x,y,z)
        shell.rotation.x=(flight.time-shot.release)*18
        shell.scale.setScalar(type==='cannon'?.22:.29)
      }
      // The cart streak extends from -20.55 to +4.67 on local X.
      const trail=trails[u.team].take()
      trail.position.set(x,y,z)
      trail.quaternion.setFromUnitVectors(right,tangent)
      const width=length*(type==='archer'||type==='ballista'?.095:.22)
      trail.scale.set(length/25.22,width,width)
    }
    bolts.finish();shells.finish()
    for(const trail of trails)trail.finish()
  }
}
