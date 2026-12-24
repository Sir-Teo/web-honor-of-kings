const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,sky){
  const item=sky?11311:1239
  const touch=width<1000,canvas=width<600
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:canvas?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const capture=async label=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/moon-guard-'+item+'-'+label+width+'.jpg'})
  }
  if(sky)await page.addInitScript(()=>{
    const ctx=CanvasRenderingContext2D.prototype,{fillText}=ctx
    window.dispelBadges=[]
    ctx.fillText=function(text,...args){
      if(/^−3[05]%$/.test(text))dispelBadges.push(text)
      return fillText.call(this,text,...args)
    }
  })
  if(canvas)await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Hou Yi")')
  await press('#practice')
  await press('.opponents [value="142"]')
  await press('.practicePicker .gold')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('.trainees section:first-child [data-action=gold]')
  await press('.trainees section:last-child [data-action=max]')
  await press('#resume')
  await press('#shop')
  await press('.equipment nav button:has-text("'+(sky?'Physical':'Magic')+'")')
  await press('.goods button[data-buy]:has(img[src$="/'+item+'.png"])')
  await press('#resume')
  await page.waitForSelector('#moon:visible')
  await press('#training')
  await press('#enemyCast')
  await press('.castSlots [value="2"]')
  await press('.castMenu .gold')
  await page.waitForSelector('#practiceStep:visible')
  const step=n=>page.evaluate(async ticks=>{
    const button=document.querySelector('#practiceStep')
    while(ticks-->0)button.click()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return document.querySelector('#moon').dataset.guard
  },n)
  try{
    assert.equal(await step(29),undefined)
    const opening=await step(10)
    if(sky){
      assert.match(opening,/^0\.\ds$/)
      assert.match(await page.getAttribute('#moon','aria-description'),/Dispel now · Blazing Brilliance .*Save ~[0-9]+ HP/)
    }else assert.equal(opening,undefined)
    const warning=await step(61)
    await capture('ready')
    assert.match(warning,/^0\.\d+s$/)
    assert.equal(await page.getAttribute('#moon','data-guard-label'),'Guard')
    assert.match(await page.getAttribute('#moon','aria-description'),sky?
      /Dispel now · Blazing Brilliance .*Prevent KO/:/Guard now · Blazing Brilliance · KO in /)
    const first=Number.parseFloat(warning)
    assert.ok(Number.parseFloat(await step(5))<first)
    if(touch)await press('#moon')
    else await page.keyboard.press('n')
    await page.waitForSelector('#moon.cool')
    assert.equal(await step(1),undefined)
    assert.equal(await page.getAttribute('#moon','data-blocked'),sky?null:'Moonguard')
    assert.equal(await page.getAttribute('#moon','data-guard-label'),null)
    assert.ok(!(await page.getAttribute('#moon','aria-description')||'').includes('KO'))
    const effect='#buffs [data-effect=skyUntil]'
    if(sky){
      await page.waitForSelector(effect)
      await step(7)
      assert.match(await page.getAttribute(effect,'aria-label'),/Pure Sky · Dispel −30% · 2\.[78]s/)
      await page.waitForFunction(()=>dispelBadges.includes('−30%'))
    }
    await capture('guarded')
    await step(sky?41:48)
    if(sky)assert.match(await page.getAttribute(effect,'data-timer'),/^1\.[34]s$/)
    assert.equal(await page.getAttribute('#moon','data-blocked'),null)
    await press('#training')
    await press('#damageToggle')
    await press('#recentHits')
    await page.waitForSelector('.practiceTimeline tr:has-text("Blazing Brilliance")')
    if(sky)assert.doesNotMatch(await page.innerText('.practiceTimeline'),/Moonguard|Defeated/i)
    else assert.match(await page.innerText('.practiceTimeline'),/Moonguard/i)
    assert.deepEqual(errors,[])
    console.log(width,height,item,canvas?'Canvas':'WebGL',warning)
  }catch(e){
    console.log(await page.locator('#moon').evaluate(el=>el.outerHTML))
    await capture('error')
    throw e
  }finally{await page.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[320,568]])for(const sky of [false,true])await check(browser,width,height,sky)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
