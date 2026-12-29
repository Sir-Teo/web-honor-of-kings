const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,tempest=false){
  const touch=width<1000,canvas=!webgl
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
      if(/^(Excalibur|Still targeted|Seal ·|Clears Excalibur|In Excalibur)/.test(label))guides.push(label)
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
  await press(tempest?'.roster button:has-text("Kaizer")':'.roster button:has-text("Wukong")')
  await press('#practice')
  await press('.opponents [value="166"]')
  if(tempest)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.match=this
      return tick.apply(this,args)
    }
    window.visits=()=>match.pulseFields.find(f=>f.kind==='seal')?.visits.get(match.player)?.count
  })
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
    if(process.env.CAPTURE)await p.screenshot({path:'.work/excalibur-'+name+'-'+width+'.png'})
  }
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  assert.deepEqual(await step(29),[])
  const warning='Excalibur follows · 0.4s'
  assert.deepEqual(await step(1),[warning])
  if(tempest){
    // Let the launch end and the second burn land. The next burn
    // should show just the path cue while the dash exits the seal.
    const start=await step(38)
    assert.ok(start.includes('Seal · 3 pulses left · 0.9s'))
    await capture('tempest-start')
    const dash=await skillGesture(p,p.locator('.spell.s1'),touch)
    await dash.down()
    await dash.move(-42,42)
    await dash.up()
    const route=await step(1)
    await capture('tempest-clear')
    assert.deepEqual(route,['Seal · Moving clear · 0.9s'])
    assert.equal(await p.evaluate(()=>visits()),2)
    assert.deepEqual(await step(26),[])
    assert.equal(await p.evaluate(()=>visits()),2)
    console.log(width,height,'Blade Tempest clears the next seal burn with one warning')
    assert.deepEqual(errors,[])
    return p.close()
  }
  assert.match(await p.locator('.spell.s0').getAttribute('aria-description'),/Block Might of Excalibur in 0.4s/)
  await capture('start')
  const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
  if(!touch){
    await down()
    await move(-40)
    assert.deepEqual((await step(0)).sort(),[warning,'Still targeted'])
    await capture('lock')
    await up()
  }else await press('.spell.s0')
  assert.deepEqual(await step(10),touch?[]:['Excalibur follows · 0.03s'])
  const landed=await step(1)
  assert.ok(landed.includes('Seal · 4 pulses left · 0.9s'))
  assert.equal(landed.includes('exit'),touch)
  await capture('land')
  assert.ok((await step(16)).includes('Seal · 4 pulses left · 0.4s'))
  if(touch){
    await down()
    await move(-40)
    assert.deepEqual((await step(0)).sort(),['Clears Excalibur seal','Seal · 4 pulses left · 0.4s'])
    await capture('exit')
    await up()
  }
  const end=await step(11)
  if(touch)assert.deepEqual(end,[])
  else assert.ok(end.includes('Seal · 3 pulses left · 0.9s'))
  await p.waitForSelector('#common.cool')
  assert.deepEqual(errors,[])
  console.log(width,height,touch?'block, walk cue, Flash exit':'Flash tracked until landing, burn countdown')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    await check(browser,740,320,true)
    for(const args of webgl?[[844,390]]:[[320,568],[1280,720]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
