const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')

async function check(browser,width,height,canvas=false,reduced=false){
  const touch=width<1000,quality=width===568?'eco':'standard'
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:reduced?'reduce':'no-preference'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(9000)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=label=>process.env.CAPTURE?p.screenshot({path:'.work/song-passive-'+label+width+'.jpg'}):null
  await p.addInitScript(({canvas,quality})=>{
    localStorage.setItem('hok.preferences',JSON.stringify({quality}))
    if(!canvas)return
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  },{canvas,quality})
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#solo')
    await press('.roster button:has-text("Cai Yan")')
    await p.waitForSelector('#heroView:visible')
    await press('.skills .passive')
    await p.waitForTimeout(110)
    assert.match(await p.innerText('#description'),/Can't Touch This/)
    await capture('pick')
    await press('#practice')
    await press('.opponents [value="169"]')
    await press('.practicePicker .gold')
    await p.waitForSelector('#score time')
    await press('#training')
    await press('.practiceSpeed [aria-keyshortcuts="1"]')
    await press('#enemyCast')
    await press('.castSlots [value="1"]')
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    const step=n=>p.evaluate(async n=>{
      const button=document.querySelector('#practiceStep')
      while(n-->0)button.click()
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    },n)
    const tile=p.locator('#buffs [data-effect=hymn]')
    await step(45)
    assert.equal(await tile.count(),0)
    await step(11)
    assert.equal(await tile.getAttribute('data-timer'),'×2')
    await capture('active')
    if(touch)await press('.spell.s0')
    else await p.keyboard.press('q')
    await step(1)
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    const combined=await p.innerText('.pauseMenu dl')
    assert.match(combined,/Hymn on you ×[1-5]\s+[1-9]\d* HP expected/)
    assert.match(combined,/Can't Touch This ×2/)
    await capture('combined')
    await press('#resume')
    if(!touch){
      await p.keyboard.press('F3')
      const panel=p.locator('#effectInfo[data-effect=hymn]')
      assert.match(await panel.innerText(),/\d+ HP expected over 2 remaining pulses/)
      await step(30)
      assert.match(await panel.innerText(),/\d+ HP expected over 1 remaining pulse/)
      await p.keyboard.press('Escape')
    }
    await press('#pause')
    await press('.pauseMenu nav button:nth-child(2)')
    const stats=await p.innerText('.pauseMenu dl')
    assert.match(stats,touch?/Can't Touch This ×2\s+\d+ HP expected/:/Can't Touch This ×1\s+\d+ HP expected/)
    await press('#resume')
    if(touch)await step(30)
    assert.equal(await tile.getAttribute('data-timer'),'×1')
    await step(30)
    assert.equal(await tile.getAttribute('data-timer'),'8s')
    assert.match(await tile.getAttribute('aria-label'),/Passive in 8s/)
    await capture('cooldown')
    await step(240)
    assert.equal(await tile.count(),0)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL',quality,reduced?'reduced':'animated','healing and cooldown passed')
  }catch(e){
    await capture('error')
    throw e
  }finally{await p.close()}
}

;(async()=>{
  const b=await launch()
  try{
    for(const size of [[1280,720],[320,568,true,true],[568,320,true],[844,390]])await check(b,...size)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
