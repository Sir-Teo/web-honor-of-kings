import {shape} from './aim.js'
import {reactionTime} from './difficulty.js'
import {targetable} from './targeting.js'

const tracking=new WeakMap()

// Keep the cast direction until a bot has had time to observe the target.
// Store coordinates, never consult the current position for a past sample.
export function beamAim(g,u){
  const t=g.time,{reach}=shape(u.hero,2)
  let track=tracking.get(u)
  if(track?.start!==u.beamStart||track?.life!==u.life)track=null
  let target,best=-Infinity
  for(const e of g.heroes){
    if(e.team===u.team||!targetable(e,t)||e.invulnerable>t)continue
    const x=e.x-u.x,y=e.y-u.y,d=Math.hypot(x,y)
    if(!d||d>reach||g.concealed(e,u.team))continue
    // Follow the hero in the line of fire instead of snapping to a
    // closer bystander. Reacquire if the original target disappears.
    if(e===track?.target&&track.targetLife===e.life){target=e;break}
    const alignment=(x*u.face.x+y*u.face.y)/d
    if(alignment>best){best=alignment;target=e}
  }
  if(!target){tracking.delete(u);return}
  if(track?.target!==target||track.targetLife!==target.life){
    track={start:u.beamStart,life:u.life,target,targetLife:target.life,samples:[]}
    tracking.set(u,track)
  }
  const samples=track.samples
  samples.push({at:t,x:target.x-u.x,y:target.y-u.y})
  const cutoff=t-reactionTime(g,u)+1e-8
  while(samples.length>1&&samples[1].at<=cutoff)samples.shift()
  if(samples[0].at<=cutoff)return samples[0]
}
