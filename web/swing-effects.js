import {contactFraction} from './melee.js'
import {inSight} from './vision.js'

// The punch wraps around -X, the sword trail around +Y. The armored
// blade uses a planar mesh whose bright edge lies at the right of its UVs.
function sweep(pool,kind,reverse,a,x,z,yaw,r){
  const k=Math.sin(a*Math.PI),turn=(reverse?-1:1)*(a-.5)
  const mesh=pool.take(.94*Math.min(1,(1-a)*3))
  const punch=kind==='punch',cut=kind==='cut'
  const offset=cut?-Math.PI/2:Math.PI
  mesh.rotation.set(-Math.PI/2+turn*.52,yaw+offset+turn*1.8,0,'YXZ')
  const reach=cut?r*.25:0
  mesh.position.set(x+reach*Math.cos(yaw),1.03+.23*k,z-reach*Math.sin(yaw))
  mesh.scale.setScalar(r*(.85+.15*k)/(punch?.7:cut?2.7:.05))
  return mesh
}

export function hitSweep(f,pools,game,visible){
  const {kind,reverse}=f.sweep
  const a=(game.time-f.start)/f.duration
  if(a<0||a>=1||!visible(f.end)||!inSight(game,f.end,game.player.team))return
  const dx=f.p.x-f.end.x,dz=f.p.y-f.end.y
  sweep(pools[kind],kind,reverse,a,f.end.x,f.end.y,-Math.atan2(dz,dx),Math.max(1.7,Math.hypot(dx,dz)+.35))
}

export function previewSweep(pools,id,index,suit,progress,contact){
  const armored=id===193&&suit
  const start=contact??contactFraction(id,id===105?index%3:index,armored)
  const a=(progress-start)/.24
  if(a<0||a>=1)return
  const kind=id===105?'punch':armored?'armored':'cut'
  const mesh=sweep(pools[kind],kind,index%2,a,0,0,-Math.PI/2,1.45)
  mesh.rotation.x+=.32
  // A transparent selection canvas needs coverage for additive textures.
  mesh.material.alphaMap=mesh.material.map
}
