// Play a real Practice drill with the public Step control so this check
// also runs against the bundled build.
const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const combo=process.env.CHARGE==='combo'
const charge=combo||process.env.CHARGE==='1'
const whirl=process.env.WHIRL==='1'
const advance=process.env.ADVANCE==='1'
const webgl=process.env.WEBGL==='1'

async function run(browser,width,height,line){
  const touch=width<1000
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(45000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  const press=s=>touch?p.tap(s):p.click(s)
  const step=n=>p.evaluate(n=>{
    const button=document.querySelector('#practiceStep')
    while(n-->0)button.click()
  },n)
  await p.addInitScript(()=>{
    localStorage.setItem('hok.preferences',JSON.stringify({leadAim:true,holdSkillInfo:false,autoAttack:false,followSkills:true}))
    const ctx=CanvasRenderingContext2D.prototype,{fillText,strokeRect,stroke}=ctx
    ctx.stroke=function(...args){
      if(this.strokeStyle==='#9ffff7'&&this.getLineDash().join()==='1,5')window.lead=true
      return stroke.apply(this,args)
    }
    ctx.strokeRect=function(...args){
      if(this.strokeStyle==='#87efff'&&!this.getLineDash().length)window.slash=true
      if(this.strokeStyle==='#ffda72'&&this.getLineDash().length)window.launch=true
      return strokeRect.apply(this,args)
    }
    ctx.fillText=function(text,...args){
      if(/^Whirl \+ Strike · /.test(text))window.comboLabel=text
      if(/^(Flash · )?(Whirl|Strike) · /.test(text))(window.timers??={})[text]=true
      if(/^((2 hits|Launch|Slash) · )?−[0-9]+ HP$/.test(text))(window.labels??={})[text]=true
      return fillText.call(this,text,...args)
    }
  })
  await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
  await press('#solo')
  await press(whirl||charge?'.roster button:has-text("Arthur")':advance?'.roster button:has-text("Wukong")':'.roster button:has-text("Kaizer")')
  await press('#practice')
  await press('.opponents [value="167"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  const runner=charge&&!combo&&(width===390||webgl)
  async function place(moving=runner){
    await press('[data-targets]')
    if(runner)await press(moving?'[data-motion=strafe]':'[data-motion=still]')
    await press(line?'[data-formation=line]':'[data-formation=solo]')
    await p.getByText(line?'3 targets · Mid Lane':'Solo target · Mid Lane',{exact:true}).waitFor()
    await p.waitForSelector('#practiceStep:visible')
  }
  await place()
  // The report totals damage before regeneration. Start a fresh drill
  // after the pulse if loading took us close to a five-second boundary.
  await p.waitForFunction(()=>document.querySelector('#practiceStep small').textContent.endsWith('s'))
  const phase=Math.round(30*parseFloat(await p.textContent('#practiceStep small')))%150
  if(phase>=90){
    await step(150-phase)
    await press('#training')
    await place()
  }
  await step(6)
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))

  const skill=p.locator(charge?'.spell.s0':'.spell.s1')
  const {down,move,up}=await skillGesture(p,skill,touch)
  const caption=p.locator('#status span')
  await down()
  if(whirl||charge){
    const capture=async name=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(charge?'charge':'whirl')+'-'+name+'-'+width+'.png'})
    }
    const settle=()=>p.evaluate(async()=>{
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return document.querySelector('#status span').textContent
    })
    if(charge){
      const attack=p.locator('#attack')
      assert.equal(await settle(),'No dash · Attack within 3s')
      await move(-32,20)
      assert.equal(await settle(),'No dash · Attack within 3s')
      assert.match(await skill.getAttribute('aria-description'),/No dash · Wukong in range/)
      if(combo){
        await up()
        await press('.spell.s1')
        await step(4)
        await settle()
        const forecast=await p.evaluate(()=>window.comboLabel)
        assert.match(forecast,/^Whirl \+ Strike · −[0-9]+ HP$/)
        assert.ok((await attack.getAttribute('aria-description')).includes(forecast))
        const damage=Number(forecast.match(/−([0-9]+)/)[1])
        await capture('combo')
        await press('#attack')
        await step(4)
        await settle()
        const strike=await attack.getAttribute('aria-description')
        const whirl=await p.locator('.spell.s1').getAttribute('aria-description')
        assert.ok(strike.includes(forecast))
        assert.match(strike,/Strike · 0\.20s/)
        assert.match(whirl,/Wukong · Whirl · 0\.13s/)
        assert.ok(await p.evaluate(()=>window.timers?.['Whirl · 0.13s']&&window.timers?.['Strike · 0.20s']))
        await capture('both')
        await step(4)
        await settle()
        const left=await attack.getAttribute('aria-description')
        assert.ok(left.includes('Strike · 0.07s')&&!left.includes('Whirl + Strike'))
        assert.ok(Number(left.match(/−([0-9]+)/)[1])<damage)
        await capture('remaining')
        await step(2)
        await settle()
        assert.doesNotMatch((await attack.getAttribute('aria-description'))||'',/Charged strike/)
        await press('#training')
        await press('#damageToggle')
        const report=p.locator('#damageStats .practiceDamage tbody tr')
        const total=Number((await report.first().locator('td').first().innerText()).replace(/\D/g,''))
        assert.ok(Math.abs(damage-total)<=1,damage+' vs '+total)
        assert.equal(await report.nth(3).locator('td').first().innerText(),'2')
        console.log(width,height,webgl?'WebGL':'Canvas',forecast,'actual',total)
        assert.deepEqual(errors,[])
        await p.close()
        return
      }
      await capture('hold')
      await up()
      await step(4)
      await settle()
      assert.match(await attack.getAttribute('aria-description'),/Charged strike · Wukong · 0\.3s windup/)
      assert.match(await attack.getAttribute('aria-description'),/Silence on hit/)
      assert.ok(await p.evaluate(()=>window.timers?.['Strike · 0.3s']))
      if(runner)assert.ok(await p.evaluate(()=>window.lead))
      await capture('strike')
      await press('#attack')
      await step(4)
      await settle()
      assert.match(await attack.getAttribute('aria-description'),/Wukong · Strike · 0\.20s/)
      assert.ok(await p.evaluate(()=>window.timers?.['Strike · 0.20s']))
      await capture('windup')
      await step(6)
      await settle()
      assert.doesNotMatch((await attack.getAttribute('aria-description'))||'',/Charged strike/)
      await capture('hit')
      await step(42)
      await press('#training')
      await place(false)
      await step(6)
      if(touch){
        const walk=await skillGesture(p,p.locator('#stick'),true)
        await walk.down()
        await walk.move(-34,34)
        await step(18)
        await walk.up()
      }else{
        await p.keyboard.down('a')
        await p.keyboard.down('s')
        await step(18)
        await p.keyboard.up('a')
        await p.keyboard.up('s')
      }
      await step(2)
      const far=await skillGesture(p,skill,touch)
      await far.down()
      assert.equal(await settle(),'Tap to prime · Drag to dash')
      await far.move(40,-40)
      assert.equal(await settle(),'Dash · Attack within 3s')
      await capture('dash')
      await far.up()
      await step(6)
      await settle()
      assert.match(await attack.getAttribute('aria-description'),/Charged strike · Wukong/)
      await capture('land')
      console.log(width,height,webgl?'WebGL':'Canvas','Valiant Charge · prime, strike and dash')
      assert.deepEqual(errors,[])
      await p.close()
      return
    }
    assert.equal(await settle(),'First hit · 1 target')
    const first=await skill.getAttribute('aria-description')
    assert.match(first,/Wukong · −[0-9]+ HP/)
    const damage=Number(first.match(/−([0-9]+) HP/)[1])
    assert.deepEqual(await p.evaluate(()=>Object.keys(window.labels)),['−'+damage+' HP'])
    await capture('aim')
    await up()
    await step(1)
    await settle()
    assert.match(await skill.getAttribute('aria-description'),/Wukong · Whirl · 0\.9s/)
    await capture('next')
    const common=p.locator('#common'),flash=await skillGesture(p,common,touch)
    await flash.down()
    await flash.move(-40,40)
    await settle()
    assert.match(await common.getAttribute('aria-description'),/No visible hero in Whirl after Flash/)
    await flash.move(40,-40)
    await settle()
    const after=await common.getAttribute('aria-description')
    assert.match(after,/Wukong · Flash · Whirl · 0\.9s/)
    assert.match(after,/Flash · Whirl · 0\.07s/)
    assert.ok(await p.evaluate(()=>window.timers['Flash · Whirl · 0.07s']&&window.timers['Flash · Whirl · 0.9s']))
    await capture('blink')
    await flash.up()
    await step(2)
    await settle()
    assert.doesNotMatch((await common.getAttribute('aria-description'))||'',/Whirl/)
    assert.match(await skill.getAttribute('aria-description'),/Wukong · Whirl · 0\.8s.*Whirl · 0\.9s/)
    assert.ok(await p.evaluate(()=>window.timers['Whirl · 0.8s']&&window.timers['Whirl · 0.9s']))
    await capture('land')
    await press('#training')
    await press('#damageToggle')
    const report=p.locator('#damageStats .practiceDamage tbody tr')
    assert.equal(await report.nth(3).locator('td').first().innerText(),'2')
    console.log(width,height,webgl?'WebGL':'Canvas',first,after)
    assert.deepEqual(errors,[])
    await p.close()
    return
  }
  const text=advance?(line?'Vault in 0.13s':'Vault in 0.3s'):
    line?'2 hits · Launch in 0.5s · +1 hero':'Launch in 0.5s'
  await p.waitForFunction(text=>document.querySelector('#status span').textContent===text,text)
  const description=await skill.getAttribute('aria-description')
  const {labels,slash,launch}=await p.evaluate(()=>({labels:Object.keys(window.labels||{}),slash:window.slash,launch:window.launch}))
  assert.ok(slash&&(advance||launch))
  assert.ok(description.includes(text))
  if(advance)assert.deepEqual(labels,['−322 HP'])
  else assert.deepEqual(labels.sort(),line?['2 hits · −338 HP','Launch · −137 HP']:['Launch · −203 HP'])
  for(const label of labels)assert.ok(description.includes(label))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(advance?'advance':'tempest')+'-aim-'+width+'.png'})
  await move(-32,-18)
  await p.waitForFunction(label=>document.querySelector('#status span').textContent===label,advance?'Dash only':'No slash target')
  await move(0)
  await p.waitForFunction(text=>document.querySelector('#status span').textContent===text,text)
  await up()
  await step(23)
  await p.waitForSelector('.spell.s1.cool')
  assert.ok(!(await skill.getAttribute('aria-description'))?.includes(advance?'Vault in':'Launch in'))
  assert.ok(!(await caption.textContent()).includes(advance?'Vault in':'Launch in'))
  const damage=labels.reduce((sum,label)=>sum+Number(label.match(/−(\d+)/)[1]),0)
  await press('#training')
  await press('#damageToggle')
  const report=p.locator('#damageStats .practiceDamage tbody tr')
  const total=Number((await report.first().locator('td').first().innerText()).replace(/\D/g,''))
  assert.ok(Math.abs(damage-total)<=1,damage+' vs '+total)
  assert.equal(await report.nth(3).locator('td').first().innerText(),line&&!advance?'3':'1')
  console.log(width,height,webgl?'WebGL':'Canvas',text,'damage',total)
  assert.deepEqual(errors,[])
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const layouts=webgl?[[844,390,!charge]]:[[320,568,whirl],[1280,720,!charge],[390,844,!charge]]
    for(const args of layouts)await run(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
