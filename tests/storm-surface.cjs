const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Hold the skeleton still while changing only the material scroll or opacity.
// Masked effects should change the color buffer without changing spell depth.
async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    const rows=await page.evaluate(async()=>{
      const {loadBody,animate,motion}=await import('./models.js')
      const {canvasActors}=await import('./canvas-actors.js')
      const {groundAspect}=await import('./battle-projection.js')
      const tilt=Math.sqrt(1-groundAspect**2)
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=400
      const ctx=canvas.getContext('2d',{willReadFrequently:true})
      const body=await loadBody('storm'),monsters=new Map([[{boss:true},body]])
      const glow=body.children.find(m=>m.name.endsWith('Vfx01'))
      const smoke=body.children.find(m=>m.name.endsWith('Vfx02'))
      const opacity=[glow.material.opacity,smoke.material.opacity]
      const view={width:400,height:400,matrix:[.09,0,0,0,0,.09*tilt,-groundAspect,0,0,-.09*groundAspect,-tilt,0,0,0,0,1]}
      body.scale.multiplyScalar(.92)
      const rows=[]
      for(const quality of ['standard','eco']){
        const actors=canvasActors(quality)
        let tick=0
        const draw=(light,cloud,t)=>{
          glow.material.opacity=light?opacity[0]:0
          smoke.material.opacity=cloud?opacity[1]:0
          body.scrollSmoke(t)
          ctx.fillStyle='#395465'
          ctx.fillRect(0,0,400,400)
          actors.paint(ctx,monsters,()=>[200,200],18,tick++)
          const depth=new Float32Array(400*400).fill(-Infinity)
          actors.writeDepth(view,depth)
          if(!depth.some(Number.isFinite))throw Error('Missing dragon body depth')
          return {rgba:ctx.getImageData(0,0,400,400).data,depth}
        }
        const delta=(a,b)=>{
          let n=0
          for(let i=0;i<a.depth.length;i++){
            if(a.depth[i]!==b.depth[i])throw Error('Transparent surface changed body depth')
            if(a.rgba[4*i+1]!==b.rgba[4*i+1])n++
          }
          return n
        }
        for(const clip of ['Idle','Spell2','Dead']){
          body.last=clip
          body.rotation.y=clip==='Idle'?1.3:-1
          animate(body,await motion('storm',clip),.32)
          const full=draw(true,true,0),dark=draw(false,true,0)
          const moved=draw(true,true,.13),still=draw(true,true,0)
          const clear=draw(true,false,0)
          rows.push({quality,clip,light:delta(full,dark),smoke:delta(full,clear),
            scroll:delta(full,moved),reset:delta(full,still)})
        }
      }
      return rows
    })
    for(const row of rows){
      console.log(row.quality,row.clip,row.light,row.smoke,row.scroll,row.reset)
      assert.ok(row.light>20&&row.smoke>20&&row.scroll>20&&!row.reset,JSON.stringify(row))
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
