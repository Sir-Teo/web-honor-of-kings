// Play a real Practice drill with the public Step control so this check
// also runs against the bundled build.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,echo){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const step=n=>p.evaluate(n=>{
    const button=document.querySelector('#practiceStep')
    while(n-->0)button.click()
  },n)
  await p.addInitScript(()=>{
    localStorage.setItem('hok.preferences',JSON.stringify({leadAim:true,holdSkillInfo:true,autoAttack:false,followSkills:true}))
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Devara")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-motion=still]')
  await press('[data-formation=solo]')
  await p.getByText('Solo target · Mid Lane',{exact:true}).waitFor()
  await p.waitForSelector('#practiceStep:visible')
  await step(6)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  const q=p.locator('.spell.s0')
  const paint=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const state=async()=>{
    await paint()
    return q.evaluate(el=>({queued:el.hasAttribute('data-queued'),hint:el.dataset.recastHint,
      wait:el.firstChild.dataset.recastWait,queue:el.firstChild.dataset.queueWait,
      name:el.getAttribute('aria-label'),description:el.getAttribute('aria-description'),classes:el.className}))
  }
  if(echo){
    // A close attack earns one segment and the five bolts fill the rest.
    await press('.spell.s0')
    await step(6)
    await press('#attack')
    await step(18)
    await press('.spell.s2')
    await step(36)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/resolve-rise-'+width+'.png'})
    assert.equal((await state()).wait,'0.6s')
    await press('.spell.s0')
    assert.equal((await state()).queued,false)
    await step(3)
  }else{
    // Leave Q ready until a Legacy attack tops up Resolve.
    await press('.spell.s2')
    await step(54)
    await press('#attack')
    await step(26)
    await press('.spell.s0')
  }
  const wait=echo?'0.5s':'0.2s'
  const ready=await state()
  assert.equal(ready.wait,wait)
  assert.ok(ready.description.includes('Free cast in '+wait))
  const {down,move,up}=await skillGesture(p,q,touch)
  await down()
  if(!echo)await move(-56)
  await paint()
  if(process.env.CAPTURE)await p.screenshot({path:'.work/resolve-'+width+'.png'})
  await up()
  const queued=await state()
  assert.equal(queued.queue,wait)
  assert.ok(queued.queued&&!queued.wait&&queued.description.includes('Spend 6 Resolve'))
  if(echo){
    await press('#cancelQueued')
    assert.equal((await state()).wait,wait)
    await press('.spell.s0')
    await step(6)
    const legacy=await state()
    assert.equal(legacy.queue,'0.3s')
    assert.equal(legacy.name,'Thunderblaze · Legacy · Free cast')
  }
  await step(echo?8:5)
  assert.equal((await state()).queue,'0.1s')
  await step(1)
  const done=await state()
  assert.ok(!done.queued&&!done.wait&&!done.hint)
  assert.equal(done.name,'Thunderblaze · Legacy')
  assert.match(done.classes,/recharging/)
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',echo?'Echo → free Q':'Q → free Q',wait)
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390,true]]:[[320,568,true],[1280,720,false]])await run(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
