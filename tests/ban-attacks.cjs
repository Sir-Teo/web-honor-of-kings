const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch,flat] of [[1280,720,false,false],[740,320,true,false],[390,844,true,true]]){
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      page.setDefaultTimeout(10000)
      const errors=[]
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      await page.addInitScript(flat=>{
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(name,...args){return name.startsWith('webgl')?null:get.call(this,name,...args)}
        }
      },flat)
      await page.route('**/ban-pick-stage.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text())
          .replace('Math.max(0,(now-start)/1000)','window.sample??Math.max(0,(now-start)/1000)')
          .replace('renderer.render(scene,camera)',`
            renderer.render(scene,camera)
            const layers=[]
            body.traverseVisible(m=>{
              if(m.isMesh&&!m.isSkinnedMesh&&m.material.opacity>0)layers.push(m.name)
            })
            window.pose={active,layers,combo,index:attack?.index??null,draw:!!attack?.draw,
              yaw:body.rotation.y,height:camera.top-camera.bottom,flat:!renderer.isWebGLRenderer}
          `)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const roster=await page.evaluate(async quality=>{
        const {banPickStage}=await import('./ban-pick-stage.js')
        const {heroes,attackClips}=await import('./heroes.js')
        document.body.innerHTML='<main class="banPick"><div id="bpStage" tabindex="0"></div></main>'
        const stage=document.querySelector('#bpStage')
        stage.style.cssText='height:64dvh;width:25vw;margin:auto;grid-row:2'
        if(innerHeight>innerWidth)stage.style.cssText='height:42dvh;width:90vw;margin:auto;grid-row:2'
        const preview=banPickStage(stage,{quality,shadows:true})
        window.swap=id=>preview.show(heroes.find(h=>h.id===id))
        window.dispose=()=>preview.dispose()
        window.sample=.3
        return heroes.map(h=>[h.id,attackClips(h.id).length])
      },width===740?'eco':'standard')
      const stage=page.locator('#bpStage')
      const tap=()=>touch?stage.tap():page.keyboard.press('Space')
      await page.evaluate(()=>swap(123))
      await stage.focus()
      const start=await page.evaluate(()=>pose)
      assert.equal(start.flat,flat)
      const {x,y,width:w,height:h}=await stage.boundingBox()
      await page.mouse.move(x+w/2,y+h/2)
      await page.mouse.down()
      await page.mouse.move(x+w/2+40,y+h/2)
      await page.mouse.up()
      await page.waitForFunction(before=>pose.yaw!==before,start.yaw)
      assert.equal(await page.evaluate(()=>pose.combo),0)
      let unlock
      const delayed=new Promise(r=>unlock=r)
      await page.route('**/123-atk1.json',async r=>{await delayed;await r.continue()})
      const requested=page.waitForRequest('**/123-atk1.json')
      await tap()
      await requested
      await tap()
      await page.waitForFunction(()=>pose.index===1)
      const ready=page.waitForResponse('**/123-atk1.json')
      unlock()
      await ready
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
      assert.equal(await page.evaluate(()=>pose.index),1)
      let finish
      const pending=new Promise(r=>finish=r)
      await page.route('**/123-atk3.json',async r=>{await pending;await r.continue()})
      const thrust=page.waitForRequest('**/123-atk3.json')
      await tap()
      await thrust
      await page.evaluate(()=>swap(169))
      const loaded=page.waitForResponse('**/123-atk3.json')
      finish()
      await loaded
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
      assert.equal(await page.evaluate(()=>pose.active),169)
      assert.equal(await page.evaluate(()=>pose.index),null)
      let count=0
      for(const [id,n] of roster){
        await page.evaluate(id=>swap(id),id)
        const height=await page.evaluate(()=>pose.height)
        for(let i=0;i<n;i++){
          await tap()
          await page.waitForFunction(([id,i])=>pose.active===id&&pose.index===i,[id,i])
          const shot=await page.evaluate(()=>pose)
          assert.ok(shot.draw&&Number.isFinite(shot.height),id+' attack '+i)
          if(id===123){
            assert.ok(shot.layers.includes('LuBu_'+['edge','edge','core','heavy-edge'][i]))
          }
          if(id===153){
            assert.ok(shot.layers.includes(i===2?'swing-shadow-ray':'swing-shadow-blade'))
            assert.equal(shot.layers.includes('swing-shadow-glow'),width!==740&&i!==2)
            for(const name of ['swing-shadow-trail','swing-shadow-flare'])
              assert.equal(shot.layers.includes(name),width!==740&&i===2)
            if(process.env.BOW_CAPTURE)await stage.screenshot({path:process.env.BOW_CAPTURE+'gao-'+width+'-'+i+'.jpg'})
          }
          if(id===129){
            assert.ok(shot.layers.includes('swing-axe-edge')&&shot.layers.includes('swing-axe-blade'))
            assert.equal(shot.layers.includes('swing-axe-halo'),width!==740)
            if(process.env.BOW_CAPTURE)await stage.screenshot({path:process.env.BOW_CAPTURE+'axe-'+width+'-'+i+'.jpg'})
          }
          if(process.env.BOW_CAPTURE&&[123,193,169,167].includes(id)&&i===0){
            await stage.screenshot({path:process.env.BOW_CAPTURE+'stage-'+width+'-'+id+'.jpg'})
          }
          count++
        }
        await page.evaluate(()=>window.sample=10)
        await page.waitForFunction(()=>pose.index===null)
        const rest=await page.evaluate(()=>pose)
        assert.equal(rest.height,height)
        assert.ok(!rest.layers.some(v=>v?.startsWith('LuBu_')||v?.startsWith('swing-')))
        await page.evaluate(()=>window.sample=.3)
      }
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.evaluate(()=>swap(123))
      await tap()
      await page.waitForFunction(()=>pose.index===0)
      assert.ok(!await page.evaluate(()=>pose.layers.includes('LuBu_edge')))
      await page.evaluate(()=>dispose())
      assert.deepEqual(errors,[])
      console.log(width,flat?'Canvas':'WebGL',roster.length,'heroes',count,'attacks, drag, delayed tap and reduced motion passed')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
