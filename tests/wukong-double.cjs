const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage(),errors=[]
    page.on('pageerror',e=>errors.push(e.stack))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {loadActor,motion,animate}=await import('./models.js')
      const {prepareDouble,shadeDouble}=await import('./wukong-double.js')
      const {lightBody}=await import('./lighting.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {groundAspect}=await import('./terrain.js')
      const w=256
      const gl=new T.WebGLRenderer({alpha:false,preserveDrawingBuffer:true})
      const stage=canvasStage('standard')
      gl.setSize(w,w)
      stage.setSize(w/2,w/2)
      const camera=new T.OrthographicCamera(-3,3,3,-3,.1,120)
      const scene=new T.Scene(),canvas=document.createElement('canvas')
      canvas.width=canvas.height=w
      const context=canvas.getContext('2d',{willReadFrequently:true})
      function read(renderer){
        renderer.render(scene,camera)
        context.fillStyle='black'
        context.fillRect(0,0,w,w)
        context.drawImage(renderer.domElement,0,0)
        return context.getImageData(0,0,w,w).data
      }
      const rows=[]
      for(const quality of ['standard','eco']){
        const owner=await loadActor(167,quality,true)
        const copy=prepareDouble(owner.makeDouble())
        copy.scale.multiplyScalar(1.25)
        const mat=copy.doubleMaterial
        lightBody(copy,quality)
        if(mat===owner.children.find(c=>c.isSkinnedMesh).material)throw Error('shared material')
        scene.add(copy)
        const battle=canvasActors(quality,camera)
        function draw(t,glow){
          context.fillStyle='#183252'
          context.fillRect(0,0,w,w)
          const previous=mat.doubleRim.clone()
          if(!glow)mat.doubleRim.setScalar(0)
          battle.paint(context,[[null,copy]],()=>[128,128],40,t)
          mat.doubleRim.copy(previous)
          if(context.globalCompositeOperation!=='source-over')throw Error('leaked additive blending')
          return context.getImageData(0,0,w,w).data
        }
        for(const execute of [false,true]){
          const clip=await motion(167,execute?'DoubleExecute':'DoubleStrike')
          copy.rotation.y=execute?.45:-1.3
          // The execution starts high above the ground.
          camera.position.set(0,execute?4:2,9)
          camera.lookAt(0,execute?3.5:1.5,0)
          for(const age of [.015,.23,.425,.5]){
            shadeDouble(copy,age,execute)
            animate(copy,clip,age*(clip.rows.length-1)/clip.rate/.5,false,true)
            const gpu=read(gl),cpu=read(stage)
            let common=0,error=0,visible=0
            for(let i=0;i<gpu.length;i+=4){
              if(gpu[i]||cpu[i])visible++
              if(!gpu[i]||!cpu[i])continue
              common++
              for(let n=0;n<3;n++)error+=Math.abs(gpu[i+n]-cpu[i+n])
            }
            rows.push({quality,execute,age,visible,overlap:common/(visible||1),error:error/(3*common||1)})
          }
          camera.position.set(0,80*groundAspect,80*Math.sqrt(1-groundAspect**2))
          camera.lookAt(0,0,0)
          shadeDouble(copy,.25,execute)
          animate(copy,clip,.55,false,true)
          const glowing=draw(.25,true),plain=draw(.35,false)
          const changed=glowing.filter((v,i)=>!(i%4)&&v>plain[i]+15).length
          if(changed<25)throw Error('Missing battlefield glow '+changed)
          if(!draw(.25,true).every((v,i)=>v===glowing[i]))throw Error('Rewind changed pixels')
        }
        scene.remove(copy)
      }
      stage.dispose();gl.dispose()
      return rows
    })
    console.table(results)
    assert.deepEqual(errors,[])
    for(const row of results){
      if(row.age===.5)assert.equal(row.visible,0)
      else assert.ok(row.visible>200&&row.overlap>.97&&row.error<5,JSON.stringify(row))
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
