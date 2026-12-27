const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,block){
  const touch=width<1000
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
      if(/^(Time Lapse · |Lapse blast|Clears Time Lapse|Lapse splash|In Time Lapse)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/lapse-'+name+'-'+width+'.png'})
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
  await press('.roster button:has-text("'+(block?'Wukong':'Arthur')+'")')
  await press('#practice')
  await press('.opponents [value="118"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="2"]')
  assert.match(await p.innerText('.castNotes small'),/Time Lapse range 16.*5-unit circle.*5s later/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  assert.deepEqual(await step(37),[])
  assert.deepEqual(await step(1),['Time Lapse · 0.3s'])
  await capture('flight')
  if(block){
    await p.waitForSelector('.spell.s0[data-block]')
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    // Blocking the silence still leaves a field for the second pulse.
    assert.deepEqual(await step(7),['Lapse blast · 5.0s'])
    await capture('blast')
    await step(104)
    const walk=await skillGesture(p,p.locator('#stick'),touch)
    await walk.down()
    await walk.move(-36,36)
    const leaving=await step(0)
    await capture('leaving')
    const outside=await step(40)
    await walk.move(36,-36)
    const entering=await step(0)
    await capture('entering')
    const last=await step(5)
    await walk.up()
    assert.deepEqual(leaving,['Lapse blast · Moving clear · 1.6s'])
    assert.deepEqual(outside,[])
    assert.deepEqual(entering,['Lapse blast · Entering · 0.20s'])
    assert.deepEqual(last,['Lapse blast · 0.03s'])
    assert.deepEqual(await step(0),['Lapse blast · 0.03s'])
    assert.deepEqual(await step(1),[])
  }else{
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,-40)
    const direct=await step(0)
    assert.ok(direct.some(label=>label.startsWith('In Time Lapse · ')),direct.join(', '))
    await move(-55,0)
    const splash=await step(0)
    assert.ok(splash.includes('Lapse splash · 0.9s'),splash.join(', '))
    await capture('splash')
    await move(40,40)
    const safe=await step(0)
    assert.ok(safe.includes('Clears Time Lapse'),safe.join(', '))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(25),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',block?'Shroud and detonation':'Flash, splash and safe landing')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390,false],[844,390,true]]:[[390,844,false],[320,568,true],[1280,720,false]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
