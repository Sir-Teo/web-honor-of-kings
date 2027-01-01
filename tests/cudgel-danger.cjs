const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,advance=false,crossing=false){
  const touch=width<1000,flash=touch&&width!==320&&!crossing,hero=flash?'Arthur':touch?'Wukong':'Consort Yu'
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
      if(/^(Here · |Cudgel |In Cudgel|Clears Cudgel|Furious Advance|In Furious Advance|Clears Furious Advance)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  },webgl)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(advance?'advance-':'cudgel-')+name+'-'+width+'.png'})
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
  await press('.castSlots [value="'+(advance?1:2)+'"]')
  const note=()=>p.innerText('.castNotes small')
  if(advance){
    assert.match(await note(),/Dash hits you 0\.27s after cast/)
    await press('.castOptions [aria-keyshortcuts=A]')
    assert.match(await note(),/Dash hits you 0\.27s after cast.*one basic attack.*5 reach/)
    await capture('menu')
  }else{
    assert.match(await p.innerText('.castNotes p'),/After 0\.17s, launch enemies within 4 map units/)
    assert.match(await note(),/Move 1\.7 units closer.*0\.27s after cast/)
    await press('.castOptions [aria-keyshortcuts=A]')
    assert.match(await note(),/Move 1\.7 units closer.*Staff follow-up out of range \(5 units\)/)
    await capture('menu')
  }
  await press('.castOptions [aria-keyshortcuts=A]')
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  if(crossing){
    // Eight pre-cast steps put Wukong one scan too far for the opening hit.
    const walk=await skillGesture(p,p.locator('#stick'),true)
    const prompt=()=>p.getAttribute('.spell.s0','aria-description')
    await step(22)
    await walk.down()
    await walk.move(34,-34)
    await step(0)
    const entry=await step(8)
    assert.deepEqual(entry,['Cudgel · Entering · 0.23s'])
    assert.match(await prompt(),/Block Golden Cudgel in 0[.]23s/)
    await capture('entry')
    await walk.move(-34,34)
    assert.deepEqual(await step(0),[])
    assert.doesNotMatch(await prompt()||'',/Block Golden Cudgel/)
    await walk.move(34,-34)
    assert.deepEqual(await step(0),entry)
    assert.deepEqual(await step(6),['Cudgel · 0.03s'])
    assert.match(await prompt(),/Block Golden Cudgel in 0[.]03s/)
    await capture('late')
    assert.deepEqual(await step(1),[])
    await walk.up()
    assert.deepEqual(errors,[])
    console.log(width,height,'Canvas',hero,'Cudgel late entry')
    await p.close()
    return
  }
  if(advance)assert.deepEqual(await step(29),[])
  else{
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
  }
  const start=await step(1)
  const label=advance?'Furious Advance · 0.3s':'Cudgel · 0.17s'
  assert.ok(start.includes(label)&&start.includes('exit'),JSON.stringify(start))
  await capture('start')
  if(flash){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),true)
    await down()
    await move(40,-40)
    const danger=await step(0)
    const landing=advance?'Furious Advance · 0.07s':label
    assert.ok(danger.includes('Here · '+label)&&danger.includes('In '+landing),JSON.stringify(danger))
    await capture('unsafe')
    await move(-40,40)
    assert.ok((await step(0)).includes(advance?'Clears Furious Advance':'Clears Cudgel'))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
  }else{
    const skill=touch?'.spell.s0':'.spell.s1'
    const desc=()=>p.locator(skill).getAttribute('aria-description')
    const expected=advance?(touch?/Block Furious Advance in 0\.3s/:/Guard physical hit in 0\.3s/):
      (touch?/Block Golden Cudgel in 0\.17s/:/Resist control in 0\.17s/)
    assert.match(await desc(),expected)
    assert.deepEqual(await step(advance?6:3),[advance?'Furious Advance · 0.07s':'Cudgel · 0.07s'])
    await press(skill)
    const protectedFrame=await step(1)
    assert.deepEqual(protectedFrame,touch||advance?[]:['Cudgel marks · 0.03s'])
    await capture('defense')
    assert.doesNotMatch(await desc(),/Block Golden Cudgel|Resist control|Block Furious Advance|Guard physical hit/)
  }
  assert.deepEqual(await step(advance?8:4),[])
  assert.doesNotMatch(await p.locator('.spell.s0').getAttribute('aria-description'),/Stunned|Airborne/)
  await capture('after')
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',hero,advance?'Advance':'Cudgel',flash?'Flash':touch?'Shroud':'Winds')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    if(!webgl&&!process.env.ADVANCE)await check(browser,568,320,false,true)
    const screens=webgl?[[844,390]]:[[320,568],[1280,720],[390,844]]
    for(const advance of process.env.ADVANCE?[true]:[false,true])
      for(const args of screens)await check(browser,...args,advance)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
