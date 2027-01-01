const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

// Only public controls and assets. Run this against the production bundle too.
async function run(){
  const browser=await launch()
  try{
    for(const [width,height,lane] of [[1280,720,2],[320,568,0],[740,320,1]]){
      const touch=width<1000
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'})
      const errors=[],assets=[]
      page.on('pageerror',e=>errors.push(e.message))
      page.on('response',r=>{
        if(r.status()>=400)errors.push(r.url())
        if(r.url().includes('overlord-buff'))assets.push(r.url())
      })
      page.setDefaultTimeout(15000)
      const press=s=>touch?page.tap(s):page.click(s)
      await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
      await press('#heroes')
      await press('#practice')
      await press('.practicePicker .gold')
      async function open(){
        await press('#training')
        await press('[data-river]')
        assert.ok(await page.isHidden('[data-vanguard]'))
        await press('[data-stage="1"]')
        await press('[data-pit="1"]')
        assert.ok(await page.isHidden('[data-vanguard]'))
        await press('[data-pit="0"]')
        assert.equal(await page.locator('.riverPractice').evaluate(el=>el.closest('dialog').scrollHeight-el.closest('dialog').clientHeight),0)
      }
      await open()
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vanguard-guide'+width+'.jpg'})
      assert.match(await page.textContent('.campInfo'),/freeze heroes for 0\.5s/)
      await press('[data-vanguard]')
      await page.waitForSelector('#summon .recommended')
      assert.equal(await page.locator('#summon .recommended').count(),1)
      assert.equal(await page.locator('#summon small').count(),3)
      const best=await page.locator('#summon .recommended').getAttribute('data-lane')
      await press('#score')
      await press('[data-panel="2"]')
      assert.equal(await page.locator('.vanguard-report tbody tr').count(),3)
      assert.match(await page.textContent('.vanguard-report caption'),/Freezes enemy heroes for 0\.5s/)
      assert.equal(await page.textContent('.vanguard-report .recommended th'),['Clash','Mid','Farm'][best])
      assert.ok(await page.locator('.vanguard-report').evaluate(el=>el.scrollWidth<=el.parentElement.clientWidth))
      if(process.env.CAPTURE)await page.screenshot({path:'.work/vanguard-report'+width+'.jpg'})
      await press('#resume')
      if(touch)await press('#summon [data-lane="'+lane+'"]')
      else await page.keyboard.press(String(4+lane))
      await page.waitForSelector('#summon',{state:'hidden'})
      await open()
      assert.ok(await page.isDisabled('[data-vanguard]'))
      assert.match(await page.textContent('.campInfo'),/already active/)
      assert.ok(assets.length>0,'Early practice summon should load the carrier rig')
      assert.deepEqual(errors,[])
      console.log(width,height,'Practice summon, lane comparison, activation and repeat guard OK')
      await page.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
