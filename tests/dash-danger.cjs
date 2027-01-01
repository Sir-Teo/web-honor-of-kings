const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const sendTouch=require('./send-touch.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id,slot=id===538?1:0,ending){
  const touch=width<1000,canvas=!webgl,sling=id===153&&slot===1
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(15000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(canvas=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    if(canvas){
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:get.call(this,name,...args)
      }
    }
    const c=CanvasRenderingContext2D.prototype,{fillText,drawImage}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Starburn|Return|Spin|Sweep|(?:Moonslash|Burn|Stab)(?: ×\d+)?(?: → \d+)?|Thunderblaze|Cloudchaser|Burst Ram|Leap of Fury|Outburst|Strike) · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push('exit')
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(sling?'Consort Yu':'Wukong')+'")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+slot+'"]')
  if(id===153&&!sling){
    const note=()=>p.innerText('.castNotes small')
    assert.match(await note(),/In Strike’s path/)
    await press('.castOptions [aria-keyshortcuts=A]')
    assert.match(await note(),/one basic attack.*in range \(0\.7 away · 2\.8 reach\)/)
    await press('.castOptions [aria-keyshortcuts=F]')
    assert.match(await note(),/Aim fixed here/)
    assert.ok(await p.evaluate(()=>document.querySelector('.castMenu').scrollWidth<=innerWidth))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/strike-practice-'+width+'.png'})
    await press('.castOptions [aria-keyshortcuts=A]')
  }
  const chain=ending==='moon',steer=ending==='steer'
  if(steer)await press('.castOptions [aria-keyshortcuts=F]')
  else if(chain){
    await press('.castOptions [aria-keyshortcuts=B]')
    await press('.castSlots [value="2"]')
    assert.equal(await p.locator('.castTiming [aria-pressed=true]').getAttribute('value'),'full')
    assert.ok(await p.locator('.castOptions [aria-keyshortcuts=B]').isHidden())
    await press('.castSlots [value="1"]')
    assert.ok(await p.locator('.castOptions [aria-keyshortcuts=B]').isChecked())
    await press('.castOptions [aria-keyshortcuts=A]')
    assert.match(await p.innerText('.castNotes p'),/Cloudchaser → Moonslash after 0\.4s/)
    assert.match(await p.innerText('.castNotes small'),/In Moonslash range\. Devastation is in range \(1\.7 away · 7 reach\)/)
    await press('.castOptions [aria-keyshortcuts=F]')
    assert.match(await p.innerText('.castNotes small'),/Both casts aim here/)
    await press('.castOptions [aria-keyshortcuts=F]')
    assert.ok(await p.locator('.castMenu').evaluate(x=>x.scrollWidth<=x.clientWidth&&x.getBoundingClientRect().bottom<=innerHeight))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/cloud-moon-menu-'+width+'.png'})
  }else if(ending)await press('.castTiming [value='+ending+']')
  if(id===538&&slot===0){
    assert.match(await p.innerText('.castNotes small'),/Move 0\.2 units closer\. Launch at 0\.1s, second hit at 0\.37s after cast\./)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/moonslash-menu-'+width+'.png'})
  }
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)

  if(chain){
    assert.match(await p.getAttribute('#training','aria-description'),/Cloudchaser then Moonslash after 0\.4s then attack/)
    assert.deepEqual(await step(30),['Cloudchaser · 0.4s'])
    assert.equal(await p.innerText('#training time'),'0.4s')
    assert.deepEqual(await step(11),[])
    assert.deepEqual(await step(1),['Moonslash ×2 · 0.10s'])
    assert.equal(await p.innerText('#training time'),'ATK')
    if(process.env.CAPTURE)await p.screenshot({path:'.work/cloud-moon-hit-'+width+'.png'})
    assert.deepEqual(await step(3),['Moonslash · 0.3s'])
    assert.deepEqual(await step(8),[])
    assert.equal(await p.innerText('#training time'),'ATK')
    await step(1)
    assert.ok(!await p.locator('#training.casting').count())
    assert.deepEqual(errors,[])
    console.log(width+' × '+height,'Cloudchaser into Moonslash and Devastation')
    await p.close()
    return
  }
  if(sling){
    const guard=()=>p.locator('.spell.s1').getAttribute('aria-description')
    await step(75)
    assert.ok(!(await guard())?.includes('detonation'))
    const badge=p.locator('#buffs [data-effect=dagger]')
    const finger=touch&&await sendTouch(p)
    if(touch){
      const {x,y,width:w,height:h}=await badge.boundingBox()
      await finger('touchStart',{id:1,x:x+w/2,y:y+h/2})
    }else await badge.hover()
    const panel=p.locator('#effectInfo[data-effect=dagger]')
    await panel.waitFor({state:'visible'})
    assert.match(await panel.innerText(),/Slow now 60%.*physical damage before defenses/)
    await step(35)
    assert.match(await panel.innerText(),/Slow now 30%/)
    assert.ok(await panel.evaluate(el=>{
      const box=el.getBoundingClientRect()
      return box.left>=0&&box.top>=0&&box.right<=innerWidth&&box.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth
    }))
    if(process.env.CAPTURE)await p.screenshot({path:'.work/sling-status-'+width+'.png'})
    if(touch)await finger('touchEnd')
    else await p.mouse.move(width/2,height/2)
    assert.match(await guard(),/Guard Sling detonation in 0\.7s/)
    assert.equal(await badge.getAttribute('data-timer'),'0.7s')
    assert.match(await badge.getAttribute('aria-label'),/Sling 0\.7s/)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/sling-guard-'+width+'.png'})
    await step(19)
    assert.match(await guard(),/Guard Sling detonation in 0\.03s/)
    assert.equal(await badge.getAttribute('data-timer'),'0.03s')
    await press('.spell.s1')
    await step(2)
    assert.equal(await badge.count(),0)
    assert.ok(!(await guard())?.includes('detonation'))
    assert.deepEqual(errors,[])
    console.log(width+' × '+height,'Sling detonation guarded')
    await p.close()
    return
  }
  const [name,ticks,timer]=id===129?(slot===2?['Leap of Fury',18,'0.6s']:['Outburst',8,'0.3s']):
    id===153?['Strike',16,'0.6s']:
    id===105?['Burst Ram',9,'0.3s']:
    id===537?['Thunderblaze',4,'0.13s']:['Cloudchaser',11,'0.4s']
  const prompt=()=>p.locator('.spell.s0').getAttribute('aria-description')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  if(steer){
    const [travel,more,clear,enter]=id===538?[12,9,'0.4s','0.10s']:
      id===105?[9,6,'0.4s','0.13s']:[11,2,'0.13s','0.10s']
    const stick=await skillGesture(p,p.locator('#stick'),touch)
    const capture=tag=>process.env.CAPTURE&&p.screenshot({path:'.work/dash-'+tag+'-'+id+'.png'})
    const leaving=[name+' · Moving clear · '+clear]
    await step(30-travel)
    await stick.down()
    await stick.move(38,38)
    await step(0)
    assert.deepEqual(await step(travel),leaving)
    assert.doesNotMatch(await prompt(),/Block /)
    await capture('clear')
    // Confirm the new heading before advancing the paused simulation.
    await stick.move(-38,-38)
    assert.ok((await step(0)).includes(name+' · '+timer))
    assert.ok((await prompt()).includes('Block '+name+' in '+timer))
    await stick.move(38,38)
    assert.deepEqual(await step(0),leaving)
    assert.deepEqual(await step(more),[])
    await stick.move(-38,-38)
    assert.deepEqual(await step(0),[name+' · Entering · '+enter])
    assert.ok((await prompt()).includes('Block '+name+' in '+enter))
    await capture('enter')
    await stick.move(38,38)
    assert.deepEqual(await step(0),[])
    assert.doesNotMatch(await prompt(),/Block /)
    assert.deepEqual(await step(18),[])
    await stick.up()
    assert.deepEqual(errors,[])
    console.log(width+' × '+height,name,'steering clear and entering')
    await p.close()
    return
  }
  if(id===538&&slot===0){
    const block=width===390
    const stick=await skillGesture(p,p.locator('#stick'),touch)
    await stick.down()
    await stick.move(38,-38)
    await step(6)
    await stick.up()
    assert.deepEqual(await step(23),[])
    assert.deepEqual(await step(1),['Moonslash ×2 · 0.10s'])
    assert.match(await prompt(),/Block Moonslash in 0\.10s/)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/moonslash-first-'+width+'.png'})
    if(block){
      await press('.spell.s0')
      assert.deepEqual(await step(1),['exit','Moonslash · 0.4s'])
    }
    assert.deepEqual(await step(block?2:3),block?['exit','Moonslash · 0.3s']:['Moonslash · 0.3s'])
    assert.equal((await prompt()).includes('Airborne'),!block)
    if(process.env.CAPTURE)await p.screenshot({path:'.work/moonslash-second-'+width+'.png'})
    assert.deepEqual(await step(7),['Moonslash · 0.03s'])
    assert.deepEqual(await step(1),[])
    assert.deepEqual(errors,[])
    console.log(width+' × '+height,'Moonslash',block?'first hit blocked':'both hits landed')
    await p.close()
    return
  }
  if(id===538&&slot===2){
    const capture=async name=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/starburn-'+name+'-'+width+'.png'})
    }
    if(ending){
      const spin=ending==='spin'
      if(!spin){
        // Walk just inside Sweep range before the enemy aims.
        const stick=await skillGesture(p,p.locator('#stick'),touch)
        await stick.down()
        await stick.move(38,-38)
        await step(5)
        await stick.up()
      }
      const labels=async n=>(await step(n)).filter(s=>s!=='exit')
      assert.deepEqual(await labels(spin?50:64),[spin?'Spin · 0.3s':'Sweep · 0.20s'])
      await capture(ending)
      assert.deepEqual(await labels(spin?7:5),[(spin?'Spin':'Sweep')+' · 0.03s'])
      if(spin)assert.match(await prompt(),/Block Starburn in 0\.03s/)
      const burn=await step(1)
      assert.ok(burn.includes('exit'))
      assert.deepEqual(burn.filter(s=>s!=='exit'),[spin?'Burn ×14 → 3 · 0.03s':'Burn ×14 · 0.20s'])
      assert.ok(!(await prompt())?.includes('Block Starburn'))
      await capture(ending+'-burn')
      assert.deepEqual(await labels(spin?1:6),[spin?'Burn ×13 → 2 · 0.20s':'Burn ×13 · 0.20s'])
      assert.deepEqual(await step(77),['Burn · 0.03s'])
      assert.deepEqual(await labels(1),[])
      assert.deepEqual(errors,[])
      console.log(width+' × '+height,ending,'and remaining burns')
      await p.close()
      return
    }
    assert.deepEqual(await step(29),[])
    assert.deepEqual(await step(1),['Starburn · 0.5s'])
    assert.match(await prompt(),/Block Starburn in 0\.5s/)
    await capture('launch')
    if(width===390){
      await press('.spell.s0')
      assert.ok((await step(1)).includes('Stab ×4 · 0.7s'))
      const stick=await skillGesture(p,p.locator('#stick'),touch)
      await stick.down()
      await stick.move(38,38)
      assert.deepEqual(await step(0),['Stab · Moving clear · 0.7s'])
      await capture('leaving')
      assert.deepEqual(await step(16),[])
      await stick.move(-38,-38)
      assert.deepEqual(await step(0),['Return · Entering · 0.6s'])
      await capture('entering')
      await stick.move(38,38)
      assert.deepEqual(await step(0),[])
      await stick.up()
      assert.deepEqual(errors,[])
      console.log(width+' × '+height,'Starburn steering and Shroud')
      await p.close()
      return
    }
    if(width===320){
      await press('.spell.s0')
      assert.ok((await step(1)).includes('Stab ×4 · 0.7s'))
      await step(14)
      assert.doesNotMatch(await prompt(),/Airborne/)
    }else{
      assert.deepEqual(await step(14),['Starburn · 0.03s'])
      assert.deepEqual(await step(1),['Stab ×4 · 0.20s'])
      assert.match(await prompt(),/Airborne/)
    }
    await capture('tip')
    assert.ok((await step(6)).includes('Stab ×3 · 0.10s'))
    assert.ok((await step(3)).includes('Stab ×2 · 0.07s'))
    assert.ok((await step(2)).includes('Stab · 0.07s'))
    assert.ok((await step(2)).includes('Return · 0.17s'))
    if(width!==320)assert.match(await prompt(),/Block Starburn in 0\.17s/)
    await capture('return')
    assert.deepEqual(await step(4),['Return · 0.03s'])
    assert.deepEqual(await step(1),[])
    assert.deepEqual(errors,[])
    console.log(width+' × '+height,'Starburn, four stabs and return')
    await p.close()
    return
  }
  if(id===129&&slot===1){
    // Move just inside the stomp before release.
    await p.keyboard.down('w')
    await p.keyboard.down('d')
    assert.deepEqual(await step(15),[])
    await p.keyboard.up('d')
    await p.keyboard.up('w')
    assert.deepEqual(await step(14),[])
  }else assert.deepEqual(await step(29),[])
  const cues=await step(1)
  assert.ok(cues.includes(name+' · '+timer),name+' '+JSON.stringify(cues))
  assert.equal(cues.includes('exit'),id===105||id===129,name)
  assert.ok((await prompt()).includes('Block '+name+' in '+timer))
  if(process.env.CAPTURE)await p.screenshot({path:'.work/dash-danger-'+id+'-'+width+'.png'})
  if(touch){
    await press('.spell.s0')
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(ticks),[])
  }else{
    assert.deepEqual(await step(ticks-1),[name+' · 0.03s'])
    assert.deepEqual(await step(1),[])
  }
  assert.ok(!(await prompt())?.includes('Block '+name))
  assert.deepEqual(await step(18),[])
  assert.deepEqual(errors,[])
  console.log(width+' × '+height,name,touch?'blocked':'landed')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    if(!webgl){
      await check(browser,568,320,537,0,'steer')
      await check(browser,568,320,105,0,'steer')
    }
    await check(browser,390,844,538,1,'steer')
    if(!webgl)await check(browser,320,568,538,1,'moon')
    await check(browser,568,320,538,1,'moon')
    if(!webgl)await check(browser,568,320,538,0)
    await check(browser,390,844,538,0)
    await check(browser,568,320,538,2,'spin')
    await check(browser,390,844,538,2,'sweep')
    await check(browser,webgl?844:568,webgl?390:320,538,2)
    if(!webgl)await check(browser,320,568,538,2)
    await check(browser,390,844,538,2)
    for(const args of webgl?[[844,390,153,2],[844,390,129,2],[844,390,538]]:[[844,390,153,1],[320,568,153,2],[1280,720,153,2],[320,568,129,2],[1280,720,129,1],[320,568,105],[1280,720,537],[1024,680,538]])await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
