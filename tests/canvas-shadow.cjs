const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {loadActor,animate,motion}=await import('./models.js')
      const {lightBody,shadowStage}=await import('./lighting.js')
      const {heroes}=await import('./heroes.js')
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3,-.5,.1,50)
      const gpu=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const cpu=canvasStage('standard',true),plain=canvasStage('standard'),low=canvasStage('eco',true)
      const target=document.createElement('canvas'),ctx=target.getContext('2d',{willReadFrequently:true})
      const w=target.width=400,h=target.height=350
      for(const renderer of [cpu,plain])renderer.setSize(w/2,h/2)
      for(const renderer of [gpu,low])renderer.setSize(w,h)
      const lights=shadowStage(scene,gpu,'standard',true)
      function read(renderer){
        renderer.render(scene,camera)
        ctx.clearRect(0,0,w,h)
        ctx.drawImage(renderer.domElement,0,0)
        return ctx.getImageData(0,0,w,h).data
      }
      const rows=[]
      for(const [index,{id}] of heroes.entries()){
        const body=await loadActor(id,'standard',false,true)
        lightBody(body,'standard')
        // Isolate floor coverage from the separate silhouette pass.
        body.children.forEach(m=>m.canvasOutline=false)
        body.scale.set(-1.15,1.15,1.15)
        scene.add(body)
        const clip=await motion(id,'Idle')
        for(let angle=0;angle<2;angle++){
          body.rotation.y=index*.37+angle*1.27
          animate(body,clip,.25+.47*angle)
          camera.position.set(0,angle?2.4:1.35,9)
          camera.lookAt(0,0,0)
          const base=read(plain),shadow=read(cpu),reference=read(gpu),eco=read(low)
          let common=0,total=0,visible=0
          for(let i=3;i<base.length;i+=4){
            if(eco[i]!==base[i])throw Error('Unexpected Low alpha on '+id)
            if(base[i]){
              if(base[i]===255&&shadow[i]!==255)throw Error('Shadow erased body')
              continue
            }
            const a=shadow[i]>65,b=reference[i]>65&&reference[i]<160
            if(a)visible++
            if(a&&b)common++
            if(a||b)total++
          }
          rows.push({id,angle,visible,overlap:+(common/total).toFixed(3)})
        }
        scene.remove(body)
        const blank=read(cpu)
        if(blank.some(Boolean))throw Error('Stale shadows after changing hero')
      }
      lights.dispose()
      for(const renderer of [cpu,plain,gpu,low])renderer.dispose()
      return rows
    })
    console.table(results)
    assert.deepEqual(errors,[])
    assert.equal(results.length,42)
    for(const row of results)assert.ok(row.visible>80&&row.overlap>.9,JSON.stringify(row))
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
