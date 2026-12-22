import * as T from './lib/three.module.min.js'

// A material batch can span the entire map. Its bounding sphere alone
// keeps distant triangles in every draw. Consecutive triangles tend to
// belong to the same prop, so keep their exact ordering in small runs.
const run=96*3
const gap=3
const travel=2
// Leave room for camera travel between refreshes, plus grass and wind
// displacement in the vertex shader.
const padding=travel+1
function indexRuns(geometry){
  const vertices=geometry.attributes.position.array,source=geometry.index.array
  const box=new T.Box3(),point=new T.Vector3()
  const {min,max}=box
  const starts=[],packed=[]
  for(let i=0;i<source.length;){
    const first=i,end=Math.min(first+run,source.length)
    starts.push(first)
    box.makeEmpty()
    for(;i<end;i+=3){
      // A jump to a different prop can stretch a small run across the
      // entire map. Split before that face, always bounding all 3 vertices.
      point.fromArray(vertices,source[i]*3)
      if(i!==first&&(point.x<min.x-gap||point.x>max.x+gap||point.z<min.z-gap||point.z>max.z+gap))break
      box.expandByPoint(point)
      box.expandByPoint(point.fromArray(vertices,source[i+1]*3))
      box.expandByPoint(point.fromArray(vertices,source[i+2]*3))
    }
    box.expandByScalar(padding)
    min.toArray(packed,packed.length)
    max.toArray(packed,packed.length)
  }
  const blocks=starts.length,bounds=new Float32Array(packed),visible=new Uint8Array(blocks).fill(1)
  starts.push(source.length)
  const index=new T.BufferAttribute(source.slice(),1).setUsage(T.DynamicDrawUsage)
  geometry.setIndex(index)
  return frustum=>{
    let changed=false
    for(let i=0;i<blocks;i++){
      min.fromArray(bounds,i*6)
      max.fromArray(bounds,i*6+3)
      const shown=!frustum||frustum.intersectsBox(box)?1:0
      if(shown!==visible[i]){visible[i]=shown;changed=true}
    }
    if(!changed)return
    // Copy adjacent runs together, preserving the original draw order.
    let count=0
    for(let i=0;i<blocks;i++)if(visible[i]){
      const start=starts[i]
      while(i+1<blocks&&visible[i+1])i++
      const end=starts[i+1]
      index.array.set(source.subarray(start,end),count)
      count+=end-start
    }
    geometry.setDrawRange(0,count)
    if(count){
      index.clearUpdateRanges()
      index.addUpdateRange(0,count)
      index.needsUpdate=true
    }
  }
}

export function terrainCulling(){
  const meshes=[],frustum=new T.Frustum()
  const center=new T.Vector3(),lens=new T.Matrix4(),matrix=new T.Matrix4()
  let active=false
  function add(geometry){
    if(geometry.index.count>=run*8)meshes.push(indexRuns(geometry))
  }
  function update(camera){
    // The live camera translates with a fixed pitch. A second camera
    // (aim inset or ending) needs the complete scene.
    if(!camera){
      if(active)for(const draw of meshes)draw(null)
      active=false
      return
    }
    if(active&&center.distanceToSquared(camera.position)<=travel*travel&&lens.equals(camera.projectionMatrix))return
    active=true
    center.copy(camera.position)
    lens.copy(camera.projectionMatrix)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(lens,camera.matrixWorldInverse))
    for(const draw of meshes)draw(frustum)
  }
  return {add,update}
}
