const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,group=false){
  const slot=1,formation=group?'triangle':'solo'
  const touch=width<1000,canvas=width<600
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(14000)
  p.on('pageerror',e=>{if(!errors.length)console.error(e.stack);errors.push(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const step=n=>p.evaluate(n=>{
    const button=document.querySelector('#practiceStep')
    while(n-->0)button.click()
  },n)
  const capture=tag=>process.env.CAPTURE?p.screenshot({path:'.work/'+tag+width+'-'+slot+'-'+formation+'.jpg'}):null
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
      if(/^([1-6](?:·[1-6])?) · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  await press('[name=leadAim]')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("Cai Yan")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-motion=strafe]')
  await press('[data-formation='+formation+']')
  await p.getByText(group?'3 targets · Mid Lane':'Solo target · Mid Lane',{exact:true}).waitFor()
  await p.waitForSelector('#practiceStep:visible')
  await step(6)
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
    for(const {x,y,half} of markers){
      assert.ok(x>=half&&x<=width-half&&y>9&&y<height-9)
      assert.ok(!controls.some(b=>x-half<b.right&&x+half>b.left&&y-9<b.bottom&&y+9>b.top))
    }
  }
  await down()
  await p.waitForFunction(()=>labels.length)
  const initial=await sample()
  await capture('note-lead-')
  assert.ok(await p.evaluate(()=>window.guide))
  const values=markers=>markers.map(m=>m.text).sort()
  assert.equal(initial.length,group?3:1,JSON.stringify(initial))
  await checkLayout(initial)
  for(const [i,m] of initial.entries()){
    for(const b of initial.slice(i+1))
      assert.ok(Math.abs(m.x-b.x)>=m.half+b.half||Math.abs(m.y-b.y)>=18,JSON.stringify(initial))
  }
  if(!group){
    await move(42)
    assert.deepEqual(await sample(),[])
    await move(0)
    assert.deepEqual(values(await sample()),values(initial))
  }
  await up()
  await step(3)
  assert.deepEqual(values(await sample()),values(initial))
  await step(5)
  await capture('note-flight-')
  assert.deepEqual(values(await sample()),values(initial))
  if(group){
    await step(7)
    const pending=await sample()
    await capture('note-bounce-')
    assert.ok(pending.some(m=>m.text.startsWith('2')))
    assert.ok(pending.every(m=>!m.text.startsWith('1')))
  }else{
    await step(12)
    assert.deepEqual(await sample(),[])
    await press('#training')
    await press('#damageToggle')
    await press('#actionDamage')
    const row=p.locator('#damageStats .practiceDamage tbody tr')
    const amounts=await row.locator('strong').allInnerTexts()
    assert.equal(Number(amounts[0].replace(/\D/g,'')),Number(initial[0].text.match(/−(\d+) HP/)[1]))
  }
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',formation,values(initial))
  await p.close()
}
;(async()=>{
  const b=await launch()
  try{
    for(const viewport of [[844,390],[320,568,true],[1280,720],[568,320,true],
      [320,568],[844,390,true],[1280,720,true]])
      await check(b,...viewport)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
