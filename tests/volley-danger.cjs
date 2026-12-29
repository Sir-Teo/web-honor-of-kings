const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode){
  const fearDash=mode==='fear-dash',tempest=mode==='tempest'||fearDash,burst=mode!=='tempest'&&mode!=='flash',touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(()=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^((?:Volley|Burst)(?: ×\d+)? · |In volley|In Burst|Clears arrows|Fear · |In fear radius|Clears fear)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/volley-'+name+'-'+width+'.png'})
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
  await press('.roster button:has-text("'+(tempest?'Kaizer':'Arthur')+'")')
  await press('#practice')
  await press('.opponents [value="110"]')
  if(tempest)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.hero=this.player
      return tick.apply(this,args)
    }
  })
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  if(mode==='late')await press('.trainees section:first-child [data-action=max]')
  await press('#enemyCast')
  const option='.castMenu input[aria-keyshortcuts="B"]'
  await press('.castSlots [value="1"]')
  assert.ok(await p.isHidden(option))
  await press('.castSlots [value="2"]')
  assert.match(await p.innerText('.castNotes small'),/Volley range 20\.1/)
  if(burst){
    if(width>640){
      const shortcuts=await p.locator('.castMenu .castOptions label').evaluateAll(labels=>
        labels.map(label=>getComputedStyle(label,'::after').content))
      assert.deepEqual(shortcuts,['"F"','"A"','"R"','"B"'])
    }
    if(webgl)await p.keyboard.press('b')
    else await press(option)
    assert.ok(await p.isChecked(option))
    assert.match(await p.innerText('.castNotes small'),/Burst after 1s.*Fear within 5 units.*11\.4/)
    assert.ok(await p.locator('.castMenu').evaluate(el=>el.scrollHeight<=el.clientHeight))
    const delay='.burstDelay button'
    const selected=()=>p.locator(delay+'[aria-pressed=true]').getAttribute('value')
    assert.equal(await selected(),'1')
    assert.deepEqual(await p.locator(delay+' span').allTextContents(),['86 arrows','46 arrows','6 arrows'])
    await press(delay+'[value="3"]')
    assert.equal(await selected(),'3')
    await p.keyboard.press('t')
    assert.equal(await selected(),'5')
    if(mode==='late'){
      for(const key of ['F','A','R'])await press('.castOptions [aria-keyshortcuts='+key+']')
      await press('.castSlots [value="1"]')
      assert.ok(await p.isHidden('.burstDelay'))
      await press('.castSlots [value="2"]')
      assert.equal(await selected(),'5')
      assert.ok(await p.locator('.castMenu').evaluate(el=>{
        const panel=el.parentElement
        return panel.scrollHeight<=panel.clientHeight+1&&panel.scrollWidth<=panel.clientWidth+1
      }))
    }else{
      await p.keyboard.press('t')
      assert.equal(await selected(),'1')
    }
    await capture('menu')
  }
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  if(burst)assert.match(await p.getAttribute('#training','aria-description'),/then Burst/)
  if(mode==='late'){
    assert.match(await p.getAttribute('#training','aria-description'),/then Burst after 5s then attack · Repeating/)
    await step(30)
    assert.equal(await p.innerText('#training time'),'5.0s')
    await step(149)
    assert.equal(await p.innerText('#training time'),'0.1s')
    await step(1)
    assert.equal(await p.innerText('#training time'),'ATK')
    await step(21)
    assert.equal(await p.innerText('#training time'),'0.3s')
    await step(9)
    assert.equal(await p.innerText('#training time'),'5.0s')
    await press('#training')
    await press('#enemyCast')
    assert.equal(await p.locator('.burstDelay button[aria-pressed=true]').getAttribute('value'),'5')
    await press('.castMenu [data-stop]')
    await p.waitForSelector('#training:not(.casting)')
    assert.deepEqual(errors,[])
    console.log(width,height,'Late Burst, follow-up and repeat')
    await p.close()
    return
  }
  assert.deepEqual(await step(55),[])
  assert.deepEqual(await step(1),['Volley · 0.17s'])
  if(fearDash){
    await step(4)
    const dash=await skillGesture(p,p.locator('.spell.s1'),touch)
    await dash.down()
    await dash.move(40,-26)
    await dash.up()
    const entry=await step(1)
    assert.ok(entry.includes('Fear · Entering · 0.5s'),entry.join(', '))
    await capture('fear-entry')
    assert.ok((await step(13)).includes('Fear · 0.03s'))
    assert.ok(!await p.evaluate(()=>hero.dread))
    await capture('fear-contact')
    assert.ok(!(await step(1)).some(label=>label.startsWith('Fear · ')))
    assert.ok(await p.evaluate(()=>hero.dread>0))
    assert.deepEqual(errors,[])
    console.log(width,height,'Blade Tempest enters Dread')
    return p.close()
  }
  if(tempest){
    // The dash delays contact by a tick while clearing the other rays.
    assert.deepEqual(await step(1),['Volley ×2 · 0.13s'])
    const taken=()=>p.evaluate(()=>hero.taken)
    const before=await taken()
    await capture('tempest-two')
    const dash=await skillGesture(p,p.locator('.spell.s1'),touch)
    await dash.down()
    await dash.move(42,42)
    await dash.up()
    assert.deepEqual(await step(1),['Volley · 0.13s'])
    await capture('tempest-one')
    assert.deepEqual(await step(3),['Volley · 0.03s'])
    assert.equal(await taken(),before)
    assert.deepEqual(await step(1),[])
    const first=await taken()
    assert.ok(first>before)
    assert.deepEqual(await step(12),[])
    assert.equal(await taken(),first)
    await capture('tempest-clear')
    assert.deepEqual(errors,[])
    console.log(width,height,'Blade Tempest delays the only Volley hit')
    return p.close()
  }
  assert.deepEqual(await step(4),['Volley ×4 · 0.03s'])
  await capture('flight')
  if(touch){
    const stick=await skillGesture(p,p.locator('#stick'),touch)
    await stick.down()
    await stick.move(16,16)
    assert.deepEqual(await step(0),['Volley ×3 · 0.03s'])
    await capture('crossing')
    await stick.move(0,0)
    assert.deepEqual(await step(0),['Volley ×4 · 0.03s'])
    await stick.up()
  }
  if(mode==='fear'){
    // Walk into the fear ring after the recast, then aim Flash back out.
    const stick=await skillGesture(p,p.locator('#stick'),touch)
    await stick.down()
    await stick.move(38,-38)
    assert.ok((await step(0)).includes('Fear · Entering · 0.5s'))
    await capture('entering')
    await stick.move(-16,16)
    assert.deepEqual(await step(0),['Volley ×4 · 0.03s'])
    await stick.move(38,-38)
    assert.ok((await step(0)).includes('Fear · Entering · 0.5s'))
    const near=await step(9)
    await stick.move(-38,38)
    assert.deepEqual(await step(0),['Fear · Moving clear · 0.20s'])
    await capture('leaving')
    await stick.move(38,-38)
    assert.deepEqual(await step(0),near)
    await stick.up()
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    assert.deepEqual(near,['Fear · 0.20s'])
    await capture('fear')
    await down()
    await move(40,-26)
    const direct=await step(0)
    assert.ok(direct.includes('In fear radius')&&direct.includes('Fear · 0.20s'),direct.join(', '))
    await capture('inside')
    await move(-40,26)
    const safe=await step(0)
    assert.ok(safe.includes('Clears fear'),safe.join(', '))
    await capture('escape')
    await up()
    assert.deepEqual(await step(6),[])
  }else if(burst){
    // Move out of the gap between two bearings before Burst fires.
    await p.keyboard.down('a')
    await step(12)
    await p.keyboard.up('a')
    assert.deepEqual(await step(2),[])
    assert.deepEqual(await step(1),['Burst ×2 · 0.20s'])
    assert.deepEqual(await step(4),['Burst ×7 · 0.07s'])
    await capture('burst')
    assert.deepEqual(await step(6),[])
  }else{
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(-40,26)
    const direct=await step(0)
    assert.ok(direct.some(label=>label.startsWith('In volley · ')),direct.join(', '))
    await move(40,40)
    const safe=await step(0)
    assert.ok(safe.includes('Clears arrows'),safe.join(', '))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(12),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',mode)
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390,'fear'],[844,390,'burst'],[844,390,'flash']]:[[740,320,'tempest'],[740,320,'fear-dash'],[390,844,'fear'],[390,844,'flash'],[320,568,'burst'],[740,320,'late'],[1280,720,'flash']]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
