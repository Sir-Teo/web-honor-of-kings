const {chromium}=require('playwright')
const assert=require('node:assert/strict')

async function main(){
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
  try{
    const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.setDefaultTimeout(12000)
    await page.route('**/client.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('renderer.render(scene,camera)',`
        renderer.render(scene,camera)
        window.previewStats={...renderer.info.memory,id:pick.id,shadow:renderer.shadowMap.enabled}
      `)
      await route.fulfill({response,body})
    })
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await page.tap('#settings')
    const shadow=page.locator('[name=shadows]')
    assert.ok(await shadow.isChecked())
    await page.selectOption('[name=quality]','eco')
    assert.ok(await shadow.isDisabled()&&!await shadow.isChecked())
    await page.selectOption('[name=quality]','high')
    assert.ok(await shadow.isEnabled()&&await shadow.isChecked())
    await shadow.tap()
    await page.tap('.settings .gold')
    await page.reload()
    await page.tap('#heroes')
    await page.waitForFunction(()=>window.previewStats?.id===166)
    assert.equal(await page.evaluate(()=>previewStats.shadow),false)
    await page.tap('.back')
    await page.tap('#settings')
    assert.ok(!await shadow.isChecked())
    await shadow.tap()
    await page.tap('.settings .gold')
    await page.tap('#play')
    await page.waitForFunction(()=>window.previewStats?.shadow)
    const initial=await page.evaluate(()=>previewStats)
    const ids=await page.evaluate(async()=>(await import('./heroes.js')).heroes.map(h=>h.id))
    const samples=[]
    for(let i=1;i<=ids.length;i++){
      const index=i%ids.length
      await page.locator('.roster button').nth(index).tap()
      await page.waitForFunction(id=>previewStats.id===id,ids[index])
      samples.push(await page.evaluate(()=>previewStats))
    }
    assert.deepEqual(errors,[])
    assert.deepEqual(samples.at(-1),initial)
    console.log(ids.length,'previews, initial and final GPU counts',initial)
    await page.close()
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
