import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Bone,Skeleton,Texture} from '../web/lib/three.module.min.js'
import {instantiate,animate,layeredPose} from '../web/models.js'
import {compactMotion} from '../web/motion-data.js'
import {heroes} from '../web/heroes.js'
import {battleClips,legacyClips} from '../web/battle-clips.js'

const load=name=>JSON.parse(readFileSync('web/assets/'+name+'.json'))
const actor=({nodes,parts})=>instantiate(nodes,parts,new Texture(),null,null,true)
const motion=(id,name)=>load(id+'-'+name.toLowerCase())

test('only changed bone matrices trigger a new WebGL upload, including on reverse seeks',()=>{
  const body=actor(load(166)),idle=motion(166,'Idle')
  const skin=body.children.find(c=>c.isSkinnedMesh).skeleton
  const reference=new Skeleton(skin.bones,skin.boneInverses)
  skin.computeBoneTexture()
  for(const [time,x,changed] of [[0,0,true],[0,0,false],[.1,0,true],[.1,3,true],[.1,3,false],[0,0,true]]){
    const version=skin.boneTexture.version
    body.position.x=x
    animate(body,idle,time)
    body.updateMatrixWorld(true)
    reference.update()
    skin.update()
    assert.deepEqual(skin.boneMatrices.subarray(0,reference.boneMatrices.length),reference.boneMatrices)
    assert.equal(skin.boneTexture.version,version+Number(changed))
  }
  skin.dispose()
})

test('shared decoded rotations preserve signed zeros and recover from zero-length samples',()=>{
  const clip={rate:1,tracks:[['joint','position'],['joint','quaternion']],rows:[
    [1,2,3, -0,0,-0,0],
    [2,3,4, -0,3,0,4],
    [3,4,5, 2,-1,3,-2],
    [4,5,6, -1,-0,0,0]
  ]}
  const packed=compactMotion(clip)
  assert.ok(packed.read)
  const rig=()=>({bones:{joint:new Bone()}})
  const actors=[[rig(),rig()],[rig(),rig()]]
  for(const [i,time] of [[0,0],[1,1],[0,1.5],[1,3],[0,2.5],[1,0],[0,1]]){
    const [raw,cached]=actors[i]
    animate(raw,clip,time,false,true)
    animate(cached,packed,time,false,true)
    for(const prop of ['position','quaternion']){
      assert.deepEqual(cached.bones.joint[prop].toArray(),raw.bones.joint[prop].toArray())
    }
  }
  assert.deepEqual(packed.rows.map(row=>Array.from(row)),clip.rows)
})

test('compact poses match raw bones exactly on reverse seeks, loops and blended overlays',()=>{
  for(const {id} of [...heroes,{id:'legacy'}]){
    const data=load(id),raw=actor(data),cached=actor(data)
    const clips=id==='legacy'?legacyClips:battleClips(heroes.find(h=>h.id===id))
    for(const name of clips){
      const clip=motion(id,name),packed=compactMotion(clip)
      for(const [frame,weight] of [[0,1],[9.4,1],[2.25,.4],[2.75,1],[clip.rows.length-1,1],[1,1]]){
        const apply=(body,c)=>animate(body,c,frame/c.rate,false,frame!==9.4,weight,weight<1)
        apply(raw,clip)
        apply(cached,packed)
        for(const [key,prop] of clip.tracks){
          const expected=raw.bones[key][prop],actual=cached.bones[key][prop]
          if(!Object.is(actual.x,expected.x)||!Object.is(actual.y,expected.y)||
             !Object.is(actual.z,expected.z)||!Object.is(actual.w,expected.w))
            assert.fail([id,name,frame,key,prop].join(' '))
        }
      }
    }
  }
})

test('every battle clip starts on the same skeleton after any other battle clip',()=>{
  for(const hero of [...heroes,{id:'legacy'}]){
    const {id}=hero,model=actor(load(id))
    const clips=(id==='legacy'?legacyClips:battleClips(hero)).map(name=>[name,motion(id,name)])
    const values=Object.values(model.bones).flatMap(b=>[b.position,b.quaternion,b.scale])
    for(const [name,c] of clips){
      animate(model,c,.08,false,true)
      const expected=values.map(v=>v.clone())
      for(const [prior,other] of clips){
        animate(model,other,.65*(other.rows.length-1)/other.rate,false,true)
        animate(model,c,.08,false,true)
        assert.ok(values.every((v,i)=>v.equals(expected[i])),id+' '+prior+' into '+name)
      }
    }
  }
})

test('Wuyan stun restores the spin parent even if no earlier idle frame rendered',()=>{
  const data=load(117),m=actor(data)
  const root=m.getObjectByName('Bone001')
  const rest=root.quaternion.clone()
  animate(m,motion(117,'Spell3'),.2)
  assert.ok(root.quaternion.angleTo(rest)>3)
  animate(m,motion(117,'Stun'),.05)
  assert.ok(root.quaternion.equals(rest))
})

test('overlaid poses retain the underlying animation and release their extra channels',()=>{
  const model=actor(load(538))
  const base=motion(538,'Run'),layer=motion(538,'Spell4_Idle')
  const [k,p]=base.tracks.find(([key,prop])=>!layer.tracks.some(t=>t[0]===key&&t[1]===prop))
  animate(model,base,.24)
  const expected=model.bones[k][p].clone()
  layeredPose(model,base,layer,{baseTime:.24,elapsed:.1,weight:.65})
  assert.ok(model.bones[k][p].equals(expected))
  const clean=actor(load(538)),next=motion(538,'Dead')
  for(const m of [model,clean])animate(m,next,.18,false,true)
  for(const [key,b] of Object.entries(model.bones))for(const prop of ['position','quaternion','scale'])
    assert.ok(b[prop].equals(clean.bones[key][prop]),b.name+' '+prop)
})
