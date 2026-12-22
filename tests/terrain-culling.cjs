// Render identical poses with the original index list and the current
// camera's subset. Compare the actual WebGL pixels before HUD composition.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const quality of ['standard','high','eco']){
      const page=await browser.newPage()
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const result=await page.evaluate(async quality=>{
        const T=await import('./lib/three.module.min.js')
        const {landscape,surface}=await import('./terrain.js')
        const {battleProjection,groundAspect}=await import('./battle-projection.js')
        const {battleCamera}=await import('./assets/terrain/camera.js')
        const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:quality!=='eco'})
        const camera=new T.PerspectiveCamera(battleCamera.fov,1,.1,400)
        const update=await landscape(scene,await surface(quality==='high'?'ground-hd':'ground'),quality)
        const gl=renderer.getContext()
        const tilt=Math.sqrt(1-groundAspect**2)
        const stats=[]
        for(const [w,h] of [[640,360],[320,568]]){
          renderer.setSize(w,h)
          camera.aspect=w/h
          camera.updateProjectionMatrix()
          const points=[[10,90,1],[50,50,1],[51.99,50,1],[50,50,1.6],[96,96,1],[36,43,1],[67,18,1]]
          function draw([x,y,zoom],clip){
            const scale=(w<h?Math.max(w/23,h/46):Math.max(w/45,h/27))*zoom
            const {distance}=battleProjection(w,h,scale)
            camera.position.set(x,distance*groundAspect,y+distance*tilt)
            camera.lookAt(x,0,y)
            update(74.3,[],new Set(),()=>true,false,clip?camera:null)
            renderer.render(scene,camera)
            const pixels=new Uint8Array(w*h*4)
            gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
            return {pixels,triangles:renderer.info.render.triangles}
          }
          const full=points.map(point=>draw(point,false))
          let before=0,after=0
          for(const [i,point] of points.entries()){
            const ref=full[i],actual=draw(point,true)
            if(!actual.pixels.every((v,j)=>v===ref.pixels[j]))throw Error('Visible terrain changed at '+point+' in '+w+'x'+h)
            before+=ref.triangles
            after+=actual.triangles
          }
          const restored=draw(points[0],false)
          if(!restored.pixels.every((v,j)=>v===full[0].pixels[j]))throw Error('Secondary camera lost geometry')
          stats.push({w,h,before,after})
        }
        renderer.dispose()
        return stats
      },quality)
      assert.deepEqual(errors,[])
      for(const {w,h,before,after} of result){
        assert.ok(after>0&&after<before)
        console.log(quality,w,h,before,after,'triangles, equal pixels')
      }
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
