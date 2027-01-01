const launch=require('./launch-browser.cjs')
const sendTouch=require('./send-touch.cjs')
const assert=require('node:assert/strict')

async function check(browser,width,height,moving=false){
  const touch=width<1000,canvas=width<600
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:canvas?'reduce':'no-preference'})
  const errors=[]
  page.setDefaultTimeout(12000)
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?page.tap(s):page.click(s)
  const capture=async label=>{
    if(process.env.CAPTURE)await page.screenshot({path:'.work/heart-check-'+label+width+'.jpg'})
  }
  // Keep a slow frame during a touch hold from opening the skill
  // information panel and canceling the aim before the assertion.
  await page.addInitScript(moving=>{
    localStorage.setItem('hok.preferences',JSON.stringify({leadAim:moving,holdSkillInfo:false,autoAttack:false}))
    if(!moving)return
    const c=CanvasRenderingContext2D.prototype,{stroke}=c
    c.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.lead=true
      return stroke.apply(this,args)
    }
  },moving)
  await page.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.readings=[]
    c.fillText=function(text,...args){
      if(text==='Step to isolate')window.stepAlignment=[this.textAlign,this.textBaseline]
      if(/^(Charm|5 hearts|1 in |Step to isolate)/.test(text))readings.push(text)
      return fillText.call(this,text,...args)
    }
  },canvas)
  await page.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press('.roster button:has-text("Daji")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  const step=n=>page.evaluate(async ticks=>{
    const button=document.querySelector('#practiceStep')
    while(ticks-->0)button.click()
    await new Promise(requestAnimationFrame)
    readings.length=0
    await new Promise(requestAnimationFrame)
    return readings.slice()
  },n)
  if(moving){
    await press('[data-targets]')
    await press('[data-motion=strafe]')
    await press('[data-formation=line]')
  }else await press('#resume')
  await page.waitForSelector('#practiceStep:visible')
  const send=touch&&await sendTouch(page)
  async function hold(slot){
    if(!touch){
      const key='qer'[slot]
      await page.keyboard.down(key)
      return ()=>page.keyboard.up(key)
    }
    const b=await page.locator('.spell.s'+slot).boundingBox()
    await send('touchStart',{x:b.x+b.width/2,y:b.y+b.height/2,id:1})
    return ()=>send('touchEnd')
  }
  if(moving){
    await step(15)
    const release=await hold(2)
    const hint='1 in 3 → 1 in 2'
    const labels=await step(0)
    assert.ok(labels.includes(hint),labels.join())
    assert.ok(!labels.includes('Step to isolate'))
    assert.ok(await page.evaluate(()=>window.lead))
    const button=page.locator('.spell.s2')
    assert.ok((await button.getAttribute('aria-description'))?.includes(hint))
    assert.ok((await page.innerText('#status span')).includes(hint))
    await capture('moving')
    await release()
    await step(1)
    assert.ok(!(await button.getAttribute('aria-description'))?.includes(hint))
    assert.ok(!(await page.innerText('#status span')).includes(hint))
    assert.deepEqual(errors,[])
    console.log(width,height,'moving heart odds and release')
    await page.close()
    return
  }
  const charm=await hold(1)
  const first=await step(0)
  await capture('charm')
  assert.ok((await page.getAttribute('.spell.s1','aria-description'))?.includes(first[0]))
  assert.match(first.join(),/Charm 1.5s · −(\d+) HP/)
  await charm()
  await step(12)
  const release=await hold(2)
  const preview=await step(0)
  await capture('solo')
  assert.match(preview.join(),/5 hearts · −(\d+) HP/)
  const loss=labels=>Number(labels[0].match(/−(\d+)/)[1])
  await release()
  assert.deepEqual(await step(1),[])
  await step(27)
  assert.match(await page.innerText('#training small'),new RegExp((loss(first)+loss(preview))+' DPS'))
  await step(35)
  await press('#training')
  await press('[data-targets]')
  await press('[data-formation=line]')
  await page.waitForSelector('#practiceStep:visible')
  await step(1)
  const split=await hold(2)
  const labels=await step(0)
  await capture('split')
  assert.deepEqual(labels.filter(t=>t.includes('per heart')),['1 in 3 per heart'])
  assert.ok(labels.includes('Step to isolate'),labels.join())
  assert.deepEqual(await page.evaluate(()=>window.stepAlignment),['center','middle'])
  if(!touch){
    await page.keyboard.down('a')
    await page.keyboard.down('s')
    const solo=await step(32)
    await page.keyboard.up('a')
    await page.keyboard.up('s')
    assert.equal(solo.length,1)
    assert.match(solo[0],/^5 hearts · /)
  }
  await split()
  assert.deepEqual(await step(1),[])
  assert.deepEqual(errors,[])
  console.log(width,height,await page.locator('canvas[data-layer=ground]').count()?'WebGL':'Canvas')
  await page.close()
}

;(async()=>{
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[740,320],[320,568]]){
      await check(browser,width,height)
      await check(browser,width,height,true)
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
