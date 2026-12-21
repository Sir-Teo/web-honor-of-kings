const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    for(const [width,height,touch] of [[1280,720,false],[390,844,true]]){
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch})
      p.setDefaultTimeout(14000)
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      const press=s=>touch?p.tap(s):p.click(s)
      await p.route('**/client.js',async route=>{
        const response=await route.fetch()
        const body=(await response.text()).replace('renderer.render(scene,camera)',`
          renderer.render(scene,camera)
          if(model.transformed){
            window.legacy=model.transformed.visible
            if(attacking&&clip===preview&&now>played+50)
              window.sample={index:attackIndex,legacy:window.legacy,rate:sampleTime*1000/(now-played)}
          }
        `)
        await route.fulfill({response,body})
      })
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#play')
      await press('.roster button:has-text("Devara")')
      await press('#heroView')
      await p.waitForFunction(()=>window.legacy===false)
      for(const legacy of [false,true]){
        if(legacy)await press('.viewForm')
        await p.waitForFunction(form=>window.legacy===form,legacy)
        for(let index=0;index<8;index++){
          if(touch)await press('.stage')
          else await p.keyboard.press('Space')
          await p.waitForFunction(([i,form])=>window.sample?.index===i&&sample.legacy===form,[index,legacy])
          const actual=await p.evaluate(()=>sample.rate)
          const expected=legacy&&index!==7?1.5:1
          assert.ok(Math.abs(actual-expected)<1e-6,JSON.stringify({index,legacy,actual,expected}))
        }
      }
      assert.deepEqual(errors,[])
      console.log(width,height,'all sixteen attack playback rates passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
