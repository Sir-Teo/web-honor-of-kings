const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height){
  const touch=width<1000,hero='Arthur'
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
      if(/^(Here · |Tremor |Launch [123]|Turn risk|Clears Tremor|Clears Launch)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  },webgl)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/tremor-danger-'+name+'-'+width+'.png'})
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
  await press('.opponents [value="105"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="2"]')
  assert.match(await p.innerText('.castNotes small'),/Hits after 0\.77s, 1\.20s and 2\.57s\. Leave the 5-unit ring before the launch\./)
  await capture('menu')
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  assert.deepEqual(await step(30),['exit','Tremor 1/3 · Move now · 0.8s'])
  await capture('start')
  if(touch){
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(-40,40)
    await step(width===320?13:21)
    await walk.up()
    await step(width===320?9:1)
  }else await step(22)
  assert.deepEqual(await step(0),['Tremor 1/3 · 0.03s'])
  assert.deepEqual(await step(1),['exit','Tremor 2/3 · Move now · 0.5s'])
  await capture('second')
  assert.deepEqual(await step(13),!touch?['Launch 3/3 · 1.4s']:
    ['exit',width===320?'Launch 3/3 · Keep moving · 1.4s':'Launch 3/3 · 1.4s'])
  await capture('third')
  if(touch){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),true)
    await down()
    await move(40,-40)
    assert.deepEqual(await step(0),['Here · Launch 3/3 · 1.4s','Launch 3/3 · Hit'])
    await capture('unsafe')
    await move(-40,40)
    assert.deepEqual(await step(0),['Here · Launch 3/3 · 1.4s',width===320?'Turn risk 3/3':'Clears Launch 3/3'])
    await capture('away')
    await up()
    assert.deepEqual(await step(1),width===320?['exit','Turn risk 3/3 · 1.4s']:[])
  }else{
    assert.deepEqual(await step(40),['Launch 3/3 · 0.03s'])
    assert.deepEqual(await step(1),[])
    assert.match(await p.locator('.spell.s0').getAttribute('aria-description'),/^Airborne/)
  }
  assert.deepEqual(errors,[])
  await p.close()
  console.log('Tremor Smash warnings passed',width,height,webgl?'WebGL':'Canvas')
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390]]:[[320,568],[1280,720],[390,844]]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
