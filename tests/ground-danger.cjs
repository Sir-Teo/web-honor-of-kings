const assert=require('node:assert/strict')
const launch=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,id,approach){
  const thrust=approach==='thrust',tempest=approach==='tempest',thunder=approach==='thunder',vault=approach==='vault'
  const touch=width<1000,canvas=!webgl&&(width<600||process.env.CANVAS==='1'),prison=id===152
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
      if(/^Clears (Thrust|Judgment|Slam)$/.test(label)||/^(Slam|Here · Slam center|Judgment|Here · Judgment|Prison|In Prison|Thrust|Here · Thrust|Lu Bu|Sweep|Arena rim|Afterglow) · /.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
    c.drawImage=function(img,...args){
      if(img.src?.endsWith('/lane-arrow.png'))guides.push(this.fillStyle)
      return drawImage.call(this,img,...args)
    }
  },canvas)
  const press=s=>touch?p.tap(s):p.click(s)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(tempest?'Kaizer':thunder?'Devara':vault||approach==='block'?'Wukong':'Arthur')+'")')
  await press('#practice')
  await press('.opponents [value="'+id+'"]')
  if(tempest||thunder||vault)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.hero=this.player
      window.match=this
      return tick.apply(this,args)
    }
  })
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  if(webgl)assert.equal(await p.locator('canvas[data-layer=ground]').count(),1)
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="'+(thrust?0:id===123?2:1)+'"]')
  if(thrust)assert.match(await p.innerText('.castNotes small'),/Move 0.5 units closer.*0.67s after cast.*behind Lu Bu.*5.25 units/)
  else if(id===123)assert.match(await p.innerText('.castNotes small'),/5.3-unit circle.*1.5s after cast.*sweep follows Lu Bu.*2.1s/)
  if(id===117)assert.match(await p.innerText('.castNotes small'),/0.73s after cast.*1.5-unit center.*50% extra damage.*4 units/)
  if(id===537)assert.match(await p.innerText('.castNotes small'),/0.3s or 0.5s after cast.*2-unit circle.*knockback/)
  if(approach&&!thrust&&!tempest&&!thunder&&!vault){
    assert.match(await p.innerText('.castNotes small'),/Aims at you in 1s. Hit 1.2s after cast/)
    await press('.castOptions [aria-keyshortcuts=F]')
    assert.match(await p.innerText('.castNotes small'),/Aim fixed here.*0.9s to leave the 2.5-unit circle.*2.5s of freeze/)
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
  if(id===117||id===537){
    const slam=id===117
    const capture=async state=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/'+(slam?'slam':'judgment')+'-'+state+'-'+width+'.png'})
    }
    if(tempest){
      // Commit to the dash before the contact ring appears. The first
      // step starts on the warning tick and clears it before the blast.
      assert.deepEqual(await step(33),[])
      const before=await p.evaluate(()=>hero.hp)
      assert.ok(before>0)
      const dash=await skillGesture(p,p.locator('.spell.s1'),touch)
      await dash.down()
      await dash.move(-42,42)
      await dash.up()
      assert.deepEqual(await step(3),['Judgment · Moving clear · 0.10s'])
      await capture('tempest-clear')
      assert.deepEqual(await step(1),[])
      assert.deepEqual(await step(2),[])
      await capture('tempest-end')
      assert.equal(await p.evaluate(()=>hero.hp),before)
      assert.ok(await p.evaluate(()=>!hero.stun))
      assert.deepEqual(errors,[])
      console.log(width,height,'Blade Tempest clears Judgment',before)
      return p.close()
    }
    const walk=await skillGesture(p,p.locator('#stick'),true)
    if(slam){
      await walk.down()
      await walk.move(36,-36)
      await step(24)
      await walk.up()
    }
    const opening=await step(slam?6:36)
    await capture('start')
    await walk.down()
    await walk.move(-36,36)
    const leaving=await step(0)
    await capture('walk')
    await walk.up()
    const blink=await skillGesture(p,p.locator('#common'),true)
    await blink.down()
    await blink.move(-40,40)
    const landing=await step(slam?21:2)
    await capture('flash')
    const description=await p.getAttribute('#common','aria-description')
    await blink.up()
    const end=await step(1)
    assert.ok(opening.includes(slam?'Slam · Leave center · 0.8s':'Judgment · Knockback · 0.10s'),opening.join(' '))
    assert.ok(leaving.includes(slam?'Slam · Center → Rim · 0.8s':'Judgment · Moving clear · 0.10s'),leaving.join(' '))
    const clear=slam?'Clears Slam':'Clears Judgment'
    assert.ok(landing.includes(clear),landing.join(' '))
    assert.ok(landing.includes(slam?'Here · Slam center · 0.03s':'Here · Judgment · 0.03s'))
    assert.ok(description.includes(clear))
    assert.deepEqual(end,[])
    console.log(width,height,canvas?'Canvas':'3D',opening,leaving,landing)
    assert.deepEqual(errors,[])
    return p.close()
  }
  if(thrust){
    const capture=async state=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/thrust-'+state+'-'+width+'.png'})
    }
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(36,-36)
    await step(18)
    await walk.up()
    const opening=await step(12)
    await capture('arc')
    assert.ok(opening.includes('Thrust · True damage · 0.7s'),opening.join(' '))
    await walk.down()
    await walk.move(-36,36)
    const leaving=await step(0)
    await capture('leaving')
    assert.ok(leaving.includes('Thrust · Moving clear · 0.7s'),leaving.join(' '))
    await walk.up()
    const blink=await skillGesture(p,p.locator('#common'),true)
    await blink.down()
    await blink.move(40,-40)
    const behind=await step(19)
    await capture('behind')
    assert.ok(behind.includes('Clears Thrust'),behind.join(' '))
    assert.match(await p.getAttribute('#common','aria-description'),/Clears Thrust/)
    await blink.up()
    assert.deepEqual(await step(0),[])
    assert.deepEqual(await step(1),[])
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'3D',opening,leaving,behind)
    return p.close()
  }
  if(id===123){
    const capture=async state=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/leap-'+state+'-'+width+'.png'})
    }
    const start=await step(30)
    await capture('launch')
    const before=await step(44)
    const hit=await step(1)
    await capture('sweep')
    const lock=await p.getAttribute('.spell.s0','data-blocked')
    const held=await skillGesture(p,p.locator('#common'),true)
    await held.down()
    await held.move(40,-40)
    const locked=await step(0)
    await capture('locked')
    assert.deepEqual(locked,['Sweep · Flash locked · 0.6s'])
    await held.up()
    const last=await step(17)
    const done=await step(1)
    console.log(width,height,canvas?'Canvas':'3D',start,before,hit,lock,last,done)
    assert.ok(start.includes('Lu Bu · Launch · 1.5s'))
    assert.deepEqual(before,['Lu Bu · Launch · 0.03s'])
    assert.deepEqual(hit,['Sweep · True damage · 0.6s'])
    assert.equal(lock,'Airborne')
    assert.deepEqual(last,['Sweep · True damage · 0.03s'])
    assert.deepEqual(done,[])
    await step(12)
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(36,-36)
    await step(18)
    await walk.up()
    const blink=await skillGesture(p,p.locator('#common'),true)
    await blink.down()
    await blink.move(40,-40)
    const rim=await step(0)
    await capture('rim')
    assert.deepEqual(rim,['Arena rim · 0.10s'])
    assert.match(await p.getAttribute('#common','aria-description'),/Arena rim · 0.10s/)
    await blink.up()
    assert.deepEqual(await step(3),[])
    assert.deepEqual(errors,[])
    return p.close()
  }
  if(thunder||vault){
    assert.ok((await step(39)).includes('Prison · Freeze · 0.9s'))
    if(vault){
      await p.waitForSelector('.spell.s0[data-block]')
      if(process.env.CAPTURE)await p.screenshot({path:'.work/prison-vault-entry-'+width+'.png'})
      await p.evaluate(()=>{match.add(1,'minion',{x:hero.x-1.2,y:hero.y+1.2},5000,0,0).skin='warrior1'})
    }
    const before=await p.evaluate(()=>hero.hp)
    const dash=await skillGesture(p,p.locator(vault?'.spell.s1':'.spell.s0'),touch)
    await dash.down()
    await dash.move(-42,42)
    await dash.up()
    const clear=await step(1)
    assert.ok(clear.some(text=>text.startsWith('Prison · Moving clear · ')),clear.join(' '))
    if(vault){
      assert.ok(await p.evaluate(()=>!!hero.sweepDash))
      await p.waitForSelector('.spell.s0[data-block]',{state:'detached'})
    }
    if(process.env.CAPTURE)await p.screenshot({path:'.work/prison-'+approach+'-'+width+'.png'})
    if(vault){
      await step(3)
      assert.ok(await p.evaluate(()=>!!hero.leap))
    }
    assert.deepEqual(await step(vault?23:26),[])
    assert.ok(await p.evaluate(hp=>hero.hp===hp&&!hero.stun,before))
    if(thunder)assert.ok(await p.evaluate(()=>hero.shield>0))
    assert.deepEqual(errors,[])
    console.log(width,height,vault?'Vault clears Prison':'Thunderblaze clears Prison',clear[0])
    return p.close()
  }
  if(approach){
    const capture=async state=>{
      if(process.env.CAPTURE)await p.screenshot({path:'.work/prison-'+state+'-'+width+'.png'})
    }
    const walk=await skillGesture(p,p.locator('#stick'),true)
    await walk.down()
    await walk.move(-36,36)
    await step(39)
    await walk.up()
    assert.deepEqual(await step(0),[])
    await walk.down()
    await walk.move(36,-36)
    const entry=await step(0)
    await capture('entry')
    assert.deepEqual(entry,['Prison · Entering · 0.9s'])
    const block=()=>p.getAttribute('.spell.s0','data-block')
    if(approach==='block')assert.equal(await block(),'0.9s')
    await walk.up()
    assert.deepEqual(await step(0),[])
    if(approach==='block'){
      assert.equal(await block(),null)
      await walk.down()
      await walk.move(36,-36)
      const approaching=await step(22)
      await walk.up()
      const before=await step(0)
      assert.ok(approaching.includes('Prison · Freeze · 0.17s'))
      assert.deepEqual(before,approaching)
      assert.equal(await block(),'0.17s')
      await press('.spell.s0')
      assert.deepEqual(await step(0),[])
      assert.deepEqual(await step(5),[])
      assert.equal(await p.getAttribute('.spell.s0','data-blocked'),null)
      await capture('blocked')
    }else{
      const blink=await skillGesture(p,p.locator('#common'),true)
      await blink.down()
      await blink.move(40,-40)
      assert.deepEqual(await step(0),['In Prison · 0.9s'])
      assert.match(await p.getAttribute('#common','aria-description'),/In Prison · 0.9s/)
      await capture('flash')
      await blink.up()
      const inside=await step(0)
      await walk.down()
      await walk.move(-36,36)
      const leaving=await step(0)
      await capture('leaving')
      await walk.up()
      const last=await step(26)
      const frozen=await step(1)
      await capture('frozen')
      assert.ok(inside.includes('Prison · Freeze · 0.9s'))
      assert.ok(leaving.includes('Prison · Moving clear · 0.9s'))
      assert.deepEqual(last,['Prison · Freeze · 0.03s'])
      assert.deepEqual(frozen,[])
      assert.match(await p.getAttribute('.spell.s0','aria-description'),/Frozen/)
      assert.equal(await p.getAttribute('.spell.s0','data-blocked'),'Frozen')
    }
    assert.deepEqual(errors,[])
    console.log(width,height,canvas?'Canvas':'3D',approach,entry[0])
    return p.close()
  }
  assert.deepEqual(await step(prison?38:37),[])
  const opening=await step(1)
  if(process.env.CAPTURE)await p.screenshot({path:'.work/ground-'+width+'.jpg'})
  assert.ok(opening.includes(prison?'Prison · Freeze · 0.9s':'Afterglow · Leave center · 0.5s'),opening.join(' '))
  assert.equal(opening.length,2)
  if(!touch){
    await p.keyboard.down('s')
    await p.keyboard.down('d')
    assert.deepEqual(await step(25),[])
    await p.keyboard.up('s')
    await p.keyboard.up('d')
  }else{
    assert.deepEqual(await step(prison?26:14),[(prison?'Prison · Freeze':'Afterglow · Center')+' · 0.03s'])
    assert.deepEqual(await step(1),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,prison?'Prison':'Afterglow',canvas?'Canvas':'3D')
  await p.close()
}

;(async()=>{
  const browser=webgl?await launch.launchChrome({swiftshader:true}):await launch()
  try{
    const sizes=webgl?[[844,390,117],[844,390,537],[844,390,123,'thrust'],[844,390,123],[844,390,152,'flash']]:
      [[320,568,152,'vault'],[740,320,152,'thunder'],[740,320,537,'tempest'],[320,568,117],[740,320,117],[320,568,537],[740,320,537],[320,568,123,'thrust'],[740,320,123,'thrust'],[320,568,123],[740,320,123],[320,568,152,'flash'],[740,320,152,'block'],[1280,720,152],[390,844,169],[844,390,169],[320,568,152]]
    for(const scenario of sizes)await check(browser,...scenario)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
