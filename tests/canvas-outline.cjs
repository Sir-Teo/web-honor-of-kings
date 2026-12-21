const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadActor,animate,motion,fadeBody}=await import('./models.js')
      const {lightBody}=await import('./lighting.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {outline}=await import('./assets/hero-outline.js')
      const gpu=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3,-1,.1,50)
      const stage=canvasStage('standard'),actors=canvasActors('standard',camera)
      const card=canvasStage('eco')
      const canvas=document.createElement('canvas'),w=canvas.width=canvas.height=320
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      gpu.setSize(w,w)
      stage.setSize(w/2,w/2)
      card.setSize(w,w)
      const clear=()=>ctx.clearRect(0,0,w,w)
      const pixels=()=>ctx.getImageData(0,0,w,w).data
      function menu(renderer,body){
        scene.add(body)
        renderer.render(scene,camera)
        scene.remove(body)
        clear()
        ctx.drawImage(renderer.domElement,0,0)
        return pixels()
      }
      function battle(body){
        clear()
        actors.paint(ctx,[[{},body]],()=>[160,170],30,1)
        return pixels()
      }
      const rows=[]
      for(const id of outline.heroes){
        const gl=await loadActor(id,'standard',true,true)
        const cpu=await loadActor(id,'standard',false,true)
        lightBody(gl,'standard')
        const parts=cpu.children.filter(m=>m.canvasOutline)
        if(parts.length!==([105,184].includes(id)?2:1)||parts.includes(cpu.suit))throw Error('Unexpected outline '+id)
        for(const side of [-1,1]){
          const clip=await motion(id,side<0?'Idle':'Run')
          camera.position.set(0,side<0?1.35:4,9)
          camera.lookAt(0,0,0)
          for(const model of [gl,cpu]){
            model.scale.set(1.22*side,1.22,1.22)
            model.rotation.y=.6*side
            animate(model,clip,.38)
          }
          const a=menu(gpu,gl),b=menu(stage,cpu)
          // The lineup renders at native resolution, using the same posed
          // actor and outline width as a supersampled viewer of equal size.
          camera.userData.lineup=true
          const portrait=menu(card,cpu)
          camera.userData.lineup=false
          const mismatch=b.findIndex((v,i)=>portrait[i]!==v)
          if(mismatch!==-1)throw Error('Portrait mismatch on '+id+' at byte '+mismatch)
          let union=0,common=0,error=0
          for(let i=3;i<a.length;i+=4){
            const x=a[i]>0&&a[i]<255,y=b[i]>0&&b[i]<255
            if(x||y)union++
            if(x&&y){
              common++
              error+=Math.abs(a[i]-b[i])
            }
          }
          rows.push({id,side,common,overlap:+(common/union).toFixed(3),alpha:+(error/common).toFixed(2)})
        }
        // The cached battle pose must lose and regain its rim at the exact
        // same clock time when stealth starts and ends.
        const lit=battle(cpu)
        fadeBody(cpu,.5)
        const dim=battle(cpu)
        fadeBody(cpu,1)
        const restored=battle(cpu)
        let lost=0
        for(let i=3;i<lit.length;i+=4){
          if(lit[i]!==restored[i])throw Error('Outline did not recover on '+id)
          if(lit[i]&&!dim[i])lost++
        }
        if(lost<5)throw Error('No stealth change on '+id)
      }
      gpu.dispose();stage.dispose();card.dispose()
      return rows
    })
    console.table(rows)
    assert.deepEqual(errors,[])
    assert.equal(rows.length,38)
    for(const row of rows)assert.ok(row.common>50&&row.overlap>.97&&row.alpha<3,JSON.stringify(row))
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
