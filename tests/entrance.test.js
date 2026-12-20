import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3,Quaternion} from '../web/lib/three.module.min.js'
import {entrancePose,loadEntrance} from '../web/entrance.js'

const asset=name=>JSON.parse(readFileSync(new URL('../web/assets/'+name+'.json',import.meta.url)))
const sources=asset('sources')
for(const id of [105,117,123,142,169,193]){
  test(id+' entrance animates the exported rig and resets every changed bone',()=>{
    const {nodes}=asset(id),clip=asset(id+'-show')
    const bones={}
    for(const [key,{position,rotation,scale}] of Object.entries(nodes)){
      bones[key]={position:new Vector3(...position),quaternion:new Quaternion(...rotation),scale:new Vector3(...scale)}
    }
    assert.ok(sources[id+'-show.json']?.sha256)
    const snapshot=JSON.stringify(bones)
    const show=entrancePose({bones},id,clip,100)
    for(const aspect of [.84,1.35]){
      for(const time of [100,500,1300,2500,4100]){
        const {zoom,rise,x}=show.frame(time,aspect)
        assert.ok(zoom>0&&zoom<=1&&Number.isFinite(rise+x))
        assert.notEqual(JSON.stringify(bones),snapshot)
      }
      show.reset()
      assert.equal(JSON.stringify(bones),snapshot)
    }
    assert.ok(show.frame(5130,1).zoom>.999)
    assert.equal(show.frame(5140,1),null)
  })
}
test('reduced motion and heroes without entrances skip loading',()=>{
  assert.equal(loadEntrance(142,true),null)
  assert.equal(loadEntrance(166,false),null)
})

test('all hero viewer actions animate their own APK rigs and restore the original pose',async()=>{
  const {heroes}=await import('../web/heroes.js')
  const {heroActions}=await import('../web/hero-actions.js')
  const manifest=JSON.parse(readFileSync('tools/clips.json'))
  let extra=0
  for(const {id} of heroes){
    const {nodes}=asset(id),bones={}
    for(const [key,{position,rotation,scale}] of Object.entries(nodes)){
      bones[key]={position:new Vector3(...position),quaternion:new Quaternion(...rotation),scale:new Vector3(...scale)}
    }
    const model=id===537?{base:{bones},transformed:{visible:false}}:{bones}
    const snapshot=JSON.stringify(bones)
    for(const [key] of heroActions(id)){
      if(['Idle','Attack','Show'].includes(key))continue
      if(key!=='Run')extra++
      const file=id+'-'+key.toLowerCase()
      assert.equal(sources[file+'.json'].key,manifest[id][key])
      const clip=asset(file)
      const action=entrancePose(model,id,clip,0,key)
      const frame=action.frame(300,.92)
      assert.ok(frame.zoom>0&&frame.zoom<=1&&Number.isFinite(frame.rise+frame.x))
      assert.notEqual(JSON.stringify(bones),snapshot)
      assert.equal(action.frame(7000,1),null)
      action.reset()
      assert.equal(JSON.stringify(bones),snapshot)
    }
  }
  assert.equal(extra,48)
})

test('alternate showcases keep rotating weapons and airborne poses in view',async()=>{
  const {instantiate}=await import('../web/models.js')
  const {Texture}=await import('../web/lib/three.module.min.js')
  const point=new Vector3()
  for(const [id,scale] of [[105,1.06],[142,1.25],[169,1.12]]){
    const {nodes,parts}=asset(id)
    const model=instantiate(nodes,parts,new Texture())
    model.scale.multiplyScalar(scale)
    for(const key of ['Skip1','Skip2']){
      const clip=asset(id+'-'+key.toLowerCase())
      const action=entrancePose(model,id,clip,0,key)
      for(let i=0;i<clip.rows.length-1;i++){
        const time=i*1000/clip.rate
        const narrow=action.frame(time,.82)
        const wide=action.frame(time,1.8)
        model.updateMatrixWorld(true)
        let radius=0,top=0,bottom=Infinity
        model.traverse(mesh=>{
          if(!mesh.isMesh)return
          for(let j=0;j<mesh.geometry.attributes.position.count;j++){
            mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld)
            const r=Math.hypot(point.x,point.z)
            radius=Math.max(radius,r)
            top=Math.max(top,point.y+r*.15)
            bottom=Math.min(bottom,point.y-r*.15)
          }
        })
        const label=id+' '+key+' frame '+i
        assert.ok(top<=3+wide.rise+1.65*(1/wide.zoom-1),label+' top '+top)
        assert.ok(bottom>=-.3,label+' bottom '+bottom)
        assert.ok(radius<=1.65*.82/narrow.zoom,label+' radius '+radius)
      }
      action.reset()
    }
  }
})

test('showcase handoff samples idle at the same time after skipped frames',async()=>{
  const {instantiate}=await import('../web/models.js')
  const {Texture}=await import('../web/lib/three.module.min.js')
  for(const id of [105,142,169]){
    const {nodes,parts}=asset(id),idle=asset(id+'-idle')
    for(const key of ['Skip1','Skip2']){
      const clip=asset(id+'-'+key.toLowerCase())
      const end=1000*(clip.rows.length-1)/clip.rate
      const model=instantiate(nodes,parts,new Texture())
      const action=entrancePose(model,id,clip,0,key,idle)
      const pose=()=>Object.values(model.bones).flatMap(b=>[...b.position,...b.quaternion,...b.scale])
      const before=pose()
      const wide=action.frame(end,.82)
      for(let frame=0;frame<125;frame+=16)action.frame(end+frame,.82)
      const middle=action.frame(end+125,.82)
      const expected=pose()
      assert.ok(wide.zoom<middle.zoom&&middle.zoom<1)
      action.reset()
      assert.deepEqual(pose(),before)
      assert.deepEqual(action.frame(end+125,.82),middle)
      assert.deepEqual(pose(),expected)
      assert.equal(action.frame(end+251,.82),null)
    }
  }
})

test('Devara returns from Aerial guard to the live idle clock regardless of frame rate',async()=>{
  const {instantiate,animate}=await import('../web/models.js')
  const {Texture}=await import('../web/lib/three.module.min.js')
  const {nodes,parts}=asset(537),idle=asset('537-idle'),clip=asset('537-mid_1')
  assert.equal(clip.rows.length,18)
  assert.equal(clip.tracks.length,142)
  const model={base:instantiate(nodes,parts,new Texture()),transformed:{visible:false}}
  const pose=()=>Object.values(model.base.bones).flatMap(b=>[...b.position,...b.quaternion,...b.scale])
  const original=pose(),action=entrancePose(model,537,clip,0,'Mid_1',idle)
  const end=1000*17/30
  action.frame(end,.9)
  const guard=pose()
  for(let i=1;i<=11;i++)action.frame(end+10*i,.9)
  const middle=pose()
  assert.notDeepEqual(middle,guard)
  action.reset()
  assert.deepEqual(pose(),original)
  action.frame(end+110,.9)
  assert.deepEqual(pose(),middle)
  action.frame(end+219.99,.9)
  const last=pose()
  assert.equal(action.frame(end+221,.9),null)
  action.reset()
  animate(model,idle,(end+219.99)/1000)
  assert.ok(pose().every((v,i)=>Math.abs(v-last[i])<1e-5))
})

test('special melee actions clear the portrait team rails through the full weapon sweep',async()=>{
  const {instantiate}=await import('../web/models.js')
  const {Texture}=await import('../web/lib/three.module.min.js')
  const v=new Vector3()
  const {previewScale}=await import('../web/lineup.js')
  for(const [id,key] of [[105,'Spell2'],[117,'Spell3a'],[129,'Spell4'],[153,'Atk5'],[167,'Atk4_2']]){
    const {nodes,parts}=asset(id),model=instantiate(nodes,parts,new Texture())
    model.scale.multiplyScalar(previewScale(id))
    const clip=asset(id+'-'+key.toLowerCase())
    const action=entrancePose(model,id,clip,0,key,asset(id+'-idle'))
    for(let i=0;i<clip.rows.length;i++){
      const time=i*1000/clip.rate
      const portrait=action.frame(time,.9),landscape=action.frame(time,1.75)
      model.updateMatrixWorld(true)
      let radius=0,top=0
      for(const mesh of model.children.filter(m=>m.isSkinnedMesh)){
        for(let j=0;j<mesh.geometry.attributes.position.count;j++){
          mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld)
          const r=Math.hypot(v.x,v.z)
          radius=Math.max(radius,r)
          top=Math.max(top,v.y+r*.15)
        }
      }
      assert.ok(radius<=1.65*.9*.66/portrait.zoom,key+' width at '+i)
      assert.ok(top<=3+landscape.rise+1.65*(1/landscape.zoom-1),key+' height at '+i)
    }
  }
})

test('Spear Will keeps the weapon in frame at both viewer angles and when rotated',async()=>{
  const {instantiate}=await import('../web/models.js')
  const {Texture}=await import('../web/lib/three.module.min.js')
  const {spearForms,spearDuration}=await import('../web/ying.js')
  const {previewScale,portraitYaw}=await import('../web/lineup.js')
  const {nodes,parts}=asset(538),idle=asset('538-idle')
  const model=instantiate(nodes,parts,new Texture()),point=new Vector3()
  model.scale.multiplyScalar(previewScale(538))
  for(const [n,form] of spearForms.entries()){
    if(!form)continue
    const exit=form.exit&&asset('538-'+form.exit.toLowerCase())
    const action=entrancePose(model,538,asset('538-'+form.clip.toLowerCase()),0,form.clip,idle,1,exit)
    for(const [yaw,aspect,expanded] of [[-.3,1.12,false],[portraitYaw[538],.5,true],[1.7,1.9,true],[-2.3,1.5,false]]){
      model.rotation.y=yaw
      for(let i=0;i<=42;i++){
        const t=i*spearDuration/42
        const frame=action.frame(t*1000,aspect,yaw,expanded)
        assert.equal(frame.spear.stacks,n)
        model.updateMatrixWorld(true)
        let top=0,bottom=0,extent=0
        model.traverse(mesh=>{
          if(!mesh.isMesh)return
          for(let j=0;j<mesh.geometry.attributes.position.count;j++){
            mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld)
            // Both the level camera on Low and the tilted preview on High.
            const y=(point.y-.15*point.z)/Math.hypot(1,.15)
            top=Math.max(top,point.y,y)
            bottom=Math.min(bottom,point.y,y)
            extent=Math.max(extent,Math.abs(point.x))
          }
        })
        const half=1.65/frame.zoom,center=1.35+frame.rise
        const label=`${form.name} yaw ${yaw} sample ${i}`
        assert.ok(extent<=half*aspect,label+' width '+extent)
        assert.ok(top<=center+half,label+' top '+top)
        assert.ok(bottom>=center-half,label+' bottom '+bottom)
      }
      action.reset()
    }
  }
})
