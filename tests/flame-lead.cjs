const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,slot,flash=false,runner=false){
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
  const capture=tag=>process.env.CAPTURE?p.screenshot({path:'.work/'+tag+width+'-'+slot+'.jpg'}):null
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
      if(/^(Stun · )?\d+ hits? · −\d+ HP$/.test(text))labels.push({text,x,y,half:Math.ceil(this.measureText(text).width/2)+5})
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
  await press('.roster button:has-text("Angela")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('[data-targets]')
  if(slot!==2||runner)await press('[data-motion=strafe]')
  await press('[data-formation=solo]')
  await p.getByText('Solo target · Mid Lane',{exact:true}).waitFor()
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
  await capture(runner?'beam-lead-':slot===2?'beam-aim-':'flame-lead-')
  if(slot!==2)assert.ok(await p.evaluate(()=>window.guide))
  assert.equal(initial.length,1,JSON.stringify(initial))
  await checkLayout(initial)
  let text=initial[0].text
  if(runner){
    assert.match(text,/^1 hit · /)
    await up()
    await step(9)
    assert.deepEqual(await sample(),[])
  }else if(slot===2){
    assert.match(text,/^12 hits · /)
    await move(42)
    assert.deepEqual(await sample(),[])
    await move(0)
    assert.equal((await sample())[0]?.text,text)
    await up()
    await step(9)
    const active=await sample()
    await checkLayout(active)
    assert.equal(active.length,1,JSON.stringify(active))
    assert.match(active[0].text,/^11 hits · /)
    await capture('beam-live-')
    await step(8)
    assert.match((await sample())[0]?.text,/^10 hits · /)
    if(width===390){
      await press('.spell.s2')
      await step(1)
      assert.deepEqual(await sample(),[])
      assert.deepEqual(errors,[])
      console.log(width,height,'Beam preview cleared on Stop')
      await p.close()
      return
    }
    await step(74)
    assert.match((await sample())[0]?.text,/^1 hit · /)
    await step(1)
    assert.deepEqual(await sample(),[])
  }else{
    assert.ok(text.startsWith(slot?'Stun · 4 hits · ':'5 hits · '),text)
    await move(42)
    assert.deepEqual(await sample(),[])
    if(flash){
      // Fire across the lane, then turn with Smart Flash while the shots
      // are still in the book. A manual Flash drag overrides that turn.
      await up()
      await step(2)
      assert.deepEqual(await sample(),[])
      const blink=await skillGesture(p,p.locator('#common'),touch)
      await blink.down()
      const turned=await sample()
      await capture('flame-flash-')
      assert.equal(turned.length,1,JSON.stringify(turned))
      await checkLayout(turned)
      text=turned[0].text
      assert.ok(slot?text.startsWith('Stun · 4 hits'):/^[1-5] hits? · /.test(text),text)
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
    await capture(flash?'flame-turned-':'flame-windup-')
    assert.equal((await sample())[0].text,text)
    await step(1)
    assert.deepEqual(await sample(),[])
    await step(slot?102:29)
    assert.deepEqual(await sample(),[])
  }
  await press('#training')
  await press('#damageToggle')
  await press('#actionDamage')
  const row=p.locator('#damageStats .practiceDamage tbody tr')
  assert.equal((await row.locator('strong').innerText()).replaceAll(',',''),text.match(/−(\d+) HP/)[1])
  assert.equal(await row.locator('small').innerText(),text.match(/\d+ hits?/)[0])
  assert.deepEqual(errors,[])
  console.log(width,height,canvas?'Canvas':'3D',flash?'Flash':'tap',text)
  await p.close()
}

;(async()=>{
  const b=await launch()
  try{
    const beam=[[320,568,2,false,true],[844,390,2,false,true],[320,568,2],[390,844,2],[844,390,2],[1280,720,2]]
    for(const viewport of process.env.BEAM?beam:[[1280,720,0,true],[320,568,1,true],[568,320,0,true],[844,390,1,true],
      [1280,720,0],[1280,720,1],[320,568,1],[390,844,0],[568,320,0],[844,390,1],...beam])
      await check(b,...viewport)
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
