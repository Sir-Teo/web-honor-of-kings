const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,slot,group=false){
  const formation=group?'triangle':'solo'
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
      if(/^(Hit \+ blast|Silence|Hit) · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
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
  await press('.roster button:has-text("Sun Bin")')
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
  await capture('time-lead-')
  assert.ok(await p.evaluate(()=>window.guide))
  const count=slot&&group?3:1
  assert.equal(initial.length,count,JSON.stringify(initial))
  await checkLayout(initial)
  const values=markers=>markers.map(m=>m.text).sort()
  for(const [i,m] of initial.entries()){
    assert.ok(m.text.startsWith(slot?'Silence · ':'Hit + blast · '),m.text)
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
  await step(7)
  assert.deepEqual(values(await sample()),values(initial))
  await step(2)
  await capture('time-flight-')
  assert.deepEqual(values(await sample()),values(initial))
  await step(13)
  assert.deepEqual(await sample(),[])
  if(!slot)await step(92)
  await press('#training')
  await press('#damageToggle')
  await press(count>1?'#targetDamage':'#actionDamage')
  const row=p.locator('#damageStats .practiceDamage tbody tr')
  const amounts=await row.locator('strong').allInnerTexts()
  const predicted=initial.map(m=>Number(m.text.match(/−(\d+) HP/)[1])).sort()
  const actual=amounts.map(n=>Number(n.replace(/\D/g,''))).sort()
  assert.deepEqual(actual,predicted)
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',formation,values(initial))
  await p.close()
}
;(async()=>{
  const b=await launch()
  try{
    for(const viewport of [[844,390,0],[320,568,2,true],[1280,720,2],[568,320,0,true],
      [320,568,0],[568,320,2,true],[844,390,2,true],[1280,720,0,true]])
      await check(b,...viewport)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
