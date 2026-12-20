const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage()
    const errors=[],requests=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
    p.on('request',r=>{if(r.url().endsWith('hero-matcap.bin'))requests.push(r.url())})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    // Neither path should require the extra download on Low.
    await p.evaluate(async()=>{
      const {loadActor}=await import('./models.js')
      for(const id of [110,537])for(const gl of [true,false]){
        const m=await loadActor(id,'eco',gl,true)
        m.traverse(part=>{if(part.material?.heroLight)throw Error('Unexpected light map')})
      }
    })
    assert.equal(requests.length,0)
    const rows=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadActor,animate,motion}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {groundAspect}=await import('./terrain.js')
      const gpu=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const cpu=canvasStage('standard')
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3,-1,.1,120)
      const battle=canvasActors('standard',camera)
      let tick=0
      const out=document.createElement('canvas'),ctx=out.getContext('2d',{willReadFrequently:true})
      const w=out.width=out.height=300
      gpu.setSize(w,w)
      cpu.setSize(w/2,w/2)
      function field(model){
        ctx.clearRect(0,0,w,w)
        battle.paint(ctx,[[{kind:'hero'},model]],()=>[150,175],36,++tick)
        return ctx.getImageData(0,0,w,w).data
      }
      function read(renderer,model){
        scene.add(model)
        renderer.render(scene,camera)
        scene.remove(model)
        ctx.clearRect(0,0,w,w)
        ctx.drawImage(renderer.domElement,0,0)
        return ctx.getImageData(0,0,w,w).data
      }
      const rows=[]
      for(const id of [110,537]){
        const gl=await loadActor(id,'standard',true,true)
        const soft=await loadActor(id,'standard',false,true)
        lightBody(gl,'standard')
        let cap
        for(const model of [gl,soft])model.traverse(m=>{
          if(!m.isSkinnedMesh)return
          const {map,heroLight}=m.material
          if(!heroLight?.cap||cap&&cap!==heroLight.cap)throw Error('Missing or duplicate cap')
          cap=heroLight.cap
          // Isolate material error from differing base texture filters.
          map.minFilter=map.magFilter=T.NearestFilter
          map.generateMipmaps=false;map.needsUpdate=true
        })
        const levels=cap.mipmaps
        if(levels.length!==8||levels.some((level,i)=>level.width!==128>>i||
          level.data.buffer!==levels[0].data.buffer))throw Error('Missing original mip chain')
        for(const alternate of [false,true]){
          const clip=await motion(alternate&&id===537?'legacy':id,alternate&&id===110?'Spell3_2':'Idle')
          for(const tilted of [false,true]){
            const x=tilted?50:0,z=tilted?63:0
            camera.position.set(x,tilted?80*groundAspect:1.35,z+(tilted?80*Math.sqrt(1-groundAspect**2):9))
            camera.lookAt(x,0,z)
            for(const actor of [gl,soft]){
              actor.position.set(x,0,z)
              actor.rotation.y=tilted?-1.32:.3
              actor.scale.set(-1.25,1.25,1.25)
              animate(actor,clip,.43,alternate)
            }
            const a=read(gpu,gl),b=read(cpu,soft)
            const before=tilted&&field(soft)
            // Flatten the light probe only. Both paths must lose the
            // same highlight while retaining the glow and direct light.
            const raw=new Uint8Array(levels[0].data.buffer),saved=raw.slice()
            raw.fill(0);cap.needsUpdate=true
            const c=read(gpu,gl),d=read(cpu,soft)
            const after=tilted&&field(soft)
            raw.set(saved);cap.needsUpdate=true
            let error=0,visible=0,change=0,other=0,fieldPixels=0
            for(let i=0;i<a.length;i+=4){
              if(tilted&&before[i+3]>245&&before[i]-after[i]>3)fieldPixels++
              if(a[i+3]<250||b[i+3]<250)continue
              visible++
              for(let j=i;j<i+3;j++){
                error+=Math.abs(a[j]-b[j])
                change+=Math.abs(a[j]-c[j])
                other+=Math.abs(b[j]-d[j])
              }
            }
            const avg=n=>+(n/(visible*3)).toFixed(3)
            rows.push({id,alternate,tilted,visible,error:avg(error),gpu:avg(change),cpu:avg(other),fieldPixels})
          }
        }
      }
      gpu.dispose();cpu.dispose()
      return rows
    })
    console.table(rows)
    assert.deepEqual(errors,[])
    assert.equal(requests.length,1)
    assert.equal(rows.length,8)
    for(const r of rows){
      assert.ok(r.visible>1000&&r.error<.6,JSON.stringify(r))
      assert.ok(r.gpu>1&&r.cpu>1&&Math.abs(r.gpu-r.cpu)<.4,JSON.stringify(r))
      if(r.tilted)assert.ok(r.fieldPixels>100,JSON.stringify(r))
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
