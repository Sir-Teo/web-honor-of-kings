import * as T from './lib/three.module.min.js'
import {outline} from './assets/hero-outline.js'
import {armorMaterial} from './armor-material.js'
import {lightSkin,sunOffset} from './hero-light.js'

// The APK diffuse maps already contain painted highlights. Preserve them
// and light the moving silhouette with the animated camera-space normals.
function shade(shader){compileBody(shader)}
// A different hook keeps Three's shader cache separate from ordinary skins.
function shadeMapped(shader){compileBody(shader,this.heroLight)}
function compileBody(shader,light){
  const normal='varying vec3 vPoseNormal;\n'
  shader.vertexShader=normal+shader.vertexShader.replace('#include <defaultnormal_vertex>',`
    #include <defaultnormal_vertex>
    vPoseNormal = transformedNormal;
  `)
  if(light){
    shader.uniforms.heroLight={value:light.map}
    shader.uniforms.heroGlow={value:light.glow}
    shader.uniforms.heroSurface={value:new T.Vector2(light.gloss,light.metalness)}
    shader.fragmentShader=`
      uniform sampler2D heroLight;
      uniform vec3 heroGlow;
      uniform vec2 heroSurface;
    `+shader.fragmentShader
  }
  // _LightTex drives gloss, metal and emission. The APK scales linear
  // albedo by the blue channel before the light and reflection terms.
  const surface=light?`
    vec3 mask = texture2D(heroLight, vMapUv).rgb;
    float polish = clamp((1.0 - mask.r) * heroSurface.x, 0.0, 1.0);
    float metal = clamp(mask.g * heroSurface.y, 0.0, 1.0);
    float spec = pow(max(0.0, dot(n, vec3(-0.24,0.32,0.9165))), 9.0 + polish * 64.0);
    vec3 reflection = mix(vec3(0.075), diffuseColor.rgb * 1.45, metal);
    diffuseColor.rgb += reflection * (spec * (0.48 + polish * 2.5) + edge * metal * 0.55);
    diffuseColor.rgb += albedo * heroGlow * mask.b;
  `:`
    float glint = pow(max(0.0, dot(n, vec3(-0.24, 0.32, 0.9165))), 18.0);
    diffuseColor.rgb += vec3(0.14,0.12,0.09) * glint;
  `
  shader.fragmentShader=normal+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec3 n = vPoseNormal * inversesqrt(max(0.00001, dot(vPoseNormal, vPoseNormal)));
    if (n.z < 0.0) n = -n;
    float key = max(0.0, dot(n, vec3(-0.48, 0.64, 0.60)));
    float edge = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
    vec3 albedo = diffuseColor.rgb;
    diffuseColor.rgb = albedo * (vec3(0.69,0.73,0.84) + key * vec3(0.85,0.78,0.65));
    ${surface}
    diffuseColor.rgb += vec3(0.16,0.29,0.46) * edge * (0.55 + 0.45*n.y);
  `)
}

// The APK displaces the posed vertices in object space. Reuse the skin's
// skeleton and index buffer, including draw-range changes on held weapons.
function expandSkin(shader){
  shader.uniforms.outlineWidth={value:outline.width}
  shader.uniforms.previewLimit=this.previewLimit
  shader.vertexShader='uniform float outlineWidth, previewLimit;\n'+shader.vertexShader.replace('#include <skinning_vertex>',`
    #include <skinning_vertex>
    float width = outlineWidth;
    // In the orthographic viewer, keep the battle outline off facial features.
    if(previewLimit > 0.0) width = min(width,previewLimit / (projectionMatrix[1].y * length(modelViewMatrix[1].xyz)));
    transformed += objectNormal * inversesqrt(max(0.00001, dot(objectNormal, objectNormal))) * width;
  `)
}
function outlineSkin(part,preview){
  const material=new T.MeshBasicMaterial({
    color:new T.Color().fromArray(outline.color).convertSRGBToLinear(),
    side:T.BackSide,transparent:true,opacity:outline.alpha,depthWrite:false
  })
  material.previewLimit={value:preview?.0045:0}
  material.onBeforeCompile=expandSkin
  const hull=new T.SkinnedMesh(part.geometry,material)
  // The match and its lineup card reuse the same actor and shader.
  // Keep the wider battle outline off the face in the close-up.
  if(!preview)hull.onBeforeRender=(_renderer,_scene,camera)=>{
    material.previewLimit.value=camera.userData.lineup?.0045:0
  }
  hull.bind(part.skeleton,part.bindMatrix)
  hull.frustumCulled=false
  hull.isOutline=true
  hull.visible=part.material.opacity===1
  part.outline=hull
  part.add(hull)
}

export function lightBody(body,quality){
  if(quality==='eco')return
  const outlined=outline.heroes.includes(body.renderHero)
  body.traverse(part=>{
    if(!part.isMesh||part.stormEffect||part.defeatLayer||part.isOutline)return
    part.castShadow=true
    if(!part.isSkinnedMesh)return
    if(!part.geometry.attributes.normal)part.geometry.computeVertexNormals()
    if(part===body.suit&&part.dissolve){
      if(body.renderHero&&!part.customDepthMaterial)armorMaterial(part,shade)
    }else part.material.onBeforeCompile=part.mobileSkin?lightSkin:part.material.heroLight?shadeMapped:shade
    if(outlined&&part!==body.suit&&!part.outline)outlineSkin(part,body.preview)
  })
}

export function shadowStage(scene,renderer,quality,preview=false){
  if(!renderer||quality==='eco')return
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const size=preview?512:quality==='high'?1024:512
  // Only render shadows around the current camera. Keep each texel at a
  // fixed world position until the view moves by at least one texel.
  const span=preview?8:76
  const sun=new T.DirectionalLight(0xffffff,1)
  sun.castShadow=true
  sun.shadow.mapSize.set(size,size)
  const c=sun.shadow.camera
  Object.assign(c,{left:-span/2,right:span/2,bottom:-span/2,top:span/2,near:.1,far:135})
  c.updateProjectionMatrix()
  sun.shadow.bias=-.00012
  scene.add(sun,sun.target)
  // Only the hero showcase uses a flat stage. In battle the APK terrain
  // receives shadows directly, including grass and raised stone platforms.
  let floor
  if(preview){
    const material=new T.ShadowMaterial({color:0x08132c,opacity:.54,depthWrite:false})
    floor=new T.Mesh(new T.PlaneGeometry(span,span),material)
    floor.rotation.x=-Math.PI/2
    floor.receiveShadow=true
    scene.add(floor)
  }
  const snap=n=>Math.round(n*size/span)*span/size
  function follow(x,z){
    x=snap(x);z=snap(z)
    sun.position.set(x+sunOffset[0],sunOffset[1],z+sunOffset[2])
    sun.target.position.set(x,0,z)
    floor?.position.set(x,0,z)
  }
  follow(0,0)
  return {follow,dispose(){
    scene.remove(sun,sun.target)
    sun.shadow.dispose()
    if(floor){
      scene.remove(floor)
      floor.geometry.dispose()
      floor.material.dispose()
    }
  }}
}
