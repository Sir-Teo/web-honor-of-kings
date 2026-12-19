import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {animate,loadBody,motion} from '../web/models.js'
import {stageEffects,stageFraming} from '../web/stage-effects.js'
import {meleeStage} from '../web/melee-stage.js'
import {heroes,previewClips} from '../web/heroes.js'

test('draft camera contains the animated hero throughout all forty-five skill previews',async t=>{
  t.mock.method(globalThis,'fetch',async url=>({
    ok:true,json:()=>JSON.parse(readFileSync(new URL('../web/'+url,import.meta.url)))
  }))
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
  const point=new T.Vector3()
  for(const id of [109,174,114,106,118,184,123,129,167,142,152,169,166,153,193]){
    const model=await loadBody(id)
    model.scale.multiplyScalar(id===114?.91:id===123?.99:id===142?1.25:1.12)
    model.rotation.y=-.3
    const strike=id===167&&await meleeStage(model,id,()=>new T.Object3D())
    const effects=(id===169||id===142||id===153||id===193)&&await stageEffects(model,id)
    const meshes=[]
    model.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
    for(const aspect of [.78,.9,1.6]){
      const camera=new T.OrthographicCamera(-1.65*aspect,1.65*aspect,3,-.3,.1,50)
      camera.position.set(0,1.35,9)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      for(const slot of [0,1,2]){
        const clips=previewClips({id},slot)
        if(id===193&&slot<2)clips.push(...previewClips({id},slot,true))
        for(const [index,name] of clips.entries()){
          const clip=await motion(id,name)
          for(let f=0;f<clip.rows.length-1;f++){
            const time=f/clip.rate
            const pull=name==='Spell1_atk'?(1.2-time)*2:name==='Spell1_run'?time*2-1.6:0
            const {zoom,rise}=stageFraming(id,slot,time,aspect,Math.min(1,Math.max(0,pull)),clips.length-index-1)
            camera.zoom=zoom
            camera.top=3+rise
            camera.bottom=-.3+rise
            camera.updateProjectionMatrix()
            animate(model,clip,time)
            if(strike)strike(slot,time,clips.length-index-1)
            if(effects)effects(slot,time,aspect,clips.length-index-1,camera,f/(clip.rows.length-1))
            model.updateMatrixWorld()
            const rays=id===142?model.children.filter(m=>m.visible&&['anqila_van_01','anqila_van_02'].includes(m.name)):[]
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
