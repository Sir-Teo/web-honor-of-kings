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
  const capture=label=>process.env.CAPTURE?page.screenshot({path:'.work/trace-'+label+width+'.jpg'}):null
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
      if(/^(Hidden|Visible) · /.test(text))warnings.push(text)
      return fillText.call(this,text,...args)
    }
  },canvas)
  try{
    await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#solo')
    await press('.roster button:has-text("Hou Yi")')
    await press('#practice')
    await press('.opponents [value="152"]')
    await press('.practicePicker .gold')
    await press('#training')
    await press('.practiceSpeed [aria-keyshortcuts="1"]')
    await press('.trainees section:first-child [data-action=gold]')
    await press('#resume')
    await press('#shop')
    await press('.equipment nav button:has-text("Physical")')
    await press('.goods button[data-buy]:has(img[src$="/1161.png"])')
    await press('#resume')
    await page.waitForSelector('#moon[aria-label=Traceless]')
    await press('#training')
    await press('#enemyCast')
    await press('.castSlots [value="0"]')
    await press('.castMenu .gold')
    await page.waitForSelector('#training.casting')
    const step=n=>page.evaluate(async n=>{
      const button=document.querySelector('#practiceStep')
      warnings.length=0
      while(n-->0)button.click()
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return warnings.at(-1)
    },n)
    // Shattered Ice lands at tick 39. Its reveal lasts through tick 98.
    await step(69)
    if(touch)await press('#moon')
    else await page.keyboard.press('n')
    const buff=page.locator('#buffs [data-effect=traceUntil]')
    await buff.waitFor({state:'attached'})
    assert.equal(await step(3),'Visible · 2.4s')
    assert.match(await buff.getAttribute('aria-label'),/Traceless.*\+\d+ HP/)
    await capture('visible')
    assert.equal(await step(27),'Hidden · 1.5s')
    await capture('hidden')
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    const stats=await page.innerText('.pauseMenu dl')
    assert.ok(stats.includes('Traceless healing'))
    assert.ok(stats.includes((await buff.getAttribute('aria-label')).match(/\d+ HP/)[0]+' expected'))
    await press('#resume')
    if(touch)await press('#attack')
    else await page.keyboard.press('Space')
    assert.equal(await step(1),'Hidden · 0.5s')
    assert.match(await buff.getAttribute('aria-label'),/Ending · 0.5s/)
    await capture('ending')
    assert.equal(await step(14),'Hidden · 0.1s')
    assert.equal(await step(1),undefined)
    assert.equal(await buff.count(),0)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL',reduced?'reduced':'animated','Shadow Dart reveal, healing and attack break OK')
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
