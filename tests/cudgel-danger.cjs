const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height){
  const touch=width<1000,flash=touch&&width!==320,hero=flash?'Arthur':touch?'Wukong':'Consort Yu'
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(webgl=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    if(!webgl){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
    c.fillText=function(label,...args){
      if(/^(Here · |Cudgel |In Cudgel|Clears Cudgel)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  },webgl)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/cudgel-'+name+'-'+width+'.png'})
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
  await press('.roster button:has-text("'+hero+'")')
  await press('#practice')
  await press('.opponents [value="167"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="2"]')
  const note=()=>p.innerText('.castNotes small')
  assert.match(await p.innerText('.castNotes p'),/After 0\.17s, launch enemies within 4 map units/)
  assert.match(await note(),/Move 1\.7 units closer.*0\.27s after cast/)
  await press('.castOptions [aria-keyshortcuts=A]')
  assert.match(await note(),/Move 1\.7 units closer.*Staff follow-up in range \(7 units\)/)
  await capture('menu')
  await press('.castOptions [aria-keyshortcuts=A]')
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  if(touch){
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(34,-34)
    await step(16)
    await walk.up()
  }else{
    await p.keyboard.down('w')
    await p.keyboard.down('d')
    await step(16)
    await p.keyboard.up('d')
    await p.keyboard.up('w')
  }
  assert.deepEqual(await step(13),[])
  const start=await step(1)
  assert.ok(start.includes('Cudgel · 0.17s')&&start.includes('exit'),JSON.stringify(start))
  await capture('start')
  if(flash){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),true)
    await down()
    await move(40,-40)
    const danger=await step(0)
    assert.ok(danger.includes('Here · Cudgel · 0.17s')&&danger.includes('In Cudgel · 0.17s'),JSON.stringify(danger))
    await capture('unsafe')
    await move(-40,40)
    assert.ok((await step(0)).includes('Clears Cudgel'))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
  }else{
    const skill=touch?'.spell.s0':'.spell.s1'
    const desc=()=>p.locator(skill).getAttribute('aria-description')
    assert.match(await desc(),touch?/Block Golden Cudgel in 0\.17s/:/Resist control in 0\.17s/)
    assert.deepEqual(await step(3),['Cudgel · 0.07s'])
    await press(skill)
    const protectedFrame=await step(1)
    assert.deepEqual(protectedFrame,touch?[]:['Cudgel marks · 0.03s'])
    await capture('defense')
    assert.doesNotMatch(await desc(),/Block Golden Cudgel|Resist control/)
  }
  assert.deepEqual(await step(4),[])
  assert.doesNotMatch(await p.locator('.spell.s0').getAttribute('aria-description'),/Stunned|Airborne/)
  await capture('after')
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',hero,flash?'Flash':touch?'Shroud':'Winds')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390]]:[[320,568],[1280,720],[390,844]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
