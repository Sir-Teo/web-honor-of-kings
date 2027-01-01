const assert=require('node:assert/strict')
const {launchChrome}=require('./launch-browser.cjs')
const skillGesture=require('./skill-gesture.cjs')
const webgl=process.env.WEBGL==='1'
const url=process.argv[2]||'http://127.0.0.1:4180/'

async function check(browser,width,height,watch){
  const touch=width<1000,riding=watch==='ride',tempest=watch==='tempest',thunder=watch==='thunder'
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'})
  const errors=[]
  p.setDefaultTimeout(webgl?50000:18000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await p.addInitScript(()=>{
    localStorage.setItem('hok.preferences',JSON.stringify({autoAttack:false,shotWarnings:true,holdSkillInfo:false}))
    const c=CanvasRenderingContext2D.prototype,{fillText}=c
    window.guides=[]
    c.fillText=function(label,...args){
      if(/^(Strafe( ×[23])? · |In Strafe|Clears Strafe)/.test(label))guides.push(label)
      return fillText.call(this,label,...args)
    }
  })
  const press=s=>touch?p.tap(s):p.click(s)
  const capture=async name=>{
    if(process.env.CAPTURE)await p.screenshot({path:'.work/strafe-'+name+'-'+width+'.png'})
  }
  const step=n=>p.evaluate(async n=>{
    while(n-->0)document.querySelector('#practiceStep').click()
    await new Promise(requestAnimationFrame)
    guides.length=0
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return [...new Set(guides)]
  },n)
  if(riding)await p.route('**/battle.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('raf=requestAnimationFrame(frame)',`
      if(!window.draw){
        window.game=g
        g.bot=g.defend=()=>{}
        g.time=30
        g.wave=Infinity
        g.settings.autoAttack=g.settings.autoBuy=false
        const a=g.heroes[1]
        Object.assign(p,{x:50,y:50,hp:8000,max:8000,nextShop:100})
        Object.assign(a,{x:40,y:50,revealed:100,barrage:true,baseSpeed:0,nextShop:100})
        g.attack(a,p)
        for(let i=0;i<3;i++)g.tick(1/tickRate)
        Object.assign(p,{y:47,recall:g.time+6})
        window.hits=[]
        const hurt=g.hurt
        g.hurt=function(source,target,...args){
          const before=p.hp,result=hurt.call(this,source,target,...args)
          if(target===p&&p.hp<before)hits.push(Math.round((g.time-30)*tickRate))
          return result
        }
        window.draw=n=>frame(last+n*1000/tickRate)
      }`)
    await route.fulfill({response,body})
  })
  await require('./flight-fixture.js').serveFlightFixture(p)
  await p.goto(url)
  await press('#solo')
  await press('.roster button:has-text("'+(tempest?'Kaizer':thunder?'Devara':riding?'Wukong':'Arthur')+'")')
  await press('#practice')
  await press('.opponents [value="112"]')
  if(tempest||thunder)await p.evaluate(async()=>{
    const {Match}=await import('./game.js')
    const tick=Match.prototype.tick
    Match.prototype.tick=function(...args){
      window.hero=this.player
      return tick.apply(this,args)
    }
  })
  await press('.practicePicker .gold')
  await p.waitForSelector('#score time')
  assert.equal(await p.locator('canvas[data-layer=ground]').count(),Number(webgl))
  if(riding){
    await p.waitForFunction(()=>!!window.draw)
    await p.waitForLoadState('networkidle')
    await p.evaluate(async()=>{
      const {linearFlight}=await import('./flight-fixture.js')
      linearFlight(game.player,game.time)
    })
    const advance=n=>p.evaluate(async n=>{
      await new Promise(requestAnimationFrame)
      guides.length=0
      draw(n)
      return {labels:[...new Set(guides)],hits,status:document.querySelector('#status>span').textContent}
    },n)
    const start=await advance(0)
    await capture('nimbus')
    const before=await advance(3)
    const first=await advance(1)
    await advance(6)
    await advance(6)
    const second=await advance(1)
    await advance(6)
    await advance(6)
    const last=await advance(1)
    assert.deepEqual(start.labels,['Strafe ×3 · Entering · 0.13s'])
    assert.match(start.status,/^Nimbus Cloud .*Hit in 0\.2s$/)
    assert.deepEqual(before.labels,['Strafe ×3 · 0.03s'])
    assert.deepEqual(before.hits,[])
    assert.match(before.status,/Hit in 0\.1s$/)
    assert.deepEqual(first.hits,[7])
    assert.match(first.status,/Flight interrupted/)
    assert.deepEqual(first.labels,['Strafe ×2 · 0.5s'])
    assert.deepEqual(second.hits,[7,20])
    assert.deepEqual(second.labels,['Strafe · 0.5s'])
    assert.deepEqual(last.hits,[7,20,33])
    assert.deepEqual(last.labels,[])
    console.log(width,height,start.labels,last.hits)
    assert.deepEqual(errors,[])
    await p.close()
    return
  }
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#enemyCast')
  await press('.castSlots [value="1"]')
  await press('.castMenu input[aria-keyshortcuts="A"]')
  assert.match(await p.innerText('.castNotes small'),/Strafe range 10 .*three rounds/)
  await press('.castMenu .gold')
  await p.waitForSelector('#training.casting')
  assert.deepEqual(await step(41),[])
  assert.deepEqual(await step(1),['Strafe ×3 · 0.17s'])
  if(thunder){
    await capture('thunder-three')
    const dash=await skillGesture(p,p.locator('.spell.s0'),touch)
    await dash.down()
    await dash.move(42,42)
    await dash.up()
    assert.deepEqual(await step(1),[])
    const shield=await p.evaluate(()=>hero.lightningDash&&hero.shield)
    assert.ok(shield>0)
    await capture('thunder-clear')
    assert.deepEqual(await step(34),[])
    assert.equal(await p.evaluate(()=>hero.shield),shield)
    assert.deepEqual(errors,[])
    console.log(width,height,'Thunderblaze clears all three Strafe rounds')
    return p.close()
  }
  if(tempest){
    // The initial cut arrives too late to clear the first sweep.
    // Both later rounds miss even though the dash starts in the lane.
    const taken=()=>p.evaluate(()=>hero.taken)
    const before=await taken()
    await capture('tempest-three')
    const dash=await skillGesture(p,p.locator('.spell.s1'),touch)
    await dash.down()
    await dash.move(42,42)
    await dash.up()
    assert.deepEqual(await step(1),['Strafe · 0.13s'])
    await capture('tempest-one')
    assert.deepEqual(await step(3),['Strafe · 0.03s'])
    assert.equal(await taken(),before)
    assert.deepEqual(await step(1),[])
    const first=await taken()
    assert.ok(first>before)
    await capture('tempest-exit')
    assert.deepEqual(await step(29),[])
    assert.equal(await taken(),first)
    assert.deepEqual(errors,[])
    console.log(width,height,'Blade Tempest clears the last two Strafe rounds')
    return p.close()
  }
  await capture('three')
  if(touch){
    const stick=await skillGesture(p,p.locator('#stick'),touch)
    await stick.down()
    await stick.move(16,16)
    assert.deepEqual(await step(0),['Strafe · 0.17s'])
    await capture('crossing')
    await stick.move(0,0)
    assert.deepEqual(await step(0),['Strafe ×3 · 0.17s'])
    await stick.up()
  }
  assert.deepEqual(await step(5),['Strafe ×2 · 0.4s'])
  await capture('two')
  if(watch){
    // Read the precise countdown once the display switches to hundredths.
    // The last two intervals can differ by a tick at fractional speed.
    for(const name of ['Strafe ×2','Strafe']){
      const [timer]=await step(7)
      assert.ok(timer.startsWith(name+' · 0.'),timer)
      const left=Math.round(parseFloat(timer.split(' · ')[1])*30)
      assert.ok(left>=3&&left<=7)
      assert.deepEqual(await step(left-1),[name+' · 0.03s'])
      const next=await step(1)
      if(name==='Strafe')assert.deepEqual(next,[])
      else assert.match(next[0],/^Strafe · 0\.[45]s$/)
    }
  }else{
    const {down,move,up}=await skillGesture(p,p.locator('#common'),touch)
    await down()
    await move(40,-40)
    const direct=await step(0)
    assert.ok(direct.some(label=>label.startsWith('In Strafe · ')),direct.join(', '))
    await move(40,40)
    const safe=await step(0)
    assert.ok(safe.includes('Clears Strafe'),safe.join(', '))
    await capture('clear')
    await up()
    assert.deepEqual(await step(1),[])
    assert.deepEqual(await step(26),[])
  }
  assert.deepEqual(errors,[])
  console.log(width,height,webgl?'WebGL':'Canvas',watch?'three rounds':'Flash after the first round')
  await p.close()
}

;(async()=>{
  const browser=await launchChrome({canvas:!webgl,swiftshader:webgl})
  try{
    const screens=webgl?[[844,390,'ride'],[844,390,false]]:[[740,320,'tempest'],[740,320,'thunder'],[740,320,'ride'],[320,568,'ride'],[390,844,false],[320,568,true],[1280,720,false]]
    for(const args of screens)await check(browser,...args)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
