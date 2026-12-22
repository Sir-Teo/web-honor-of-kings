// Exercise real material compilation, clipping and decoded atlas pixels.
// Check the ground cursor under two cameras independently of mesh transforms.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:960,height:540}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const samples=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {battleCamera}=await import('./assets/terrain/camera.js')
      const {battleProjection,groundAspect}=await import('./battle-projection.js')
      const {precisionPose,precisionArt}=await import('./precision-art.js')
      const w=960,h=540
      const map=await new T.TextureLoader().loadAsync('assets/aim-precision.webp')
      const renderer=new T.WebGLRenderer({antialias:true})
      renderer.setSize(w,h)
      const camera=new T.PerspectiveCamera(battleCamera.fov,w/h,.1,400)
      const scene=new T.Scene()
      // A black surface just above the ground hides depth-tested layers.
      const cover=new T.Mesh(new T.PlaneGeometry(40,40),new T.MeshBasicMaterial({color:0}))
      cover.rotation.x=-Math.PI/2
      cover.position.set(50,.25,50)
      const canvas=document.createElement('canvas')
      canvas.width=w
      canvas.height=h
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      const point={x:50,y:50,hp:100}
      const foe={x:57,y:48}
      const cases=[
        ['skill',{preview:{},skillIndicator:{x:1,y:0,distance:6,range:16},castTarget:foe}],
        ['target',{precision:{x:6,y:0,target:foe}}],
        ['empty',{precision:{x:-5,y:3}}]
      ]
      const samples=[]
      for(const gl of [true,false]){
        const paint=precisionArt(gl?scene:null,map)
        for(const [zoom,cx,cy] of [[36,50,50],[48,52,48]]){
          const projection=battleProjection(w,h,zoom,gl)
          camera.position.set(cx,projection.distance*groundAspect,cy+projection.distance*Math.cos(battleCamera.pitch*Math.PI/180))
          camera.lookAt(cx,0,cy)
          const screen=(p,z)=>projection.project(p.x-cx,p.y-cy,z)
          const draw=(pose,occluded=false)=>{
            ctx.fillStyle='#000'
            ctx.fillRect(0,0,w,h)
            paint(pose,ctx,screen,zoom,groundAspect)
            if(gl){
              if(occluded)scene.add(cover)
              renderer.render(scene,camera)
              if(occluded)scene.remove(cover)
              ctx.drawImage(renderer.domElement,0,0)
            }else{
              if(occluded)ctx.fillRect(0,0,w,h)
              paint(pose,ctx,screen,zoom,groundAspect,true)
            }
          }
          for(const [name,input] of cases){
            const pose=precisionPose({winner:null,player:point,input})
            draw(pose)
            const expected=name==='skill'?{x:56,y:50}:name==='target'?foe:{x:45,y:53}
            const strength=(dx=0)=>{
              const [x,y]=screen({x:expected.x+dx,y:expected.y},.1)
              const b=ctx.getImageData(Math.floor(x)-1,Math.floor(y)-1,3,3).data
              let peak=0
              for(let i=name==='empty'?0:2;i<b.length;i+=4)peak=Math.max(peak,b[i])
              return peak
            }
            const sample={gl,zoom,name,center:strength()}
            if(gl){
              sample.draws=renderer.info.render.calls
              sample.maps=renderer.info.memory.textures
              sample.geometry=renderer.info.memory.geometries
            }
            if(name==='skill'){
              sample.line=strength(-1.3)
              sample.hole=strength(-.24)
            }
            draw(pose,true)
            sample.covered=strength()
            draw(null)
            if(gl)sample.idle=renderer.info.render.calls
            sample.cleared=strength()
            samples.push(sample)
          }
        }
      }
      renderer.dispose()
      return samples
    })
    assert.deepEqual(errors,[])
    for(const p of samples){
      const detail=JSON.stringify(p)
      assert.ok(p.center>110,detail)
      assert.equal(p.covered,p.name==='empty'?0:p.center,detail)
      if(p.name==='skill')assert.ok(p.line>110&&p.hole<p.line/2,detail)
      assert.equal(p.cleared,0,detail)
      if(p.gl){
        assert.equal(p.draws,3,detail)
        assert.equal(p.maps,1,detail)
        assert.equal(p.idle,0,detail)
        if(p.zoom===48)assert.equal(p.geometry,10,detail)
      }
    }
    console.log(samples.length,'projected cursor centers, masks and removal checked across WebGL and Canvas')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
