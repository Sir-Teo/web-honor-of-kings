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

export function loadEntrance(id,reduced){
  if(reduced||!framing[id])return null
  return motion(id,'Show').catch(()=>null)
}

export function entrancePose(model,id,clip,start,action='Show'){
  // Some entrance tracks move the pelvis or bow independently of the idle rig.
  // Save their original transforms for skill interruptions and the idle handoff.
  const saved=clip.tracks.map(([key,prop])=>{
    const value=(model.base||model).bones[key][prop]
    return [value,value.clone()]
  })
  const run=action==='Run',show=action==='Show'
  const duration=run?3:(clip.rows.length-1)/clip.rate
  return {
    action,
    reset(){
      for(const [target,value] of saved)target.copy(value)
    },
    frame(now,aspect){
      const t=Math.max(0,(now-start)/1000)
      if(t>=duration)return null
      animate(model,clip,t,false,!run)
      // The airborne entries descend into the scene. Ease toward the regular
      // portrait framing as the hero settles into the final stance.
      const [height,width]=show?framing[id]:run?[3.55,4]:action==='Exclusive'?[3.7,5.1]:poses[id]
      const wide=Math.max(height,width/Math.max(.82,aspect))
      const p=Math.min(1,(duration-t)/(show?.85:.22))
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
