import {OrthographicCamera,TextureLoader} from './lib/three.module.min.js'
import {instantiate,animate} from './models.js'
import {canvasStage} from './canvas-stage.js'

let assets
async function loadCrest(){
  const loader=new TextureLoader()
  const [data,...maps]=await Promise.all([
    fetch('assets/mvp-crest.json').then(r=>r.json()),
    ...[5,6,7].map(i=>loader.loadAsync('assets/mvp-crest-'+i+'.png'))
  ])
  for(const part of data.parts)part.texture=maps[part.map-5]
  return data
}

// Orthographic view of the UI_MVP rig. The two front layers have separate
// tint curves. Its achievement text uses the prefab's CanvasGroup opacity.
export async function mvpCrest(){
  assets??=loadCrest().catch(e=>{assets=null;throw e})
  const {nodes,parts,enter,idle}=await assets
  const emblem=instantiate(nodes,parts)
  const meshes=emblem.children.filter(c=>c.isSkinnedMesh)
  meshes.forEach((m,i)=>{
    m.name=parts[i].name
    m.material.transparent=true
    m.material.alphaTest=.012
    // Back-to-front in the resting pose, with depth testing for crossing ribbons.
    m.renderOrder=[4,5,3,7,9,2,6,1,8].indexOf(i+1)
  })
  // The resting wings span 16 units, the opening frame extends beyond 26.
  const camera=new OrthographicCamera(-14,14,23.75,-4.25,.1,90)
  camera.position.z=40
  const stage=canvasStage('standard')
  stage.setSize(224,224)
  const duration=(enter.rows.length-1)/enter.rate
  let last=-1
  function draw(elapsed){
    const frame=Math.floor(Math.max(0,elapsed)*enter.rate)
    const f=Math.min(enter.rows.length-1,frame)
    if(frame!==last){
      if(frame===f)animate(emblem,enter,f/enter.rate,false,true)
      else{
        // Idle omits channels held at their last entrance value.
        if(last<f)animate(emblem,enter,duration,false,true)
        animate(emblem,idle,(frame-f)/idle.rate)
      }
      last=frame
      for(const mesh of meshes)mesh.material.opacity=enter.opacity[mesh.name]?.[f]??1
      stage.render(emblem,camera)
    }
    return enter.text[f]
  }
  function dispose(){
    stage.dispose()
    for(const mesh of meshes){
      mesh.geometry.dispose()
      mesh.skeleton.dispose()
      mesh.material.dispose()
    }
  }
  return {canvas:stage.domElement,draw,dispose,duration}
}
