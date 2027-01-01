const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.stack))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {vaultParticles}=await import('./vault-particles.js')
      const {canvasStage}=await import('./canvas-stage.js')
      const data=await fetch('./assets/wukong.json').then(r=>r.json())
      const scene=new T.Scene()
      const batch=await vaultParticles(scene,data,new T.TextureLoader())
      const camera=new T.OrthographicCamera(-8,8,8,-8,.1,70)
      camera.position.set(0,10,9)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld()
      const gl=new T.WebGLRenderer({alpha:true,preserveDrawingBuffer:true})
      const cpu=canvasStage('standard')
      const canvas=document.createElement('canvas'),size=384
      canvas.width=canvas.height=size
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      gl.setSize(size,size)
      cpu.setSize(size/2,size/2)
      function pixels(renderer){
        renderer.render(scene,camera)
        ctx.fillStyle='black'
        ctx.fillRect(0,0,size,size)
        ctx.drawImage(renderer.domElement,0,0)
        const rgba=ctx.getImageData(0,0,size,size).data
        let visible=0
        for(let i=0;i<rgba.length;i+=4)if(rgba[i]+rgba[i+1]+rgba[i+2]>4)visible++
        return visible
      }
      const rows={}
      function capture(name){
        batch.finish()
        const gpu=pixels(gl),canvas=pixels(cpu)
        const {calls,triangles}=gl.info.render
        rows[name]={calls,triangles,gpu,canvas}
      }
      function trail(age,distance=6,y=0,reduced=false){
        batch.smokeTrail(age,{x:-3,y},{x:distance-3,y},camera,reduced)
      }
      trail(.27)
      capture('dash')
      trail(.27)
      trail(.27,6,3)
      capture('two')
      trail(.27)
      capture('repeat')
      trail(.27,2.65)
      capture('intercept')
      trail(.27,6,0,true)
      capture('reduced')
      trail(.67)
      capture('expired')
      for(const reduced of [false,true]){
        batch.impact(.285,0,.08,0,0,1.25,camera,reduced)
        capture(reduced?'light':'impact')
      }
      batch.impact(.5,0,.08,0,0,1.25,camera,false)
      capture('end')
      for(const [key,age,reduced] of [
        ['before',.03],['finish',.135],['late',.31],['quiet',.135,true],['gone',.5],['rewind',.135]
      ]){
        batch.execute(age,0,.08,0,Math.PI/2,1.25,camera,reduced)
        capture(key)
      }
      gl.dispose()
      cpu.dispose()
      return rows
    })
    console.table(rows)
    for(const [key,calls,triangles] of [
      ['dash',1,8],['two',1,16],['intercept',1,4],['reduced',1,4],
      ['expired',0,0],['impact',3,14],['light',1,2],['end',0,0],
      ['before',0,0],['finish',10,2316],['late',7,2292],['quiet',1,2],['gone',0,0]
    ]){
      const r=rows[key]
      assert.deepEqual([r.calls,r.triangles],[calls,triangles],key)
      for(const count of [r.gpu,r.canvas])assert.ok(calls?count>0:count===0,key)
      if(calls)assert.ok(Math.abs(r.canvas/r.gpu-1)<.2,key+' coverage')
    }
    assert.deepEqual(rows.repeat,rows.dash)
    assert.deepEqual(rows.finish,rows.rewind)
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
