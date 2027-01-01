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
      if(/^(Split|Leave Split|Clears Split|Still targeted|In Split)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/split-'+name+'-'+width+'.png'})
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
  await press('.opponents [value="153"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  assert.match(await p.innerText('.castNotes small'),/Split range 3\.5 · Move 2\.2 units closer/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  await p.keyboard.down('w')
  await p.keyboard.down('d')
  await step(20)
  await p.keyboard.up('d')
  await p.keyboard.up('w')
  assert.deepEqual(await step(10),['Split ×2 · 0.20s'])
  await capture('open')
  assert.deepEqual(await step(6),['Leave Split · 0.07s'])
  await capture('leave')
  if(block){
    const prompt=()=>p.getAttribute('.spell.s0','aria-description')
    assert.match(await prompt(),/Block Split shadow in 0\.20s/)
    assert.deepEqual(await step(2),['Split locked · 0.13s'])
    await capture('block')
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    assert.ok(!(await prompt())?.includes('Block Split'))
    assert.deepEqual(await step(5),[])
  }else{
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(-40,40)
    const clear=await step(0)
    assert.ok(clear.includes('Clears Split'),clear.join(', '))
    await capture('clear')
    const locked=await step(2)
    assert.ok(locked.includes('Still targeted')&&!locked.includes('Clears Split'),locked.join(', '))
    await capture('lock')
    await up()
    assert.deepEqual(await step(1),['Split locked · 0.10s'])
    assert.deepEqual(await step(4),[])
  }
  await press('#training')
  await press('#damageToggle')
  await press('#recentHits')
  const rows=p.locator('.practiceTimeline tbody tr:has-text("Split")')
  await rows.first().waitFor()
  assert.equal(await rows.count(),2)
  assert.equal((await rows.allInnerTexts()).some(row=>row.includes('Shroud')),block)
  assert.deepEqual(errors,[])
  console.log(width+' × '+height,block?'Blocked the shadow after selection':'Flash warning changed on lock')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390,true]]:[[320,568,false],[844,390,false],[1280,720,true]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
