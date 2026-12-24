const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

// Default settings with no formation or aim assist. Wait until the skill
// accepts input before measuring its position during the loading transition.
async function combo(p,press){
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
  await p.waitForFunction(()=>document.querySelector('#training small').textContent.includes('DPS'))
  const ice=await cast(0,'0.3s')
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
  p.setDefaultTimeout(14000)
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
      if(/^(0\.3s|Freeze [\d.]+s|Burst( \+ 1st)?|1st hit) · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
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
  if(slot==='combo'){
    await combo(p,press)
    assert.deepEqual(errors,[])
    return p.close()
  }
  await press('#training')
  await press('[data-targets]')
  await press('[data-formation='+(slot===2?'line':'pair')+']')
  const count=slot===2?3:2
  await p.getByText(count+' targets · Mid Lane',{exact:true}).waitFor()
  const {down,up,move}=await skillGesture(p,p.locator('.spell.s'+slot),touch)
  const sample=()=>p.evaluate(async()=>{
    await new Promise(requestAnimationFrame)
    labels=[]
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Map(labels.map(v=>[v.x+','+v.y,v])).values()]
  })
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
  if(process.env.CAPTURE)await p.screenshot({path:'.work/ice-aim-'+width+'-'+slot+'.jpg'})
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
  assert.deepEqual(await sample(),[])
  if(slot!==2){
    await p.waitForFunction(()=>Number(document.querySelector('#score time').textContent.split(':').at(-1))>=3)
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
    for(const scenario of [[1280,720,'combo'],[1280,720,2],[390,844,1],[320,568,2],[844,390,0],[568,320,1]])await check(b,...scenario)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
