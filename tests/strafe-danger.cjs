const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,watch){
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
      if(/^(Strafe( ×[23])? · |In Strafe|Clears Strafe)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/strafe-'+name+'-'+width+'.png'})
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
  await press('.roster button:has-text("Arthur")')
  await press('#practice')
  await press('.opponents [value="112"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="1"]')
  await press('.castMenu input[aria-keyshortcuts="A"]')
  assert.match(await p.innerText('.castNotes small'),/Strafe range 10 .*three rounds/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  assert.deepEqual(await step(41),[])
  assert.deepEqual(await step(1),['Strafe ×3 · 0.17s'])
  await capture('three')
  if(touch){
    const stick=await skillGesture(p,p.locator('#stick'),touch)
    await stick.down()
    await stick.move(16,16)
    assert.deepEqual(await step(0),['Strafe · 0.17s'])
    await capture('crossing')
    await stick.move(0,0)
    assert.deepEqual(await step(0),['Strafe ×3 · 0.17s'])
    await stick.up()
  }
  assert.deepEqual(await step(5),['Strafe ×2 · 0.4s'])
  await capture('two')
  if(watch){
    // Read the precise countdown once the display switches to hundredths.
    // The last two intervals can differ by a tick at fractional speed.
    for(const name of ['Strafe ×2','Strafe']){
      const [timer]=await step(7)
      assert.ok(timer.startsWith(name+' · 0.'),timer)
      const left=Math.round(parseFloat(timer.split(' · ')[1])*30)
      assert.ok(left>=3&&left<=7)
      assert.deepEqual(await step(left-1),[name+' · 0.03s'])
      const next=await step(1)
      if(name==='Strafe')assert.deepEqual(next,[])
      else assert.match(next[0],/^Strafe · 0\.[45]s$/)
    }
  }else{
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,-40)
    const direct=await step(0)
    assert.ok(direct.some(label=>label.startsWith('In Strafe · ')),direct.join(', '))
    await move(40,40)
    const safe=await step(0)
    assert.ok(safe.includes('Clears Strafe'),safe.join(', '))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(26),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',watch?'three rounds':'Flash after the first round')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390,false]]:[[390,844,false],[320,568,true],[1280,720,false]]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
