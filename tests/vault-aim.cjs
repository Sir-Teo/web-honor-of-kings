// Play a real Practice drill with the public Step control so this check
// also runs against the bundled build.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,moving){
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
    const ctx=CanvasRenderingContext2D.prototype,{stroke,fillText}=ctx
    ctx.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.lead=true
      return stroke.apply(this,args)
    }
    ctx.fillText=function(text,...args){
      if(String(text).startsWith('Stun in '))window.contact=text
      return fillText.call(this,text,...args)
    }
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Consort Yu")')
  await press('#practice')
  await press('.opponents [value="167"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  async function place(){
    await press('[data-targets]')
    if(moving)await press('[data-motion=strafe]')
    await press('[data-formation=solo]')
    await p.getByText('Solo target · Mid Lane',{exact:true}).waitFor()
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

  // Protecting Winds takes the level-four archer over the first
  // attack-speed threshold without any shop or console changes.
  if(moving){
    await press('.spell.s1')
    await step(1)
  }
  const {down,move,up}=await skillGesture(p,p.locator('.spell.s2'),touch)
  const caption=p.locator('#status span')
  await down()
  if(touch)await move(34,-24)
  await p.waitForFunction(()=>/bolts? ·/.test(document.querySelector('#status span').textContent))
  const text=await caption.textContent()
  assert.ok(text.startsWith(moving?'2 bolts':'1 bolt'),text)
  const skill=p.locator('.spell.s2')
  const description=await skill.getAttribute('aria-description')
  assert.ok(description?.includes('Stun in 0.3s · '+text),description)
  assert.equal(await p.evaluate(()=>window.contact),'Stun in 0.3s')
  if(moving)assert.ok(await p.evaluate(()=>window.lead))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/vault-aim-'+width+'.png'})
  await up()
  await step(50)
  await p.waitForSelector('.spell.s2.cool')
  assert.ok(!(await skill.getAttribute('aria-description'))?.includes('Stun in'))
  assert.ok(!(await caption.textContent()).includes('bolt'))
  await press('#training')
  await press('#damageToggle')
  const report=p.locator('#damageStats .practiceDamage tbody tr')
  const total=await report.first().locator('td').first().innerText()
  const [,count,hp]=text.match(/(\d+) bolts? · (\d+) HP/)
  // Practice Wukong starts at 4040 HP.
  assert.ok(Math.abs(Number(hp)+Number(total.replace(/\D/g,''))-4040)<=2,text+' / '+total)
  assert.equal(await report.nth(3).locator('td').first().innerText(),count)
  console.log(width,height,webgl?'WebGL':'Canvas',text,'damage',total)
  assert.deepEqual(errors,[])
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const layouts=webgl?[[844,390,true]]:[[320,568,false],[1280,720,true],[740,320,true]]
    for(const args of layouts)await run(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
