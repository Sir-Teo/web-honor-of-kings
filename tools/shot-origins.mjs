// Offline only. Sample the same skinning, axes and poses used by the field.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {animate,instantiate} from '../web/models.js'
import {Box3,Vector3} from '../web/lib/three.module.min.js'

const asset=file=>new URL('../web/assets/'+file,import.meta.url)
const load=name=>JSON.parse(readFileSync(asset(name+'.json')))

// Release frames and attachment choices inferred from the attack motions.
// The two Devara rigs have independent timelines and hand assignments.
const motions={
  106:[[9,'R'],[9,'fan'],[6,'R']],
  109:[[9,'L'],[10,'R'],[10,'R']],
  110:[[7,'R'],[5,'L'],[7,'both']],
  112:[[5,'barrel'],[5,'barrel']],
  118:[[8,'R'],[9,'L'],[6,'R'],[8,'R']],
  142:[[8,'L'],[10,'L'],[8,'L']],
  152:[[4,'staff'],[10,'staff'],[7,'L'],[7,'R']],
  169:[[6,'L'],[6,'L']],
  174:[[4,'L'],[4,'L'],[4,'R'],[4,'L']],
  184:[[10,'L'],[11,'R'],[9,'R'],[10,'R']],
  537:[[5,'R'],[8,'R'],[6,'R'],[6,'R'],[7,'L'],[6,'R'],[5,'R'],[8,'R']],
  legacy:[[6,'L'],[6,'R'],[7,'R'],[6,'R'],[6,'L'],[7,'R'],[5,'R'],[7,'R']]
}

function point(model,attachment){
  const hand=side=>model.getObjectByName('Bip001 '+side+' Hand').getWorldPosition(new Vector3())
  if(attachment==='both')return hand('L').lerp(hand('R'),.5)
  if(attachment==='L'||attachment==='R')return hand(attachment)

  const vertices=[]
  for(const mesh of model.children.filter(m=>m.isSkinnedMesh)){
    const joints=mesh.geometry.attributes.skinIndex
    for(let i=0;i<joints.count;i++){
      if(mesh.skeleton.bones[joints.getX(i)].name!=='Bip001 Prop1')continue
      vertices.push(mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld))
    }
  }
  if(!vertices.length)throw Error('Missing '+attachment+' vertices')
  const bounds=new Box3().setFromPoints(vertices)
  if(attachment==='fan')return bounds.getCenter(new Vector3())
  // Luban's sight sticks out above and just beyond the muzzle.
  if(attachment==='barrel'){
    const pivot=model.getObjectByName('Bip001 Prop1').getWorldPosition(new Vector3())
    return vertices.filter(p=>Math.abs(p.y-pivot.y)<.08).sort((a,b)=>b.z-a.z)[0]
  }
  if(attachment==='staff')return vertices.find(p=>p.z===bounds.max.z)
  throw Error('Unknown attachment '+attachment)
}

// Vertex 381 sits at the muzzle throughout the forward part of Atk3.
// Track one vertex across recoil instead of switching to the sight.
export function sampleMuzzles(){
  const {nodes,parts}=load(112),clip=load('112-atk3')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const gun=model.children.find(m=>m.isSkinnedMesh)
  if(clip.rate!==30||clip.rows.length!==59||
     gun.skeleton.bones[gun.geometry.attributes.skinIndex.getX(381)].name!=='Bip001 Prop1')
    throw Error('Unexpected Luban barrage rig')
  // The viewer plays at 30 fps. Combat compresses the same three bursts
  // into the attack lock, using forward extensions near each pulse.
  return [6,10.5,15,24,43].map(frame=>{
    animate(model,clip,frame/clip.rate,false,true)
    model.updateMatrixWorld(true)
    const {x,y,z}=gun.getVertexPosition(381,new Vector3()).applyMatrix4(gun.matrixWorld)
    return [frame,58,...[z,x,y].map(v=>Number(v.toFixed(5)))]
  })
}

export function sampleOrigins(){
  const launches={},rightHand=[]
  for(const [id,attacks] of Object.entries(motions)){
    const {nodes,parts}=load(id)
    const model=instantiate(nodes,parts,null,null,null,true)
    model.scale.multiplyScalar(1.25)
    launches[id]=attacks.map(([frame,attachment],index)=>{
      const clip=load(id+'-atk'+(index+1)),last=clip.rows.length-1
      if(frame>last||clip.rate!==30)throw Error('Unexpected timeline '+id+' '+index)
      function sample(f,name){
        animate(model,clip,f/clip.rate,false,true)
        model.updateMatrixWorld(true)
        const {x,y,z}=point(model,name)
        return [z,x,y].map(n=>Number(n.toFixed(5)))
      }
      const origin=[frame,last,...sample(frame,attachment)]
      // The second bolt is delayed in seconds, so the pose varies with attack speed.
      if(id==='174'&&index===3){
        for(let f=frame;f<=last;f++)rightHand.push(sample(f,'R'))
      }
      return origin
    })
  }
  const {537:normal,legacy,...basic}=launches
  return {launches:basic,thunderHands:[normal,legacy],rightHand}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const lines=['// Extracted by tools/shot-origins.mjs. Frame, last frame, forward, side, height.']
  for(const [key,value] of Object.entries({...sampleOrigins(),muzzles:sampleMuzzles()})){
    lines.push('export const '+key+'='+JSON.stringify(value))
  }
  writeFileSync(asset('shot-origins.js'),lines.join('\n')+'\n')
}
