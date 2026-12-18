import * as T from './lib/three.module.min.js'

const folder='./assets/terrain/'
export async function surface(name){
  const map=await new T.TextureLoader().loadAsync(folder+name+'.webp')
  map.colorSpace=T.SRGBColorSpace
  return map
}
export async function landscape(scene,map){
  const base=new T.Mesh(new T.PlaneGeometry(100,100),new T.MeshBasicMaterial({map}))
  base.rotation.x=-Math.PI/2
  base.position.set(50,-.04,50)
  scene.background=new T.Color(0x122c37)
  scene.add(base)
  const [batches,bytes]=await Promise.all([
    fetch(folder+'scene.json').then(r=>r.json()),
    fetch(folder+'scene.bin').then(r=>r.arrayBuffer())
  ])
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
