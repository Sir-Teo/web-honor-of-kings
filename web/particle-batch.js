import * as T from './lib/three.module.min.js'

// One indexed draw per texture and blend mode. Reuse the attributes across
// casts and update just the active vertices. Canvas reads the same arrays.
export function particleBatch(parent,name,map,{additive=false,depthTest=true,capacity=8}={}){
  map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshBasicMaterial({
    map,vertexColors:true,transparent:true,depthWrite:false,depthTest,side:T.DoubleSide,
    blending:additive?T.AdditiveBlending:T.NormalBlending
  })
  material.forceSinglePass=true
  // The hero stage is composited over the lobby using its alpha channel.
  // Mask black texels there, while the field adds light directly to terrain.
  if(additive&&!parent.isScene)material.alphaMap=map
  const mesh=new T.Mesh(new T.BufferGeometry(),material)
  mesh.frustumCulled=false
  mesh.visible=false
  mesh.name=name
  mesh.userData.particleBatch=true
  parent.add(mesh)
  let count=0
  function reserve(n){
    const old=mesh.geometry,g=mesh.geometry=new T.BufferGeometry()
    for(const [key,length] of [['position',3],['uv',2],['color',4]]){
      const attribute=new T.BufferAttribute(new Float32Array(n*4*length),length)
      if(old.attributes[key])attribute.array.set(old.attributes[key].array)
      g.setAttribute(key,attribute.setUsage(T.DynamicDrawUsage))
    }
    const index=[]
    for(let i=0;i<n*4;i+=4)index.push(i,i+1,i+2,i+2,i+1,i+3)
    g.setIndex(index)
    old.dispose()
    capacity=n
  }
  reserve(capacity)
  const right=new T.Vector3(),up=new T.Vector3()
  function add(p,q,w,h,angle,rgb,alpha,tile=0,columns=1,rows=1){
    if(count===capacity)reserve(capacity*2)
    const {position,uv,color}=mesh.geometry.attributes
    const c=Math.cos(angle),s=Math.sin(angle)
    right.set(c,s,0).applyQuaternion(q).multiplyScalar(w*.5)
    up.set(-s,c,0).applyQuaternion(q).multiplyScalar(h*.5)
    const x=tile%columns,y=Math.floor(tile/columns)
    for(let k=0;k<4;k++){
      const i=4*count+k,a=k&1?1:-1,b=k&2?-1:1
      position.setXYZ(i,p.x+a*right.x+b*up.x,p.y+a*right.y+b*up.y,p.z+a*right.z+b*up.z)
      uv.setXY(i,(x+(k&1))/columns,1-(y+(k>>1))/rows)
      color.setXYZW(i,rgb[0]/255,rgb[1]/255,rgb[2]/255,alpha)
    }
    count++
  }
  // Adjacent sections share the exact same edge. Interpolate width,
  // colour and opacity at the vertices even when a tail is clipped.
  function strip(a,b,dx,dz,dy=0,row=0,rows=1){
    if(count===capacity)reserve(capacity*2)
    const {position,uv,color}=mesh.geometry.attributes
    for(let k=0;k<4;k++){
      const p=k&1?b:a,i=4*count+k,s=(k&2?-1:1)*p.half
      position.setXYZ(i,p.x+dx*s,p.y+dy*s,p.z+dz*s)
      uv.setXY(i,p.u,1-(row+(k>>1))/rows)
      color.setXYZW(i,p.r,p.g,p.b,p.alpha)
    }
    count++
  }
  function finish(){
    mesh.visible=count>0
    mesh.geometry.setDrawRange(0,6*count)
    if(count)for(const attr of Object.values(mesh.geometry.attributes)){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,4*count*attr.itemSize)
      attr.needsUpdate=true
    }
    count=0
  }
  return {add,strip,finish,mesh}
}
