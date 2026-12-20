const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const mode of ['high','standard','eco','canvas','missing','truncated']){
      const mobile=mode==='standard'||mode==='canvas'
      const p=await browser.newPage({viewport:mobile?{width:740,height:360}:{width:1100,height:650},
        hasTouch:mobile,reducedMotion:'reduce'})
      const requests=[],errors=[]
      p.setDefaultTimeout(8000)
      p.on('console',m=>{
        if(mode==='canvas'&&m.text().includes('Error creating WebGL context'))return
        if(m.type()==='error'&&/WebGL|shader/i.test(m.text()))errors.push(m.text())
      })
      p.on('pageerror',e=>errors.push(e.message))
      p.on('request',r=>{if(/\/(537|legacy)-light\.png/.test(r.url()))requests.push(r.url())})
      if(mode==='missing')await p.route('**/legacy-light.png',r=>r.abort())
      if(mode==='truncated')await p.route('**/hero-matcap.bin',r=>r.fulfill({body:Buffer.alloc(12)}))
      await p.addInitScript(mode=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality:mode==='eco'?'eco':mode==='standard'?'standard':'high'}))
        if(mode==='canvas'){
          const get=HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext=function(kind,...args){
            return kind.includes('webgl')?null:get.call(this,kind,...args)
          }
        }
      },mode)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(model.transformed){
            const rig=model.transformed.visible?model.transformed:model.base
            const meshes=rig.children.filter(m=>m.isSkinnedMesh)
            window.stageData={legacy:rig===model.transformed,count:meshes.length,
              lights:meshes.map(m=>m.material.heroLight?.map.image.src.split('/').pop()||null)}
            window.compareGlow=()=>{
              const glow=meshes[0].material.heroLight.glow
              const canvas=document.createElement('canvas')
              canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height
              const ctx=canvas.getContext('2d')
              function sample(){
                renderer.render(scene,camera)
                ctx.clearRect(0,0,canvas.width,canvas.height)
                ctx.drawImage(renderer.domElement,0,0)
                return ctx.getImageData(0,0,canvas.width,canvas.height).data
              }
              const lit=sample(),saved=glow.clone()
              glow.setRGB(0,0,0)
              const unlit=sample()
              glow.copy(saved)
              let changed=0,solid=0
              for(let i=0;i<lit.length;i+=4){
                if(lit[i+3]<245)continue
                solid++
                if(lit[i]-unlit[i]>6)changed++
              }
              return {solid,changed}
            }
          }
        `)
        await route.fulfill({response,body})
      })
      const press=s=>mobile?p.tap(s):p.click(s)
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      for(const legacy of [false,true]){
        if(legacy)await press('.skills button[title="Millennium Echo"]')
        await p.waitForFunction(flag=>window.stageData?.legacy===flag,legacy)
        const {count,lights}=await p.evaluate(()=>stageData)
        const lit=mode!=='eco'&&mode!=='truncated'&&!(legacy&&mode==='missing')
        assert.ok(count>0)
        assert.deepEqual(lights,Array(count).fill(lit?(legacy?'legacy':'537')+'-light.png':null))
        if(lit){
          const {solid,changed}=await p.evaluate(()=>compareGlow())
          console.log(mode,legacy?'Legacy':'Base',changed,'glowing pixels of',solid)
          // Squaring the emission mask left only a handful of bright pixels
          // on small screens. Compare against the actual rendered area.
          assert.ok(changed>solid*.004&&changed<solid*.5)
        }
        if(process.env.CAPTURE)await p.locator('.stage').screenshot({path:'.work/deva-'+mode+(legacy?'-legacy':'')+'.jpg'})
      }
      assert.equal(requests.length,mode==='eco'?0:2)
      assert.deepEqual(errors,[])
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
