// Stall imports before they can evaluate. A late screen must never take
// over after cancellation or attach its listeners to another dialog.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function run(){
  const browser=await launch()
  try{
    const page=await browser.newPage({viewport:{width:740,height:320}})
    page.setDefaultTimeout(12000)
    const errors=[],scripts=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',req=>{
      const path=new URL(req.url()).pathname
      if(path.endsWith('.js'))scripts.push(path)
    })
    const url=process.argv[2]||'http://127.0.0.1:4180/'
    async function stall(file){
      let release
      const wait=new Promise(r=>release=r)
      await page.route('**/'+file,async route=>{
        const response=await route.fetch()
        await wait
        const body=await response.text()
        await route.fulfill({response,body:body+'\nwindow.lastLoaded='+JSON.stringify(file)})
      })
      return async()=>{
        release()
        await page.waitForFunction(name=>window.lastLoaded===name,file)
      }
    }
    const resumeDraft=await stall('client.js')
    await page.goto(url)
    await page.waitForSelector('#play')
    const initial=scripts.slice()
    for(const path of ['/shop.js','/lobby-settings.js','/history-ui.js','/client.js','/lib/three.module.min.js','/battle.js']){
      assert.ok(!initial.includes(path),'Unexpected initial request for '+path)
    }
    await page.focus('#play')
    await page.keyboard.press('Enter')
    await page.keyboard.press('d')
    await page.keyboard.press('b')
    await page.waitForSelector('dialog [role=status]')
    assert.equal(await page.locator('dialog[open]').count(),1)
    await page.keyboard.press('Escape')
    await page.waitForSelector('#play:focus')
    await page.click('#settings')
    await page.waitForSelector('.settings')
    for(const script of ['/active-items.js','/flash-combo.js','/lib/three.module.min.js']){
      assert.ok(!scripts.includes(script),'Settings should not require '+script)
    }
    await resumeDraft()
    assert.equal(await page.locator('.roster').count(),0)
    assert.equal(await page.locator('dialog[open] .settings').count(),1)
    for(const path of ['/layout-editor.js','/layout-feedback.js','/assets/layout-art.js'])
      assert.ok(!scripts.includes(path),'Editor loaded without a request for '+path)
    const resumeEditor=await stall('layout-editor.js')
    await page.click('.editLayout')
    await page.waitForSelector('.editLayout[aria-busy=true]')
    await page.keyboard.press('Escape')
    await page.waitForSelector('dialog[open]',{state:'hidden'})
    await resumeEditor()
    await page.waitForFunction(()=>!document.querySelector('.editLayout[aria-busy]'))
    assert.equal(await page.locator('.touchEditor').count(),0)
    const resumeEffects=await stall('stage-effects.js')
    await page.click('#heroes')
    await page.click('.roster button:has-text("Angela")')
    await page.waitForSelector('.stage[aria-busy=true] img[alt="Angela"]')
    for(const script of ['/map-recording.js','/field-recording.js','/terrain.js','/canvas-terrain.js'])
      assert.ok(!scripts.includes(script),'Hero selection should not require '+script)
    await resumeEffects()
    await page.waitForSelector('.stage[aria-busy=false] canvas')
    await page.click('.back')
    assert.equal(await page.textContent('.profile'),'Angela')
    assert.equal(scripts.filter(s=>s==='/client.js').length,1)

    // Carry only navigation into a slow first load. Do not replay edits
    // from before the user could see what was selected.
    await page.reload()
    const resumeSelection=await stall('client.js')
    await page.click('#play')
    await page.waitForSelector('dialog [role=status]')
    await page.keyboard.press('b')
    await page.keyboard.press('3')
    await resumeSelection()
    await page.waitForSelector('dialog[open] .loadouts')
    assert.equal(await page.textContent('.loadouts nav [aria-pressed=true]'),'Loadout 1In use')
    await page.keyboard.press('Escape')
    await page.click('.draft .back')

    await page.reload()
    const resumeSearch=await stall('client.js')
    await page.click('#play')
    await page.waitForSelector('dialog [role=status]')
    await page.keyboard.press('/')
    await resumeSearch()
    await page.waitForSelector('.gallery input[type=search]:focus')
    await page.keyboard.type('Arthur')
    assert.equal(await page.locator('.gallery article:visible').count(),1)
    await page.click('.gallery header button')
    await page.click('.draft .back')

    const resumeHistory=await stall('history-ui.js')
    await page.click('#history')
    await page.click('dialog[open] button:has-text("Cancel")')
    await page.click('#guide')
    await resumeHistory()
    assert.equal(await page.locator('dialog[open] .howTo').count(),1)
    await page.click('.howTo button')
    await page.click('#history')
    await page.waitForSelector('.history')
    await page.keyboard.press('Escape')

    // A failed module stays in the document's module map. Preserve the
    // lobby and offer a full reload when the connection is restored.
    await page.reload()
    await page.route('**/shop.js',route=>route.abort(),{times:1})
    await page.click('#equipment')
    await page.waitForSelector('dialog [role=alert]')
    await page.click('dialog button:has-text("Reload")')
    await page.waitForSelector('#play')
    await page.click('#equipment')
    await page.waitForSelector('.equipment')
    const shop=await page.evaluate(()=>performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname))
    assert.ok(!shop.includes('/active-items.js'),'Equipment should not load the combat simulation')
    assert.deepEqual(errors,[])
    console.log(initial.length,'initial scripts, late imports, keyboard and pointer cancellation, reuse and reload OK')
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
