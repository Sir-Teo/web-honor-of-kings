const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height){
  const touch=width<1000,canvas=width===568,reduced=width===320
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const capture=label=>process.env.CAPTURE?page.screenshot({path:'.work/counter-'+label+width+'.jpg'}):null
  await page.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText}=ctx
    window.warnings=[]
    ctx.fillText=function(text,...args){
      if(/^Reflect · /.test(text))warnings.push(text)
      return fillText.call(this,text,...args)
    }
  },canvas)
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#solo')
    await press('.roster button:has-text("Hou Yi")')
    await press('#practice')
    await press('.opponents [value="109"]')
    await press('.practicePicker .gold')
    await press('#training')
    await press('.practiceSpeed [aria-keyshortcuts="1"]')
    await press('#practiceTeleport')
    await press('.practiceMap canvas')
    await press('#training')
    await press('#enemyCast')
    if(touch)await press('.castItems [value="1327"]')
    else await page.keyboard.press('7')
    assert.match(await page.innerText('.castNotes'),/reflects up to 35%/)
    assert.doesNotMatch(await page.innerText('.castNotes'),/Move closer/)
    assert.ok(await page.locator('dialog[open]').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await capture('menu')
    await press('.castMenu .gold')
    await page.waitForSelector('#training.casting')
    assert.match(await page.getAttribute('#training','aria-description'),/Daji · Spikemail/)
    const step=n=>page.evaluate(async n=>{
      const button=document.querySelector('#practiceStep')
      warnings.length=0
      while(n-->0)button.click()
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return warnings.at(-1)
    },n)
    assert.equal(await step(29),undefined)
    const preview=await step(15)
    assert.match(preview,/^Reflect · ~[1-9]\d* HP$/)
    await capture('warning')
    if(touch)await press('#attack')
    else await page.keyboard.press('Space')
    assert.equal(await step(11),undefined)
    await capture('hit')
    assert.equal(await step(70),undefined)
    await press('#training')
    await press('#damageToggle')
    await press('#recentHits')
    const hits=page.locator('.practiceTimeline tr:has-text("Countersiege")')
    await hits.first().waitFor()
    assert.equal(await hits.count(),1)
    const damage=await hits.locator('td').last().innerText()
    assert.equal(parseInt(damage),Number(preview.match(/\d+/)[0]))
    await capture('hits')
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL',reduced?'reduced':'animated','Spikemail menu, warning, attack and return OK')
  }catch(e){
    await capture('error')
    throw e
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[320,568],[568,320],[390,844],[844,390]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
