import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from '../web/lib/three.module.min.js'
import {heroes} from '../web/heroes.js'
import {loadActor,animate,motion,layeredPose,registerVariation} from '../web/models.js'
import {portraitYaw,previewScale} from '../web/lineup.js'
import {selectionFit,restFit} from '../web/hero-viewer.js'
import {restClips,variedPose} from '../web/locomotion.js'

test('the draft camera keeps all idle loops and four weapon flourishes in frame',async t=>{
  t.mock.method(globalThis,'fetch',async url=>({
    ok:true,json:()=>JSON.parse(readFileSync(new URL('../web/'+url,import.meta.url)))
  }))
  t.mock.method(T.TextureLoader.prototype,'loadAsync',async()=>new T.Texture())
  const point=new T.Vector3()
  const failures=[]
  for(const {name,id} of heroes){
    const variations=restClips(id,'Idle')
    const idle=await motion(id,'Idle')
    for(const eco of [false,true]){
      const model=await loadActor(id,eco?'eco':'standard',!eco,true)
      model.scale.multiplyScalar(previewScale(id))
      const camera=new T.OrthographicCamera(-2,2,3,-.3,.1,50)
      camera.position.set(0,eco?0:1.35,9)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      const bounds=()=>{
        const box=new T.Box3()
        model.updateMatrixWorld(true)
        for(const mesh of (model.base||model).children){
          if(!mesh.visible||!mesh.isSkinnedMesh)continue
          for(let i=0;i<mesh.geometry.attributes.position.count;i++){
            mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
            box.expandByPoint(point)
          }
        }
        return box
      }
      for(const turn of variations.length?[0,Math.PI/2]:[0]){
        model.rotation.y=portraitYaw[id]+turn
        animate(model,idle,0)
        const initial=bounds()
        for(const action of ['Idle',...variations]){
          const clip=await motion(id,action)
          if(clip!==idle)registerVariation(model,idle,clip)
          let edge=0,failed
          for(let f=0;f<clip.rows.length;f++){
            const pose={name:action,elapsed:f/clip.rate}
            if(id===538&&action!=='Idle'){
              const p=Math.min(1,f/7.5,(clip.rows.length-1-f)/7.5)
              pose.weight=p*p*(3-2*p)
              layeredPose(model,idle,clip,pose)
            }else animate(model,clip,pose.elapsed,false,true)
            const {min,max}=bounds()
            for(const [aspect,expanded] of [[.74,false],[.9,false],[1.6,false],[.65,true],[1.72,true]]){
              camera.right=1.65*aspect
              camera.left=-camera.right
              const view=selectionFit(initial,camera,aspect<1,expanded)
              const {zoom,x,y}=restFit(view,id,pose,camera)
              camera.zoom=zoom
              camera.setViewOffset(2,2,x*zoom,y*zoom,2,2)
              for(const v of [min,max]){
                point.copy(v).applyMatrix4(camera.projectionMatrix)
                const extent=Math.max(Math.abs(point.x),Math.abs(point.y))
                if(extent>edge){
                  edge=extent
                  failed=[name,action,eco,turn,f,aspect,point.x.toFixed(3),point.y.toFixed(3)].join(' ')
                }
              }
            }
          }
          if(edge>1)failures.push(failed)
        }
      }
    }
  }
  assert.deepEqual(failures,[])
})

test('only selection anticipates a flourish and follows it through the loop boundary',()=>{
  const clips={Idle:{rate:30,rows:{length:61}},Rest:{rate:30,rows:{length:182}}}
  const stage={clips,anticipate:.3},field={clips}
  const pose=(t,m=stage)=>variedPose(m,153,'Idle',t)
  assert.equal(pose(0).transition,undefined)
  pose(0,field)
  assert.equal(pose(3.8,field).transition,undefined)
  const before=pose(3.8)
  assert.equal(before.name,'Idle')
  assert.equal(before.transition.name,'Rest')
  assert.ok(Math.abs(before.transition.elapsed+.2)<1e-6)
  assert.equal(pose(4).name,'Rest')
  const after=pose(4+181/30+.1)
  assert.equal(after.name,'Idle')
  assert.ok(Math.abs(after.transition.elapsed-181/30-.1)<1e-6)
  assert.equal(pose(4+181/30+.35).transition,undefined)
})
