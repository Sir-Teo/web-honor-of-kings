// Play a real Practice drill with the public Step control so this check
// also runs against the bundled build.
const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const webkit=process.env.WEBKIT==='1'
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,hero,moving){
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
  if(webkit&&!webgl)await p.addInitScript(()=>{
    const proto=HTMLCanvasElement.prototype,get=proto.getContext
    proto.getContext=function(type,...args){
      return type.startsWith('webgl')?null:get.call(this,type,...args)
    }
  })
  await p.addInitScript(()=>{
    localStorage.setItem('hok.preferences',JSON.stringify({leadAim:true,holdSkillInfo:false,autoAttack:false,followSkills:true}))
    const ctx=CanvasRenderingContext2D.prototype,stroke=ctx.stroke
    ctx.stroke=function(...args){
      if(this.strokeStyle==='#b9fcff')window.landing=true
      if(this.strokeStyle==='#ffab94'&&this.getLineDash().join()==='1,5')window.missed=true
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.lead=true
      return stroke.apply(this,args)
    }
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("'+hero+'")')
  await press('#practice')
  await press('.opponents [value="167"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  if(moving)await press('[data-motion=strafe]')
  await press('[data-formation=solo]')
  await p.getByText('Solo target · Mid Lane',{exact:true}).waitFor()
  await p.waitForSelector('#practiceStep:visible')
  await step(6)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))

  const ultimate=p.locator('.spell.s2')
  const {down,move,up}=await skillGesture(p,ultimate,touch)
  const caption=p.locator('#status span')
  await down()
  if(touch)await move(34,-24)
  await p.waitForFunction(()=>/Hit in|Likely miss/.test(document.querySelector('#status span').textContent))
  const text=await caption.textContent()
  const miss=moving&&hero==='Dian Wei'
  const expected=miss?'Likely miss · 0.6s':hero==='Arthur'?'Hit in 0.4s':'Hit in 0.6s'
  assert.ok(text.startsWith(expected),text)
  assert.ok((await ultimate.getAttribute('aria-description'))?.includes(text))
  assert.ok(await p.evaluate(()=>window.landing))
  if(moving)assert.ok(await p.evaluate(miss=>miss?window.missed:window.lead,miss))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/leap-'+hero.replace(' ','')+'-'+width+'.png'})
  await up()
  await step(hero==='Arthur'?11:24)
  await p.waitForSelector('.spell.s2.cool')
  assert.doesNotMatch(await ultimate.getAttribute('aria-description')||'',/Hit in|Likely miss/)
  await press('#training')
  await press('#damageToggle')
  const report=p.locator('#damageStats .practiceDamage tbody tr')
  const total=await report.first().locator('td').first().innerText()
  if(miss){
    assert.equal(total,'—')
    assert.ok(await p.locator('#actionDamage').isDisabled())
  }else{
    // Practice Wukong starts at 4040 HP. Include the sword and first burn.
    const remaining=Number(text.match(/(\d+) HP/)[1])
    assert.ok(Math.abs(remaining+Number(total.replace(/\D/g,''))-4040)<=2,total)
    assert.equal(await report.nth(3).locator('td').first().innerText(),hero==='Arthur'?'2':'1')
  }
  console.log(width,height,hero,text,'damage',total)
  assert.deepEqual(errors,[])
  await p.close()
}

;(async()=>{
  const browser=webkit?await launch():await launch.launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390,'Arthur',true],[812,375,'Dian Wei',false]]:[[320,568,'Arthur',true],[1280,720,'Dian Wei',true],[1024,680,'Dian Wei',false]])await run(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
