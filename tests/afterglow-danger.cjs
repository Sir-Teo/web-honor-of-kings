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
      if(/^(Here · |Afterglow · |Clears Afterglow)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  },webgl)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+'afterglow-danger-'+name+'-'+width+'.png'})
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
  await press('.opponents [value="169"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="1"]')
  const note=()=>p.innerText('.castNotes small')
  assert.match(await note(),/Aims at you in 1s. Hit 0.77s after cast/)
  await press('.castOptions [aria-keyshortcuts="F"]')
  assert.match(await note(),/Aim fixed here.*1.5-unit center.*beyond 3 units/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const walk=touch&&await skillGesture(p,p.locator('#stick'),true)
  async function steer(out){
    if(touch){
      await walk.down()
      await walk.move(out?-36:36,out?36:-36)
    }else{
      await p.keyboard.down(out?'s':'w')
      await p.keyboard.down(out?'a':'d')
    }
  }
  async function stop(out){
    if(touch)await walk.up()
    else{
      await p.keyboard.up(out?'a':'d')
      await p.keyboard.up(out?'s':'w')
    }
  }
  await steer(true)
  await step(29)
  await stop(true)
  assert.deepEqual(await step(9),[])
  await steer(false)
  const approach=await step(0)
  await capture('approach')
  assert.deepEqual(approach,['Afterglow · Entering rim · 0.5s'])
  await stop(false)
  assert.deepEqual(await step(0),[])
  const blink=await skillGesture(p,p.locator('#common'),touch)
  await blink.down()
  await blink.move(40,-40)
  const risk=await step(0)
  await capture('flash')
  assert.deepEqual(risk,['Afterglow · Center · 0.5s'])
  assert.match(await p.getAttribute('#common','aria-description'),/Afterglow · Center · 0.5s/)
  await blink.up()
  const start=await step(1)
  assert.ok(start.includes('Afterglow · Leave center · 0.5s'),JSON.stringify(start))
  await capture('center')
  await steer(true)
  const route=await step(0)
  assert.ok(route.includes('Afterglow · Center → Rim · 0.5s'),JSON.stringify(route))
  await capture('route')
  const last=await step(13)
  await capture('last')
  assert.deepEqual(last,['Afterglow · Rim · 0.03s'])
  assert.deepEqual(await step(1),[])
  await stop(true)
  await capture('hit')
  console.log(width,height,webgl?'WebGL':'Canvas','Entry, landing and late escape passed')
  assert.deepEqual(errors,[])
  await p.close()
}
;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390]]:[[320,568],[1280,720],[740,320]]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
