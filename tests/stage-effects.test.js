import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {animate,loadBody,motion} from '../web/models.js'
import {stageFraming} from '../web/stage-effects.js'
import {action,mechClips} from '../web/heroes.js'

test('draft camera contains the animated hero throughout all eighteen skill previews',async t=>{
  t.mock.method(globalThis,'fetch',async url=>({
    ok:true,json:()=>JSON.parse(readFileSync(new URL('../web/'+url,import.meta.url)))
  }))
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
  const point=new T.Vector3()
  for(const id of [109,174,114,106,118,184]){
    const model=await loadBody(id)
    model.scale.multiplyScalar(id===114?.91:1.12)
    model.rotation.y=-.3
    const meshes=model.children.filter(m=>m.isSkinnedMesh)
    for(const aspect of [.78,.9,1.6]){
      const camera=new T.OrthographicCamera(-1.65*aspect,1.65*aspect,3,-.3,.1,50)
      camera.position.set(0,1.35,9)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      for(const slot of [0,1,2]){
        const clips=[action({id},slot)]
        if(id===114&&!slot)clips.push(...mechClips)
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
            model.updateMatrixWorld()
            for(const m of meshes){
              for(let i=0;i<m.geometry.attributes.position.count;i++){
                m.getVertexPosition(i,point).applyMatrix4(m.matrixWorld).project(camera)
                if(Math.abs(point.x)>1||Math.abs(point.y)>1)
                  assert.fail(JSON.stringify({id,aspect,name,f,point}))
              }
            }
          }
        }
      }
    }
  }
})
