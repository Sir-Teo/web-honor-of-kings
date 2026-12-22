import * as T from './lib/three.module.min.js'

// A material batch can span the entire map. Its bounding sphere alone
// keeps distant triangles in every draw. Consecutive triangles tend to
// belong to the same prop, so keep their exact ordering in small runs.
const run=48*3
const gap=1.5
const travel=1.5

// Test the box corner furthest inside each plane directly in the packed
// array. Only a negative distance there rules out the whole run.
function intersects(planes,bounds,i){
  for(let j=0;j<planes.length;j++){
    const {normal:{x,y,z},constant}=planes[j]
    if(x*bounds[x<0?i:i+3]+y*bounds[y<0?i+1:i+4]+z*bounds[z<0?i+2:i+5]+constant<0)return false
  }
  return true
}

function indexRuns(geometry,displacement,mesh){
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
    // Only moving foliage needs extra room for the vertex shader.
    if(displacement)box.expandByScalar(displacement)
    min.toArray(packed,packed.length)
    max.toArray(packed,packed.length)
  }
  const blocks=starts.length,bounds=new Float32Array(packed),visible=new Uint8Array(blocks).fill(1)
  starts.push(source.length)
  const index=new T.BufferAttribute(source.slice(),1).setUsage(T.DynamicDrawUsage)
  geometry.setIndex(index)
  return (main,inset)=>{
    let first=blocks,prefix=0
    for(let i=0;i<blocks;i++){
      const shown=!main||intersects(main.planes,bounds,i*6)||inset&&intersects(inset.planes,bounds,i*6)?1:0
      if(shown!==visible[i]){
        visible[i]=shown
        if(first===blocks)first=i
      }else if(first===blocks&&shown)prefix+=starts[i+1]-starts[i]
    }
    if(first===blocks)return
    // Copy adjacent runs together, preserving the original draw order.
    let count=prefix
    for(let i=first;i<blocks;i++)if(visible[i]){
      const start=starts[i]
      while(i+1<blocks&&visible[i+1])i++
      const end=starts[i+1]
      index.array.set(source.subarray(start,end),count)
      count+=end-start
    }
    geometry.setDrawRange(0,count)
    // Empty batches can still have a map-wide bounding sphere. Keep them
    // out of matrix updates, the render list and material setup altogether.
    if(mesh)mesh.visible=count>0
    if(count>prefix){
      // The renderer may have skipped a previous upload while this mesh
      // was off screen. Include any still-dirty part of the prefix.
      const start=Math.min(prefix,index.updateRanges[0]?.start??prefix)
      index.clearUpdateRanges()
      index.addUpdateRange(start,count-start)
      index.needsUpdate=true
    }
  }
}

// Both live cameras translate with a fixed pitch. Keep their padded
// frusta independent so moving one doesn't consume the other's margin.
function cameraVolume(){
  const frustum=new T.Frustum()
  const center=new T.Vector3(),lens=new T.Matrix4(),matrix=new T.Matrix4()
  let active=false
  function update(camera){
    if(!camera){
      const changed=active
      active=false
      return changed
    }
    if(active&&center.distanceToSquared(camera.position)<=travel*travel&&lens.equals(camera.projectionMatrix))return false
    active=true
    center.copy(camera.position)
    lens.copy(camera.projectionMatrix)
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(lens,camera.matrixWorldInverse))
    // A translation of length d can move any normalized plane by at
    // most d. Padding every axis of the boxes overdraws slanted edges.
    for(const plane of frustum.planes)plane.constant+=travel
    return true
  }
  return {frustum,update}
}

export function terrainCulling(){
  const meshes=[],main=cameraVolume(),inset=cameraVolume()
  function add(geometry,displacement=0,mesh){
    if(geometry.index.count>=run*8)meshes.push(indexRuns(geometry,displacement,mesh))
  }
  function update(camera,aim){
    const moved=main.update(camera),aimMoved=inset.update(aim)
    if(!moved&&!aimMoved)return
    for(const draw of meshes)draw(camera&&main.frustum,aim&&inset.frustum)
  }
  return {add,update}
}
