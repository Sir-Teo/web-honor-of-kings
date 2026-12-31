const {launchChrome}=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function main(){
  const browser=await launchChrome()
  try{
    for(const quality of ['eco','standard','high']){
      const page=await browser.newPage()
      const errors=[]
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const result=await page.evaluate(async quality=>{
        const T=await import('./lib/three.module.min.js')
        const {surface,landscape}=await import('./terrain.js')
        const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true})
        renderer.setSize(320,320)
        document.body.replaceChildren(renderer.domElement)
        const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,50)
        const {shadowStage}=await import('./lighting.js')
        const lighting=quality==='high'&&shadowStage(scene,renderer,quality)
        if(lighting)lighting.follow(50,50)
        const update=await landscape(scene,await surface(quality==='high'?'ground-hd':'ground'),quality,!!lighting)
        // Isolate Center_texA from animated grass and any foreground props.
        for(const m of scene.children)if(m.isMesh)m.visible=m.name==='Center_texA_high'
        const {heroEffects}=await import('./hero-effects.js')
        const game={settings:{quality},heroes:[]}
        const layers=heroEffects(scene,camera,game,u=>u,true)
        const walker={x:38,y:38,hero:{id:166},moving:true,life:1,hp:100,runDistance:0}
        const clear=new Set(),hidden=new Set([walker])
        function frame(x,y,time,heroes=[],mask=clear,reduced=false){
          camera.position.set(x,20,y+.01)
          camera.lookAt(x,0,y)
          game.heroes=heroes
          const wakes=layers.draw(mask,()=>true,reduced,null,time,time)
          update?.(time,heroes,mask,()=>true,reduced,null,null,wakes)
          renderer.render(scene,camera)
          const gl=renderer.getContext(),pixels=new Uint8Array(320*320*4)
          gl.readPixels(0,0,320,320,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          return pixels
        }
        const diff=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0)
        const motion=(x,y)=>diff(frame(x,y,1),frame(x,y,2))
        const stats={upper:motion(38,38),lower:motion(62,62),lane:motion(65,35)}
        // The bridge runs diagonally. The upper left and lower right of
        // the viewport contain water, so sample a strip along the deck.
        const deck=frame(50,50,1),later=frame(50,50,2)
        stats.bridge=0
        for(let x=0;x<320;x++)for(let y=0;y<320;y++){
          if(Math.abs(x-y)>95)continue
          const at=4*(320*y+x)
          for(let i=at;i<at+3;i++)if(deck[i]!==later[i])stats.bridge++
        }
        const still=frame(38,38,4,[],clear,true)
        stats.reduced=diff(still,frame(38,38,5,[walker],clear,true))
        const base=frame(38,38,5)
        stats.paused=diff(base,frame(38,38,5))
        stats.hidden=diff(base,frame(38,38,5,[walker],hidden))
        stats.airborne=diff(base,frame(38,38,5,[{...walker,leap:true}]))
        frame(38,38,4.8,[walker])
        walker.x+=.8
        walker.runDistance+=.8
        const step=frame(38,38,5,[walker])
        stats.contact=diff(base,step)
        stats.frozen=diff(step,frame(38,38,5,[walker]))
        stats.concealed=diff(base,frame(38,38,5,[walker],hidden))
        frame(38,38,5,[walker])
        walker.x=39.5;walker.runDistance+=.7
        frame(38,38,5.32,[walker])
        walker.x=41;walker.runDistance+=1.5
        frame(38,38,5.64,[walker])
        return stats
      },quality)
      console.log(quality,result)
      if(process.env.CAPTURE)await page.locator('canvas').screenshot({path:'.work/river-'+quality+'.jpg'})
      assert.deepEqual(errors,[])
      for(const [key,value] of Object.entries(result)){
        if(quality!=='eco'&&['upper','lower','contact'].includes(key))assert.ok(value>200,key)
        else assert.equal(value,0,key)
      }
      await page.close()
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
