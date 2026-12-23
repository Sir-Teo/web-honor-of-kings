import {fieldLift} from './attack-motion.js'

// Centres of the detached pieces in the two Tower and Station meshes.
// The tower's local X axis rotates into the PVP_16 lane direction.
const anchors=new WeakMap()
export function defenseCore(d){
  const yaw=d.yaw||0
  let core=anchors.get(d)
  if(!core||core.yaw!==yaw){
    const tower=d.kind==='tower'
    const offset=tower?(d.team?-.30:-.596):0
    const h=tower?(d.team?4.40:4.46):(d.team?3.27:3.29)
    core={yaw,dx:offset*Math.cos(yaw),dy:offset*Math.sin(yaw),height:fieldLift+h}
    anchors.set(d,core)
  }
  core.x=d.x+core.dx
  core.y=d.y+core.dy
  return core
}

// Simulation and recordings use a height of 3 at launch and 1 at
// contact. Apply the same correction to the head and every ribbon point,
// converging on the original contact even after a homing turn.
export function defenseBolt(core,x,y,height,out={}){
  const weight=(height-1)*.5
  out.x=x+core.dx*weight
  out.y=y+core.dy*weight
  out.height=1+(core.height-1)*weight
  return out
}
