const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const strike=process.env.STRIKE==='1'
const hero=strike?'Gao':'Lian Po',slot=strike?'.spell.s2':'.spell.s0'
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(webgl?55000:18000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(({webgl,strike})=>{
    if(!webgl){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.labels=[]
    c.fillText=function(text,x,y,...args){
      if(strike?/^−[0-9]+ HP$/.test(text):/^Launch · /.test(text)){
        labels.push({text,x,y,color:this.fillStyle,half:this.measureText(text).width/2+5})
      }
      return fillText.call(this,text,x,y,...args)
    }
  },{webgl,strike})
  const press=s=>touch?p.tap(s):p.click(s)
  const snap=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(strike?'gao':'ram')+'-assist-'+name+'-'+width+'.png'})
  }
  const sample=n=>p.evaluate(async ({n,slot})=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    labels.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return {dps:document.querySelector('#training').lastElementChild.textContent,hint:document.querySelector(slot).getAttribute('aria-description'),
      marks:[...new Map(labels.map(b=>[b.text+b.x+','+b.y,b])).values()]}
  },{n,slot})
  if(strike&&touch){
    await p.route('**/field.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('    placeUnitBars(otherBars,occupied,w,h)',`$&
        window.arcBars=sorted.filter(b=>b.plainEnemy).map(b=>[b.u.hero.name,b.x,b.compact?.y]).sort()
        window.arcLock=game.input.lock?.target.hero?.name??null
      `)
      await route.fulfill({response,body})
    })
    // As in duel-bars, send taps between software WebGL frames. A single
    // draw on the test host can take longer than the hold threshold.
    if(webgl)await p.route('**/battle.js',async route=>{
      const response=await route.fetch()
      const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
        window.drawArc=()=>frame(performance.now())
        if(!window.stepArc)raf=requestAnimationFrame(frame)
      `)
      await route.fulfill({response,body})
    })
  }
  await p.goto(url)
  await press('#settings')
  if(strike&&touch){
    await press('[aria-controls=optionsAttack]')
    await press('[name=tapHealthBars]')
  }
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  await press('[name=leadAim]')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("'+hero+'")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-formation=arc]')
  await p.waitForSelector('#practiceStep:visible')
  if(strike&&touch){
    await p.waitForFunction(()=>window.arcBars?.length===3)
    if(webgl){
      await p.evaluate(()=>{
        window.stepArc=true
        return new Promise(requestAnimationFrame)
      })
      await p.screenshot()
    }
    const layout=await p.evaluate(()=>arcBars)
    assert.deepEqual(layout.map(([name])=>name),['Angela','Arthur','Hou Yi'])
    for(const [name,x,y] of layout){
      assert.ok(Number.isFinite(y),JSON.stringify(layout))
      // Angela's level dial and the other two HP strips.
      for(const lock of [name,null]){
        await p.touchscreen.tap(name==='Angela'?x-38:x,y+4)
        if(webgl){
          await p.evaluate(()=>drawArc())
          await p.screenshot()
        }
        await p.waitForFunction(lock=>arcLock===lock,lock)
        assert.deepEqual(await p.evaluate(()=>arcBars),layout)
        if(lock==='Hou Yi')await snap('locked')
      }
    }
    if(webgl)await p.evaluate(()=>{window.stepArc=false;drawArc()})
  }
  const drag=await skillGesture(p,p.locator(slot),touch)
  await drag.down()
  const held=await sample(0)
  assert.match(held.hint,strike?/Hit in 0\.5s · \+1 hero · Arthur/:/Launch in 0\.10s · \+1 hero · Arthur/)
  assert.equal(held.marks.length,2)
  const [a,b]=held.marks
  assert.equal(a.color,'#ffda72')
  assert.equal(b.color,'#9ffff7')
  assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
  for(const {x,y,half} of held.marks)assert.ok(x>=half&&x+half<=width&&y>9&&y+9<height)
  await snap('held')
  await drag.move(-44,0)
  const manual=await sample(0)
  assert.match(manual.hint,/Dash only/)
  assert.deepEqual(manual.marks,[])
  await snap('manual')
  await drag.up()
  assert.equal((await sample(strike?25:20)).dps,'')
  await press('#training')
  await press('[data-targets]')
  await press('[data-formation=arc]')
  await p.waitForSelector('#practiceStep:visible')
  await drag.down()
  assert.equal((await sample(0)).hint,held.hint)
  await drag.up()
  const hit=await sample(strike?20:5)
  const damage=held.marks.reduce((sum,b)=>sum+Number(b.text.match(/−(\d+) HP/)[1]),0)
  assert.ok(Math.abs(parseInt(hit.dps)-damage)<=1,JSON.stringify({hit,damage}))
  assert.deepEqual(hit.marks,[])
  console.log(width,height,webgl?'WebGL':'Canvas','Arc assisted tap and manual override passed',hit.dps)
  await snap('hit')
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const screen of webgl?[[844,390]]:[[320,568],[740,320],[1280,720]])await check(browser,...screen)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
