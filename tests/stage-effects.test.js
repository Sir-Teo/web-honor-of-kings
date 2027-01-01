import {dianCastElapsed,dianDuration,cleaveElapsed,previewSwing,previewRush} from '../web/dian-motion.js'
import {leapPose,leapDuration} from '../web/lu-bu.js'
import {oakPose,vaultPose,oakDuration,vaultDuration} from '../web/yu-timing.js'
import {weaponFraming,previewRecast,weaponDuration,garudaHeight} from '../web/weapon-stage.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {animate,loadBody,motion} from '../web/models.js'
import {stageEffects,stageFraming} from '../web/stage-effects.js'
import {heroes,previewClips} from '../web/heroes.js'
import {groundTempest} from '../web/kaizer.js'

test('draft camera contains the animated hero throughout all sixty-three skill previews',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('../web/'+url,import.meta.url))))
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
  const point=new T.Vector3()
  for(const {id} of heroes){
    const model=await loadBody(id)
    model.scale.multiplyScalar(id===110?.81:id===112?1.6:id===537?.96:id===105?1.06:id===114?.91:id===123?.99:id===142?1.25:1.12)
    model.rotation.y=-.3
    const effects=[110,167,169,142,153,193].includes(id)&&await stageEffects(model,id)
    const meshes=[]
    model.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
    for(const aspect of [.78,.9,1.6]){
      const camera=new T.OrthographicCamera(-1.65*aspect,1.65*aspect,3,-.3,.1,50)
      camera.position.set(0,1.35,9)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      for(const slot of [0,1,2]){
        const clips=previewClips({id},slot)
        if(id===537&&slot<2)clips.push(...previewClips({id},slot))
        if(id===193&&slot<2)clips.push(...previewClips({id},slot,true))
        const normalLength=clips.length
        if(id===538&&slot===2)clips.push('Spell3_3')
        for(const [index,name] of clips.entries()){
          const legacy=id===537&&slot<2&&index>=normalLength/2
          const clip=await motion(legacy?'legacy':id,name)
          const leap=id===123&&name==='Spell3_1'
          const dian=id===129
          const duration=slot?dianDuration[slot]:name==='Run2'?previewRush:previewSwing
          const frames=dian?duration*clip.rate:leap?leapDuration*clip.rate:clip.rows.length-1
          for(let f=0;f<frames;f++){
            const time=f/clip.rate
            const yu=id===174&&slot!==1
            if(yu&&time>(slot===0?oakDuration:vaultDuration))break
            const pull=name==='Spell1_atk'?(1.2-time)*2:name==='Spell1_run'?time*2-1.6:0
            const remaining=id===193&&slot===1?1-index%2:Math.max(0,normalLength-index-1)
            const {zoom,rise}=stageFraming(id,slot,time,aspect,Math.min(1,Math.max(0,pull)),remaining)
            camera.zoom=zoom
            camera.top=3+rise
            camera.bottom=-.3+rise
            if(id===110){
              camera.position.y=garudaHeight(slot,time,1.35,false)??1.35
              camera.lookAt(0,0,0)
              camera.updateMatrixWorld()
            }
            camera.updateProjectionMatrix()
            const sample=dian&&name==='Spell1'?cleaveElapsed(time,previewSwing,clip):
              dian?dianCastElapsed(slot,time,clip):leap?leapPose(time):
              yu?(slot===0?oakPose(time):vaultPose(time)):time
            animate(model,clip,sample,legacy)
            if(id===193){
              model.suit.visible=name.endsWith('_Suit')
              if(slot===1&&!remaining)groundTempest(model.dashRoot.position,f,model.suit.visible)
            }
            if(effects)effects(slot,time,aspect,remaining,camera,f/(clip.rows.length-1))
            model.updateMatrixWorld()
            const rays=id===110&&slot<2?model.children.filter(m=>m.visible&&m.isMesh&&!m.isSkinnedMesh):
              id===153&&slot===0?model.children.filter(m=>m.visible&&m.name==='lanlinwang_van_01'):
              id===142?model.children.filter(m=>m.visible&&['anqila_van_01','anqila_van_02'].includes(m.name)):[]
            for(const m of rays.length?[...meshes,...rays]:meshes){
              if(!m.parent.visible)continue
              for(let i=0;i<m.geometry.attributes.position.count;i++){
                m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld).project(camera)
                if(Math.abs(point.x)>1||Math.abs(point.y)>1)
                  assert.fail(JSON.stringify({id,aspect,name,f,part:m.name,point}))
              }
            }
          }
        }
      }
    }
  }
})

test('each skill preview has playable motion tracks for every clip and alternate form',()=>{
  for(const hero of heroes){
    for(const slot of [0,1,2]){
      const forms=[hero.id]
      if(slot<2&&hero.id===537)forms.push('legacy')
      if(slot<2&&hero.id===193)forms.push('suit')
      for(const form of forms){
        const id=form==='legacy'?form:hero.id
        const clips=previewClips(hero,slot,form==='suit')
        assert.ok(clips.length)
        for(const name of clips){
          const file=new URL('../web/assets/'+id+'-'+name.toLowerCase()+'.json',import.meta.url)
          const clip=JSON.parse(readFileSync(file))
          assert.ok(clip.rate>0&&clip.rows.length>1&&clip.tracks.length>0,file.pathname)
        }
      }
    }
  }
})

test('Starburn and Wings of Judgment preview windows follow battle timing',()=>{
  const dash=weaponDuration(538,2,2)+weaponDuration(538,2,1)
  assert.equal(dash,1.3)
  assert.deepEqual(previewRecast(538,dash-.01),{clip:'Spell3_2',spin:false})
  assert.deepEqual(previewRecast(538,1.099),{clip:'Spell3_3',spin:true})
  assert.deepEqual(previewRecast(538,dash),{clip:'Spell3_2',spin:false})
  assert.equal(previewRecast(538,4),undefined)
  const total=weaponDuration(110,2,2)+weaponDuration(110,2,1)
  assert.equal(total,5.35)
  assert.equal(previewRecast(110,.99),undefined)
  assert.equal(previewRecast(110,1).arrows,86)
  assert.equal(previewRecast(110,5.25).arrows,1)
  assert.equal(previewRecast(110,total),undefined)
})

test('Ying stays on the podium and the camera stays continuous across both Starburn transitions',()=>{
  for(const aspect of [.5,.78,.95,1.6,2.2]){
    const frame=(t,n)=>weaponFraming(538,2,t,aspect,n)
    assert.deepEqual(frame(.5,2),frame(0,1))
    const back=frame(.8,1),sweep=frame(0,0)
    assert.ok(Math.abs(back.zoom-sweep.zoom)<1e-8)
    assert.ok(Math.abs(back.rise-sweep.rise)<1e-8)
    for(const {zoom,rise} of [frame(.3,2),frame(.62,1),sweep,
      weaponFraming(538,0,.3,aspect,0),weaponFraming(538,1,.5,aspect,0)]){
      const floor=(1.35+rise)*zoom/1.65
      assert.ok(floor>.67&&floor<.81)
    }
  }
})
