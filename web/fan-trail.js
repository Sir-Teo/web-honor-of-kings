import {fanMotion} from './assets/fan-motion.js'
import {particleFrame} from './particle-frame.js'

// The LOD3 emitter uses world space. Keep each particle at its emission
// point even as the projectile turns or the owner moves. A missed render
// or a break in visibility must not draw a shortcut across the map.
export function fanTrail(){
  const history=new WeakMap(),layer=fanMotion.trail
  return (owner,age,point,emit)=>{
    if(!point){history.delete(owner);return}
    const {x,y,z}=point
    let state=history.get(owner)
    if(!state||age<state.age||age-state.age>.15){
      state={age,x,y,z,next:Math.floor(age*layer.rate),live:[]}
      history.set(owner,state)
    }
    while(state.next<=age*layer.rate+1e-8){
      const i=state.next++,at=i/layer.rate
      const k=age>state.age?Math.max(0,(at-state.age)/(age-state.age)):1
      // The prefab randomizes start rotation over one full turn. Use a
      // repeatable phase for each particle without touching the match RNG.
      state.live.push({at,x:state.x+(x-state.x)*k,y:state.y+(y-state.y)*k,
        z:state.z+(z-state.z)*k,angle:((i*.618034)%1)*layer.turn})
      if(state.live.length>layer.count)state.live.shift()
    }
    for(const p of state.live){
      const elapsed=age-p.at
      const frame=particleFrame(layer,elapsed)
      if(frame)emit(p,frame,p.angle+elapsed*layer.spin)
    }
    Object.assign(state,{age,x,y,z})
  }
}
