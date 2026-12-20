import {animate,motion} from './models.js'

// Room for the full weapon sweep, measured on the scaled selection models.
// Values give the vertical span and minimum horizontal span in stage units.
const framing={
  105:[3.7,4.1],117:[4,4.65],123:[4.75,5.5],
  142:[4.1,4.6],169:[3.9,4.1],193:[4.1,4.4]
}

export const hasEntrance=id=>!!framing[id]

const poses={
  105:[3.6,4.2],117:[3.55,4.1],123:[5.6,6.1],142:[4.5,4.6],
  167:[7.9,7.4],169:[4.65,4.6],193:[4.2,4.6],537:[3.4,3.6],538:[3.5,4.1]
}

const combatPoses={
  Spell3a:[3.8,5.4],Spell4:[4.6,5.5],Atk5:[4.8,4.8],Atk4_2:[5.6,6.5]
}

export function loadEntrance(id,reduced){
  if(reduced||!framing[id])return null
  return motion(id,'Show').catch(()=>null)
}

function ease(x){
  x=Math.max(0,Math.min(1,x))
  return x*x*(3-2*x)
}

// The alternate showcases lift Angela's book and Hou Yi's bow well above
// their idle silhouettes. Widen the view for that part of the clip only.
function showcaseFrame(id,action,t,weight,aspect){
  const sweep=action==='Skip1'
  const width=sweep?4.65:id===142?4:3.6
  const base=Math.max(sweep?3.85:3.3,width/Math.max(.5,aspect))
  const lift=sweep&&id!==105?ease((t-.18)/.43)*ease(((id===169?1.47:1.82)-t)/.45):0
  const peak=id===169?7.95:6
  const span=3.3+(base-3.3+Math.max(0,peak-base)*lift)*weight
  return {zoom:3.3/span,rise:(span-3.3)*.5,x:0}
}

export function entrancePose(model,id,clip,start,action='Show',idle,rate=1){
  // Some entrance tracks move the pelvis or bow independently of the idle rig.
  // Save their original transforms for skill interruptions and the idle handoff.
  const run=action==='Run',show=action==='Show'
  const showcase=action==='Skip1'||action==='Skip2'
  const saved=new Map()
  const tracks=idle?clip.tracks.concat(idle.tracks):clip.tracks
  for(const [key,prop] of tracks){
    const value=(model.base||model).bones[key][prop]
    if(!saved.has(value))saved.set(value,value.clone())
  }
  function reset(){
    for(const [target,value] of saved)target.copy(value)
  }
  const duration=run?3:(clip.rows.length-1)/clip.rate
  return {
    action,
    reset,
    frame(now,aspect){
      const t=Math.max(0,(now-start)*rate/1000)
      // Manual previews hold the final pose while returning to the live
      // idle clock. Rebuild the baseline even after skipped frames.
      const fade=showcase?.25:idle?.22:0
      if(t>=duration+fade)return null
      const weight=t<=duration?1:1-ease((t-duration)/fade)
      // Devara's two conditional poses animate 34 bones. Keep the other
      // mesh bones on the live idle clock even during full-weight playback.
      const partial=id===537&&(action==='Spell1_Rest'||action==='Spell3_1')
      const overIdle=!!idle&&(weight<1||partial)
      if(weight<1||overIdle){
        reset()
        if(idle)animate(model,idle,now/1000)
      }
      animate(model,clip,Math.min(t,duration),false,!run,weight,overIdle)
      if(showcase)return showcaseFrame(id,action,t,weight,aspect)
      if(id===105&&action==='Spell2'){
        // The gauntlets clear 5.7 stage units during frames 6–19.
        // Follow the leap, then leave space below the floor for the slam.
        const leap=ease(t/.25)*ease((1.12-t)/.47)
        const safeWidth=aspect<1.3?.66:1
        const span=Math.max(3.95+2.8*leap,4.12/Math.max(.5,aspect*safeWidth))
        const extra=(span-3.3)*weight
        return {zoom:3.3/(3.3+extra),rise:extra*.5-.25*weight,x:0}
      }
      if(combatPoses[action]){
        // Keep the widest weapon sweep inside the portrait team rails.
        // Narrow the view only once the attack blends back into idle.
        const [height,width]=combatPoses[action]
        const safeWidth=aspect<1.3?.66:1
        const span=Math.max(height,width/(aspect*safeWidth))
        const extra=(span-3.3)*weight
        return {zoom:3.3/(3.3+extra),rise:extra*.37,x:0}
      }
      // The airborne entries descend into the scene. Ease toward the regular
      // portrait framing as the hero settles into the final stance.
      const [height,width]=show?framing[id]:run?[3.55,4]:action==='Exclusive'?[3.7,5.1]:poses[id]||[3.6,4.2]
      const wide=Math.max(height,width/Math.max(.82,aspect))
      const p=Math.max(0,Math.min(1,(duration-t)/(show?.85:.22)))
      const blend=p*p*(3-2*p)
      const zoom=1+(3.3/wide-1)*blend
      const low=show&&id===193?-.65*Math.min(1,Math.max(0,(4-t)*2)):0
      // Follow the halberd from the left shoulder through the first sweep.
      const pan=show&&id===123?Math.max(0,Math.min(1,(1.58-t)*3)):0
      const offset=show&&id===123?Math.max(0,Math.min(1,(t-2.25)*3,(3.7-t)*4)):0
      return {zoom,rise:(3.3/zoom-3.3)*.37+low,x:(pan*.78+offset*.48)*blend}
    }
  }
}
