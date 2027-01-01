const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,quality,reduced,flat){
  const touch=width<1000,errors=[]
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:reduced?'reduce':'no-preference'})
  const press=s=>touch?p.tap(s):p.click(s)
  const snap=name=>process.env.CAPTURE&&p.screenshot({path:'.work/reverberation-'+width+'-'+name+'.jpg'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  p.setDefaultTimeout(12000)
  await p.addInitScript(({quality,flat})=>{
    localStorage.setItem('hok.preferences',JSON.stringify({quality}))
    if(flat){
      const proto=HTMLCanvasElement.prototype,get=proto.getContext
      proto.getContext=function(t,...args){return t.startsWith('webgl')?null:get.call(this,t,...args)}
    }
    const ctx=CanvasRenderingContext2D.prototype,{stroke}=ctx
    ctx.stroke=function(...args){
      if(this.strokeStyle==='#a3dafa')window.echoRim=true
      return stroke.apply(this,args)
    }
  },{quality,flat})
  const step=n=>p.evaluate(async n=>{
    const b=document.querySelector('#practiceStep')
    window.echoRim=false
    while(n-->0)b.click()
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return window.echoRim
  },n)
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#solo')
    await press('.roster button:has-text("Daji")')
    await press('#practice')
    await press('.opponents [value="167"]')
    await press('.practicePicker .gold')
    await press('#training')
    await press('.practiceSpeed [aria-keyshortcuts="1"]')
    await press('.trainees section:first-child [data-action=gold]')
    await press('#practiceTeleport')
    await press('.practiceMap canvas')
    await press('#shop')
    await press('.equipment nav button:has-text("Magic")')
    await press('.goods button[data-buy]:has(img[src$="/1233.png"])')
    await press('#resume')
    if(touch)await press('.spell.s0')
    else await p.keyboard.press('q')
    let elapsed=0
    while(elapsed<36&&!await step(3))elapsed+=3
    assert.ok(elapsed<36,'The ring should appear at the skill impact')
    assert.ok(await step(4))
    await snap('burst')
    assert.equal(await step(18),false)
    await press('#training')
    await press('#damageToggle')
    await press('#recentHits')
    const hits=p.locator('.practiceTimeline tr:has-text("Echo")')
    await hits.first().waitFor()
    assert.equal(await hits.count(),1)
    await p.waitForFunction(()=>document.querySelector('.practiceTimeline img[src$="/1233.png"]')?.naturalWidth===64)
    await snap('history')
    assert.deepEqual(errors,[])
    console.log(width,height,quality,'Echo burst and hit history passed')
  }catch(error){
    await snap('error')
    console.error(errors)
    throw error
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    await check(browser,1280,720,'high',false,false)
    await check(browser,740,320,'eco',false,false)
    await check(browser,390,844,'standard',true,true)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
