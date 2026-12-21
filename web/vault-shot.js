import {vaultOrigins} from './assets/shot-origins.js'
import {fieldLift} from './attack-motion.js'

export const vaultContact=9/30,vaultLanding=36/30,vaultSpeed=34
export const vaultRelease=i=>vaultOrigins[i][0]/30
export const vaultReturn=age=>Math.min(1,Math.max(0,(age-vaultContact)/(vaultLanding-vaultContact)))

// Freeze the weapon pose at release. The planar projectile still travels
// from the caster's return path, independent of graphics or pose rate.
export function fireVault(i,origin,yaw){
  const [,,forward,side,y]=vaultOrigins[i]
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
