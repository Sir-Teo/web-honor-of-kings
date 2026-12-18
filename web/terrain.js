import * as T from './lib/three.module.min.js'

const folder='./assets/terrain/'
export async function surface(name){
  const map=await new T.TextureLoader().loadAsync(folder+name+'.webp')
  map.colorSpace=T.SRGBColorSpace
  return map
}
export async function landscape(scene,map){
  // Center_texA has black padding beyond the playable surface. Let the
  // underlying cliffs show through it instead of covering them with a quad.
  const ground=new T.MeshBasicMaterial({map})
  ground.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b) < 0.004) discard;
    `)
  }
  // Center region bounds fitted to the scene's planar UV coordinates.
  const base=new T.Mesh(new T.PlaneGeometry(111.5/1.11,111.5/1.11),ground)
  base.rotation.x=-Math.PI/2
  base.position.set(50+.07/1.11,-.04,50-.34/1.11)
  scene.background=new T.Color(0x122c37)
  scene.add(base)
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
  const materials=new Map()
  await Promise.all([...new Set(batches.map(b=>b.key))].map(async key=>{
    const image=await surface(key)
    image.wrapS=image.wrapT=T.RepeatWrapping
    materials.set(key,new T.MeshBasicMaterial({map:image,side:T.DoubleSide,alphaTest:.4}))
  }))
  let offset=0
  for(const {key,count,indices,name} of batches){
    const packed=new Int16Array(bytes,offset,count*5)
    const pos=new Float32Array(count*3),uv=new Float32Array(count*2)
    for(let i=0;i<count;i++){
      pos[i*3]=50+packed[i*5]/(256*1.11)
      pos[i*3+1]=packed[i*5+1]/(256*1.11)
      pos[i*3+2]=50-packed[i*5+2]/(256*1.11)
      uv[i*2]=packed[i*5+3]/2048
      uv[i*2+1]=packed[i*5+4]/2048
    }
    offset+=count*10
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes,offset,indices),1))
    offset+=indices*2
    const m=new T.Mesh(geo,materials.get(key))
    m.name=name
    scene.add(m)
  }
  if(offset!==bytes.byteLength)throw Error('Invalid terrain buffers')
}
