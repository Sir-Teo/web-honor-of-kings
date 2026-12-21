import {vaultOrigins} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'

export {vaultContact,vaultLanding,vaultRelease,vaultReturn} from './yu-timing.js'
export const vaultSpeed=34

// Freeze the weapon pose at release. The planar projectile still travels
// from the caster's return path, independent of graphics or pose rate.
export function fireVault(i,origin,yaw,count){
  const [,,forward,side,y]=vaultOrigins[count-1][i]
  const dx=Math.sin(yaw),dy=Math.cos(yaw)
  const height=y+fieldLift
  return {travel:0,height,bowHeight:height,
    bowX:origin.x+dx*forward+dy*side,bowY:origin.y+dy*forward-dx*side,
    offsetX:dx*forward+dy*side,offsetY:dy*forward-dx*side}
}

// Decay the lateral displacement by the same fraction as the homing
// descent. A target dash changes the bearing without moving the muzzle.
export function vaultPoint(s){
  if(s.bowHeight==null)return s
  const k=Math.max(0,Math.min(1,(s.height-1.25)/(s.bowHeight-1.25)))
  return {x:s.x+s.offsetX*k,y:s.y+s.offsetY*k,height:s.height}
}

// Save bends in the homing path. A target dash changes the next segment,
// but cannot rotate a trail that has already left the crossbow.
export function rememberVault(s,time){
  if(time<=s.release)return
  const path=s.vaultTrail??=[]
  const p=vaultPoint(s)
  path.push({time,x:p.x,z:p.y,height:p.height})
  while(path.length>1&&path[1].time<time-.4)path.shift()
}
