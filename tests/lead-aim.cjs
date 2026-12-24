const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')

async function check(browser,width,height){
  const touch=width<1000,canvas=width===568
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,
    reducedMotion:width===320?'reduce':'no-preference'})
  p.setDefaultTimeout(12000)
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=name=>process.env.CAPTURE?p.screenshot({path:'.work/lead-'+name+width+'.jpg'}):null
  const step=n=>p.evaluate(n=>{
    const b=document.querySelector('#practiceStep')
    while(n-->0)b.click()
  },n)
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:get.call(this,type,...args)
      }
    }
    const ctx=CanvasRenderingContext2D.prototype,{fillText,stroke}=ctx
    ctx.fillText=function(text,...args){
      if(/^Freeze .* · −\d+ HP$/.test(text))window.preview=text
      return fillText.call(this,text,...args)
    }
    ctx.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.pathSeen=true
      return stroke.apply(this,args)
    }
  },canvas)
  try{
    await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
    await press('#settings')
    await press('[aria-controls=optionsSkills]')
    assert.equal(await p.isChecked('[name=leadAim]'),false)
    await press('[name=leadAim]')
    await press('[name=holdSkillInfo]')
    await press('.settings .gold')
    await p.reload()
    await press('#solo')
    await press('.roster button:has-text("Wang Zhaojun")')
    await press('#practice')
    await press('.opponents [value="166"]')
    await press('.practicePicker .gold')
    await press('#training')
    await press('.practiceSpeed [aria-keyshortcuts="1"]')
    await press('[data-targets]')
    if(touch)await press('[data-motion=strafe]')
    else await p.keyboard.press('m')
    await p.waitForSelector('[data-motion=strafe][aria-pressed=true]')
    assert.match(await p.innerText('.targetPractice [role=status]'),/Lead on/)
    await capture('strafe')
    assert.ok(await p.locator('dialog[open]').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1))
    if(touch)await press('[data-formation=solo]')
    else await p.keyboard.press('5')
    await p.waitForSelector('#practiceStep:visible')
    await step(6)
    const skill=p.locator('.spell.s1')
    const {down,up}=await skillGesture(p,skill,touch)
    await down()
    await p.waitForFunction(()=>window.pathSeen&&window.preview)
    await capture('prison')
    const loss=await p.evaluate(()=>preview.match(/−(\d+) HP/)[1])
    await up()
    await step(35)
    assert.doesNotMatch(await p.innerText('#training small'),/DPS/)
    await step(1)
    await p.waitForFunction(()=>document.querySelector('#training small').textContent.includes('DPS'))
    await capture('frozen')
    await press('#training')
    await press('#damageToggle')
    await press('#actionDamage')
    const row=p.locator('#damageStats .practiceDamage tbody tr').filter({hasText:'Frigid Prison'})
    assert.equal(await row.locator('strong').innerText(),loss)
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'WebGL','strafe, lead, tick 36 and',loss,'HP OK')
  }catch(err){
    await capture('error')
    throw err
  }finally{await p.close()}
}

;(async()=>{
  const browser=await launch()
  try{
    for(const size of [[1280,720],[568,320],[320,568],[844,390],[390,844]])await check(browser,...size)
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
