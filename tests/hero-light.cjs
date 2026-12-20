const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Compare the actual lit actors on both paths, with identical sampling and
// no WebGL-only outline. A tilted camera and a translated root catch lights
// accidentally moving with the viewer or anchored to world X.
async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage({viewport:{width:1024,height:768}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadActor,animate,motion}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {lightSkin}=await import('./hero-light.js')
      const {outline}=await import('./assets/hero-outline.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {portraitYaw}=await import('./lineup.js')
      const {heroes}=await import('./heroes.js')
      const gpu=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const cpu=canvasStage('standard')
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3,-1,.1,50)
      const out=document.createElement('canvas'),ctx=out.getContext('2d',{willReadFrequently:true})
      const w=out.width=out.height=256
      gpu.setSize(w,w)
      cpu.setSize(w/2,w/2)
      const read=renderer=>{
        renderer.render(scene,camera)
        ctx.clearRect(0,0,w,w)
        ctx.drawImage(renderer.domElement,0,0)
        return ctx.getImageData(0,0,w,w).data
      }
      const results=[]
      for(const {id} of heroes){
        const supported=outline.heroes.includes(id)
        for(const quality of ['standard','eco']){
          const body=await loadActor(id,quality,true,true)
          lightBody(body,quality)
          const parts=body.children.filter(m=>m.isSkinnedMesh&&m.mobileSkin)
          const count=supported&&quality==='standard'?([105,184].includes(id)?2:1):0
          if(parts.length!==count||parts.some(m=>m.material.onBeforeCompile!==lightSkin))
            throw Error('Unexpected material for '+id+' '+quality)
          if(!count)continue
          for(const part of parts){
            part.outline.visible=false
            const map=part.material.map
            map.minFilter=map.magFilter=T.NearestFilter
            map.generateMipmaps=false
            map.needsUpdate=true
          }
          const other=await loadActor(id,quality,false,true)
          other.children.forEach(m=>m.canvasOutline=false)
          if(other.children.filter(m=>m.mobileSkin).length!==count)throw Error('Canvas skin count '+id)
          for(const [i,name] of ['Idle','Run'].entries()){
            const clip=await motion(id,name)
            const x=i?56:0,z=i?73:0
            camera.position.set(x,i?7:0,z+9)
            camera.lookAt(x,0,z)
            for(const actor of [body,other]){
              actor.position.set(x,0,z)
              actor.rotation.y=portraitYaw[id]+i*1.3
              actor.scale.set(-1.25,1.25,1.25)
              animate(actor,clip,.35)
            }
            scene.add(body)
            const ref=read(gpu)
            scene.remove(body)
            scene.add(other)
            const sample=read(cpu)
            other.children.forEach(m=>m.mobileSkin=false)
            const unlit=read(cpu)
            other.children.forEach(m=>m.mobileSkin=!!m.isSkinnedMesh&&m!==other.suit)
            scene.remove(other)
            let visible=0,error=0,change=0
            for(let j=0;j<ref.length;j+=4){
              if(!ref[j+3]||!sample[j+3])continue
              visible++
              for(let c=j;c<j+3;c++){
                error+=Math.abs(ref[c]-sample[c])
                change+=Math.abs(ref[c]-unlit[c])
              }
            }
            results.push({id,name,visible,error:error/(3*visible),change:change/(3*visible)})
          }
        }
      }
      cpu.dispose()
      gpu.dispose()
      return results
    })
    console.log(rows.length,'lit poses. Worst channel error',Math.max(...rows.map(r=>r.error)),
      'minimum change from unlit',Math.min(...rows.map(r=>r.change)))
    assert.equal(rows.length,36)
    assert.deepEqual(errors,[])
    for(const row of rows)assert.ok(row.visible>800&&row.error<4&&row.change>3&&row.error<row.change*.55,JSON.stringify(row))
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
