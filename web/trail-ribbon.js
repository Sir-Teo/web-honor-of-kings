import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'
import {trailStrip} from './meteor-storm.js'
import {trailPositions} from './song-frame.js'

const blend={blending:T.AdditiveBlending}
export function ribbons(scene,layer,map){
  const strip=trailStrip(layer.trail),widths=[]
  strip.name=layer.name+'_trail'
  for(let i=0;i<strip.position.length;i+=6)widths.push(strip.position[i+3]-strip.position[i])
  // Vertex positions are unique to one flight. Do not share a dynamic
  // geometry between two moving emitters.
  const slots=[]
  let used=0
  return {
    draw(points,now,facing){
      if(points.length<2)return
      if(used===slots.length){
        const mesh=effectPool(scene,strip,map,blend).take()
        mesh.frustumCulled=false
        if(layer.tint){
          const [r,g,b,alpha]=layer.tint
          mesh.material.color.setRGB(r,g,b)
          mesh.material.opacity=alpha
        }
        slots.push(mesh)
      }
      const mesh=slots[used++],attr=mesh.geometry.attributes.position
      mesh.visible=true
      trailPositions(points,now,Math.min(now-points[0].t,layer.trail.life),widths,attr.array,facing)
      attr.needsUpdate=true
    },
    finish(){
      for(let i=used;i<slots.length;i++)slots[i].visible=false
      used=0
    }
  }
}
