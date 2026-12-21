const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,library,low,flat] of [
      [1280,720,false,false,false],[740,320,true,true,false],[390,844,true,false,true]
    ]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'no-preference'})
      const errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      page.setDefaultTimeout(8000)
      const press=sel=>touch?page.tap(sel):page.click(sel)
      await page.addInitScript(({low,flat})=>{
        localStorage.setItem('hok.preferences',JSON.stringify({quality:low?'eco':'high'}))
        if(flat){
          const proto=HTMLCanvasElement.prototype,get=proto.getContext
          proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
        }
      },{low,flat})
      await page.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('let t=(now-played)/1000',`
          let t=window.sample??(now-played)/1000
          if(window.sample!=null&&skillSlot===0)t-=(played-skillStart)/1000`)
          .replace('renderer.render(scene,camera)',`
            renderer.render(scene,camera)
            if(pick.id===169&&model.showSkill){
              const live=model.children.filter(o=>o.visible&&o.name.startsWith('HouYi_hit_'))
              const phoenix=model.getObjectByName('Burning Sun Arrow')
              const hand=model.getObjectByName('Bip001 L Hand')
              window.view={flat:!renderer.isWebGLRenderer,t,names:live.map(o=>o.name.slice(10)),slot:skillSlot,
                zones:model.children.filter(o=>o.visible&&o.name==='yuanxuanze_van_01').length,
                flash:model.children.some(o=>o.visible&&o.name==='zhu_van_01'),
                beam:model.children.some(o=>o.visible&&o.name==='houyi_van_01'),
                launch:phoenix?.visible?phoenix.getWorldPosition(phoenix.position.clone())
                  .distanceTo(hand.getWorldPosition(hand.position.clone())):null}
            }`)
        await route.fulfill({response,body})
      })
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press(library?'#heroes':'#play')
      await press('.roster button:has-text("Hou Yi")')
      await page.waitForFunction(()=>window.view)
      assert.equal(await page.evaluate(()=>view.flat),flat)
      await page.evaluate(()=>window.sample=.44)
      if(touch)await press('.skills button:nth-child(2)')
      else await page.keyboard.press('e')
      await page.waitForFunction(()=>view.slot===1&&view.zones===3&&!view.beam&&!view.flash)
      if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'aim'+width+'.jpg'})
      await page.evaluate(()=>window.sample=.72)
      await page.waitForFunction(()=>view.t===.72&&view.zones===3&&!view.beam)
      await page.evaluate(()=>window.sample=.83)
      await page.waitForFunction(()=>view.slot===1&&!view.zones&&view.beam&&view.flash)
      if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'beam'+width+'.jpg'})
      await page.evaluate(()=>window.sample=4)
      await page.waitForFunction(()=>view.t===4&&!view.zones&&!view.beam&&!view.flash)
      for(const [key,t,layer,count] of [
        ['Space',.695,low?'flare':'star',1],['q',.855,low?'flare':'flash',3],['r',1.165,'wave',1]
      ]){
        // Advance past the complete first skill clip into Atk2.
        const sample=key==='q'?t+35/30:key==='r'?.29:t
        await page.evaluate(time=>window.sample=time,sample)
        if(touch)await press(key==='Space'?'.stage canvas':'.skills button:nth-child('+(key==='q'?1:3)+')')
        else await page.keyboard.press(key)
        if(key==='r'){
          await page.waitForFunction(()=>view.slot===2&&view.t===.29&&!view.launch)
          await page.evaluate(()=>window.sample=.301)
          await page.waitForFunction(()=>view.t===.301&&view.launch!=null)
          const gap=await page.evaluate(()=>view.launch)
          assert.ok(gap<.01,'preview hand separation '+gap)
          await page.evaluate(time=>window.sample=time,t)
        }
        await page.waitForFunction(([name,n])=>view.names.filter(k=>k===name).length===n,[layer,count])
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
        assert.equal(await page.evaluate(name=>view.names.filter(k=>k===name).length,layer),count)
        if(process.env.BOW_CAPTURE)await page.screenshot({path:process.env.BOW_CAPTURE+'preview-'+key+width+'.jpg'})
        await page.evaluate(()=>window.sample=4)
        await page.waitForFunction(()=>!view.names.length)
      }
      assert.deepEqual(errors,[])
      await page.close()
      console.log(width,flat?'Canvas':'WebGL',library?'Heroes':'Hero Selection','attack, Volley, phoenix and cleanup passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
