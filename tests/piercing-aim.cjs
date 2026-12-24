const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,oak,moving=false,flash=false){
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const step=n=>p.evaluate(n=>{
    const button=document.querySelector('#practiceStep')
    while(n-->0)button.click()
  },n)
  const capture=tag=>process.env.CAPTURE?p.screenshot({path:'.work/'+tag+width+'-'+Number(oak)+'.jpg'}):null
  await p.addInitScript(canvas=>{
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(key,...args){
        return key.startsWith('webgl')?null:get.call(this,key,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    const stroke=c.stroke
    c.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.guide=true
      return stroke.apply(this,args)
    }
    window.labels=[]
    c.fillText=function(text,x,y,...args){
      if(/^([\d.]+s|\d+%) · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  if(moving)await press('[name=leadAim]')
  if(flash)await p.selectOption('[name=flashAim]','smart')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("'+(oak?'Consort Yu':'Daji')+'")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  if(moving)await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  if(moving)await press('[data-motion=strafe]')
  await press('[data-formation='+(moving?'triangle':oak?'line':'pair')+']')
  const count=moving?(oak?2:3):(oak?3:2)
  await p.getByText((moving?3:count)+' targets · Mid Lane',{exact:true}).waitFor()
  if(moving){
    await p.waitForSelector('#practiceStep:visible')
    await step(6)
  }
  const {down,up,move}=await skillGesture(p,p.locator('.spell.s0'),touch)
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
  let initial=await sample()
  await capture(moving?'pierce-moving-':'pierce-')
  if(moving)assert.ok(await p.evaluate(()=>window.guide))
  assert.equal(initial.length,count,JSON.stringify(initial))
  await checkLayout(initial)
  if(oak)assert.deepEqual(initial.map(m=>m.text.split(' ')[0]),['100%','85%','70%'].slice(0,count))
  else if(!moving)assert.ok(initial.every(m=>m.text.startsWith('0.57s')))
  else assert.ok(new Set(initial.map(m=>m.text.split(' ')[0])).size>=2)
  await move(42)
  assert.deepEqual(await sample(),[])
  if(flash){
    // Release across the lane, then tap Smart Flash during the draw.
    await up()
    await step(2)
    assert.deepEqual(await sample(),[])
    const blink=await skillGesture(p,p.locator('#common'),touch)
    await blink.down()
    initial=await sample()
    await capture('pierce-flash-')
    assert.equal(initial.length,count,JSON.stringify(initial))
    await checkLayout(initial)
    if(oak)assert.deepEqual(initial.map(m=>m.text.split(' ')[0]),['100%','85%'])
    else assert.ok(initial.some(m=>m.text.startsWith('0.30s')),JSON.stringify(initial))
    await blink.move(42)
    assert.deepEqual(await sample(),[])
    await blink.move(0)
    assert.deepEqual((await sample()).map(m=>m.text),initial.map(m=>m.text))
    await blink.up()
  }else{
    await move(0)
    const restored=await sample()
    if(!moving&&process.env.CAPTURE)await p.screenshot({path:'.work/restore-'+width+'.jpg'})
    assert.equal(restored.length,count,JSON.stringify(restored))
    await checkLayout(restored)
    await up()
  }
  if(moving){
    await step(5)
    await capture(flash?'pierce-turned-':'pierce-draw-')
    assert.equal((await sample()).length,count)
    await step(34)
  }
  await p.waitForSelector('.spell.s0.cool')
  await p.waitForFunction(async()=>{
    labels=[]
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return !labels.length
  })
  if(!moving)await p.waitForFunction(()=>Number(document.querySelector('#score time').textContent.split(':').at(-1))>=3)
  await press('#training')
  await press('#damageToggle')
  await press('#targetDamage')
  if(moving){
    const actual=await p.locator('#damageStats .practiceDamage tbody tr strong').allInnerTexts()
    assert.deepEqual(actual.sort(),initial.map(m=>m.text.match(/−(\d+) HP/)[1]).sort())
  }else for(const [n,name] of ['Arthur','Hou Yi','Angela'].slice(0,count).entries()){
    const row=p.locator('#damageStats .practiceDamage tbody tr').filter({hasText:name})
    const loss=initial[n].text.match(/−(\d+) HP/)[1]
    assert.equal(await row.locator('strong').innerText(),loss,name)
    assert.equal(await row.locator('small').innerText(),'1 hit',name)
  }
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',flash?'Flash':'tap',initial.map(m=>m.text).join(', '),count,'targets hit')
  await p.close()
}

module.exports=check
if(require.main===module)(async()=>{
  const b=await launch()
  try{
    for(const scenario of [[1280,720,true],[390,844,false],[320,568,true],[844,390,false],[568,320,true]])await check(b,...scenario)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
