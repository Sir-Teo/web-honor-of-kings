import {riverSurface} from './river-surface.js'
import * as T from './lib/three.module.min.js'

const folder='./assets/terrain/'
export async function surface(name){
  const map=await new T.TextureLoader().loadAsync(folder+name+'.webp')
  map.colorSpace=T.SRGBColorSpace
  return map
}
// The baked interactive grass shares arena coordinates with the heroes.
// Bend the tips only, keeping the roots fixed in the ground.
function interactiveGrass(material){
  const clock={value:0},centers={value:new Float32Array(20)},count={value:0}
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{grassTime:clock,heroCenters:centers,heroCount:count})
    shader.vertexShader=`
      uniform float grassTime;
      uniform vec2 heroCenters[10];
      uniform int heroCount;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float tip=grassTime<0.0?0.0:smoothstep(0.05,1.45,position.y);
      vec2 bend=vec2(0.085,0.035)*sin(dot(position.xz,vec2(1.35,0.9))+grassTime*2.2);
      for(int i=0;i<10;i++){
        if(i>=heroCount)break;
        vec2 delta=position.xz-heroCenters[i];
        bend+=delta*(1.0-smoothstep(0.1,2.0,dot(delta,delta)));
      }
      bend*=inversesqrt(1.0+dot(bend,bend)*2.0);
      transformed.xz+=tip*bend;
      transformed.y-=tip*dot(bend,bend);
    `)
  }
  return (time,heroes,hidden,visible,reduced)=>{
    clock.value=reduced?-1:time
    count.value=0
    if(reduced)return
    for(const h of heroes){
      if(hidden.has(h)||!visible(h))continue
      const i=count.value++*2
      centers.value[i]=h.x
      centers.value[i+1]=h.y
    }
  }
}
export async function landscape(scene,map,quality){
  // Center_texA has black padding beyond the playable surface. Let the
  // underlying cliffs show through it instead of covering them with a quad.
  const ground=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  ground.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) < 0.004) discard;
    `)
  }
  const water=quality!=='eco'&&riverSurface(ground)
  scene.background=new T.Color(0x122c37)
  const [sky,batches,bytes]=await Promise.all([
    surface('sky'),
    fetch(folder+'scene.json').then(r=>r.json()),
    fetch(folder+'scene.bin').then(r=>r.arrayBuffer())
  ])
  // The APK sky dome uses a perspective camera. Tile its mountain texture
  // below the arena to cover the same horizon in the orthographic view.
  sky.wrapS=sky.wrapT=T.MirroredRepeatWrapping
  sky.repeat.set(3,3)
  const horizon=new T.Mesh(new T.PlaneGeometry(180,180),new T.MeshBasicMaterial({map:sky}))
  horizon.rotation.x=-Math.PI/2
  horizon.position.set(50,-10,41.5)
  scene.add(horizon)
  const materials=new Map([['ground',ground]])
  await Promise.all([...new Set(batches.map(b=>b.key))].map(async key=>{
    if(key==='ground')return
    const image=await surface(key)
    image.wrapS=image.wrapT=T.RepeatWrapping
    materials.set(key,new T.MeshBasicMaterial({map:image,side:T.DoubleSide,alphaTest:.4}))
  }))
  let offset=0,updateGrass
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
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,indices),1))
    offset+=indices*2
    const m=new T.Mesh(geo,materials.get(key))
    if(quality!=='eco'&&name.includes('InteractiveGrass'))updateGrass=interactiveGrass(m.material)
    m.name=name
    scene.add(m)
  }
  if(offset!==bytes.byteLength)throw Error('Invalid terrain buffers')
  if(water)return (time,heroes,hidden,visible,reduced)=>{
    updateGrass?.(time,heroes,hidden,visible,reduced)
    water(time,heroes,hidden,visible,reduced)
  }
}
