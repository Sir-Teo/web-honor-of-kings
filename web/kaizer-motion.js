// Match seconds. The same cues drive damage, the thrown blade and previews.
export const brandRelease=.16
export const tempestSlash=.08
export const tempestLaunch=.35

export const swordFrame=(index,suit)=>suit?[9,9,8,9][index]:[7,8,9,9][index]
export const swordSweep=(index,suit,yaw)=>({kind:suit?'armored':'cut',index,yaw})

// The particle tail outlives the short impact flash. Anchor it at the
// original strike position even if the attacker immediately moves away.
export function leaveSweep(game,unit,tip,sweep){
  game.effect('bladeSweep',tip,unit,null,.31).sweep=sweep
}

// Spell1 throws with Bip001 L Hand. Spell2 sweeps the Prop1 sword
// forward twice. Both motions have different key poses in armor.
// Preserve the full recovery at rest, even when a combo can interrupt it.
export function kaizerCastTime(slot,armored,age,clip){
  const {rate,rows}=clip
  const end=(rows.length-1)/rate
  if(slot===2)return age
  const release=slot===0?brandRelease:tempestLaunch
  const contact=(slot===0?(armored?3:5):(armored?18:13))/rate
  if(age>=release)return contact+(end-contact)*(age-release)/(end-release)
  if(slot===0)return contact*age/release
  const slash=(armored?4:5)/rate
  if(age<tempestSlash)return slash*age/tempestSlash
  // Ease out of the first contact so the blade is still extended when
  // the next 30 Hz combat tick processes that hit.
  const p=(age-tempestSlash)/(release-tempestSlash)
  return slash+(contact-slash)*p*p*(3-2*p)
}
