// Bone06 moves the arrowhead in both archer rigs. The blue shaft also
// uses Bone02 and Bone05. Gather its entire connected component before
// moving these faces to the end of the same indexed draw.
export function splitArrow(body){
  const mesh=body.children.find(m=>m.isSkinnedMesh)
  const bones=mesh.skeleton.bones,head=bones.findIndex(b=>b.name==='Bone06')
  const rest=bones[head].position.clone()
  const geometry=mesh.geometry,indices=geometry.index.array
  const joints=geometry.attributes.skinIndex
  const arrow=new Set()
  for(let v=0;v<joints.count;v++)if(joints.getX(v)===head)arrow.add(v)
  let size
  do{
    size=arrow.size
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      if(arrow.has(a)||arrow.has(b)||arrow.has(c))arrow.add(a).add(b).add(c)
    }
  }while(size!==arrow.size)
  const held=[],other=[]
  for(const j of indices)(arrow.has(j)?held:other).push(j)
  geometry.setIndex(other.concat(held))
  body.weaponRange=geometry.drawRange

  // Atk2 sends the modeled arrow a fixed distance. Once the weapon fires,
  // the game's projectile follows the actual target instead. The next arrow
  // returns on frame 24 in both clips. Never interpolate through that flight.
  return (drawing=false,frame=0)=>{
    if(drawing){
      bones[head].position.copy(rest)
      bones[head].scale.setScalar(1)
    }
    geometry.setDrawRange(0,drawing||frame<=0||frame>=24?indices.length:other.length)
  }
}
