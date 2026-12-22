const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Compare the same projected mesh in the rotating viewer, including zoom,
// tilted cameras and partially cropped poses near the edge of the stage.
async function main(){
  const browser=await launch()
  try{
    const p=await browser.newPage()
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const results=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const {loadBody,animate,motion}=await import('./models.js')
      const {heroes}=await import('./heroes.js')
      const gpu=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const cpu=canvasStage('standard')
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,3,-.3,.1,50)
      const scratch=document.createElement('canvas')
      const ctx=scratch.getContext('2d',{willReadFrequently:true})
      const rows=[]
      for(const [index,{id}] of heroes.entries()){
        const body=await loadBody(id)
        body.rotation.y=index*.7
        body.scale.multiplyScalar(1.12)
        animate(body,await motion(id,'Idle'),.4)
        scene.add(body)
        camera.position.set(.1,index%2*1.35,9)
        camera.lookAt(.1,0,0)
        camera.zoom=index%3===0?1.6:1
        camera.updateProjectionMatrix()
        cpu.setSize(160,132,false)
        if(cpu.domElement.width!==320||cpu.domElement.height!==264)throw Error('Incorrect hero preview size')
        const w=scratch.width=cpu.domElement.width,h=scratch.height=cpu.domElement.height
        gpu.setSize(w,h)
        gpu.render(scene,camera)
        cpu.render(scene,camera)
        ctx.drawImage(gpu.domElement,0,0)
        const pixels=ctx.getImageData(0,0,w,h).data
        const sample=cpu.domElement.getContext('2d').getImageData(0,0,w,h).data
        let union=0,common=0,error=0
        for(let k=0;k<pixels.length;k+=4){
          if(pixels[k+3]||sample[k+3])union++
          if(pixels[k+3]&&sample[k+3]){
            common++
            for(let j=0;j<3;j++)error+=Math.abs(pixels[k+j]-sample[k+j])
          }
        }
        rows.push({id,coverage:common/union,visible:common,error:error/(3*common)})
        scene.remove(body)
      }
      cpu.dispose()
      gpu.dispose()
      return rows
    })
    assert.equal(results.length,21)
    const mean=results.reduce((sum,r)=>sum+r.error,0)/results.length
    console.log('Canvas hero viewer',results.length,'poses, minimum overlap',Math.min(...results.map(r=>r.coverage)),
      'mean RGB error',mean,'maximum',Math.max(...results.map(r=>r.error)))
    for(const row of results)
      assert.ok(row.visible>1000&&row.coverage>.98&&row.error<4,JSON.stringify(row))
    assert.ok(mean<1,JSON.stringify(results))
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
