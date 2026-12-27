// Play a real Practice drill with the public Step control so this check
// also runs against the bundled build.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height){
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
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,holdSkillInfo:false}))
    const ctx=CanvasRenderingContext2D.prototype,{stroke,fillText}=ctx
    ctx.stroke=function(...args){
      if(this.getLineDash().join()==='1,5'){
        if(this.strokeStyle==='#9ffff7')window.lead=true
        if(this.strokeStyle==='#ffab94')window.missed=true
      }
      return stroke.apply(this,args)
    }
    ctx.fillText=function(text,...args){
      if(/^1 · −\d+ HP$/.test(text))window.damage=text
      return fillText.call(this,text,...args)
    }
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=leadAim]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("Kaizer")')
  await press('#practice')
  await press('.opponents [value="129"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-motion=strafe]')
  await press('[data-formation=solo]')
  await p.getByText('Solo target · Mid Lane',{exact:true}).waitFor()
  await p.waitForSelector('#practiceStep:visible')
  await step(20)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  const skill=p.locator('.spell.s0')
  const {down,move,up}=await skillGesture(p,skill,touch)
  const sample=()=>p.evaluate(async()=>{
    await new Promise(requestAnimationFrame)
    window.lead=window.missed=false
    window.damage=null
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return {lead:window.lead,missed:window.missed,damage:window.damage,text:document.querySelector('#status span').textContent}
  })
  await down()
  const auto=await sample()
  assert.deepEqual(auto,{lead:true,missed:false,damage:'1 · −297 HP',text:'1 hit · Catch in 0.8s'})
  assert.ok((await skill.getAttribute('aria-description')).includes(auto.text))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/brand-lead-'+width+'.png'})
  await move(23,-33)
  assert.deepEqual(await sample(),{lead:false,missed:true,damage:null,text:'No visible hit'})
  if(process.env.CAPTURE)await p.screenshot({path:'.work/brand-miss-'+width+'.png'})
  await move(0)
  assert.deepEqual(await sample(),auto)
  await up()
  await step(24)
  await p.waitForSelector('.spell.s0.cool')
  await press('#training')
  await press('#damageToggle')
  const report=p.locator('#damageStats .practiceDamage tbody tr')
  const total=await report.first().locator('td').first().innerText()
  assert.equal(total,'297')
  assert.equal(await report.nth(3).locator('td').first().innerText(),'1')
  console.log(width,height,webgl?'WebGL':'Canvas','Tap, manual override, restored aim, damage',total)
  assert.deepEqual(errors,[])
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390]]:[[320,568],[1280,720]])await run(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
