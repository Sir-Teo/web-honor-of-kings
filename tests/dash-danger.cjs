const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id){
  const touch=width<1000,canvas=!webgl
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Thunderblaze|Cloudchaser|Burst Ram) · /.test(label))guides.push(label)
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
  await press('.opponents [value="'+id+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+(id===538?1:0)+'"]')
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

  const [name,ticks,timer]=id===105?['Burst Ram',9,'0.3s']:
    id===537?['Thunderblaze',4,'0.13s']:['Cloudchaser',11,'0.4s']
  const prompt=()=>p.locator('.spell.s0').getAttribute('aria-description')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  assert.deepEqual(await step(29),[])
  const cues=await step(1)
  assert.ok(cues.includes(name+' · '+timer))
  assert.equal(cues.includes('exit'),id===105)
  assert.ok((await prompt()).includes('Block '+name+' in '+timer))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/dash-danger-'+width+'.png'})
  if(touch){
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(ticks),[])
  }else{
    assert.deepEqual(await step(ticks-1),[name+' · 0.03s'])
    assert.deepEqual(await step(1),[])
  }
  assert.ok(!(await prompt())?.includes('Block '+name))
  assert.deepEqual(await step(18),[])
  assert.deepEqual(errors,[])
  console.log(width+' × '+height,name,touch?'blocked':'landed')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    for(const args of webgl?[[844,390,538]]:[[320,568,105],[1280,720,537],[1024,680,538]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
