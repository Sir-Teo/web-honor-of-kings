// Play a real Practice drill with the public Step control so this check
// also runs against the bundled build.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,dash){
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
    const ctx=CanvasRenderingContext2D.prototype,stroke=ctx.stroke
    ctx.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.lead=true
      return stroke.apply(this,args)
    }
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
  async function place(){
    await press('[data-targets]')
    await press('[data-motion=strafe]')
    await press('[data-formation=solo]')
    await p.getByText('Solo target · Mid Lane',{exact:true}).waitFor()
    await p.waitForSelector('#practiceStep:visible')
  }
  await place()
  if(dash){
    // The damage report does not subtract healing. Keep the dash and
    // blast between Holy Vanguard pulses and ordinary regeneration.
    await p.waitForFunction(()=>document.querySelector('#practiceStep small').textContent.endsWith('s'))
    const tick=Math.round(30*parseFloat(await p.textContent('#practiceStep small')))
    if(tick%60>=39||tick%150>=129){
      await step(60-tick%60)
      await press('#training')
      await place()
    }
  }
  await step(6)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  if(dash)await press('.spell.s0')
  const {down,move,up}=await skillGesture(p,p.locator('.spell.s1'),touch)
  const caption=p.locator('#status span')
  await down()
  await p.waitForFunction(()=>document.querySelector('#status span').textContent.includes(' in '))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/judgment-lead-'+width+'.png'})
  const text=await caption.textContent()
  if(dash)assert.match(text,/^Hit in 0\.5s/)
  assert.match(text,/Hit in [0-9.]+s · [0-9]+ HP/)
  assert.ok(await p.evaluate(()=>window.lead))
  const remaining=Number(text.match(/(\d+) HP/)[1])
  await move(-50,22)
  await p.waitForFunction(()=>document.querySelector('#status span').textContent.includes('Blast in'))
  assert.doesNotMatch(await caption.textContent(),/ HP/)
  await move(0)
  await p.waitForFunction(()=>document.querySelector('#status span').textContent.includes('Hit in'))
  assert.equal(await caption.textContent(),text)
  await up()
  if(dash){
    await p.waitForSelector('.spell.s1[data-queued]')
    await p.waitForFunction(s=>document.querySelector('.spell.s1').dataset.blastHint?.includes(s),remaining+' HP')
    assert.ok((await p.getAttribute('.spell.s1','aria-description')).includes(remaining+' HP'))
  }
  await step(25)
  await press('#training')
  await press('#damageToggle')
  await press('#actionDamage')
  const rows=p.locator('#damageStats .practiceDamage tbody tr')
  assert.equal(await rows.count(),dash?2:1)
  const loss=(await rows.locator('strong').allInnerTexts()).reduce((n,s)=>n+Number(s.replace(/\D/g,'')),0)
  // Level four Arthur in this drill starts at 5766 HP.
  console.log(width,height,webgl?'WebGL':'Canvas',dash?'queued':'tap',remaining,loss)
  assert.ok(Math.abs(remaining+loss-5766)<=2)
  assert.deepEqual(errors,[])
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390,true]]:[[320,568,true],[1280,720,false]])await run(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
