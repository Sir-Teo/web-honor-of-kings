const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try{
    const p=await browser.newPage()
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const samples=await p.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {surface,landscape,groundAspect:aspect}=await import('./terrain.js')
      const {canvasTerrain}=await import('./canvas-terrain.js')
      const scene=new T.Scene()
      const update=await landscape(scene,await surface('ground-hd'),'high')
      update(0,[],new Set(),()=>true,true)
      const horizon=scene.getObjectByName('Horizon')
      for(const child of scene.children){
        if(child===horizon)continue
        child.geometry.computeBoundingBox()
        if(child.geometry.boundingBox.min.y<=horizon.position.y)throw Error('Sky clips '+child.name)
      }
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
      const camera=new T.OrthographicCamera(-11,11,10*aspect,-10*aspect,.1,220)
      const canvas=document.createElement('canvas')
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      const samples=[]
      for(const [quality,s] of [['standard',20],['eco',10]]){
        const map=await canvasTerrain(quality)
        const w=canvas.width=22*s,h=canvas.height=20*aspect*s
        renderer.setSize(w,h)
        function compare(reference){
          const frame=ctx.getImageData(0,0,w,h).data
          let error=0
          for(let i=0;i<frame.length;i++)error+=Math.abs(reference[i]-frame[i])
          return error/(w*h*3)
        }
        for(const [x,y] of [[50,50],[38,36],[63,64],[5,95],[95,5],[3,3],[97,97]]){
          camera.position.set(x,80*aspect,y+80*Math.sqrt(1-aspect*aspect))
          camera.lookAt(x,0,y)
          renderer.render(scene,camera)
          ctx.drawImage(renderer.domElement,0,0)
          const reference=ctx.getImageData(0,0,w,h).data
          ctx.clearRect(0,0,w,h)
          map.draw(ctx,w/2-x*s,h/2-y*s*aspect,s,aspect)
          const error=compare(reference)
          // The two bases extend past the minimap crop.
          let radar=null
          if(x>=11&&x<=89){
            const unit=map.image.width/100
            ctx.drawImage(map.image,(x-11)*unit,(y-10)*unit,22*unit,20*unit,0,0,w,h)
            radar=compare(reference)
          }
          samples.push({quality,x,y,error,radar})
        }
      }
      renderer.dispose()
      return samples
    })
    for(const sample of samples){
      console.log(sample.quality,sample.x,sample.y,sample.error.toFixed(2),sample.radar?.toFixed(2)||'')
      assert.ok(sample.error<8,JSON.stringify(sample))
      if(sample.radar!==null)assert.ok(sample.radar<15,JSON.stringify(sample))
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
