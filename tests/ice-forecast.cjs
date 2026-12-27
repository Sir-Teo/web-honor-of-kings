const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

// Keep both spells inside the freeze even on a slow renderer. No
// formation or aim assist is required to preview the damage bonus.
async function combo(p,press){
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#resume')
  await p.waitForSelector('#practiceStep:visible')
  const step=n=>p.evaluate(n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
  },n)
  async function cast(slot,prefix){
    const button=p.locator('.spell.s'+slot)
    await button.click({trial:true})
    const {down,up}=await skillGesture(p,button,false)
    await p.evaluate(()=>labels=[])
    await down()
    await p.waitForFunction(prefix=>labels.at(-1)?.text.startsWith(prefix),prefix)
    const loss=await p.evaluate(()=>labels.at(-1).text.match(/−(\d+) HP/)[1])
    await up()
    return loss
  }
  const prison=await cast(1,'Freeze 2.5s')
  await step(36)
  await p.waitForFunction(()=>document.querySelector('#training small').textContent.includes('DPS'))
  const ice=await cast(0,'0.3s')
  await step(9)
  await p.waitForFunction(prison=>parseInt(document.querySelector('#training small').textContent)>Number(prison),prison)
  await press('#training')
  await press('#damageToggle')
  await press('#actionDamage')
  for(const [name,loss] of [['Frigid Prison',prison],['Shattered Ice',ice]]){
    const row=p.locator('#damageStats .practiceDamage tbody tr').filter({hasText:name})
    assert.equal(await row.locator('strong').innerText(),loss,name)
    assert.equal(await row.locator('small').innerText(),'1 hit',name)
  }
  console.log('Frigid Prison',prison,'and Shattered Ice',ice,'matched practice damage')
}

async function check(browser,width,height,slot){
  const touch=width<1000,canvas=width<600||process.env.CANVAS==='1'
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(process.env.WEBGL==='1'?60000:20000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.labels=[]
    c.fillText=function(text,x,y,...args){
      if(/^(0\.\d+s|Freeze [\d.]+s|Burst( \+ 1st)?|1st hit|Pulse) · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  await p.goto(url)
  if(slot!=='combo'){
    await press('#settings')
    await press('[aria-controls=optionsSkills]')
    await press('[name=groupAim]')
    await press('[name=holdSkillInfo]')
    await press('.settings .gold')
  }
  await press('#solo')
  await press('.roster button:has-text("Wang Zhaojun")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  if(process.env.WEBGL==='1')assert.equal(await p.locator('canvas[data-layer=ground]').count(),1)
  if(slot==='combo'){
    await combo(p,press)
    assert.deepEqual(errors,[])
    return p.close()
  }
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-formation='+(slot===2?'line':'pair')+']')
  const count=slot===2?3:2
  await p.getByText(count+' targets · Mid Lane',{exact:true}).waitFor()
  const {down,up,move}=await skillGesture(p,p.locator('.spell.s'+slot),touch)
  const hint=()=>p.locator('.spell.s'+slot).getAttribute('aria-description')
  const sample=(ticks=0)=>p.evaluate(async ticks=>{
    while(ticks-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    labels=[]
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Map(labels.map(v=>[v.x+','+v.y,v])).values()]
  },ticks)
  async function checkLayout(markers){
    const controls=await p.evaluate(()=>[...document.querySelectorAll('#portraits button,#combat button,#stick,#mini')]
      .map(el=>el.getBoundingClientRect().toJSON()).filter(b=>b.width))
    for(const [i,{x,y,half}] of markers.entries()){
      assert.ok(x>=half&&x<=width-half&&y>9&&y<height-9)
      assert.ok(!controls.some(b=>x-half<b.right&&x+half>b.left&&y-9<b.bottom&&y+9>b.top))
      for(const other of markers.slice(0,i))assert.ok(Math.abs(x-other.x)>=half+other.half||Math.abs(y-other.y)>=18)
    }
  }
  await down()
  await p.waitForFunction(()=>labels.length)
  const initial=await sample()
  const title=['Ice','Prison','Storm'][slot]
  const timer=['Ice 0.3s','Prison 1.2s','Burst 0.20s · Storm 0.7s'][slot]
  const description=await hint()
  assert.ok(description.includes(timer),description)
  for(const mark of initial)assert.ok(description.includes(mark.text),description)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/ice-aim-'+width+'-'+slot+'.png'})
  assert.equal(initial.length,count,JSON.stringify(initial))
  await checkLayout(initial)
  const names=initial.map(m=>m.text.split(' · ')[0])
  const label=['0.3s','Freeze 2.5s'][slot]
  assert.deepEqual(names,slot===2?['1st hit','1st hit','Burst + 1st']:[label,label])
  await move(-70)
  const drag=await sample()
  if(slot===2)assert.ok(drag.some(m=>m.text.startsWith('Burst · ')),JSON.stringify(drag))
  else assert.deepEqual(drag,[])
  await move(0)
  const restored=await sample()
  if(process.env.CAPTURE)await p.screenshot({path:'.work/ice-restored-'+width+'.jpg'})
  assert.deepEqual(restored.map(m=>m.text),initial.map(m=>m.text))
  await checkLayout(restored)
  await up()
  await p.waitForSelector('.spell.s'+slot+'.cool')
  const draw=await sample(1)
  assert.deepEqual(draw.map(m=>m.text),initial.map(m=>m.text))
  const release=[9,9,6][slot],impact=[9,36,21][slot]
  if(slot){
    const pending=await sample(release-1)
    assert.equal(pending.length,count)
    const current=await hint()
    assert.ok(current.includes(slot===1?'Prison 0.9s':'Storm 0.5s'),current)
    if(slot===2)assert.ok(pending.every(m=>m.text.startsWith('1st hit')))
    await sample(impact-release-1)
  }else await sample(impact-2)
  const last=await hint()
  assert.ok(last.includes(title+' 0.03s'),last)
  if(!slot)assert.ok((await sample()).every(m=>m.text.startsWith('0.03s')))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/ice-last-'+width+'-'+slot+'.png'})
  if(slot===2){
    const pulses=await sample(1)
    assert.equal(pulses.length,count)
    assert.ok(pulses.every(m=>m.text.startsWith('Pulse · ')))
    await checkLayout(pulses)
    assert.ok((await hint()).includes('Storm 0.5s · Up to 9 left'))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/winter-next-'+width+'.png'})
    const final=await sample(134)
    assert.equal(final.length,count)
    assert.ok((await hint()).includes('Storm 0.03s · Last pulse'))
    await checkLayout(final)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/winter-final-'+width+'.png'})
  }
  assert.deepEqual(await sample(1),[])
  assert.ok(!(await hint())?.includes(title+' 0.'))
  if(slot!==2){
    await p.waitForFunction(()=>document.querySelector('#training small').textContent.includes('DPS'))
    await press('#training')
    await press('#damageToggle')
    await press('#targetDamage')
    for(const [n,name] of ['Arthur','Hou Yi'].entries()){
      const row=p.locator('#damageStats .practiceDamage tbody tr').filter({hasText:name})
      const loss=initial.slice().sort((a,b)=>a.x-b.x)[n].text.match(/−(\d+) HP/)[1]
      assert.equal(await row.locator('strong').innerText(),loss,name)
      assert.equal(await row.locator('small').innerText(),'1 hit',name)
    }
  }
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',initial.map(m=>m.text).join(', '),count,'targets')
  await p.close()
}

;(async()=>{
  const b=await launch()
  try{
    const screens=process.env.WEBGL==='1'?[[844,390,1],[844,390,2]]:
      [[390,844,1],[320,568,2],[844,390,0],[568,320,1],[1280,720,2],[1280,720,'combo']]
    for(const screen of screens)await check(b,...screen)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
