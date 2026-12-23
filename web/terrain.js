import {riverSurface} from './river-surface.js'
import {terrainCulling} from './terrain-culling.js'
import {loadTerrain} from './terrain-data.js'
import {brush} from './vision.js'
import {groundAspect} from './battle-projection.js'
import {maskPixels,ditherPixels} from './assets/terrain/grass-mask.js'
import * as T from './lib/three.module.min.js'

const folder='./assets/terrain/'
const windDisplacement={grass:1,tree:.5,canopy:.5}
// Ground distances and elevated vertices use the same camera basis in
// WebGL, Canvas, the aim inset and the offline terrain/shadow bake.
export {groundAspect}
// The Canvas height field covers the playable square and six units of
// overhang. Rows follow the orthographic camera's projected Z coordinate.
export const shadowGrid={density:12,span:112,zero:64,precision:32}
export const shadowTint=[.43,.48,.59]
export async function surface(name){
  const map=await new T.TextureLoader().loadAsync(folder+name+'.webp')
  map.colorSpace=T.SRGBColorSpace
  return map
}
async function terrainData(name,signal){
  const response=await fetch(folder+name,{signal})
  if(!response.ok)throw Error('Missing terrain '+name)
  return name.endsWith('.json')?response.json():response.arrayBuffer()
}

// A broad gust travels from the river toward the trees. The material
// variants share one simulation clock, including pause and reduced motion.
const windShader=`
  uniform float windTime;
  vec2 gust(vec2 p){
    float phase=dot(p,vec2(.39,.16))-windTime*1.8;
    float strength=.55+.45*sin(phase*.47+sin(p.y*.31-windTime*.6));
    return vec2(1.,.41)*strength*(.45+.55*sin(phase));
  }
`

function swayCanopy(material,clock){
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=clock
    shader.vertexShader=windShader+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(windTime>=0.0){
        float crown=smoothstep(.55,4.8,position.y);
        transformed.xz+=gust(position.xz)*(.16*crown);
      }
    `)
  }
}

// Eleven materials share the same leaf texture. Expand their settings once
// at load time so they still render in the two original terrain batches.
async function canopyData(signal){
  const [{profiles,sections},weights]=await Promise.all([
    terrainData('canopy.json',signal),
    terrainData('canopy.bin',signal).then(b=>new Uint8Array(b))
  ])
  const count=sections.reduce((sum,s)=>sum+s[1],0)
  const lightOffset=sections.reduce((sum,s)=>sum+s[1]*s[2],0)
  if(lightOffset+count/2!==weights.length)throw Error('Invalid tree weights')
  // One signed short per axis and phase, plus two bytes for frequency
  // and exposure. Object transforms are already folded into each section.
  const wind=new Int16Array(count*4),leaf=new Uint8Array(count*2)
  let offset=0,start=0
  for(const [id,n,channels,origin,x,y,z] of sections){
    const {frequency,phase}=profiles[id]
    for(let j=0;j<n;j++,offset++){
      const red=channels?weights[start+j]/255:1
      const alpha=channels===2?weights[start+n+j]/255:1
      wind[4*offset]=Math.round(x*alpha*32767)
      wind[4*offset+1]=Math.round(y*alpha*32767)
      wind[4*offset+2]=Math.round(z*alpha*32767)
      wind[4*offset+3]=Math.round((origin+red*phase*3.14)*128)
      leaf[2*offset]=frequency*100
      leaf[2*offset+1]=(weights[lightOffset+(offset>>1)]>>((offset&1)*4))&15
    }
    start+=channels*n
  }
  offset=0
  return (geo,n)=>{
    const end=offset+n
    geo.setAttribute('branchWind',new T.BufferAttribute(wind.subarray(offset*4,end*4),4))
    geo.setAttribute('leafMotion',new T.BufferAttribute(leaf.subarray(offset*2,end*2),2))
    offset=end
  }
}

function treeWind(material,clock){
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=clock
    shader.vertexShader=`
      uniform float windTime;
      attribute vec4 branchWind;
      attribute vec2 leafMotion;
      varying vec3 treeLight;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      // The APK uses red for phase, not bend strength. These meshes
      // lack the normals for edge flutter and disable branch bending.
      if(windTime>=0.0){
        float t=windTime*(leafMotion.x*.01)+branchWind.w/128.;
        vec3 waves=cos(t*vec3(1.,.375,.05));
        transformed+=branchWind.xyz*(dot(waves,vec3(.333))/32767.);
      }
      float light=leafMotion.y/15.;
      treeLight=mix(vec3(.55,.68,.79),vec3(1.65,2.08,1.38),light);
    `)
    shader.fragmentShader='varying vec3 treeLight;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb*=treeLight;
    `)
  }
}

function interactiveGrass(material,clock){
  const mask=new T.DataTexture(maskPixels,16,16,T.RedFormat)
  mask.magFilter=mask.minFilter=T.LinearFilter
  const dither=new T.DataTexture(ditherPixels,8,8,T.RedFormat)
  dither.wrapS=dither.wrapT=T.RepeatWrapping
  mask.needsUpdate=dither.needsUpdate=true
  material.addEventListener('dispose',()=>{mask.dispose();dither.dispose()})
  const centers={value:new Float32Array(20)},count={value:0},inBrush={value:0}
  const shared=`
    uniform vec2 heroCenters[10];
    varying vec2 grassPoint;
  `
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{windTime:clock,heroCenters:centers,heroCount:count,
      brushCount:inBrush,grassCoverage:{value:mask},grassDither:{value:dither}})
    shader.vertexShader=windShader+shared+`
      attribute vec2 grassMask;
      uniform int heroCount;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float tip=windTime<0.0?0.0:grassMask.y;
      float flutter=sin(dot(position.xz,vec2(1.35,.9))-windTime*2.2);
      vec2 bend=.13*gust(position.xz)+vec2(.045,.018)*flutter*(1.+grassMask.x);
      for(int i=0;i<10;i++){
        if(i>=heroCount)break;
        vec2 delta=position.xz-heroCenters[i];
        bend+=delta*(1.0-smoothstep(0.1,2.0,dot(delta,delta)));
      }
      bend*=inversesqrt(1.0+dot(bend,bend)*2.0);
      transformed.xz+=tip*bend;
      transformed.y-=tip*dot(bend,bend);
      grassPoint=transformed.xz;
    `)
    // Sample once at the closest visible hero. Overlapping contacts shouldn't
    // punch a wider hole into the foliage when several allies share a patch.
    shader.fragmentShader=shared+`
      uniform int brushCount;
      uniform sampler2D grassCoverage;
      uniform sampler2D grassDither;
    `+shader.fragmentShader.replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      if(brushCount>0){
        vec2 nearest=vec2(2.0);
        for(int i=0;i<10;i++){
          if(i>=brushCount)break;
          vec2 delta=grassPoint-heroCenters[i];
          if(dot(delta,delta)<dot(nearest,nearest))nearest=delta;
        }
        float coverage=texture2D(grassCoverage,nearest/3.6+0.5).r;
        if(coverage<texture2D(grassDither,gl_FragCoord.xy/8.0).r)discard;
      }
    `)
  }
  return (heroes,hidden,visible,reduced)=>{
    // Visible heroes in brush occupy the prefix shared by both shaders.
    // Reduced motion keeps the static cutout and disables contact bending.
    let front=0,back=centers.value.length
    for(const h of heroes){
      if(front===back)break
      if(hidden.has(h)||!visible(h))continue
      const inside=brush(h)
      if(reduced&&!inside)continue
      const i=inside?front:back-2
      if(inside)front+=2
      else back-=2
      centers.value[i]=h.x
      centers.value[i+1]=h.y
    }
    centers.value.copyWithin(front,back)
    inBrush.value=front/2
    count.value=reduced?0:(front+centers.value.length-back)/2
  }
}
// The east gate's 512px texture lacks the shade baked into its Low counterpart.
// Its mesh has no normals. Recover each face from the packed world positions.
function lightGate(material){
  material.onBeforeCompile=shader=>{
    const varying='varying vec3 gatePoint;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      gatePoint=position;
    `)
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 face=cross(dFdx(gatePoint),dFdy(gatePoint));
      float sun=max(0.0,dot(normalize(face),normalize(vec3(-24.,60.,14.))));
      diffuseColor.rgb*=vec3(.16,.19,.25)+vec3(.45,.44,.4)*sun;
    `)
  }
}

// Keep the baked colors. Only apply the fraction of the directional light
// blocked by live actors. The shadow map uses position with zero normal bias.
function receiveShadows(material){
  const compile=material.onBeforeCompile
  material.onBeforeCompile=shader=>{
    compile.call(material,shader)
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',
      'vec3 objectNormal=vec3(0.0,1.0,0.0);')
    shader.fragmentShader=shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',`
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
    `).replace('#include <opaque_fragment>',`
      float occlusion=1.0-getShadowMask();
      outgoingLight=diffuseColor.rgb*mix(vec3(1.0),vec3(${shadowTint.join(',')}),occlusion);
      #include <opaque_fragment>
    `)
  }
}

export function terrainAssets(quality,signal){
  const layout=terrainData('scene.json',signal)
  return Promise.all([
    surface('sky'),
    layout,
    loadTerrain(folder+'scene.bin',layout,signal),
    quality!=='eco'&&terrainData('grass.bin',signal),
    // Normal components are linear data. Skip the sRGB conversion in surface().
    quality!=='eco'&&new T.TextureLoader().loadAsync(folder+'water-normal.webp'),
    quality==='high'&&canopyData(signal).catch(()=>null),
    layout.then(async batches=>{
      signal?.throwIfAborted()
      // Choose exactly one texture per material without waiting for the mesh.
      if(quality==='eco')for(const batch of batches)if(batch.low)batch.key=batch.low
      const keys=new Set(batches.map(b=>b.key))
      keys.delete('ground')
      return Promise.all(Array.from(keys,async key=>[key,await surface(key)]))
    })
  ])
}

export async function landscape(scene,map,quality,shadows=false,signal,assets=terrainAssets(quality,signal)){
  const [sky,batches,bytes,grass,waterNormal,canopy,textures]=await assets
  signal?.throwIfAborted()
  const Surface=shadows?T.MeshLambertMaterial:T.MeshBasicMaterial
  // Center_texA has black padding beyond the playable surface. Let the
  // underlying cliffs show through it instead of covering them with a quad.
  const ground=new Surface({map,side:T.DoubleSide})
  ground.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) < 0.004) discard;
    `)
  }
  scene.background=new T.Color(0x122c37)
  const clock={value:-1}
  const water=waterNormal&&riverSurface(ground,waterNormal)
  // Extend the backdrop under the far corners of the perspective view.
  // Keep the same 60-unit tiles and mirrored UV phase at map centre.
  sky.wrapS=sky.wrapT=T.MirroredRepeatWrapping
  sky.repeat.set(7,7)
  const horizon=new T.Mesh(new T.PlaneGeometry(420,420),new T.MeshBasicMaterial({map:sky}))
  horizon.rotation.x=-Math.PI/2
  // The lowest mountain vertex is 58.3 units below the lanes. Keep the
  // backdrop behind it, translating along the camera ray to preserve its UVs.
  const depth=60,tilt=Math.sqrt(1-groundAspect**2)/groundAspect
  horizon.position.set(50,-depth,41.5-(depth-10)*tilt)
  horizon.name='Horizon'
  scene.add(horizon)
  const materials=new Map([['ground',ground]])
  for(const [key,image] of textures){
    image.wrapS=image.wrapT=T.RepeatWrapping
    materials.set(key,new Surface({map:image,side:T.DoubleSide,alphaTest:.4}))
  }
  const variants=new Map(),culling=terrainCulling()
  let offset=0,grassOffset=0,updateGrass
  for(const {key,count,indices,name} of batches){
    // Center_texA uses the original 16 tile meshes, with higher UV precision
    // for the 4096px texture. Leave space above the surface for ground effects.
    const floor=key==='ground',uvScale=floor?16384:2048
    const packed=new Int16Array(bytes,offset,count*5)
    const pos=new Float32Array(count*3),uv=new Float32Array(count*2)
    for(let i=0;i<count;i++){
      pos[i*3]=50+packed[i*5]/(256*1.11)
      pos[i*3+1]=packed[i*5+1]/(256*1.11)-(floor?.04:0)
      pos[i*3+2]=50-packed[i*5+2]/(256*1.11)
      uv[i*2]=packed[i*5+3]/uvScale
      uv[i*2+1]=packed[i*5+4]/uvScale
    }
    offset+=count*10
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    // Retain the indices without pinning the complete source buffer
    // after the interleaved positions and UVs have been expanded.
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,indices).slice(),1))
    offset+=indices*2
    const m=new T.Mesh(geo,materials.get(key))
    // PBRFoliageLite clips leaf cards at .23. Trunks are opaque.
    if(/MYHD(Tree_|Foliage)/.test(name))m.material.alphaTest=.23
    if(grass&&name.includes('InteractiveGrass')){
      geo.setAttribute('grassMask',new T.BufferAttribute(new Uint8Array(grass,grassOffset,count*2),2,true))
      grassOffset+=count*2
      updateGrass??=interactiveGrass(m.material,clock)
      variants.set(key,'grass')
    }else if(quality!=='eco'&&name.startsWith('PGD_railRed_01_04_')){
      lightGate(m.material)
      variants.set(key,'gate')
    }else if(canopy&&name.includes('MYHDTree_')){
      canopy(geo,count)
      treeWind(m.material,clock)
      variants.set(key,'tree')
    }else if(quality==='high'&&/MYHD(Tree_|Foliage)/.test(name)){
      swayCanopy(m.material,clock)
      variants.set(key,'canopy')
    }
    // Terrain is already in world coordinates. All wind motion is in the shader.
    m.matrixAutoUpdate=false
    culling.add(geo,windDisplacement[variants.get(key)],m)
    m.receiveShadow=shadows
    m.name=name
    scene.add(m)
  }
  if(shadows)for(const [key,material] of materials){
    receiveShadows(material)
    // Keep the river and bending grass programs separate from static props.
    const variant=key==='ground'?'river':variants.get(key)||'prop'
    material.customProgramCacheKey=()=>variant
  }
  if(grass&&grassOffset!==grass.byteLength)throw Error('Invalid grass masks')
  if(offset!==bytes.byteLength)throw Error('Invalid terrain buffers')
  return (time,heroes,hidden,visible,reduced,camera,inset)=>{
    culling.update(camera,inset)
    if(!water)return
    clock.value=reduced?-1:time
    updateGrass?.(heroes,hidden,visible,reduced)
    water(time,heroes,hidden,visible,reduced)
  }
}
