const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const checkBounce=require('./bounce-steering.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const relay=process.env.RELAY==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,block,takeHit=false){
  const touch=width<1000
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
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Vortex Brand · |Brand bounce|Brand locked|Still targeted|Out of bounce|Clears Brand|In Vortex Brand)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  },webgl)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/brand-danger-'+name+'-'+width+'.png'})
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
  // The source server lets us place a stationary soldier in the path.
  if(relay)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.match=this
      return tick.apply(this,args)
    }
  })
  await press('#solo')
  await press('.roster button:has-text("'+(block?'Wukong':'Arthur')+'")')
  await press('#practice')
  await press('.opponents [value="193"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="0"]')
  assert.match(await p.innerText('.castNotes small'),/Direct hit range 8/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  assert.deepEqual(await step(32),[])
  if(relay){
    await p.evaluate(()=>{
      const [h,c]=match.heroes
      match.add(h.team,'minion',{x:(h.x+c.x)/2,y:(h.y+c.y)/2},5000,0,0).skin='warrior'+h.team
    })
    assert.deepEqual(await step(1),['Brand bounce · 0.10s'])
    await capture('choice')
    await checkBounce(p,step,capture,'Brand',5)
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,40)
    assert.ok((await step(0)).includes('Still targeted'))
    await capture('lock')
    await up()
    assert.ok((await step(1)).some(label=>label.startsWith('Brand locked · ')))
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas','bounce and Flash lock')
    await p.close()
    return
  }
  assert.deepEqual(await step(1),['Vortex Brand · 0.23s'])
  await capture('flight')
  if(takeHit){
    const slow=p.locator('[data-effect="brandSlow"]')
    await step(7)
    await slow.waitFor()
    assert.match(await slow.getAttribute('aria-label'),/Vortex Brand · Slow −90% · 1.0s/)
    await step(27)
    assert.equal(await slow.getAttribute('data-timer'),'0.1s')
    await capture('slow')
    await step(3)
    assert.equal(await slow.count(),0)
    assert.deepEqual(errors,[])
    console.log(width,height,'direct slow and expiry')
    await p.close()
    return
  }
  if(block){
    await p.waitForSelector('.spell.s0[data-block]')
    assert.match(await p.locator('.spell.s0').getAttribute('aria-description'),/Block Vortex Brand in 0.23s/)
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(8),[])
  }else{
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,-40)
    const direct=await step(0)
    assert.ok(direct.some(label=>label.startsWith('In Vortex Brand · ')),direct.join(', '))
    await move(40,40)
    const safe=await step(0)
    assert.ok(safe.includes('Clears Brand'),safe.join(', '))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(25),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',block?'Shroud':'Flash and safe landing')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390,false]]:relay?[[390,844,false]]:[[390,844,false],[320,568,true],[844,390,false,true],[1280,720,false]]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
