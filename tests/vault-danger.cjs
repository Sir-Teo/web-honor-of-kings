const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height){
  const touch=width<1000,canvas=!webgl,steer=width===740
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,spells:{167:"flash"},shotWarnings:true,holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Vault|Still targeted|Clears Vaulting Shot)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("Wukong")')
  await press('#practice')
  if(steer)await p.selectOption('.practiceOptions select','cleanse')
  await press('.opponents [value="174"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="2"]')
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)

  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/vault-danger-'+name+'-'+width+'.png'})
  }
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  assert.deepEqual(await step(29),[])
  const warning='Vaulting Shot · 0.3s'
  assert.deepEqual(await step(1),[warning])
  assert.match(await p.locator('.spell.s0').getAttribute('aria-description'),/Block Vaulting Shot in 0.3s/)
  await capture('start')
  if(steer){
    await press('#common')
    // Purify lets us turn during the retreat. Repaint three different
    // forecasts without advancing time or releasing the stick.
    assert.deepEqual(await step(9),['Vault bolt · 0.5s'])
    const stick=await skillGesture(p,p.locator('#stick'),true)
    await stick.down()
    await stick.move(-30,30)
    assert.deepEqual(await step(0),['Vault bolt · 0.6s'])
    await capture('away')
    await stick.move(30,-30)
    assert.deepEqual(await step(0),['Vault bolt · 0.4s'])
    await capture('toward')
    await stick.up()
    assert.deepEqual(await step(0),['Vault bolt · 0.5s'])
    assert.deepEqual(errors,[])
    console.log(width,height,'Purify and joystick reversal update Vault arrival')
    await p.close()
    return
  }
  const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
  const block=width===320
  if(!block){
    await down()
    await move(-40)
    assert.deepEqual((await step(0)).sort(),['Still targeted',warning])
    await capture('lock')
    await up()
  }else await press('.spell.s0')
  assert.deepEqual(await step(8),block?[]:['Vaulting Shot · 0.03s'])
  assert.deepEqual(await step(1),block?[]:['Vault bolt · 0.6s'])
  await capture('return')
  assert.deepEqual(await step(11),block?[]:['Vault bolt · 0.20s'])
  assert.deepEqual(await step(4),block?[]:['Vault bolt · 0.07s'])
  assert.doesNotMatch(await p.locator('.spell.s0').getAttribute('aria-description'),/Block/)
  assert.deepEqual(await step(2),[])
  assert.deepEqual(errors,[])
  console.log(width,height,block?'Shroud prevents the volley':'Flash followed, countdown through bolt impact')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[740,320],[844,390]]:[[740,320],[320,568],[1280,720]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
