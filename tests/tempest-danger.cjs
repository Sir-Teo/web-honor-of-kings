const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const whirl=process.env.WHIRL==='1'
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,warrior=false){
  const touch=width<1000,crossing=(whirl||warrior)&&width===568,flash=touch&&width!==320&&!crossing
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(webgl=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    if(!webgl){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
    c.fillText=function(label,...args){
      if(/^(Here · |Whirl|In Whirl|Clears Whirl|Armor blast · |Armor burn · |In blast|Clears blast|In burn|Clears burn|Blade Tempest · |Tempest launch · |In Tempest|Clears Tempest|In Blade Tempest|Clears Blade)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  },webgl)
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(whirl?'whirl-':warrior?'warrior-':'tempest-')+name+'-'+width+'.png'})
  }
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(flash?'Arthur':whirl&&!touch?'Consort Yu':'Wukong')+'")')
  await press('#practice')
  await press(whirl?'.opponents [value="166"]':'.opponents [value="193"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+(warrior?2:1)+'"]')
  const note=()=>p.innerText('.castNotes small')
  if(whirl){
    assert.match(await note(),/Whirl range 3\.5 · Move 2\.2 units closer.*First hit within 0\.1s/)
    await capture('menu')
  }else if(warrior){
    assert.match(await note(),/Blast after 1s within 5 units. Move 0\.7 units closer. Burns every 0\.5s within 3 units./)
    await capture('menu')
  }else{
    assert.match(await note(),/Launch 0\.50s after cast/)
    await capture('menu')
    await press('.castOptions [aria-keyshortcuts=A]')
    assert.match(await note(),/Launch 0\.50s after cast.*one basic attack.*7 reach/)
    await press('.castOptions [aria-keyshortcuts=A]')
  }
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const guard=()=>p.locator('.spell.s0').getAttribute('aria-description')
  if(crossing){
    // Wait outside both rings, then approach at an angle.
    assert.deepEqual(await step(warrior?39:30),[])
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(30,-40)
    const entry=await step(0)
    const name=warrior?'Armor blast':'Whirl ×2'
    assert.ok(entry.includes(name+' · Entering · 0.7s')&&!entry.includes('exit'),entry)
    await capture('entry')
    assert.ok((await step(20)).includes(name+' · 0.03s'))
    // The armor blast lands outside the smaller burn ring.
    const visit=await step(1)
    assert.ok(visit.includes(warrior?'Armor burn · Entering · 0.5s':'Whirl · 0.9s'),visit)
    if(warrior)assert.ok(!visit.includes('exit')&&!(await guard()).includes('Block'))
    await capture('visit')
    // A reversal before another step clears the predicted repeat.
    await walk.move(-30,40)
    assert.deepEqual(await step(0),[])
    await walk.up()
    assert.deepEqual(errors,[])
    console.log(width,height,'Canvas',name,'crossing')
    await p.close()
    return
  }
  if(warrior||whirl){
    // Use the stick or keyboard to move inside both radii during the countdown.
    if(touch){
      const walk=await skillGesture(p,p.locator('#stick'),touch)
      await walk.down()
      await walk.move(34,-34)
      await step(25)
      await walk.up()
    }else{
      await p.keyboard.down('w')
      await p.keyboard.down('d')
      await step(25)
      await p.keyboard.up('d')
      await p.keyboard.up('w')
    }
    assert.deepEqual(await step(4),[])
    if(whirl){
      const start=await step(1)
      assert.ok(start.includes('Whirl ×5 · 0.9s')&&start.includes('exit'),start)
      await capture('start')
      if(flash){
        const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
        await down()
        await move(40,-40)
        const toward=await step(0)
        assert.ok(toward.includes('Here · Whirl ×5 · 0.9s')&&toward.includes('In Whirl · 0.9s'),toward)
        await capture('unsafe')
        await move(-40,40)
        const away=await step(0)
        assert.ok(away.includes('Clears Whirl'),away)
        await capture('clear')
        await up()
        assert.deepEqual(await step(28),[])
      }else{
        const skill=touch?'.spell.s0':'.spell.s1'
        const hint=()=>p.locator(skill).getAttribute('aria-description')
        assert.match(await hint(),touch?/Block Whirling Strike in 0\.9s/:/Guard physical hit in 0\.9s/)
        assert.ok((await step(25)).includes('Whirl ×5 · 0.07s'))
        await press(skill)
        const guarded=await step(2)
        assert.ok(guarded.includes(touch?'Whirl ×4 · 0.9s':'Whirl ×2 · 2.7s'),guarded)
        assert.doesNotMatch(await hint(),/Block Whirling Strike|Guard physical hit/)
        await capture('guard')
      }
      assert.deepEqual(errors,[])
      console.log(width,height,webgl?'WebGL':'Canvas','Whirl',flash?'Flash':touch?'Shroud':'Winds')
      await p.close()
      return
    }
    const blast=await step(1)
    assert.ok(blast.includes('Armor blast · 1.0s')&&blast.includes('exit'),blast)
    await capture('blast')
    if(flash){
      const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
      await down()
      await move(40,-40)
      const toward=await step(0)
      assert.ok(toward.includes('Here · Armor blast · 1.0s')&&toward.includes('In blast · 1.0s'),toward)
      await capture('unsafe')
      await move(-40,40)
      const away=await step(0)
      assert.ok(away.includes('Clears blast'),away)
      await capture('clear')
      await up()
      assert.deepEqual(await step(1),[])
      assert.deepEqual(await step(45),[])
    }else{
      assert.deepEqual(await step(29),['Armor blast · 0.03s'])
      assert.ok(!(await guard()).includes('Block'))
      const burn=await step(1)
      assert.ok(burn.includes('Armor burn · 0.5s')&&burn.includes('exit'),burn)
      await capture('burn')
      assert.ok(!(await guard()).includes('Block'))
      assert.ok((await step(14)).includes('Armor burn · 0.03s'))
      assert.ok((await step(1)).includes('Armor burn · 0.5s'))
    }
    assert.deepEqual(errors,[])
    console.log(width,height,webgl?'WebGL':'Canvas',flash?'Armor Flash':'Blast and burn')
    await p.close()
    return
  }
  if(!touch){
    await p.keyboard.down('w')
    await p.keyboard.down('d')
    await step(20)
    await p.keyboard.up('d')
    await p.keyboard.up('w')
  }
  assert.deepEqual(await step(touch?29:9),[])
  const start=await step(1)
  assert.deepEqual(start,touch?['exit','Tempest launch · 0.5s']:['exit','Blade Tempest · 0.20s','Tempest launch · 0.5s'])
  if(!flash)assert.ok((await guard()).includes(touch?'Block Blade Tempest launch in 0.5s':'Block Blade Tempest in 0.20s'))
  await capture('start')
  if(width===320){
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    assert.ok(!(await guard()).includes('Block'))
    assert.deepEqual(await step(15),[])
    assert.ok(!(await guard()).includes('Stunned'))
  }else if(touch){
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,-40)
    const toward=await step(0)
    assert.ok(toward.includes('Here · Tempest launch · 0.5s'))
    assert.ok(toward.includes('In Blade Tempest · 0.20s'))
    await capture('unsafe')
    await move(40,40)
    assert.ok((await step(0)).includes('Clears Tempest launch'))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(20),[])
  }else{
    assert.deepEqual(await step(6),['Tempest launch · 0.3s'])
    assert.match(await guard(),/Block Blade Tempest launch in 0\.3s/)
    await capture('second')
    assert.deepEqual(await step(8),['Tempest launch · 0.03s'])
    assert.deepEqual(await step(1),[])
    assert.match(await guard(),/Stunned/)
  }
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',flash?'Flash':touch?'Shroud':'Two slashes')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390]]:[[320,568],[1280,720],[390,844]]
    for(const warrior of whirl?[false]:process.env.WARRIOR?[true]:[false,true]){
      if((whirl||warrior)&&!webgl)await check(browser,568,320,warrior)
      for(const args of screens)await check(browser,...args,warrior)
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
