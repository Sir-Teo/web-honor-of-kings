const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode){
  const offense=mode==='aim',touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(()=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Feather · |In feather path|Clears feather|Pierce ×)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/feather-'+name+'-'+width+'.png'})
  }
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(offense?'Garuda':'Arthur')+'")')
  await press('#practice')
  await press('.opponents [value="'+(offense?'166':'110')+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  if(offense){
    await press('[data-targets]')
    await press('[data-formation=line]')
    await p.waitForSelector('#practiceStep:visible')
    const {down,up}=await skillGesture(p,p.locator('#attack'),touch)
    await down()
    const labels=await step(1)
    assert.ok(labels.includes('Pierce ×3'),labels.join(', '))
    await capture('aim')
    await up()
    assert.deepEqual(await step(12),[])
  }else{
    await press('#enemyCast')
    await press('.castSlots [value="1"]')
    await press('.castMenu input[aria-keyshortcuts="A"]')
    assert.match(await p.innerText('.castNotes small'),/Feather range 6\.5 .*piercing attack/)
    await press('.castMenu .gold')
    await p.waitForSelector('#training.casting')
    assert.deepEqual(await step(49),[])
    assert.deepEqual(await step(1),['Feather · 0.13s'])
    await capture('flight')
    if(mode==='hit'){
      assert.deepEqual(await step(3),['Feather · 0.03s'])
      assert.deepEqual(await step(1),[])
    }else{
      const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
      await down()
      // Follow the projected lane on the tilted ground plane.
      await move(-40,26)
      const direct=await step(0)
      assert.ok(direct.some(label=>label.startsWith('In feather path · ')),direct.join(', '))
      await move(40,40)
      const safe=await step(0)
      assert.ok(safe.includes('Clears feather'),safe.join(', '))
      await capture('clear')
      await up()
      assert.deepEqual(await step(1),[])
      assert.deepEqual(await step(12),[])
    }
  }
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',mode)
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390,'aim'],[844,390,'flash']]:[[390,844,'aim'],[320,568,'hit'],[1280,720,'flash']]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
