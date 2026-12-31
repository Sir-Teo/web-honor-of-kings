import {Box3,Vector3,Matrix4,DynamicDrawUsage,Sphere} from './lib/three.module.min.js'
import {particleVariation} from './particle-frame.js'

// The package supplies a standing mesh and a separate stump. Keep the
// welded islands rigid between the two poses, including across UV seams.
// Solve in tower space so adjacent lanes can share the same break.
const plans=new WeakMap()
const gravity=29
export const towerFallDuration=.94
const rotation=new Matrix4()

function trajectory(source,indices,id){
  const box=new Box3(),v=new Vector3()
  for(const i of indices)box.expandByPoint(v.fromArray(source,i))
  const center=box.getCenter(new Vector3()),{x,y,z}=center
  const base=y<1,top=y>3.9
  const random=n=>particleVariation(id,n)
  const radial=Math.hypot(x,z)
  const yaw=(radial>.44&&!top?Math.atan2(z,x):random(0)*2*Math.PI)+.5*(random(1)-.5)
  const dx=Math.cos(yaw),dz=Math.sin(yaw)
  const axis=new Vector3(dz,0,-dx)
  const speed=(base?.55:top?2.2:1.75)*(.6+.8*random(2))
  const spin=(base?.5:top?6:3)*(.65+.6*random(3))
  const lift=(base?1.7:top?2.6:1.3)*(.65+.6*random(4))
  const delay=top?0:.025+.075*random(5)
  // Find first contact with the platform using the rotated underside,
  // not the pivot of a tall spire. Freeze the rotation on impact.
  function bottom(t){
    const cos=Math.cos(spin*t),sin=Math.sin(spin*t)
    let low=Infinity
    for(const i of indices){
      const along=(source[i]-x)*dx+(source[i+2]-z)*dz
      low=Math.min(low,(source[i+1]-y)*cos-along*sin)
    }
    return low
  }
  let lo=0,hi=.8
  for(let i=0;i<12;i++){
    const t=(lo+hi)/2
    if(y+lift*t-.5*gravity*t*t+bottom(t)>0)lo=t
    else hi=t
  }
  const land=hi,floor=-bottom(land)
  const rebound=Math.min(2.2,.19*(gravity*land-lift))
  const end=Math.min(towerFallDuration-delay,land+.19)
  return {center,indices,dx,dz,axis,speed,spin,lift,delay,land,floor,rebound,end}
}

function plan(geometry){
  let parts=plans.get(geometry)
  if(parts)return parts
  const groups=new Map(),source=geometry.attributes.position.array
  for(const [i,id] of geometry.pieces.entries()){
    if(!groups.has(id))groups.set(id,[])
    groups.get(id).push(3*i)
  }
  parts=Array.from(groups,([id,indices])=>trajectory(source,indices,id))
  plans.set(geometry,parts)
  return parts
}

function pose(part,age,source,out){
  const {center:{x,y,z},indices,dx,dz,axis,speed,spin,lift,delay,land,floor,rebound,end}=part
  const t=Math.max(0,age-delay),air=Math.min(land,t),after=t-air
  const distance=speed*(air+.18*after)
  const scale=Math.min(1,Math.max(0,(end-t)/(end-land)))
  const height=t<land?y+lift*t-.5*gravity*t*t:
    floor*scale+Math.max(0,rebound*after-.5*gravity*after*after)
  const m=rotation.makeRotationAxis(axis,spin*air).elements
  for(const i of indices){
    const a=(source[i]-x)*scale,b=(source[i+1]-y)*scale,c=(source[i+2]-z)*scale
    out[i]=x+distance*dx+m[0]*a+m[4]*b+m[8]*c
    out[i+1]=height+m[1]*a+m[5]*b+m[9]*c
    out[i+2]=z+distance*dz+m[2]*a+m[6]*b+m[10]*c
  }
}

// Only a falling tower needs a private dynamic position buffer. Release it
// on settlement or rewind. Re-sample from rest on every seek.
export function poseFall(tower,d,t,reduced){
  const age=t-d.destroyedAt
  const active=!d.hp&&!reduced&&age>=0&&age<towerFallDuration
  const rest=tower.intact??tower.geometry
  if(!active&&tower.intact){
    tower.geometry.dispose()
    tower.geometry=rest
    tower.intact=null
  }
  tower.visible=!!d.hp||active
  if(!rest.pieces){
    // Older cached HKS1 towers have no piece assignments.
    const fall=d.hp?0:active?Math.min(1,age/.44):1
    tower.visible=fall<1
    tower.position.y=-5.5*fall*fall
    tower.rotation.z=.28*fall
    return
  }
  if(!active)return
  if(!tower.intact){
    tower.intact=rest
    tower.geometry=rest.clone()
    tower.geometry.attributes.position.setUsage(DynamicDrawUsage)
    tower.geometry.boundingSphere=new Sphere(new Vector3(0,2,0),5)
  }
  const position=tower.geometry.attributes.position
  for(const part of plan(rest))pose(part,age,rest.attributes.position.array,position.array)
  position.needsUpdate=true
}
