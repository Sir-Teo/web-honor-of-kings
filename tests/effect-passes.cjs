// Crossed projectile trails expose both faces in one view. Compare the
// submitted draws and actual pixels against Three's default two passes.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const result=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {effectPool}=await import('./effect-pool.js')
      const data=await fetch('assets/lane-shots.json').then(r=>r.json())
      const map=await new T.TextureLoader().loadAsync('assets/lane-blue.png')
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,2,-2,.1,100)
      const renderer=new T.WebGLRenderer()
      renderer.setSize(320,160)
      const gl=renderer.getContext()
      const pool=effectPool(scene,data.trail,map,{blending:T.AdditiveBlending})
      const trail=pool.take(.75)
      trail.scale.set(.24,.8,.8)
      trail.position.x=2
      const normal=effectPool(scene,data.bolt,map).take()
      const writing=effectPool(scene,data.trail,map,{blending:T.AdditiveBlending,depthWrite:true}).take()
      if(normal.material.forceSinglePass||writing.material.forceSinglePass)throw Error('Order-dependent material batched')
      normal.visible=writing.visible=false
      const single=trail.material.forceSinglePass
      function draw(mode){
        trail.material.forceSinglePass=mode
        renderer.render(scene,camera)
        const pixels=new Uint8Array(320*160*4)
        gl.readPixels(0,0,320,160,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        return {pixels,calls:renderer.info.render.calls}
      }
      const results=[]
      for(const y of [-7,7]){
        camera.position.set(0,y,10)
        camera.lookAt(0,0,0)
        const ref=draw(false),actual=draw(single)
        if(!ref.pixels.some((v,i)=>i%4!==3&&v))throw Error('Missing trail')
        if(!ref.pixels.every((v,i)=>actual.pixels[i]===v))throw Error('Trail color changed')
        results.push([ref.calls,actual.calls])
      }
      renderer.dispose()
      return results
    })
    assert.deepEqual(result,[[2,1],[2,1]])
    console.log('Two views, identical trail pixels with one draw each')
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
