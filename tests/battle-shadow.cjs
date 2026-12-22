const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await page.evaluate(async()=>{
      const T=await import('./lib/three.module.min.js')
      const {landscape,surface,groundAspect:aspect}=await import('./terrain.js')
      const {loadBody,animate,motion}=await import('./models.js')
      const {shadowStage,lightBody}=await import('./lighting.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {battleShadow,shadowHeights}=await import('./battle-shadow.js')
      const gpu=new T.WebGLRenderer({preserveDrawingBuffer:true})
      const s=30,w=12*s,h=12*s,tilt=Math.sqrt(1-aspect*aspect)
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,6,-6,.1,220)
      const sun=shadowStage(scene,gpu,'high')
      const update=await landscape(scene,await surface('ground-hd'),'high',true)
      update(0,[],new Set(),()=>true,true)
      const heights=await shadowHeights()
      const cpu=canvasActors('high',camera,battleShadow(heights))
      const plain=canvasActors('high',camera,battleShadow(null))
      const target=document.createElement('canvas')
      target.width=w;target.height=h;gpu.setSize(w,h)
      const ctx=target.getContext('2d',{willReadFrequently:true})
      const pixels=()=>ctx.getImageData(0,0,w,h).data
      function render(){
        gpu.render(scene,camera)
        ctx.drawImage(gpu.domElement,0,0)
        return pixels()
      }
      const rows=[]
      for(const id of [166,110,537,'warrior0','azure']){
        const body=await loadBody(id)
        const clip=await motion(id,'Idle')
        lightBody(body,'high')
        // Leave the caster out of the color buffer to inspect the floor
        // directly below the actor, including beneath the feet.
        body.traverse(m=>{
          if(m.isMesh){m.material.colorWrite=false;m.material.depthWrite=false}
        })
        body.scale.set(-1.25,1.25,1.25)
        scene.add(body)
        let now=0
        for(const [area,x,y,z] of [['lane',50,.08,50],['jump',49.84,2.1,50.73],['rock',59,7,47.6]]){
          const cx=x+.4*y,cy=z-.4*y
          const screen=(p,lift=0)=>[w/2+(p.x-cx)*s,h/2+((p.y-cy)*aspect-lift*tilt)*s]
          camera.position.set(cx,80*aspect,cy+80*tilt)
          camera.lookAt(cx,0,cy)
          sun.follow(cx,cy)
          body.position.set(x,y,z)
          body.rotation.y=.7+now
          animate(body,clip,.35+now*.14)
          body.visible=false
          const clear=render()
          body.visible=true
          const reference=render()
          function stamp(actors,copies=1){
            ctx.fillStyle='white'
            ctx.fillRect(0,0,w,h)
            actors.shade(ctx,Array.from({length:copies},()=>[{},body]),screen,s,now,w,h)
            return pixels()
          }
          const actual=stamp(cpu),level=stamp(plain),overlap=stamp(cpu,2)
          body.visible=false
          const fog=stamp(cpu)
          if(fog.some(c=>c!==255))throw Error('Actor visible through fog')
          // Move the held pose across the same canvas, then return after
          // another blank frame. The old footprint must disappear too.
          if(area==='lane'){
            body.visible=true
            body.position.x=x+3
            const moved=stamp(cpu)
            if(moved.every((v,i)=>v===actual[i]))throw Error('Shadow did not move')
            stamp(cpu,0)
            body.position.x=x
            if(!stamp(cpu).every((v,i)=>v===actual[i]))throw Error('Stale shadow after moving')
          }
          let common=0,all=0,flat=0,total=0,visible=0
          for(let i=1;i<clear.length;i+=4){
            if(overlap[i]!==actual[i])throw Error('Doubled shadow')
            const a=actual[i]<221,b=clear[i]-reference[i]>clear[i]*.14,c=level[i]<221
            if(a)visible++
            if(a&&b)common++
            if(a||b)all++
            if(c&&b)flat++
            if(c||b)total++
          }
          rows.push({id,area,visible,overlap:+(common/all).toFixed(3),flat:+(flat/total).toFixed(3)})
          now++
        }
        scene.remove(body)
      }
      gpu.dispose()
      return rows
    })
    console.table(rows)
    assert.deepEqual(errors,[])
    for(const row of rows){
      assert.ok(row.visible>80&&row.overlap>.8,JSON.stringify(row))
      if(row.area==='rock')assert.ok(row.overlap>row.flat+.2,JSON.stringify(row))
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
