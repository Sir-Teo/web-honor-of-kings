const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Render the two teams and jungle actors with the same orthographic
// framing on both paths. Isolate the linked body from boss overlays.
async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadActor,motion,animate}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {bindHurt}=await import('./hurt.js')
      const {unitLight}=await import('./assets/unit-light.js')
      const gpu=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true}),cpu=canvasStage('standard')
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,100)
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
      const size=canvas.width=canvas.height=224
      gpu.setSize(size,size)
      cpu.setSize(size/2,size/2)
      function draw(body,renderer){
        scene.add(body)
        renderer.render(scene,camera)
        scene.remove(body)
        ctx.clearRect(0,0,size,size)
        ctx.drawImage(renderer.domElement,0,0)
        return ctx.getImageData(0,0,size,size).data
      }
      const sources=await fetch('./assets/sources.json').then(r=>r.json())
      const ids=Object.keys(sources).filter(k=>k.startsWith('unit-light/')&&k.split('/').length===2).map(k=>k.split('/')[1])
      ids.push('tempest')
      const rows=[]
      for(const id of ids){
        const rig=id==='tempest'?'vanguard':id
        const key=sources['unit-light/'+rig].mesh
        const profile=unitLight[key]
        if(!profile)throw Error('Missing material for '+id)
        const low=await loadActor(id,'eco',true)
        lightBody(low,'eco')
        if(low.children.some(p=>p.mobileSkin||p.outline||p.material?.heroLight))throw Error('Low '+id)
        for(const quality of id==='lizard'||id==='falcon'?['standard','high']:['standard']){
          const body=await loadActor(id,quality,true)
          const other=await loadActor(id,quality,false)
          lightBody(body,quality)
          bindHurt(body)
          const part=body.children.find(p=>p.outline),peer=other.children.find(p=>p.canvasOutline)
          if(!part?.outline||part.outline.geometry!==part.geometry||!peer?.canvasOutline)
            throw Error('Missing outline '+id)
          if(quality==='standard'&&part.material.unitLight!==profile)throw Error('Wrong material '+id)
          for(const actor of [body,other])for(const p of actor.children){
            if(!p.isSkinnedMesh||p===part||p===peer)continue
            if(rig==='vanguard'){
              if(p.material.map.image.width!==64||!p.material.defines.FIXED_REFLECTION||
                !p.outline&&!p.canvasOutline)throw Error('Vanguard head')
              const torso=actor===body?part:peer
              if(torso.material.heroLight.map.image.width!==256||torso.material.defines?.FIXED_REFLECTION)
                throw Error('Vanguard mask')
              continue
            }
            if(id==='tyrant'&&actor.darkParts.includes(p)&&p.material.unitLight){
              if(!p.material.heroLight||!p.outline&&!p.canvasOutline)throw Error('Missing dark part')
            }else if(p.mobileSkin||p.outline||p.canvasOutline)throw Error('Lit effect '+id)
            p.visible=false
          }
          if(id==='tyrant'&&body.darkParts.filter(p=>p.outline).length!==3)throw Error('Dark Tyrant layers')
          // The alternate Lizard and Falcon meshes are only loaded on WebGL High.
          if(quality==='high')continue
          for(const name of ['Idle',id==='falcon'?'Spell2':'Atk1']){
            const clip=await motion(rig,name)
            for(const actor of [body,other]){
              actor.position.set(43,0,61)
              actor.rotation.y=name==='Idle'?1.3:-.7
              animate(actor,clip,.28)
              actor.updateMatrixWorld(true)
            }
            part.skeleton.update()
            part.computeBoundingBox()
            const box=part.boundingBox.clone().applyMatrix4(part.matrixWorld)
            const center=box.getCenter(new T.Vector3())
            camera.position.copy(center).add(new T.Vector3(0,8,12))
            camera.lookAt(center)
            camera.zoom=1.8/box.getSize(new T.Vector3()).length()
            camera.updateProjectionMatrix()
            part.outline.visible=peer.canvasOutline=true
            const line=draw(body,gpu),canvasLine=draw(other,cpu)
            part.outline.visible=peer.canvasOutline=false
            const a=draw(body,gpu),b=draw(other,cpu)
            const saved=peer.material.heroLight
            peer.mobileSkin=false
            peer.material.heroLight=null
            const bare=draw(other,cpu)
            peer.mobileSkin=!saved
            peer.material.heroLight=saved
            let visible=0,error=0,change=0,ink=0,cpuInk=0
            for(let i=0;i<a.length;i+=4){
              if(line[i+3]&&!a[i+3])ink++
              if(canvasLine[i+3]&&!b[i+3])cpuInk++
              if(!a[i+3]||!b[i+3])continue
              visible++
              for(let c=i;c<i+3;c++){
                error+=Math.abs(a[c]-b[c])
                change+=Math.abs(b[c]-bare[c])
              }
            }
            rows.push({id,name,visible,ink,cpuInk,error:error/(visible*3),change:change/(visible*3)})
          }
        }
      }
      gpu.dispose()
      cpu.dispose()
      return rows
    })
    assert.deepEqual(errors,[])
    console.log(results.length,'poses, mean absolute RGB error',results.reduce((v,r)=>v+r.error,0)/results.length,
      'worst',Math.max(...results.map(r=>r.error)))
    assert.equal(results.length,58)
    for(const row of results)assert.ok(row.visible>250&&row.ink>0&&row.cpuInk>0&&row.error<5&&row.change>3,JSON.stringify(row))
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
