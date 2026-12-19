import * as T from './lib/three.module.min.js'

export function effectPool(scene,data,map,options){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(data.position,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  geometry.setIndex(data.index)
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({
    map,side:T.DoubleSide,transparent:true,depthWrite:false,
    ...options
  })
  const meshes=[]
  let used=0
  return {
    take(){
      if(used===meshes.length){
        const mesh=new T.Mesh(geometry,material)
        mesh.name=data.name
        scene.add(mesh)
        meshes.push(mesh)
      }
      const mesh=meshes[used++]
      mesh.visible=true
      return mesh
    },
    finish(){
      for(let i=used;i<meshes.length;i++)meshes[i].visible=false
      used=0
    }
  }
}
