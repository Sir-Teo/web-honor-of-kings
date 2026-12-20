import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

export function rangeAssets(tex){
  return Promise.all([fetch('assets/attack-range.json').then(r=>r.json()),tex('attack-range-full')])
}

export function rangeLayer(scene,name,geometry,map,color,opacity=1){
  map.wrapS=T.RepeatWrapping
  const mesh=effectPool(scene||new T.Group(),geometry,map,{blending:T.AdditiveBlending,opacity}).take()
  mesh.name=name
  mesh.material.color.fromArray(color)
  mesh.visible=false
  return {mesh}
}

export async function bake(layers,side=256){
  // Draw the actual triangles once. Only rotation and scale change in play.
  const {canvasStage}=await import('./canvas-stage.js')
  const camera=new T.OrthographicCamera(-.5,.5,.5,-.5,.1,2)
  camera.position.z=1
  for(const layer of layers){
    const {mesh}=layer
    // WebKit may defer a canvas-to-canvas copy until the source has
    // already drawn the next layer. Keep each original surface instead.
    const stage=canvasStage('standard')
    stage.setSize(side,side)
    mesh.visible=true
    stage.render(mesh,camera)
    layer.image=stage.domElement
    mesh.material.dispose()
    mesh.geometry.dispose()
    mesh.removeFromParent()
    delete layer.mesh
  }
}
