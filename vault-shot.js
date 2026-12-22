import {vaultOrigins} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'
import {vaultFlights} from './yu-timing.js'

// The projectile box spawns ahead of the caster. Its visible arrow
// leaves the crossbow, so store the hand offset relative to that box.
export function fireVault(i,origin,yaw,count,target){
  const [,,forward,side,lift]=vaultOrigins[count-1][i]
  const b=vaultFlights[count-1][i],dx=Math.sin(yaw),dy=Math.cos(yaw)
  const bowX=origin.x+dx*forward+dy*side,bowY=origin.y+dy*forward-dx*side
  const ahead=Math.min(b.forward,Math.hypot(target.x-origin.x,target.y-origin.y))
  const x=origin.x+dx*ahead+dy*b.side,y=origin.y+dy*ahead-dx*b.side
  const height=lift+fieldLift
  return {x,y,distance:Math.hypot(target.x-x,target.y-y),speed:b.speed,hitRadius:b.front,
    travel:0,height,bowHeight:height,bowX,bowY,offsetX:bowX-x,offsetY:bowY-y,
    bendX:dy*b.bend,bendY:-dx*b.bend,rise:b.rise}
}

// Decay the lateral displacement by the same fraction as the homing
// descent. A target dash changes the bearing without moving the muzzle.
export function vaultPoint(s){
  if(s.bowHeight==null)return s
  const k=Math.max(0,Math.min(1,(s.height-1.25)/(s.bowHeight-1.25)))
  // Treat the signed path offsets as a quadratic control point. Old
  // replays only recorded straight descent from the frozen muzzle.
  const curve=2*k*(1-k)
  return {x:s.x+s.offsetX*k+(s.bendX??0)*curve,y:s.y+s.offsetY*k+(s.bendY??0)*curve,
    height:s.height+(s.rise??0)*curve}
}

// Save bends in the homing path. A target dash changes the next segment,
// but cannot rotate a trail that has already left the crossbow.
export function rememberVault(s,time){
  if(time<=s.release)return
  const path=s.vaultTrail??=[]
  const p=vaultPoint(s)
  path.push({time,x:p.x,z:p.y,height:p.height})
  while(path.length>1&&path[1].time<=time-.4+1e-8)path.shift()
}
