const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,mode='tap'){
  const flash=mode==='flash',pair=mode==='pair'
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
  const capture=tag=>process.env.CAPTURE?p.screenshot({path:'.work/'+tag+width+'-'+mode+'.jpg'}):null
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
      if(/^(Both|Out|Return) · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
      return fillText.call(this,text,x,y,...args)
    }
  },canvas)
  await p.goto(url)
  await press('#settings')
  await press('[aria-controls=optionsSkills]')
  await press('[name=groupAim]')
  await press('[name=leadAim]')
  if(flash)await p.selectOption('[name=flashAim]','smart')
  await press('[name=holdSkillInfo]')
  await press('.settings .gold')
  await press('#solo')
  await press('.roster button:has-text("Xiao Qiao")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  await press('[data-motion=strafe]')
  await press(pair?'[data-formation=pair]':'[data-formation=solo]')
  await p.getByText(pair?'2 targets · Mid Lane':'Solo target · Mid Lane',{exact:true}).waitFor()
  await p.waitForSelector('#practiceStep:visible')
  await step(6)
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
    for(const {x,y,half} of markers){
      assert.ok(x>=half&&x<=width-half&&y>9&&y<height-9)
      assert.ok(!controls.some(b=>x-half<b.right&&x+half>b.left&&y-9<b.bottom&&y+9>b.top))
    }
  }
  await down()
  await p.waitForFunction(()=>labels.length)
  const initial=await sample()
  await capture('fan-lead-')
  assert.ok(await p.evaluate(()=>window.guide))
  assert.equal(initial.length,pair?2:1,JSON.stringify(initial))
  await checkLayout(initial)
  if(pair){
    const [a,b]=initial
    assert.ok(Math.abs(a.x-b.x)>=a.half+b.half||Math.abs(a.y-b.y)>=18)
    assert.deepEqual(initial.map(m=>m.text.split(' ')[0]).sort(),['Both','Out'])
  }
  let text=initial[0].text
  if(!pair)assert.ok(text.startsWith('Both · '),text)
  await move(42)
  assert.deepEqual(await sample(),[])
  if(flash){
    await up()
    await step(2)
    assert.deepEqual(await sample(),[])
    const blink=await skillGesture(p,p.locator('#common'),touch)
    await blink.down()
    const turned=await sample()
    await capture('fan-flash-')
    assert.equal(turned.length,1,JSON.stringify(turned))
    await checkLayout(turned)
    text=turned[0].text
    await blink.move(42)
    assert.deepEqual(await sample(),[])
    await blink.move(0)
    assert.equal((await sample())[0].text,text)
    await blink.up()
    await step(3)
  }else{
    await move(0)
    assert.equal((await sample())[0].text,text)
    await up()
    await step(5)
  }
  assert.equal((await sample())[0].text,text)
  if(!pair&&!flash){
    await step(15)
    assert.match((await sample())[0].text,/^Return · −\d+ HP$/)
    await capture('fan-return-')
    await step(40)
  }else await step(55)
  assert.deepEqual(await sample(),[])
  await press('#training')
  await press('#damageToggle')
  await press(pair?'#targetDamage':'#actionDamage')
  const row=p.locator('#damageStats .practiceDamage tbody tr')
  const amounts=await row.locator('strong').allInnerTexts()
  const expected=pair?initial.map(m=>m.text):[text]
  assert.deepEqual(amounts.map(a=>a.replace(/\D/g,'')).sort(),expected.map(t=>t.match(/−(\d+) HP/)[1]).sort())
  assert.deepEqual((await row.locator('small').allInnerTexts()).sort(),
    expected.map(t=>t.startsWith('Both')?'2 hits':'1 hit').sort())
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',mode,expected)
  await p.close()
}

;(async()=>{
  const b=await launch()
  try{
    for(const viewport of [[320,568,'pair'],[844,390,'pair'],[568,320,'pair'],[844,390],
      [320,568,'flash'],[1280,720,'flash'],[568,320],[320,568],[844,390,'flash']])
      await check(b,...viewport)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
