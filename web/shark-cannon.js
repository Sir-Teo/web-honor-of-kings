import {supportPools} from './air-support.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

export async function cannonPools(scene,models){
  const loader=new T.TextureLoader()
  const [flare,line,glow,fire]=await Promise.all(['bow-flare','arthur-trail','luban-glow','fire-pulse']
    .map(name=>loader.loadAsync('assets/'+name+'.png')))
  const pools=await supportPools(scene,models,line,glow)
  for(const [key,map] of Object.entries({rails:line,muzzle:glow,jet:flare,ray:flare,streak:line,impact:line})){
    pools[key]=effectPool(scene,models[key],map,{blending:T.AdditiveBlending})
  }
  // Keep the hot center visible even when viewing both crossed planes edge-on.
  const plane=new T.PlaneGeometry()
  const quad={position:plane.attributes.position.array,uv:plane.attributes.uv.array,index:Array.from(plane.index.array)}
  pools.spark=effectPool(scene,{...quad,name:'Shark Cannon glow'},glow,{blending:T.AdditiveBlending})
  // The APK fire sheet has nine 42-pixel frames in a 128-pixel texture.
  for(let i=0;i<9;i++){
    const map=fire.clone(),step=42/128
    map.repeat.setScalar(step)
    map.offset.set(i%3*step,1-(1+Math.floor(i/3))*step)
    pools['fire'+i]=effectPool(scene,{...quad,name:'Shark Cannon flame '+i},map,{blending:T.AdditiveBlending})
  }
  return pools
}

// In both flight meshes U=0 is at the positive Y end. Keep the bright end
// at the simulated projectile and extend the tail back along the firing line.
export function cannonFlight(place,x,y,z,yaw,scale,alpha){
  const dx=scale*Math.sin(yaw),dz=scale*Math.cos(yaw)
  place('jet',x-3*dx,y,z-3*dz,3.25*scale,alpha,Math.PI/2,yaw)
  place('ray',x-2*dx,y,z-2*dz,4*scale,.88*alpha,Math.PI/2,yaw).rotateY(Math.PI/4)
  place('streak',x-2.1*dx,y,z-2.1*dz,3*scale,.76*alpha,0,yaw)
  place('spark',x,y,z,2.7*scale,alpha,-.95)
}

export function cannonImpact(place,x,z,radius,a){
  const r=radius*(.25+.75*Math.sqrt(a))
  place('impact',x,.14,z,r/.7,1-a,-Math.PI/2)
  place('spark',x,.42,z,4*r,1-a,-.94)
  place('fire'+Math.min(8,Math.floor(a*9)),x,.78,z,1.75*r,.8*(1-a),-.85)
}

// The two strips run from the origin along -X. Their outer edges are
// 0.12 units from the center. Match them to the piercing hit test.
export function strafeLane(place,x,z,yaw,length,width,alpha){
  const m=place('rails',x,.12,z,1,alpha,-Math.PI/2,yaw+Math.PI/2)
  m.scale.set(length/1.33,width/.12,1)
}

export function strafeFlash(place,x,y,z,yaw,size,alpha){
  place('muzzle',x,y-size*.5,z,size/.4,alpha,-.38,yaw)
}
