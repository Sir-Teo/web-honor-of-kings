import * as T from './lib/three.module.min.js'
import {animate,instantiate} from './models.js'

// Clip frames 5–6 are underground. Start on the last hidden sample.
// Keep both waves and the withdrawal at 30 fps. Stretch only the hold.
export function arenaFrame(age,duration,reduced=false){
  if(reduced)return 30
  const start=1,raised=19,lower=130,end=140
  const rise=(raised-start)/30,fall=(end-lower)/30
  if(age<rise)return start+30*Math.max(0,age)
  if(age>duration-fall)return end-30*Math.max(0,duration-age)
  return raised+(lower-raised)*(age-rise)/(duration-rise-fall)
}

// Reuse this cast's skeleton when the next arena replaces it.
export function arenaPool(scene,data,map,clip){
  map.colorSpace=T.SRGBColorSpace
  const arena=instantiate(data.nodes,data.parts,map)
  const skin=arena.children.find(m=>m.isSkinnedMesh)
  arena.name=data.parts[0].name
  arena.visible=false
  scene.add(arena)
  // The menu stage has no solid terrain to hide the underground sections.
  skin.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying float arenaHeight;\n'+shader.vertexShader.replace(
      '#include <skinning_vertex>','#include <skinning_vertex>\narenaHeight = transformed.y;')
    shader.fragmentShader='varying float arenaHeight;\n'+shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (arenaHeight < 0.0) discard;')
  }
  arena.pose=(age,duration,reduced)=>{
    animate(arena,clip,arenaFrame(age,duration,reduced)/clip.rate,false,true)
  }
  let used=false
  return {
    take(){
      used=arena.visible=true
      return arena
    },
    finish(){
      arena.visible=used
      used=false
    }
  }
}
