import {paintIndicator} from './indicator-blend.js'
import * as T from './lib/three.module.min.js'
import {effectPool} from './effect-pool.js'

export function rangeAssets(tex){
  return Promise.all([fetch('assets/attack-range.json').then(r=>r.json()),tex('attack-range-full')])
}

export function rangeLayer(scene,name,geometry,map,color,mix,projected=false){
  // The native strips have a single bilinear level. Generated mipmaps
  // average away the narrow rim when the camera pulls back.
  if(!projected){
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.generateMipmaps=false
    map.minFilter=map.magFilter=T.LinearFilter
  }
  const mesh=effectPool(scene||new T.Group(),geometry,map,{
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  }).take()
  mesh.name=name
  mesh.material.color.fromArray(color)
  if(scene){
    if(projected)mesh.material.defines={...mesh.material.defines,PROJECTED_AIM:1}
    const factors=new T.Vector4(...mix.tint,1-mix.blend)
    mesh.material.opacity=mix.alpha
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.indicatorMix={value:factors}
      // The rim can be less than one CSS pixel. Sample across the pixel
      // along the radial UV axis to keep it continuous on 1x displays.
      shader.fragmentShader='uniform vec4 indicatorMix;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
        #ifdef PROJECTED_AIM
        #include <map_fragment>
        #else
        float dv = length(vec2(dFdx(vMapUv.y),dFdy(vMapUv.y)));
        vec2 stepUV = vec2(0.,dv * .125);
        diffuseColor *= .25 * (
          texture2D(map,vMapUv - stepUV * 3.) +
          texture2D(map,vMapUv - stepUV) +
          texture2D(map,vMapUv + stepUV) +
          texture2D(map,vMapUv + stepUV * 3.));
        #endif`)
        // The APK pass premultiplies RGB before reducing destination occlusion.
        .replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a * indicatorMix.rgb;
        gl_FragColor.a *= indicatorMix.a;`)
    }
  }
  mesh.visible=false
  return {mesh,mix}
}

export function paintLayer(ctx,{mix,image},size,opacity=1){
  paintIndicator(ctx,image,mix,-size/2,-size/2,size,size,opacity)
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
