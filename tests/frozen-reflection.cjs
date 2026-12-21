const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Changing the light probe and glow should affect ordinary skin, slightly
// affect stone, and leave a fully frozen actor unchanged.
async function run(){
  const browser=await launch()
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))})
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {lightBody}=await import('./lighting.js')
      const {loadActor,animate,motion}=await import('./models.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {groundAspect}=await import('./terrain.js')
      const {controlTexture,holdSurface,releaseSurface}=await import('./control-surfaces.js')
      const {bindHurt}=await import('./hurt.js')
      const [stone,ice]=await Promise.all(['stone','ice'].map(controlTexture))
      const gpu=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const camera=new T.OrthographicCamera(-2,2,2,-2,.1,120)
      camera.position.set(0,80*groundAspect,80*Math.sqrt(1-groundAspect**2))
      camera.lookAt(0,0,0)
      const scene=new T.Scene(),battle=canvasActors('standard',camera)
      const out=document.createElement('canvas'),ctx=out.getContext('2d',{willReadFrequently:true})
      const w=out.width=out.height=240
      gpu.setSize(w,w)
      const rows=[]
      let tick=0
      for(const id of [110,537,'warrior0','wizard1'])for(const webgl of [true,false]){
        const body=await loadActor(id,'standard',webgl)
        const u={kind:typeof id==='string'?'minion':'hero',hp:1}
        if(webgl){lightBody(body,'standard');bindHurt(body)}
        animate(body,await motion(id,'Idle'),.42)
        const maps={stone,ice,canvas:!webgl}
        const lights=[]
        body.traverseVisible(m=>{if(m.material?.heroLight)lights.push(m.material.heroLight)})
        const cap=lights[0].cap
        const data=cap.mipmaps.length?new Uint8Array(cap.mipmaps[0].data.buffer):cap.image.data
        const saved=data.slice(),glows=lights.map(l=>l.glow.clone())
        // Seek backwards so the Canvas cache re-rasterizes each held pose.
        const draw=()=>{
          ctx.clearRect(0,0,w,w)
          if(webgl){
            scene.add(body)
            gpu.render(scene,camera)
            scene.remove(body)
            ctx.drawImage(gpu.domElement,0,0)
          }else battle.paint(ctx,[[u,body]],()=>[120,120],60,--tick)
          return ctx.getImageData(0,0,w,w).data
        }
        const difference=(a,b)=>{
          let sum=0
          for(let i=0;i<a.length;i++)sum+=Math.abs(a[i]-b[i])
          return sum
        }
        const original=draw()
        const row={id,webgl}
        for(const key of ['normal','petrifiedUntil','frozen']){
          holdSurface(body,{...u,[key]:2},1,maps)
          const before=draw()
          data.fill(0);cap.needsUpdate=true
          for(const light of lights)light.glow.set(0)
          row[key]=difference(before,draw())
          data.set(saved);cap.needsUpdate=true
          lights.forEach((light,i)=>light.glow.copy(glows[i]))
          if(key==='frozen')row.change=difference(original,before)
        }
        releaseSurface(body)
        row.restored=difference(original,draw())
        rows.push(row)
      }
      gpu.dispose()
      return rows
    })
    console.table(rows)
    assert.deepEqual(errors,[])
    for(const row of rows){
      assert.ok(row.normal>500&&row.change>500,JSON.stringify(row))
      assert.ok(row.petrifiedUntil>0&&row.petrifiedUntil<row.normal,JSON.stringify(row))
      assert.equal(row.frozen,0)
      assert.equal(row.restored,0)
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
