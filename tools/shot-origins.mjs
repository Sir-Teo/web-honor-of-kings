// Offline only. Sample the same skinning, axes and poses used by the field.
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {animate,instantiate,playableClip} from '../web/models.js'
import {caiYanActions} from '../web/assets/cai-yan-actions.js'
import {dajiActions} from '../web/assets/daji-actions.js'
import {angelaActions} from '../web/assets/angela-actions.js'
import {timePose} from '../web/time-motion.js'
import {sunBinActions} from '../web/assets/sun-bin-actions.js'
import {houYiActions} from '../web/assets/hou-yi-actions.js'
import {vaultFlights,vaultPose} from '../web/yu-timing.js'
import {lubanActions} from '../web/assets/luban-actions.js'
import {attackClips} from '../web/heroes.js'
import {judgmentCast,judgmentRelease} from '../web/devara-motion.js'
import {contactFraction} from '../web/melee.js'
import {Box3,Vector3} from '../web/lib/three.module.min.js'

const asset=file=>new URL('../web/assets/'+file,import.meta.url)
const load=name=>JSON.parse(readFileSync(asset(name+'.json')))

const motion=(id,name)=>playableClip(id,name,load(id+'-'+name.toLowerCase()))

// Release frames and attachment choices inferred from the attack motions.
// The two Devara rigs have independent timelines and hand assignments.
// Sample both gun and bow at the 30 fps frame of their APK launch action.
const measured=(actions,bone)=>[Math.round(actions.attackRelease*30/1000),bone]
const motions={
  106:[[9,'R'],[9,'fan'],[6,'R']],
  109:[[9,'L'],[10,'R'],[10,'R']],
  110:[[7,'R'],[5,'L'],[7,'both']],
  112:[measured(lubanActions,'barrel'),measured(lubanActions,'barrel')],
  118:[[8,'R'],[9,'L'],[6,'R'],[8,'R']],
  142:[[8,'L'],[10,'L'],[8,'L']],
  152:[[4,'staff'],[10,'staff'],[7,'L'],[7,'R']],
  169:[measured(houYiActions,'L'),measured(houYiActions,'L')],
  174:[[4,'L'],[4,'L'],[4,'R'],[4,'L']],
  184:[[10,'L'],[11,'R'],[9,'R'],[10,'R']],
  537:[[5,'R'],[8,'R'],[6,'R'],[6,'R'],[7,'L'],[6,'R'],[5,'R'],[8,'R']],
  legacy:[[6,'L'],[6,'R'],[7,'R'],[6,'R'],[6,'L'],[7,'R'],[5,'R'],[7,'R']]
}

// The throwing hand crests on the frame immediately before its forward snap.
export function sampleGrenade(){
  const {nodes,parts}=load(112),clip=motion(112,'Spell1')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const hand=clip.rows.map((_,frame)=>{
    animate(model,clip,frame/clip.rate,false,true)
    model.updateMatrixWorld(true)
    return point(model,'R')
  })
  const frame=hand.findIndex((p,i)=>i&&p.y>hand[i-1].y&&hand[i+1]?.z-p.z>1)
  if(clip.rate!==30||frame!==9)throw Error('Unexpected Luban throwing pose')
  const {x,y,z}=hand[frame]
  return [frame,clip.rows.length-1,...[z,x,y].map(v=>Number(v.toFixed(5)))]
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

// The two halves of the lizard's jaw meet at vertices 228 and 271
// on frame 9 of Atk1. Match the field scale for ordinary wild camps.
export function sampleLizard(){
  const {nodes,parts}=load('lizard'),clip=motion('lizard','Atk1')
  const body=instantiate(nodes,parts,null,null,null,true)
  body.scale.multiplyScalar(1.2)
  const mesh=body.children.find(m=>m.isSkinnedMesh)
  if(clip.rate!==30||clip.rows.length!==46)throw Error('Unexpected lizard attack')
  animate(body,clip,9/30,false,true)
  body.updateMatrixWorld(true)
  const jaw=i=>mesh.getVertexPosition(i,new Vector3()).applyMatrix4(mesh.matrixWorld)
  const tip=jaw(228)
  if(tip.distanceTo(jaw(271))>.001)throw Error('Unexpected lizard jaw')
  return [9,clip.rows.length-1,...[tip.z,tip.x,tip.y].map(v=>Number(v.toFixed(5)))]
}

// Vertex 381 sits at the muzzle throughout the forward part of Atk3.
// Track one vertex across recoil instead of switching to the sight.
export function sampleMuzzles(){
  const {nodes,parts}=load(112),clip=motion(112,'Atk3')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const gun=model.children.find(m=>m.isSkinnedMesh)
  if(clip.rate!==30||clip.rows.length!==58||
     gun.skeleton.bones[gun.geometry.attributes.skinIndex.getX(381)].name!=='Bip001 Prop1')
    throw Error('Unexpected Luban barrage rig')
  // Sample the first extended pose in each recoil cycle. At the end
  // of the clip the gun holds forward for an extra frame per cycle.
  return [6,9,12,15,18,21,24,27,30,33,36,39,43,47,51].map(frame=>{
    animate(model,clip,frame/clip.rate,false,true)
    model.updateMatrixWorld(true)
    const {x,y,z}=gun.getVertexPosition(381,new Vector3()).applyMatrix4(gun.matrixWorld)
    return [frame,clip.rows.length-1,...[z,x,y].map(v=>Number(v.toFixed(5)))]
  })
}

// The largest downward bow-hand step coincides with the string hand
// snapping back. It is a visual release cue, not an APK hit event.
export function sampleSun(){
  const {nodes,parts}=load(169),clip=motion(169,'Spell3')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  if(clip.rate!==30||clip.rows.length!==49)throw Error('Unexpected Hou Yi Spell3')
  const poses=clip.rows.map((_,frame)=>{
    animate(model,clip,frame/clip.rate,false,true)
    model.updateMatrixWorld(true)
    return {bow:point(model,'L'),string:point(model,'R')}
  })
  const frame=poses.findIndex(({bow,string},i)=>i&&poses[i-1].bow.y-bow.y>.15&&poses[i-1].string.z-string.z>.25)
  if(frame!==9)throw Error('Unexpected bow recoil')
  const {x,y,z}=poses[frame].bow
  return [frame,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
}

// Spell2 raises the shoulder launcher (Prop3). Vertex 659 is the center
// of its front cap. Prop1, used by the basic attacks, stays on his back.
export function sampleCannon(){
  const {nodes,parts}=load(112),clip=motion(112,'Spell2')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const gun=model.children.find(m=>m.isSkinnedMesh)
  if(clip.rate!==30||clip.rows.length!==41||![637,659].every(i=>
    gun.skeleton.bones[gun.geometry.attributes.skinIndex.getX(i)].name==='Bip001 Prop3'))
    throw Error('Unexpected Shark Cannon rig')
  const vertex=i=>gun.getVertexPosition(i,new Vector3()).applyMatrix4(gun.matrixWorld)
  const poses=clip.rows.map((_,i)=>{
    animate(model,clip,i/clip.rate,false,true)
    model.updateMatrixWorld(true)
    const muzzle=vertex(659)
    return {muzzle,axis:muzzle.clone().sub(vertex(637)).normalize()}
  })
  const frame=poses.findIndex(p=>p.axis.z>.995)
  if(frame!==18||poses[frame+3].muzzle.z>poses[frame].muzzle.z-.6)
    throw Error('Unexpected launcher alignment or recoil')
  const {x,y,z}=poses[frame].muzzle
  return [frame,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
}

// Daji closes both palms in Spell1, then extends her left wrist in
// Spell2. Sample the leading hand at each Heartbreaker pulse.
export function sampleDaji(){
  const {nodes,parts}=load(109)
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const {release,interval,count}=dajiActions.hearts
  const pulses=Array.from({length:count},(_,n)=>(release+n*interval)*30/1000)
  return [[14],[9],pulses].map((frames,i)=>{
    const clip=motion(109,'Spell'+(i+1)),last=clip.rows.length-1
    if(clip.rate!==30||last!==[48,62,33][i])throw Error('Unexpected Daji cast clip')
    return frames.map(frame=>{
      animate(model,clip,frame/clip.rate,false,true)
      model.updateMatrixWorld(true)
      const l=point(model,'L'),r=point(model,'R')
      if(!i&&l.distanceTo(r)>.32||i===1&&l.z<.84)throw Error('Unexpected Daji hand pose')
      const {x,y,z}=!i?l.lerp(r,.5):l.z>r.z?l:r
      return [frame,last,...[z,x,y].map(n=>Number(n.toFixed(5)))]
    })
  })
}

// Infer the release pose from peak forward reach or hand height.
function peakHand(id,slot,hand,axis,expected,rows){
  const {nodes,parts}=load(id),model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const clip=motion(id,'Spell'+slot)
  const poses=clip.rows.map((_,i)=>{
    animate(model,clip,i/clip.rate,false,true)
    model.updateMatrixWorld(true)
    return point(model,hand)
  })
  const frame=poses.reduce((best,p,i)=>p[axis]>poses[best][axis]?i:best,0)
  if(clip.rate!==30||frame!==expected||poses.length!==rows)
    throw Error('Unexpected throw '+id+' Spell'+slot+' at frame '+frame)
  const {x,y,z}=poses[frame]
  return [frame,poses.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
}

export function sampleTime(){
  const {nodes,parts}=load(118),model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  return [sunBinActions.bomb,sunBinActions.lapse].map(({release},i)=>{
    const clip=motion(118,i?'Spell3':'Spell1')
    const elapsed=timePose(i*2,release/1000,clip),frame=elapsed*clip.rate
    if(clip.rate!==30||frame>clip.rows.length-1)throw Error('Invalid Sun Bin release')
    animate(model,clip,elapsed,false,true)
    model.updateMatrixWorld(true)
    const {x,y,z}=point(model,i?'L':'both')
    return [frame,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
  })
}
export function sampleNoteOrigin(){
  const {nodes,parts}=load(184),model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const clip=motion(184,'Spell2'),release=caiYanActions.note.release/1000
  if(clip.rate!==30||clip.rows.length!==45)throw Error('Unexpected Earworm timeline')
  animate(model,clip,release,false,true)
  model.updateMatrixWorld(true)
  const {x,y,z}=point(model,'both')
  return [release*clip.rate,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
}
export const sampleSling=()=>peakHand(153,2,'both','z',7,31)

export function sampleJudgment(){
  return [537,'legacy'].map(id=>{
    const {nodes,parts}=load(id),model=instantiate(nodes,parts,null,null,null,true)
    model.scale.multiplyScalar(1.25)
    const clip=motion(id,'Spell2'),last=clip.rows.length-1
    const frame=last*judgmentRelease/judgmentCast
    if(clip.rate!==30||last!==30)throw Error('Unexpected Judgment timeline '+id)
    animate(model,clip,frame/clip.rate,false,true)
    model.updateMatrixWorld(true)
    const l=point(model,'L'),r=point(model,'R')
    if((id===537?r.z-l.z:l.z-r.z)<1.3)throw Error('Unexpected Judgment pose '+id)
    const {x,y,z}=l.z>r.z?l:r
    return [frame,last,z,x,y].map(n=>Number(n.toFixed(5)))
  })
}

// The first frame with the fan handle in front of the caster. Its
// previous position is behind her, on the other side of the body.
export function sampleFan(){
  const {nodes,parts}=load(106),clip=motion(106,'Spell1')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const handle=model.getObjectByName('Bip001 Prop1')
  const poses=clip.rows.map((_,i)=>{
    animate(model,clip,i/clip.rate,false,true)
    return handle.getWorldPosition(new Vector3())
  })
  const frame=poses.findIndex(p=>p.z>0)
  if(clip.rate!==30||frame!==13||poses[frame-1].z>-.8||poses[frame].z<.9)
    throw Error('Unexpected fan throw')
  const {x,y,z}=poses[frame]
  return [frame,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
}

// Consort Yu draws Prop1 back, then snaps it forward while Prop2 falls.
// Track the bow from the windup through this visual release cue.
export function sampleOak(){
  const {nodes,parts}=load(174),clip=motion(174,'Spell1')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const bow=model.getObjectByName('Bip001 Prop2'),string=model.getObjectByName('Bip001 Prop1')
  const poses=clip.rows.map((_,i)=>{
    animate(model,clip,i/clip.rate,false,true)
    return {bow:bow.getWorldPosition(new Vector3()),string:string.getWorldPosition(new Vector3())}
  })
  const frame=poses.findIndex((p,i)=>i&&Math.abs(p.string.x-p.bow.x)<.15&&
    poses[i-1].bow.y-p.bow.y>.4&&p.string.z-poses[i-1].string.z>.4)
  if(clip.rate!==30||clip.rows.length!==76||frame!==30)throw Error('Unexpected Oak Bolt release')
  return poses.slice(0,frame+1).map(({bow:{x,y,z}},i)=>
    [i,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))])
}

// Both crossbows have their own 110-vertex mount. Use the lower one at
// the first release during the flip, then alternate at the combat cadence.
export function sampleVault(){
  const {nodes,parts}=load(174),clip=motion(174,'Spell3')
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const bows=[1,2].map(i=>model.getObjectByName('Bip001 Prop'+i))
  if(clip.rate!==30||clip.rows.length!==51||bows.some(b=>!b))throw Error('Unexpected Vaulting Shot rig')
  return vaultFlights.map(tier=>tier.map(({release},i)=>{
    const frame=vaultPose(release)*clip.rate
    animate(model,clip,frame/clip.rate,false,true)
    const {x,y,z}=bows[i%2].getWorldPosition(new Vector3())
    if(![x,y,z].every(Number.isFinite)||y<1)throw Error('Unexpected crossbow position')
    return [frame,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
  }))
}

// Sample MeiLin's Prop1 at the motion or launch event for each spell.
export function sampleAngela(){
  const {nodes,parts}=load(142)
  const model=instantiate(nodes,parts,null,null,null,true)
  model.scale.multiplyScalar(1.25)
  const book=model.getObjectByName('Bip001 Prop1')
  return [1,2].map(slot=>{
    const clip=motion(142,'Spell'+slot)
    if(clip.rate!==30||clip.rows.length!==36-slot)throw Error('Unexpected Angela Spell'+slot)
    const path=slot===1?angelaActions.barrage:angelaActions.cinders
    return Array.from({length:slot===1?3:1},()=>{
      const frame=path.release*clip.rate/1000
      animate(model,clip,frame/clip.rate,false,true)
      const {x,y,z}=book.getWorldPosition(new Vector3())
      if(z<1.2||z>1.5)throw Error('Unexpected book position')
      return [frame,clip.rows.length-1,...[z,x,y].map(n=>Number(n.toFixed(5)))]
    })
  })
}

export function sampleOrigins(){
  const launches={},rightHand=[],icicleHand=[]
  for(const [id,attacks] of Object.entries(motions)){
    const {nodes,parts}=load(id)
    const model=instantiate(nodes,parts,null,null,null,true)
    model.scale.multiplyScalar(1.25)
    launches[id]=attacks.map(([frame,attachment],index)=>{
      const clip=motion(id,'Atk'+(index+1)),last=clip.rows.length-1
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
      if(id==='152'&&index===2){
        for(let f=frame;f<=last;f++)icicleHand.push(sample(f,attachment))
      }
      return origin
    })
  }
  const {537:normal,legacy,...basic}=launches
  return {launches:basic,thunderHands:[normal,legacy],rightHand,icicleHand}
}

// The hero viewer has no enemy to attach a hit to. Sample the leading
// surface of the weapon at the damage frame, in the model's local axes.
export function sampleStrikes(){
  const strikes={}
  const partsByHero={105:/shield/i,114:/Finger/,117:/Prop1/,129:/Prop1/,153:/Forearm/,166:/Prop2/,167:/Prop1/}
  for(const [key,bone] of Object.entries(partsByHero)){
    const id=Number(key),{nodes,parts}=load(id)
    const model=instantiate(nodes,parts,null,null,null,true)
    strikes[id]=attackClips(id).map((name,i)=>{
      const clip=motion(id,name)
      const frame=contactFraction(id,id===105?Math.min(i,2):i)*(clip.rows.length-1)
      if(clip.rate!==30||Math.abs(frame-Math.round(frame))>1e-6)throw Error('Unexpected contact '+id+' '+name)
      animate(model,clip,frame/clip.rate,false,true)
      model.updateMatrixWorld(true)
      const points=[]
      let tip
      for(const mesh of model.children.filter(m=>m.isSkinnedMesh&&m.visible)){
        const joints=mesh.geometry.attributes.skinIndex
        for(let j=0;j<joints.count;j++){
          if(!bone.test(mesh.skeleton.bones[joints.getX(j)].name))continue
          const p=mesh.getVertexPosition(j,new Vector3()).applyMatrix4(mesh.matrixWorld)
          points.push(p)
          if(!tip||p.z>tip.z)tip=p
        }
      }
      if(!tip||tip.z<=0)throw Error('Missing strike surface '+id+' '+name)
      const area=points.filter(p=>tip.distanceTo(p)<.22)
      const center=area.reduce((v,p)=>v.add(p),new Vector3()).divideScalar(area.length)
      return [Math.round(frame),-center.x,center.y,center.z].map(n=>Number(n.toFixed(5)))
    })
  }
  return strikes
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const lines=['// Extracted by tools/shot-origins.mjs. Frame, last frame, forward, side, height.']
  const origins={...sampleOrigins(),lizardOrigin:sampleLizard(),muzzles:sampleMuzzles(),sunOrigin:sampleSun(),cannonOrigin:sampleCannon(),grenadeOrigin:sampleGrenade(),
    dajiOrigins:sampleDaji(),fanOrigin:sampleFan(),oakDraw:sampleOak(),vaultOrigins:sampleVault(),flameOrigins:sampleAngela(),
    timeOrigins:sampleTime(),noteOrigin:sampleNoteOrigin(),slingOrigin:sampleSling(),judgmentOrigins:sampleJudgment()}
  for(const [key,value] of Object.entries(origins)){
    lines.push('export const '+key+'='+JSON.stringify(value))
  }
  writeFileSync(asset('shot-origins.js'),lines.join('\n')+'\n')
  writeFileSync(asset('strike-origins.js'),'// Extracted by tools/shot-origins.mjs. Frame, x, y, z.\nexport const strikes='+JSON.stringify(sampleStrikes())+'\n')
}
