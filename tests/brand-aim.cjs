// Play a real Practice drill with the public Step control so this check
// also runs against the bundled build.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,line){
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
    localStorage.setItem('hok.preferences',JSON.stringify({leadAim:true,holdSkillInfo:false,autoAttack:false,followSkills:true}))
    const ctx=CanvasRenderingContext2D.prototype,{fillText}=ctx
    ctx.fillText=function(text,...args){
      if(String(text).startsWith('Catch · '))window.catching=text
      if(/^\d · −\d+ HP$/.test(text))(window.labels??={})[text[0]]=text
      return fillText.call(this,text,...args)
    }
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Kaizer")')
  await press('#practice')
  await press('.opponents [value="167"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  async function place(){
    await press('[data-targets]')
    await press(line?'[data-formation=line]':'[data-formation=solo]')
    await p.getByText(line?'3 targets · Mid Lane':'Solo target · Mid Lane',{exact:true}).waitFor()
    await p.waitForSelector('#practiceStep:visible')
  }
  await place()
  // The report totals damage before regeneration. Start a fresh drill
  // after the pulse if loading took us close to a five-second boundary.
  await p.waitForFunction(()=>document.querySelector('#practiceStep small').textContent.endsWith('s'))
  const phase=Math.round(30*parseFloat(await p.textContent('#practiceStep small')))%150
  if(phase>=90){
    await step(150-phase)
    await press('#training')
    await place()
  }
  await step(6)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))

  const skill=p.locator('.spell.s0')
  const {down,move,up}=await skillGesture(p,skill,touch)
  const caption=p.locator('#status span')
  await down()
  if(touch)await move(34,-24)
  await p.waitForFunction(()=>/Catch in/.test(document.querySelector('#status span').textContent))
  const text=await caption.textContent()
  const description=await skill.getAttribute('aria-description')
  const labels=await p.evaluate(()=>window.labels)
  assert.equal(text,line?'3 hits · Catch in 1.3s':'1 hit · Catch in 0.6s')
  assert.ok(description.includes(text+' · 2.6s cooldown refund'),description)
  assert.deepEqual(Object.keys(labels),line?['1','2','3']:['1'])
  const damage=Object.values(labels).reduce((total,label)=>total+Number(label.match(/−(\d+)/)[1]),0)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/brand-aim-'+width+'.png'})
  await up()
  await step(line?30:10)
  await p.waitForSelector('.spell.s0.cool')
  assert.ok(!(await skill.getAttribute('aria-description'))?.includes('Catch in'))
  await p.waitForFunction(()=>window.catching)
  assert.equal(await p.evaluate(()=>window.catching),line?'Catch · 0.3s':'Catch · 0.23s')
  assert.ok(!(await caption.textContent()).includes('Catch in'))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/brand-return-'+width+'.png'})
  await step(15)
  await press('#training')
  await press('#damageToggle')
  const report=p.locator('#damageStats .practiceDamage tbody tr')
  const total=Number((await report.first().locator('td').first().innerText()).replace(/\D/g,''))
  assert.ok(Math.abs(damage-total)<=1,damage+' vs '+total)
  assert.equal(await report.nth(3).locator('td').first().innerText(),line?'3':'1')
  console.log(width,height,webgl?'WebGL':'Canvas',text,'damage',total)
  assert.deepEqual(errors,[])
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const layouts=webgl?[[844,390,true]]:[[320,568,false],[1280,720,true],[390,844,true]]
    for(const args of layouts)await run(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
