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
      if(/^(Here · |Magma |Clears Magma)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  },webgl)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+'magma-danger-'+name+'-'+width+'.png'})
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
  await press('.castSlots [value="1"]')
  const note=()=>p.innerText('.castNotes small')
  assert.match(await note(),/Blast 1s after cast within 5 units. Move 0.7 units closer/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  if(touch){
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(34,-34)
    await step(29)
    await walk.up()
  }else{
    await p.keyboard.down('w')
    await p.keyboard.down('d')
    await step(29)
    await p.keyboard.up('d')
    await p.keyboard.up('w')
  }
  const start=await step(1)
  const opening=touch?'Magma ≈1.5× · 1.0s':'Magma ≈1.5× → 1× · 1.0s'
  assert.ok(start.includes('exit')&&start.includes(opening),JSON.stringify(start))
  await capture('start')
  const partial=await step(12)
  assert.ok(partial.includes('exit')&&partial.includes('Magma ≈1.5× → 1× · 0.6s'),JSON.stringify(partial))
  await capture('partial')
  if(touch){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),true)
    await down()
    await move(40,-40)
    const unsafe=await step(0)
    assert.ok(unsafe.includes('Here · Magma ≈1.5× · 0.6s')&&unsafe.includes('Magma ≈1.5×'),JSON.stringify(unsafe))
    assert.ok(!unsafe.includes('exit'))
    await capture('unsafe')
    await move(-40,40)
    assert.ok((await step(0)).includes('Clears Magma Slam'))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
  }else{
    assert.deepEqual(await step(17),['Magma ≈1.5× · 0.03s'])
    assert.deepEqual(await step(1),[])
  }
  console.log(width,height,webgl?'WebGL':'Canvas',touch?'Flash':'Countdown')
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390]]:[[320,568],[1280,720],[390,844]]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
