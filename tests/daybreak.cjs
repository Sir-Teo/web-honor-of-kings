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
  const capture=label=>process.env.CAPTURE?page.screenshot({path:'.work/daybreak-'+label+width+'.jpg'}):null
  await page.addInitScript(canvas=>{
    if(canvas){
      const ctx=CanvasRenderingContext2D.prototype,{drawImage,clearRect}=ctx
      ctx.clearRect=function(...args){
        if(this.canvas.id==='overlay')window.daybreakRings=0
        return clearRect.apply(this,args)
      }
      ctx.drawImage=function(image,...args){
        if(this.canvas.id==='overlay'&&image instanceof HTMLCanvasElement&&image.width>512&&
          image.height===image.width&&this.globalCompositeOperation==='lighter'&&
          args[2]>19&&args[2]<19.5&&args[2]===args[3])window.daybreakRings++
        return drawImage.call(this,image,...args)
      }
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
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
    await press('.goods button[data-buy]:has(img[src$="/1141.png"])')
    await press('#resume')
    await page.waitForSelector('#moon[aria-label=Daybreak]')
    const step=n=>page.evaluate(async n=>{
      const button=document.querySelector('#practiceStep')
      while(n-->0)button.click()
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    },n)
    if(touch)await press('#moon')
    else await page.keyboard.press('n')
    const buff=page.locator('#buffs [data-effect=daybreakUntil]')
    await buff.waitFor({state:'attached'})
    await step(9)
    assert.match(await buff.getAttribute('aria-label'),/Daybreak · 4\.7s.*\+20% move.*\+125 range/)
    if(canvas)assert.equal(await page.evaluate(()=>window.daybreakRings),1)
    await capture('boost')
    const checkRange=async value=>{
      await press('#pause')
      await press('.pauseMenu nav button:nth-child(2)')
      assert.match(await page.innerText('.pauseMenu dl'),new RegExp('Attack range\\s*'+value,'i'))
      await press('#resume')
    }
    await checkRange(950)
    await step(140)
    assert.match(await buff.getAttribute('aria-label'),/0\.1s/)
    await step(1)
    assert.equal(await buff.count(),0)
    if(canvas)assert.equal(await page.evaluate(()=>window.daybreakRings),0)
    await capture('normal')
    await checkRange(825)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL',reduced?'reduced':'animated','Daybreak reach and expiry OK')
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
