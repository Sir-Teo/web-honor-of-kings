const launch=require('./launch-browser.cjs')
const assert=require('node:assert/strict')

async function freezeDrill(p,press,capture){
  await p.reload()
  await press('#solo')
  await press('.roster button:has-text("Wang Zhaojun")')
  await press('#practice')
  await press('.opponents [value="166"]')
  await press('.practicePicker .gold')
  await press('#training')
  await press('.practiceSpeed [aria-keyshortcuts="1"]')
  await press('#comboToggle')
  await press('.comboList button:nth-child(2)')
  await press('.skillCombos .gold')
  await p.waitForSelector('#practiceStep:visible')
  const advance=n=>p.evaluate(count=>{
    const step=document.querySelector('#practiceStep')
    for(let i=0;i<count;i++)step.click()
  },n)
  await press('.spell.s0')
  await advance(12)
  await press('.spell.s1')
  await advance(10)
  await p.waitForSelector('#attack.comboNext')
  assert.equal(await p.locator('#comboHud time').count(),0)
  await advance(27)
  await p.waitForSelector('#attack.comboLive')
  const clock=()=>p.innerText('#comboHud time')
  const first=await clock()
  assert.match(first,/^2\.\ds$/)
  await capture('window')
  await advance(6)
  await p.waitForFunction(s=>document.querySelector('#comboHud time').textContent!==s,first)
  assert.ok(Math.abs(parseFloat(first)-parseFloat(await clock())-.2)<1e-6)
  await press('#attack')
  await advance(2)
  await p.waitForSelector('#comboHud[data-timing=Wait]')
  await advance(30)
  await p.waitForSelector('#comboHud[data-timing=Timed]')
  assert.equal(await p.locator('.comboLive').count(),0)
  const result=/Basic attack hit with \d\.\d\ds of freeze left\./
  assert.match(await p.getAttribute('#comboHud','aria-label'),result)
  await capture('timed')
  await press('#comboHud')
  assert.match(await p.innerText('.skillCombos p'),result)
  assert.ok(await p.locator('.skillCombos p').evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1))
  await capture('review')
}

async function run(){
  const browser=await launch()
  try{
    for(const [width,height] of [[1280,720],[320,568],[568,320],[740,320],[390,844]]){
      const touch=width<1000
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch,reducedMotion:'reduce'})
      const errors=[]
      p.setDefaultTimeout(10000)
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
      const press=s=>touch?p.tap(s):p.click(s)
      const capture=async label=>{
        if(process.env.CAPTURE)await p.screenshot({path:(process.env.BOW_CAPTURE||'.work/skill-combos-')+label+width+'.jpg'})
      }
      await p.goto(process.argv[2]||'http://127.0.0.1:4180/')
      const overflow=await p.evaluate(async()=>{
        const {heroes}=await import('./heroes.js')
        const {showCombos}=await import('./combo-ui.js')
        const clipped=[]
        for(const hero of heroes){
          const completedCombos=new Set([0,1,2].map(t=>hero.id+'-'+t))
          showCombos(hero,{},matchMedia('(pointer:fine)').matches,{
            practice:{drill:{tier:2},completedCombos},begin(){}
          })
          const d=document.querySelector('dialog.skillCombos[open]')
          await document.fonts.ready
          if(d.scrollHeight>d.clientHeight+1||[d,...d.querySelectorAll('button,.comboMoves')].some(c=>c.scrollWidth>c.clientWidth+2))
            clipped.push(hero.name)
          d.close()
        }
        return clipped
      })
      assert.deepEqual(overflow,[],'menu overflow at '+width+' for '+overflow.join(', '))
      await p.waitForSelector('.skillCombos',{state:'detached'})
      if(!touch){
        await p.evaluate(()=>localStorage.setItem('hok.preferences',JSON.stringify({keyboard:'azerty',keyLayouts:{azerty:'ZASDCERGFHWQ'}})))
        await p.reload()
      }
      await press('#heroes')
      await press('.roster button:has-text("Angela")')
      await press('#skillDetails')
      await press('.seeCombos')
      await p.evaluate(()=>document.fonts.ready)
      assert.equal(await p.locator('.comboList button').count(),3)
      const final='.comboList button:last-child'
      assert.deepEqual(await p.locator(final+' kbd').allTextContents(),touch?['2','1','3']:['E','C','R'])
      if(touch)await press(final)
      else await p.keyboard.press('3')
      await capture('menu')
      assert.ok(await p.locator('.skillCombos').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1),'menu fits '+width)
      if(touch)await press('.skillCombos .gold')
      else await p.keyboard.press('Enter')
      await p.waitForSelector('.practicePicker')
      await press('.opponents [value="166"]')
      await p.evaluate(async()=>{
        const {Match}=await import('./game.js'),tick=Match.prototype.tick
        Match.prototype.tick=function(dt){window.game=this;tick.call(this,dt)}
      })
      await press('.practicePicker .gold')
      await p.waitForFunction(()=>window.game?.time>.15)
      const hint=p.locator('#comboHud')
      await hint.waitFor()
      assert.match(await hint.getAttribute('aria-label'),/Final combo · 0\/3 · Chaos Cinders/)
      await capture('live')
      for(const [i,slot] of [1,0,2].entries()){
        await p.waitForSelector('.spell.comboNext.s'+slot)
        assert.equal(await p.locator('.comboNext').count(),1)
        if(touch)await press('.spell.s'+slot)
        else await p.keyboard.press('cer'[slot])
        await p.waitForFunction(n=>game.practice.drill.index===n,i+1)
      }
      await p.waitForFunction(()=>document.querySelector('#comboHud strong').textContent==='Complete')
      assert.equal(await p.locator('.comboNext').count(),0)
      await capture('done')
      await press('#comboHud')
      await p.waitForSelector('.skillCombos')
      assert.equal(await p.locator(final+' img[alt=Completed]').count(),1)
      await press('.stopDrill')
      await hint.waitFor({state:'hidden'})
      if(touch){
        await press('#training')
        await press('#comboToggle')
      }else{
        await p.keyboard.press('7')
        await p.keyboard.press('k')
      }
      await press('.skillCombos label')
      await press('.skillCombos .gold')
      await hint.waitFor()
      assert.deepEqual(await p.evaluate(()=>[game.practice.drill.tier,game.practice.drill.repeat]),[0,true])
      if(width===1280||width===320||width===568)await freezeDrill(p,press,capture)
      assert.deepEqual(errors,[])
      await p.close()
      console.log(width,'passed')
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
